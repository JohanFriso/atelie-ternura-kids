# =====================================================================================================================
# Cópia diária do Ateliê Ternura Kids para o computador do Johan  (Etapa 10b)
#
# O programa já guarda cópias de segurança no computador da dona do ateliê (Etapa 10). Este script faz, todo dia cedo, a
# MESMA cópia aqui no computador do Johan, para ela não perder nada se o computador dela quebrar ou for roubado.
#
# O que ele faz: entra no banco com a conta dela (e-mail e senha que o Johan digita UMA vez, em -Configurar), chama a mesma
# função do banco que o programa usa (exportar_dados), grava o mesmo arquivo na mesma pasta com o mesmo nome
# (copia-AAAA-MM-DD_HH-MM-SS.json), apaga as cópias velhas (guarda os 7 dias mais recentes) e SAI da conta.
# Se passarem 3 dias sem nenhuma cópia, aparece uma janelinha de aviso: cópia que falha em silêncio é cópia que não existe.
#
#   Uma vez só:   powershell -ExecutionPolicy Bypass -File .\ferramentas\copia-diaria.ps1 -Configurar
#   Todo dia:     a tarefa agendada roda este mesmo arquivo, sem opções (dá para rodar na mão também)
#   Ver o log:    notepad "$env:LOCALAPPDATA\AtelieTernuraKids\copia-diaria.log"
#
# Este arquivo precisa ficar salvo como "UTF-8 com BOM": é o que faz o Windows PowerShell 5.1 ler os acentos direito.
# (O teste ferramentas/testar-copia-diaria.ps1 confere isso.)
# =====================================================================================================================
param(
  # Uma vez só: pergunta o e-mail e a senha da conta dela, faz a primeira cópia e agenda a tarefa diária.
  [switch]$Configurar,

  # ---- Daqui para baixo, só os testes (testar-copia-diaria.ps1) trocam os valores. ----
  # O endereço e a chave pública do banco são os mesmos de src/js/banco.js. Não são segredo: quem protege os dados é o
  # login dela e as regras do banco (RLS).
  [string]$Servidor = 'https://hwfjggjlzdkfdhdujhxt.supabase.co',
  [string]$Chave = 'sb_publishable_CHeASb5fRLGaHTHF78MhEg_g9APPN8i',
  # Onde ficam o login guardado, o log e a cópia deste script que a tarefa roda. Nada disso é dado de cliente.
  [string]$PastaConfig = (Join-Path $env:LOCALAPPDATA 'AtelieTernuraKids'),
  # A MESMA pasta do programa (src-tauri/src/lib.rs): Documentos\Ateliê Ternura Kids\Cópias de segurança. Os acentos vão
  # por código de caractere ([char]) para o caminho não depender de como este arquivo foi salvo.
  [string]$PastaCopias = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) ('Ateli' + [char]0xEA + ' Ternura Kids\C' + [char]0xF3 + 'pias de seguran' + [char]0xE7 + 'a')),
  [string]$NomeDaTarefa = 'AtelieTernuraKids-CopiaDiaria',
  [switch]$SemJanela,         # não mostra a janelinha de aviso (o aviso continua no log)
  [int]$SegundosDoAviso = 0   # 0 = a janelinha fica até alguém clicar OK
)

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
# A senha dela só pode ir por https. A única exceção é o servidor de mentira dos testes, neste mesmo computador.
if ($Servidor -notmatch '^(https://|http://127\.0\.0\.1[:/])') { throw 'Servidor não permitido: só https:// (ou http://127.0.0.1 nos testes).' }

Add-Type -AssemblyName System.Web.Extensions
$json = New-Object System.Web.Script.Serialization.JavaScriptSerializer  # só LÊ o JSON do banco (conferir e contar); nunca o reescreve
$json.MaxJsonLength = [int]::MaxValue
$inv = [Globalization.CultureInfo]::InvariantCulture
$arquivoDoLog = Join-Path $PastaConfig 'copia-diaria.log'  # ponytail: o log só cresce (uns 100 bytes por dia); apague o arquivo se um dia incomodar
$arquivoDoLogin = Join-Path $PastaConfig 'login.json'
$LISTAS = 'maes', 'criancas', 'pedidos', 'materiais_pedido', 'pagamentos', 'despesas'  # as mesmas de LISTAS em src/js/copia.js
$DIAS_GUARDADOS = 7                                                         # o mesmo de DIAS_GUARDADOS em src-tauri/src/copias.rs
$DIAS_ATE_AVISAR = 3


# =====================================================================================================================
# AJUDANTES
# =====================================================================================================================

# Escreve na tela e no log. NUNCA recebe senha nem chave de acesso: quem chama só passa frases.
function Registrar([string]$texto) {
  $linha = '{0}  {1}' -f (Get-Date).ToString('yyyy-MM-dd HH:mm:ss', $inv), $texto
  Write-Host $linha
  try {
    New-Item -ItemType Directory -Force -Path $PastaConfig | Out-Null
    Add-Content -LiteralPath $arquivoDoLog -Value $linha -Encoding UTF8
  } catch { }  # o log nunca derruba a cópia
}

# Uma chamada ao banco (sempre POST). Devolve o texto da resposta, lido como UTF-8.
# Em erro de HTTP o erro é só "HTTP 400" (sem o corpo da resposta); sem rede, "sem conexão". Assim nada sensível vai parar no log.
function Chamar([string]$caminho, [string]$corpo, [string]$token) {
  $cliente = New-Object System.Net.WebClient
  try {
    $cliente.Headers['apikey'] = $Chave
    $cliente.Headers['Content-Type'] = 'application/json'
    if ($token) { $cliente.Headers['Authorization'] = "Bearer $token" }
    return [Text.Encoding]::UTF8.GetString($cliente.UploadData("$Servidor$caminho", 'POST', [Text.Encoding]::UTF8.GetBytes($corpo)))
  } catch [System.Net.WebException] {
    if ($_.Exception.Response) { throw "HTTP $([int]$_.Exception.Response.StatusCode)" }
    throw "sem conexão com o servidor ($($_.Exception.Status))"
  } finally { $cliente.Dispose() }
}

# Entra na conta com e-mail e senha e devolve a chave de acesso (token) desta entrada.
function Entrar([string]$email, [securestring]$senha) {
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($senha)
  try {
    # ConvertTo-Json cuida das aspas e barras que a senha tiver; o texto da senha só existe aqui dentro, por um instante.
    $corpo = @{ email = $email; password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) } | ConvertTo-Json -Compress
  } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
  try { $resposta = Chamar '/auth/v1/token?grant_type=password' $corpo $null }
  catch {
    if ($_.Exception.Message -eq 'HTTP 400') { throw 'o banco não aceitou o e-mail ou a senha (a senha da conta dela mudou?)' }
    throw
  }
  $token = $json.DeserializeObject($resposta)['access_token']
  if (-not $token) { throw 'o banco não devolveu a chave de acesso' }
  return $token
}

# Sai da conta SÓ neste login (scope=local). Sem isto, cada cópia deixaria uma entrada aberta para sempre no banco.
function Sair([string]$token) {
  try { Chamar '/auth/v1/logout?scope=local' '' $token | Out-Null }
  catch { Registrar "Não consegui encerrar a sessão no banco ($($_.Exception.Message))." }
}

# A data (AAAA-MM-DD) de um nome de cópia, ou nada se o nome não é de cópia. O MESMO molde do src-tauri/src/copias.rs
# (nome_valido): só vale copia-AAAA-MM-DD_HH-MM-SS.json, minúsculo, com mês, dia, hora, minuto e segundo possíveis.
# Qualquer outro arquivo da pasta nunca é lido, trocado nem apagado.
function Data-Da-Copia([string]$nome) {
  if ($nome -cmatch '^copia-([0-9]{4})-([0-9]{2})-([0-9]{2})_([0-9]{2})-([0-9]{2})-([0-9]{2})\.json\z') {
    $p = $Matches  # [0-9] e \z (e não \d e $): só algarismos comuns, e nada depois do ".json"
    if ([int]$p[2] -ge 1 -and [int]$p[2] -le 12 -and [int]$p[3] -ge 1 -and [int]$p[3] -le 31 -and
        [int]$p[4] -le 23 -and [int]$p[5] -le 59 -and [int]$p[6] -le 59) { return "$($p[1])-$($p[2])-$($p[3])" }
  }
}

# Uma data por arquivo de cópia da pasta (a pasta pode nem existir ainda).
function Datas-Das-Copias {
  if (Test-Path -LiteralPath $PastaCopias) {
    @(Get-ChildItem -LiteralPath $PastaCopias -File | ForEach-Object { Data-Da-Copia $_.Name } | Where-Object { $_ })
  } else { @() }
}

# Apaga as cópias dos dias mais velhos: ficam os 7 dias mais recentes QUE TÊM cópia (como o quais_apagar do copias.rs).
function Podar {
  $nossas = @(Get-ChildItem -LiteralPath $PastaCopias -File | Where-Object { Data-Da-Copia $_.Name })
  $ficam = @($nossas | ForEach-Object { Data-Da-Copia $_.Name } | Sort-Object -Unique -Descending | Select-Object -First $DIAS_GUARDADOS)
  foreach ($arquivo in $nossas) {
    if ($ficam -notcontains (Data-Da-Copia $arquivo.Name)) {
      # Melhor esforço, como no programa: um arquivo que o OneDrive estiver segurando fica para a próxima vez.
      try { Remove-Item -LiteralPath $arquivo.FullName -ErrorAction Stop }
      catch { Registrar "Cópia velha não apagada ($($arquivo.Name)): $($_.Exception.Message)" }
    }
  }
}


# =====================================================================================================================
# A CÓPIA
# =====================================================================================================================

# Faz uma cópia, a menos que já exista uma de hoje (e $forcar seja falso). Se algo der errado, LANÇA um erro com a frase do
# motivo; nesse caso nenhum arquivo de cópia é criado nem trocado, e as cópias antigas ficam como estão.
function Fazer-Copia([string]$email, [securestring]$senha, [bool]$forcar) {
  $hoje = (Get-Date).ToString('yyyy-MM-dd', $inv)
  if (-not $forcar -and (@(Datas-Das-Copias) -contains $hoje)) {
    Registrar 'Já existe cópia de hoje: nada a fazer.'
    return
  }

  $token = $null
  try {
    $token = Entrar $email $senha
    $bruto = Chamar '/rest/v1/rpc/exportar_dados' '{}' $token

    # Confere a forma antes de gravar (como o montarCopia do src/js/copia.js): um arquivo de "cópia" vazio ou torto seria
    # pior do que nenhum, porque pareceria bom.
    $dados = $json.DeserializeObject($bruto)  # lança se não for JSON
    $forma = 'o banco devolveu a cópia num formato inesperado'
    if ($dados -isnot [Collections.Generic.Dictionary[string, object]] -or -not $dados.ContainsKey('atelie')) { throw $forma }
    foreach ($lista in $LISTAS) { if ($dados[$lista] -isnot [Collections.IList]) { throw $forma } }

    # O arquivo é montado como TEXTO, com o texto do banco no meio, letra por letra. O PowerShell 5.1 estragaria
    # números como 190.50 e datas se lesse e reescrevesse o JSON.
    $totais = ($LISTAS | ForEach-Object { '    "{0}": {1}' -f $_, $dados[$_].Count }) -join ",`n"
    $texto = @(
      '{',
      '  "formato": "atelie-ternura-kids/copia-de-seguranca",',
      '  "versao_do_formato": 1,',
      ('  "gerado_em": "{0}",' -f [DateTime]::UtcNow.ToString("yyyy-MM-dd'T'HH:mm:ss.fff'Z'", $inv)),
      '  "totais": {', $totais, '  },',
      ('  "dados": ' + $bruto),
      '}'
    ) -join "`n"

    $nome = 'copia-' + (Get-Date).ToString('yyyy-MM-dd_HH-mm-ss', $inv) + '.json'
    New-Item -ItemType Directory -Force -Path $PastaCopias | Out-Null
    $destino = Join-Path $PastaCopias $nome
    if (Test-Path -LiteralPath $destino) { Registrar "Já existe ${nome}: fica como está."; return }  # nunca troca uma cópia que já existe

    # Primeiro num arquivo provisório, que só vira cópia no fim, inteiro, conferido e gravado no disco (como o copias.rs).
    $provisorio = "$destino.tmp"
    try {
      $bytes = (New-Object Text.UTF8Encoding($false)).GetBytes($texto)  # UTF-8 sem BOM, como o do programa
      $arquivo = [IO.File]::Open($provisorio, 'Create', 'Write')
      try { $arquivo.Write($bytes, 0, $bytes.Length); $arquivo.Flush($true) } finally { $arquivo.Dispose() }
      $lido = $json.DeserializeObject([IO.File]::ReadAllText($provisorio, [Text.Encoding]::UTF8))
      foreach ($lista in $LISTAS) {
        if ($lido['totais'][$lista] -ne $lido['dados'][$lista].Count -or $lido['totais'][$lista] -ne $dados[$lista].Count) { throw 'o arquivo gravado não confere com o que o banco mandou' }
      }
      [IO.File]::Move($provisorio, $destino)
    } catch {
      Remove-Item -LiteralPath $provisorio -Force -ErrorAction SilentlyContinue  # não deixa o provisório para trás
      throw
    }
    Registrar ("Cópia feita: $nome (" + (($LISTAS | ForEach-Object { "$_=$($dados[$_].Count)" }) -join ', ') + ').')
    Podar
  } finally {
    if ($token) { Sair $token }  # também quando algo deu errado no meio
  }
}

# Se não há nenhuma cópia dos últimos 3 dias (hoje conta), avisa. É a única coisa que faz barulho de propósito.
function Avisar-Se-Parou {
  $hoje = (Get-Date).ToString('yyyy-MM-dd', $inv)
  $limite = (Get-Date).AddDays(1 - $DIAS_ATE_AVISAR).ToString('yyyy-MM-dd', $inv)  # 3 dias = de anteontem até hoje
  if (@(Datas-Das-Copias | Where-Object { $_ -ge $limite -and $_ -le $hoje }).Count -gt 0) { return }
  $aviso = "Faz $DIAS_ATE_AVISAR dias ou mais que não sai cópia de segurança do Ateliê Ternura Kids neste computador."
  Registrar "AVISO: $aviso"
  if (-not $SemJanela) {
    # 48 = ícone de exclamação. A tarefa agendada tem limite de 1 hora, então a janela não fica para sempre.
    (New-Object -ComObject WScript.Shell).Popup("$aviso`n`nO motivo está no arquivo:`n$arquivoDoLog", $SegundosDoAviso, 'Ateliê Ternura Kids — cópia diária', 48) | Out-Null
  }
}

# A tarefa do Windows: roda ao entrar no Windows E todo dia às 07:00 (se o computador estava desligado às 07:00, roda assim
# que der). Rodar duas vezes no mesmo dia não faz mal: a segunda vê que já existe cópia de hoje e não faz nada.
# ponytail: sem nova tentativa se a internet falhar; os dois horários e o dia seguinte já funcionam como tentativas.
function Agendar([string]$script) {
  $eu = "$env:USERDOMAIN\$env:USERNAME"
  # conhost.exe --headless: com o Windows Terminal como terminal padrão (Windows 11), um powershell.exe aberto pelo agendador
  # mostra uma janela "Terminal" na tela a cada rodada, mesmo com -WindowStyle Hidden (medido no build 26200). Com --headless
  # nenhuma janela aparece. Não está na documentação oficial do Windows; se um dia parar de funcionar, a tarefa falha e o
  # aviso de "3 dias sem cópia" avisa. O teste (testar-copia-diaria.ps1) roda a tarefa de verdade e confere que não abre janela.
  $acao = New-ScheduledTaskAction -Execute 'conhost.exe' -Argument "--headless powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$script`""
  $gatilhos = @((New-ScheduledTaskTrigger -AtLogOn -User $eu), (New-ScheduledTaskTrigger -Daily -At '07:00'))
  $ajustes = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Hours 1)
  $quem = New-ScheduledTaskPrincipal -UserId $eu -LogonType Interactive -RunLevel Limited  # como o próprio usuário, sem poderes de administrador
  Register-ScheduledTask -TaskName $NomeDaTarefa -Action $acao -Trigger $gatilhos -Settings $ajustes -Principal $quem -Force `
    -Description 'Cópia diária de segurança do Ateliê Ternura Kids (veja README.md, Etapa 10b).' | Out-Null
}


# =====================================================================================================================
# O QUE FAZER
# =====================================================================================================================

if ($Configurar) {
  try {
    Write-Host ''
    Write-Host 'Cópia diária do Ateliê Ternura Kids: configuração (uma vez só)'
    Write-Host 'Digite o e-mail e a senha da conta da sua mãe no programa. A senha fica guardada só neste computador,'
    Write-Host 'criptografada: só o seu usuário do Windows consegue abrir. Ela não aparece na tela nem no log.'
    $email = (Read-Host 'E-mail da conta').Trim()
    $senha = Read-Host 'Senha (não aparece enquanto você digita)' -AsSecureString

    # Primeiro testa de verdade (login + cópia); só guarda e agenda se der certo. O $true ignora "já existe cópia de hoje".
    Registrar 'Testando o login e fazendo a primeira cópia...'
    Fazer-Copia $email $senha $true

    New-Item -ItemType Directory -Force -Path $PastaConfig | Out-Null
    $login = @{ email = $email; senha_protegida = (ConvertFrom-SecureString $senha) } | ConvertTo-Json  # DPAPI: só este usuário, neste computador
    [IO.File]::WriteAllText($arquivoDoLogin, $login, (New-Object Text.UTF8Encoding($false)))
    # A tarefa roda uma cópia deste script guardada na pasta de configuração, e não a da pasta do projeto: assim ela não
    # quebra se o projeto mudar de lugar, nem depende do OneDrive ter baixado o arquivo. Para atualizar o script: -Configurar de novo.
    $instalado = Join-Path $PastaConfig 'copia-diaria.ps1'
    if ($PSCommandPath -ne $instalado) { Copy-Item -LiteralPath $PSCommandPath -Destination $instalado -Force }
    Agendar $instalado

    Registrar 'Pronto! A cópia agora roda sozinha: ao entrar no Windows e todo dia às 07:00.'
    Write-Host ''
    Write-Host "Ver o que aconteceu:  notepad `"$arquivoDoLog`""
    Write-Host "Desfazer tudo:        Unregister-ScheduledTask -TaskName '$NomeDaTarefa' -Confirm:`$false; Remove-Item -Recurse '$PastaConfig'"
    exit 0
  } catch {
    Registrar "A configuração NÃO foi concluída: $($_.Exception.Message)"
    Write-Host 'Nada foi agendado. Confira e rode de novo.'
    exit 1
  }
}

# Todo dia (é o que a tarefa agendada roda).
$deuCerto = $false
try {
  if (-not (Test-Path -LiteralPath $arquivoDoLogin)) { throw 'ainda não foi configurado (rode uma vez com -Configurar)' }
  $login = [IO.File]::ReadAllText($arquivoDoLogin, [Text.Encoding]::UTF8) | ConvertFrom-Json
  $senha = ConvertTo-SecureString $login.senha_protegida  # só abre no mesmo usuário e no mesmo computador em que foi guardada
  Fazer-Copia $login.email $senha $false
  $deuCerto = $true
} catch {
  Registrar "A cópia NÃO foi feita: $($_.Exception.Message)"
}
Avisar-Se-Parou
exit $(if ($deuCerto) { 0 } else { 1 })
