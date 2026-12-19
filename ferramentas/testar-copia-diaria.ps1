# =====================================================================================================================
# Teste da cópia diária (Etapa 10b)
#
# Roda o copia-diaria.ps1 DE VERDADE (um processo novo do PowerShell por conferência), mas contra um servidor de MENTIRA
# (ferramentas/servidor-de-mentira.mjs, só neste computador) e em pastas temporárias: não encosta no banco real, na senha
# dela nem nas cópias reais. Precisa do Node (o mesmo do projeto). No fim apaga tudo que criou.
#
#   powershell -ExecutionPolicy Bypass -File .\ferramentas\testar-copia-diaria.ps1
#
# Durante o teste (uns 3 minutos) aparecem 2 janelinhas de aviso na tela, "Faz 3 dias ou mais que não sai cópia de segurança...",
# com o caminho de uma pasta temporária do teste no texto (uma some em 1 ou 2 segundos, a outra em uns 8). É de propósito: é a
# conferência de que o aviso aparece de verdade. Também existem por alguns segundos duas tarefas agendadas de teste (nome
# AtelieTernuraKids-TESTE-...): provam que o Windows deixa agendar sem ser administrador e que a tarefa roda sem janela de
# terminal. Termina com "TUDO CERTO" (código 0) ou com a lista do que falhou (código 1).
# =====================================================================================================================
param([string]$Alvo = (Join-Path $PSScriptRoot 'copia-diaria.ps1'))  # outro arquivo no lugar do script (usado para provar que o teste pega defeito)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Web.Extensions  # para ler o JSON do arquivo de cópia (só leitura)
# Lista as janelas VISÍVEIS da área de trabalho ("hwnd|processo|classe|título"): é como se confere, de fora, se a tarefa abre janela.
Add-Type @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
public static class Janelas {
  delegate bool Proc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(Proc p, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  public static List<string> Visiveis() {
    var r = new List<string>();
    EnumWindows((h, l) => {
      if (IsWindowVisible(h)) {
        var c = new StringBuilder(256); var t = new StringBuilder(256); uint pid;
        GetClassName(h, c, 256); GetWindowText(h, t, 256); GetWindowThreadProcessId(h, out pid);
        r.Add(h.ToInt64() + "|" + pid + "|" + c + "|" + t);
      }
      return true;
    }, IntPtr.Zero);
    return r;
  }
}
'@
$inv = [Globalization.CultureInfo]::InvariantCulture
$utf8 = New-Object Text.UTF8Encoding($false)
$falhas = New-Object System.Collections.Generic.List[string]
$total = 0

function Conferir([bool]$certo, [string]$oque) {
  $script:total++
  if ($certo) { Write-Host "  ok       $oque" } else { Write-Host "  FALHOU   $oque" -ForegroundColor Red; $script:falhas.Add($oque) }
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Preciso do Node (o mesmo do projeto) para o servidor de mentira.' }
$raiz = Join-Path ([IO.Path]::GetTempPath()) ('copia-diaria-teste-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
$cfg = Join-Path $raiz 'config'
$copias = Join-Path $raiz 'copias'
$tarefa = 'AtelieTernuraKids-TESTE-' + [guid]::NewGuid().ToString('N').Substring(0, 8)
New-Item -ItemType Directory -Path $raiz | Out-Null
$servidor = $null

function Porta-Livre { $l = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback, 0); $l.Start(); $p = $l.LocalEndpoint.Port; $l.Stop(); $p }

# ---------- O servidor de mentira e como conversar com ele ----------
function Stub([string]$caminho) { $c = New-Object Net.WebClient; $c.Encoding = $utf8; $c.DownloadString("http://127.0.0.1:$porta$caminho") }
function Cenario([string]$nome) { [void](Stub "/__cenario?nome=$nome") }
function Zerar { [void](Stub '/__zerar') }
function Chamadas { @(Stub '/__chamadas' | ConvertFrom-Json) }

# ---------- Rodar o script de verdade ----------
$tudoQueSaiu = New-Object System.Text.StringBuilder  # tudo que os scripts escreveram na tela: depois procuro senha e chave aqui
function Rodar([string[]]$opcoes, [string]$arquivo = $Alvo) {
  $saida = Join-Path $raiz 'saida.txt'
  $erro = Join-Path $raiz 'erro.txt'
  $linha = '-NoProfile -ExecutionPolicy Bypass -File "{0}" {1}' -f $arquivo, ($opcoes -join ' ')
  $p = Start-Process powershell.exe -ArgumentList $linha -Wait -PassThru -WindowStyle Hidden -RedirectStandardOutput $saida -RedirectStandardError $erro
  $texto = [IO.File]::ReadAllText($saida) + [IO.File]::ReadAllText($erro)
  [void]$tudoQueSaiu.AppendLine($texto)
  [pscustomobject]@{ Codigo = $p.ExitCode; Saida = $texto }
}
# As opções de sempre: o servidor de mentira, as pastas de teste e sem janelinha.
function Padrao([string]$servidorEmUso = "http://127.0.0.1:$porta") {
  @("-Servidor $servidorEmUso", '-Chave chave-de-teste', "-PastaConfig `"$cfg`"", "-PastaCopias `"$copias`"", "-NomeDaTarefa $tarefa", '-SemJanela')
}

# ---------- Preparar o chão de cada conferência ----------
function Limpar-Copias { if (Test-Path $copias) { Remove-Item -Recurse -Force $copias } }
# O molde do nome escrito de novo aqui, de propósito (e não copiado do script): o teste confere o script, não repete o erro dele.
$molde = '^copia-[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])_([01][0-9]|2[0-3])-[0-5][0-9]-[0-5][0-9]\.json\z'
function Copias-Que-Existem { if (Test-Path $copias) { @(Get-ChildItem $copias -File | Where-Object { $_.Name -cmatch $molde } | Sort-Object Name) } else { @() } }
function Gravar-Login([string]$senha) {  # o mesmo jeito do -Configurar: senha criptografada pelo Windows (DPAPI)
  New-Item -ItemType Directory -Force $cfg | Out-Null
  $login = @{ email = 'mae@exemplo.invalid'; senha_protegida = (ConvertTo-SecureString $senha -AsPlainText -Force | ConvertFrom-SecureString) } | ConvertTo-Json
  [IO.File]::WriteAllText((Join-Path $cfg 'login.json'), $login, $utf8)
}
function Semear([string]$nome, [string]$texto = '{}') {
  New-Item -ItemType Directory -Force $copias | Out-Null
  [IO.File]::WriteAllText((Join-Path $copias $nome), $texto, $utf8)
}
function Dia([int]$diasAtras) { (Get-Date).AddDays(-$diasAtras).ToString('yyyy-MM-dd', $inv) }
function Nome-Do-Dia([int]$diasAtras, [string]$hora = '10-00-00') { "copia-$(Dia $diasAtras)_$hora.json" }

Write-Host 'Atenção: durante o teste vão aparecer janelinhas de aviso na tela por alguns segundos. É de propósito (é o que o teste confere): deixe sumirem sozinhas.'
try {
  $porta = Porta-Livre
  $portaMorta = Porta-Livre  # ninguém escuta nesta: faz de conta que o servidor está fora do ar / sem internet
  $servidor = Start-Process node -ArgumentList "`"$PSScriptRoot\servidor-de-mentira.mjs`" $porta" -PassThru -WindowStyle Hidden
  for ($i = 0; $i -lt 50; $i++) { try { [void](Stub '/__chamadas'); break } catch { Start-Sleep -Milliseconds 100 } }
  $hoje = Dia 0

  Write-Host 'O arquivo do script'
  $bytes = [IO.File]::ReadAllBytes($Alvo)
  Conferir ($bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) 'está salvo como UTF-8 com BOM (o PowerShell 5.1 lê os acentos direito)'
  $ast = [Management.Automation.Language.Parser]::ParseFile($Alvo, [ref]$null, [ref]$null)
  $padraoDaPasta = ($ast.ParamBlock.Parameters | Where-Object { $_.Name.VariablePath.UserPath -eq 'PastaCopias' }).DefaultValue.Extent.Text
  Conferir ($padraoDaPasta -notmatch '[^\x00-\x7F]') 'o caminho padrão da pasta das cópias não depende de acento no arquivo'
  $r = Rodar (@('-Servidor http://exemplo.invalid') + (Padrao | Select-Object -Skip 1))
  Conferir ($r.Codigo -ne 0 -and $r.Saida -match 'permitido') 'recusa um servidor que não é https (a senha dela nunca vai em texto aberto)'

  Write-Host 'Sem configuração'
  $r = Rodar (Padrao)
  Conferir ($r.Codigo -ne 0 -and $r.Saida -match 'configurado') 'sem -Configurar antes: falha com a frase certa'
  Conferir (-not (Test-Path $copias)) '...e não cria pasta nenhuma de cópias'

  Write-Host 'A primeira cópia, tudo certo'
  Gravar-Login 'senha-certa'
  Cenario 'ok'
  Zerar
  $r = Rodar (Padrao)
  $feitas = Copias-Que-Existem
  Conferir ($r.Codigo -eq 0) 'sai com código 0'
  Conferir ($feitas.Count -eq 1 -and $feitas[0].Name -cmatch "^copia-$hoje`_[0-9]{2}-[0-9]{2}-[0-9]{2}\.json$") 'cria 1 arquivo com o nome do molde, com a data de hoje'
  Conferir (@(Get-ChildItem $copias -Filter '*.tmp').Count -eq 0) 'não deixa arquivo provisório (.tmp) para trás'
  if ($feitas.Count -eq 1) {
    $texto = [IO.File]::ReadAllText($feitas[0].FullName, [Text.Encoding]::UTF8)
    $doBanco = (Stub '/__dados' | ConvertFrom-Json).dados
    Conferir ($texto[0] -eq '{') 'o arquivo é UTF-8 sem BOM (como o do programa)'
    Conferir ($texto.Contains($doBanco)) 'o texto do banco está no arquivo letra por letra (nada reescrito)'
    Conferir ($texto.Contains('"valor_total": 190.50') -and $texto.Contains('"valor": 100.00')) '...inclusive os centavos com zero no fim (190.50, 100.00)'
    Conferir ($texto.Contains([string][char]0xE1) -and -not $texto.Contains([string][char]0xFFFD)) '...e os acentos, sem letra quebrada'
    $leitor = New-Object System.Web.Script.Serialization.JavaScriptSerializer
    $doc = $leitor.DeserializeObject($texto)
    Conferir ($doc['formato'] -eq 'atelie-ternura-kids/copia-de-seguranca' -and $doc['versao_do_formato'] -eq 1) 'formato e versão do formato iguais aos do programa'
    $t = $doc['totais']
    Conferir ($t['maes'] -eq 1 -and $t['criancas'] -eq 0 -and $t['pedidos'] -eq 1 -and $t['materiais_pedido'] -eq 0 -and $t['pagamentos'] -eq 2 -and $t['despesas'] -eq 1) 'os totais batem com o que o banco mandou'
    $quando = [DateTime]::Parse($doc['gerado_em'], $inv, [Globalization.DateTimeStyles]::RoundtripKind)
    Conferir ($doc['gerado_em'] -cmatch '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z$' -and [Math]::Abs(([DateTime]::UtcNow - $quando).TotalSeconds) -lt 300) '"gerado_em" no mesmo formato do programa (horário de Greenwich) e de agora'
  }
  $c = Chamadas
  Conferir ($c.Count -eq 3 -and $c[0].caminho -like '*grant_type=password' -and $c[1].caminho -eq '/rest/v1/rpc/exportar_dados') 'fala com o banco só o necessário: entra e pede a cópia'
  Conferir ($c.Count -eq 3 -and $c[2].metodo -eq 'POST' -and $c[2].caminho -eq '/auth/v1/logout?scope=local' -and $c[2].autorizacao -eq 'Bearer token-de-teste-123') 'SAI da conta no fim, só deste login (logout scope=local)'
  Conferir (@($c | Where-Object { -not $_.chave_certa }).Count -eq 0) 'manda a chave pública do banco em toda chamada'

  Write-Host 'De novo no mesmo dia'
  Zerar
  $r = Rodar (Padrao)
  Conferir ($r.Codigo -eq 0 -and (Copias-Que-Existem).Count -eq 1) 'não faz uma segunda cópia'
  Conferir ((Chamadas).Count -eq 0) '...e nem chega a falar com o banco'

  Write-Host 'Poda: só os 7 dias mais recentes, e só arquivos do molde'
  Limpar-Copias
  foreach ($dias in 1..9) { Semear (Nome-Do-Dia $dias) }
  Semear (Nome-Do-Dia 1 '08-00-00')  # dois no mesmo dia: os dois ficam ou os dois saem
  $naoSaoCopias = [ordered]@{
    'anotacoes.txt'                      = 'minhas anotações'
    'copia-velha.json'                   = 'x'
    "$(Nome-Do-Dia 9).tmp"               = 'x'
    'copia-2026-13-01_00-00-00.json'     = 'x'  # mês 13
    "COPIA-$(Dia 8)_09-00-00.json"       = 'x'  # maiúsculas (de um dia que a poda apagaria, se fosse cópia)
  }
  foreach ($nome in $naoSaoCopias.Keys) { Semear $nome $naoSaoCopias[$nome] }
  Zerar
  $r = Rodar (Padrao)
  $dias = @(Copias-Que-Existem | ForEach-Object { $_.Name.Substring(6, 10) } | Sort-Object -Unique)
  Conferir ($r.Codigo -eq 0 -and $dias.Count -eq 7) 'depois da cópia nova ficam 7 dias com cópia'
  $esperados = @(0..6 | ForEach-Object { Dia $_ } | Sort-Object)
  Conferir (($dias -join ',') -eq ($esperados -join ',')) '...os 7 mais recentes (hoje e os 6 anteriores)'
  Conferir ((Test-Path (Join-Path $copias (Nome-Do-Dia 7))) -eq $false -and (Test-Path (Join-Path $copias (Nome-Do-Dia 9))) -eq $false) '...e os mais velhos saíram'
  Conferir ((Test-Path (Join-Path $copias (Nome-Do-Dia 1 '08-00-00'))) -and (Test-Path (Join-Path $copias (Nome-Do-Dia 1)))) '...mantendo as duas cópias de um mesmo dia'
  $intactos = $true
  foreach ($nome in $naoSaoCopias.Keys) { $arq = Join-Path $copias $nome; if (-not (Test-Path $arq) -or [IO.File]::ReadAllText($arq) -ne $naoSaoCopias[$nome]) { $intactos = $false } }
  Conferir $intactos 'arquivos que não são cópias (fora do molde) ficam intactos'

  Write-Host 'Senha errada'
  Limpar-Copias
  Gravar-Login 'senha-errada'
  Zerar
  $r = Rodar (Padrao)
  $c = Chamadas
  Conferir ($r.Codigo -ne 0) 'sai com código diferente de 0'
  Conferir ((Copias-Que-Existem).Count -eq 0 -and @(Get-ChildItem $copias -ErrorAction SilentlyContinue).Count -eq 0) 'não grava arquivo nenhum'
  Conferir ($c.Count -eq 1 -and $c[0].caminho -like '*grant_type=password') 'tenta entrar uma vez só, sem insistir'
  Conferir ($r.Saida -match 'e-mail ou a senha') 'diz o motivo (a senha pode ter mudado)'

  Write-Host 'O banco responde torto DEPOIS do login (erro 500, JSON sem a forma certa, texto que não é JSON)'
  Gravar-Login 'senha-certa'
  foreach ($defeito in 'erro500', 'formato', 'lixo') {
    Limpar-Copias
    Semear (Nome-Do-Dia 1)  # uma cópia de ontem, que precisa continuar lá
    Cenario $defeito
    Zerar
    $r = Rodar (Padrao)
    $c = Chamadas
    Conferir ($r.Codigo -ne 0) "[$defeito] sai com código diferente de 0"
    Conferir ((Copias-Que-Existem).Count -eq 1 -and @(Get-ChildItem $copias -Filter '*.tmp').Count -eq 0) "[$defeito] não cria cópia nem provisório; a de ontem continua"
    Conferir ($c.Count -ge 2 -and $c[$c.Count - 1].caminho -eq '/auth/v1/logout?scope=local') "[$defeito] mesmo com erro, SAI da conta no fim"
  }
  Cenario 'ok'

  Write-Host 'Banco fora do ar / sem internet'
  Limpar-Copias
  $relogio = [Diagnostics.Stopwatch]::StartNew()
  $r = Rodar (Padrao "http://127.0.0.1:$portaMorta")
  Conferir ($r.Codigo -ne 0 -and $r.Saida -match 'sem conex' -and (Copias-Que-Existem).Count -eq 0) 'falha com a frase certa e sem gravar nada'
  Conferir ($relogio.Elapsed.TotalSeconds -lt 40) '...e sem ficar pendurado'

  Write-Host 'O aviso de 3 dias sem cópia (a falha silenciosa que este teste existe para evitar)'
  foreach ($caso in @(@{ Dias = 2; Avisa = $false }, @{ Dias = 3; Avisa = $true })) {
    Limpar-Copias
    Semear (Nome-Do-Dia $caso.Dias)
    $r = Rodar (Padrao "http://127.0.0.1:$portaMorta")
    Conferir (($r.Saida -match 'AVISO:') -eq $caso.Avisa) "última cópia de $($caso.Dias) dias atrás: $(if ($caso.Avisa) { 'avisa' } else { 'ainda não avisa' })"
  }
  Limpar-Copias
  $r = Rodar (Padrao "http://127.0.0.1:$portaMorta")
  Conferir ($r.Saida -match 'AVISO:') 'nenhuma cópia e banco fora do ar: avisa'
  Semear (Nome-Do-Dia 5)
  $linha = '-NoProfile -ExecutionPolicy Bypass -File "{0}" -Servidor http://127.0.0.1:{1} -Chave chave-de-teste -PastaConfig "{2}" -PastaCopias "{3}" -SegundosDoAviso 8' -f $Alvo, $portaMorta, $cfg, $copias
  $janela = Start-Process powershell.exe -ArgumentList $linha -PassThru -WindowStyle Hidden  # sem -SemJanela: a janelinha de verdade
  $titulo = ''
  for ($i = 0; $i -lt 100 -and -not $titulo -and -not $janela.HasExited; $i++) { Start-Sleep -Milliseconds 100; $janela.Refresh(); $titulo = $janela.MainWindowTitle }
  Conferir ($titulo -like '*Ternura Kids*') 'a janelinha de aviso aparece de verdade na tela'
  if (-not $janela.HasExited) { $janela.Kill() }  # fecha só o processo que eu mesmo abri

  Write-Host '-Configurar (com as respostas digitadas por mim, de mentira) e a tarefa agendada'
  $modelo = @'
function Read-Host { param([string]$Prompt, [switch]$AsSecureString)
  if ($AsSecureString) { ConvertTo-SecureString $env:TESTE_SENHA -AsPlainText -Force } else { $env:TESTE_EMAIL } }
& '@ALVO@' -Configurar -Servidor 'http://127.0.0.1:@PORTA@' -Chave chave-de-teste -PastaConfig '@CFG@' -PastaCopias '@COPIAS@' -NomeDaTarefa '@TAREFA@' -SemJanela
exit $LASTEXITCODE
'@
  $envolto = Join-Path $raiz 'configurar.ps1'
  [IO.File]::WriteAllText($envolto, $modelo.Replace('@ALVO@', $Alvo).Replace('@PORTA@', "$porta").Replace('@CFG@', $cfg).Replace('@COPIAS@', $copias).Replace('@TAREFA@', $tarefa), $utf8)
  $env:TESTE_EMAIL = 'mae@exemplo.invalid'

  Remove-Item -Recurse -Force $cfg -ErrorAction SilentlyContinue
  Limpar-Copias
  $env:TESTE_SENHA = 'senha-errada'
  $r = Rodar @() $envolto
  Conferir ($r.Codigo -ne 0) 'com senha errada: termina com erro'
  Conferir (-not (Test-Path (Join-Path $cfg 'login.json')) -and -not (Get-ScheduledTask -TaskName $tarefa -ErrorAction SilentlyContinue)) '...e NÃO guarda login nem agenda nada'

  $env:TESTE_SENHA = 'senha-certa'
  $r = Rodar @() $envolto
  Conferir ($r.Codigo -eq 0) 'com a senha certa: termina bem'
  Conferir ((Copias-Que-Existem).Count -eq 1) '...e já faz a primeira cópia'
  $arquivoDoLogin = Join-Path $cfg 'login.json'
  $loginGuardado = if (Test-Path $arquivoDoLogin) { [IO.File]::ReadAllText($arquivoDoLogin) } else { '' }
  $protegida = ($loginGuardado | ConvertFrom-Json).senha_protegida
  Conferir ($protegida -match '^[0-9a-f]{100,}$' -and $loginGuardado -notmatch 'senha-certa') 'a senha fica guardada só criptografada (nunca em texto)'
  Conferir ((Get-FileHash $Alvo).Hash -eq (Get-FileHash (Join-Path $cfg 'copia-diaria.ps1')).Hash) 'guarda uma cópia do script na pasta de configuração, para a tarefa não depender da pasta do projeto'
  $t = Get-ScheduledTask -TaskName $tarefa -ErrorAction SilentlyContinue
  Conferir ($null -ne $t) 'a tarefa agendada foi criada (sem precisar ser administrador? veja a observação no README)'
  if ($t) {
    Conferir ($t.Triggers.Count -eq 2) '...com 2 gatilhos: ao entrar no Windows e todo dia'
    Conferir ($t.Actions[0].Execute -eq 'conhost.exe' -and $t.Actions[0].Arguments.StartsWith('--headless powershell.exe ') -and $t.Actions[0].Arguments.Contains((Join-Path $cfg 'copia-diaria.ps1'))) '...que roda a cópia guardada do script, por conhost --headless (sem janela)'
    $xml = Export-ScheduledTask -TaskName $tarefa
    Conferir ($xml -notmatch 'senha' -and $xml -notmatch 'mae@exemplo') '...sem senha nem e-mail nas opções da tarefa'
    Conferir ($t.Settings.StartWhenAvailable -and $t.Settings.RunOnlyIfNetworkAvailable) '...que roda assim que der se o computador estava desligado, e só com internet'
    Conferir ($t.Principal.LogonType -eq 'Interactive' -and $t.Principal.RunLevel -eq 'Limited') '...como o próprio usuário, sem poderes de administrador'

    # Rodar PELO AGENDADOR, não direto. Com o Windows Terminal como terminal padrão (Windows 11), um powershell.exe comum aberto
    # pela tarefa abre uma janela "Terminal" na tela mesmo com -WindowStyle Hidden (medido no build 26200): a cópia apareceria
    # na cara do usuário toda vez que ele ligasse o computador. A tarefa-gêmea usa a AÇÃO que o -Configurar registrou de verdade,
    # mais opções só de teste (banco fora do ar, pastas de teste, aviso que some sozinho em 8 s). O agendador é que a dispara.
    $gemea = "$tarefa-gemea"
    Limpar-Copias
    Semear (Nome-Do-Dia 5)  # a última cópia tem 5 dias: o aviso de "3 dias sem cópia" precisa aparecer
    $opcoesDeTeste = "-Servidor http://127.0.0.1:$portaMorta -Chave chave-de-teste -PastaConfig `"$cfg`" -PastaCopias `"$copias`" -SegundosDoAviso 8"
    $acaoDaGemea = New-ScheduledTaskAction -Execute $t.Actions[0].Execute -Argument ($t.Actions[0].Arguments + ' ' + $opcoesDeTeste)
    $quemDaGemea = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited
    $ajustesDaGemea = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries  # para o teste rodar também com o notebook na bateria
    Register-ScheduledTask -TaskName $gemea -Action $acaoDaGemea -Principal $quemDaGemea -Settings $ajustesDaGemea | Out-Null
    $antes = @([Janelas]::Visiveis() | ForEach-Object { $_.Split('|')[0] })
    Start-ScheduledTask -TaskName $gemea
    $vistas = @{}
    for ($i = 0; $i -lt 200; $i++) {  # até uns 20 s, olhando a cada 0,1 s
      foreach ($j in [Janelas]::Visiveis()) { $p = $j.Split('|'); if ($antes -notcontains $p[0]) { $vistas[$p[0]] = $p[2] + '|' + $p[3] } }
      if ($i -gt 30 -and (Get-ScheduledTask -TaskName $gemea).State -ne 'Running') { break }
      Start-Sleep -Milliseconds 100
    }
    if ((Get-ScheduledTask -TaskName $gemea).State -eq 'Running') { Stop-ScheduledTask -TaskName $gemea }  # a tarefa que EU criei
    Conferir (@($vistas.Values | Where-Object { $_ -like '*Ternura Kids*' }).Count -gt 0) 'rodando pelo agendador: a janelinha de aviso aparece'
    Conferir (@($vistas.Values | Where-Object { $_ -match '^(CASCADIA_HOSTING_WINDOW_CLASS|ConsoleWindowClass|PseudoConsoleWindow)\|' }).Count -eq 0) '...e nenhuma janela de terminal aparece (o PowerShell roda escondido de verdade)'
  }
  # O dia seguinte: a tarefa roda a cópia guardada, sem opções. Aqui o login criptografado é aberto e usado de verdade.
  Limpar-Copias
  Zerar
  $r = Rodar (Padrao) (Join-Path $cfg 'copia-diaria.ps1')
  Conferir ($r.Codigo -eq 0 -and (Copias-Que-Existem).Count -eq 1 -and (Chamadas).Count -eq 3) 'a cópia guardada do script entra com a senha criptografada e faz a cópia do dia'

  Write-Host 'Segredos'
  $logs = if (Test-Path $cfg) { (Get-ChildItem $cfg -Filter '*.log' | ForEach-Object { [IO.File]::ReadAllText($_.FullName) }) -join "`n" } else { '' }
  $tudo = $tudoQueSaiu.ToString() + $logs
  Conferir ($tudo -notmatch 'senha-certa' -and $tudo -notmatch 'senha-errada') 'a senha nunca aparece na tela nem no log'
  Conferir ($tudo -notmatch 'token-de-teste') 'a chave de acesso do banco também não'
}
finally {
  foreach ($nome in $tarefa, "$tarefa-gemea") {
    if (Get-ScheduledTask -TaskName $nome -ErrorAction SilentlyContinue) { Unregister-ScheduledTask -TaskName $nome -Confirm:$false }
  }
  if ($servidor -and -not $servidor.HasExited) { $servidor.Kill() }  # o servidor de mentira que EU abri
  Remove-Item Env:\TESTE_EMAIL, Env:\TESTE_SENHA -ErrorAction SilentlyContinue
  Remove-Item -Recurse -Force $raiz -ErrorAction SilentlyContinue
}
Conferir (-not (Get-ScheduledTask -TaskName $tarefa -ErrorAction SilentlyContinue) -and -not (Get-ScheduledTask -TaskName "$tarefa-gemea" -ErrorAction SilentlyContinue)) 'as tarefas de teste foram apagadas no fim'

Write-Host ''
if ($falhas.Count -eq 0) { Write-Host "TUDO CERTO ($total conferências)" -ForegroundColor Green; exit 0 }
Write-Host "FALHOU: $($falhas.Count) de $total conferências" -ForegroundColor Red
$falhas | ForEach-Object { Write-Host "  - $_" }
exit 1
