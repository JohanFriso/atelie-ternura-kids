# Publica uma versão nova do programa no GitHub (Etapa 12C). Quem roda é o JOHAN, no terminal dele: a senha da chave é pedida
# aqui, fica só na memória deste terminal enquanto o script roda e nunca vai para arquivo, para a tela nem para o chat.
#
# Uso, na pasta do projeto (o número é sempre MAIOR que o da última versão publicada):
#   powershell -ExecutionPolicy Bypass -File .\ferramentas\publicar-versao.ps1 -Versao 0.2.0 -Novidades "Primeira versão de verdade."
#
# O que ele faz, em ordem (para no primeiro problema e diz o que fazer):
#   1. confere o terreno: ramo main, nada solto por commitar, versão ainda não publicada e maior que a última, gh logado
#   2. pede a senha da chave e confere que ela abre a chave, ANTES de gastar minutos compilando
#   3. põe a versão nova no tauri.conf.json (só no arquivo; o commit vem no fim)
#   4. compila o instalador (npm run tauri build) e assina com a chave
#   5. confere o instalador: o programa e a assinatura dizem a versão certa e a assinatura é da chave que está no programa
#   6. monta o latest.json, com o instalador e a .sig na pasta "publicar-<versão>"
#   7. pede a sua confirmação; então commita a versão, sobe (git push), cria a release no GitHub com os 3 arquivos e baixa tudo
#      de volta pelo mesmo endereço que o programa usa, para comparar
#
# -SemPublicar   ensaio: faz os passos 1 a 6 e para, sem commit, sem push e sem release. O tauri.conf.json volta ao que era
#                e mudanças soltas no projeto só geram um aviso (na publicação de verdade elas barram).
# -Chave         caminho da chave privada. O padrão é a de verdade; no ensaio dá para usar uma chave descartável.
#
# Se a variável TAURI_SIGNING_PRIVATE_KEY_PASSWORD já existir no terminal, o script a usa em vez de perguntar.
# Senha vazia é recusada (a chave de verdade tem senha).
param(
  [Parameter(Mandatory = $true)][string]$Versao,
  [string]$Novidades = "",
  [string]$Chave = (Join-Path $env:USERPROFILE ".tauri\atelie-ternura-kids.key"),
  [switch]$SemPublicar
)
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"   # a barra de progresso do PowerShell 5.1 deixa o Invoke-WebRequest muito mais lento
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12   # o GitHub só aceita TLS 1.2 ou mais novo
$env:Path = (Join-Path $env:USERPROFILE ".cargo\bin") + ";" + $env:Path             # o cargo pode faltar no PATH de um terminal aberto antes de instalar o Rust

$repo = "JohanFriso/atelie-ternura-kids"
$tag = "v$Versao"
$projeto = Split-Path -Parent $PSScriptRoot
$config = Join-Path $projeto "src-tauri\tauri.conf.json"
$pastaNsis = Join-Path $projeto "src-tauri\target\release\bundle\nsis"
$nomeExe = "Atelie Ternura Kids_${Versao}_x64-setup.exe"
$exe = Join-Path $pastaNsis $nomeExe
$nomeNaInternet = $nomeExe.Replace(" ", ".")   # o GitHub troca os espaços do nome por pontos; o arquivo já vai com pontos
$pastaPublicar = Join-Path $pastaNsis "publicar-$Versao"
$utf8 = New-Object Text.UTF8Encoding($false)

function Passo($texto) { Write-Host "`n== $texto" -ForegroundColor Cyan }
function Falha($texto) { throw $texto }
# Confere o código de saída do ÚLTIMO comando externo (git, npm, node, gh...); chamar logo depois dele
function Conferir($oQue) { if ($LASTEXITCODE -ne 0) { Falha "$oQue falhou (código $LASTEXITCODE)." } }
# Roda um comando que pode escrever no stderr sem derrubar o script (o PowerShell 5.1 trata stderr como erro); o código fica em $LASTEXITCODE
function Silencioso([scriptblock]$comando) {
  $antes = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try { & $comando *> $null } finally { $ErrorActionPreference = $antes }
}
# A chave pública do tauri.conf.json é o base64 de "untrusted comment: minisign public key: <ID>" + a chave
function Id-Da-Chave-Publica($pubkeyBase64) {
  $t = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($pubkeyBase64))
  return [regex]::Match($t, 'public key:\s*([0-9A-Fa-f]{16})').Groups[1].Value.ToUpper()
}
# A .sig é o base64 de um texto de 4 linhas; a 2ª é o base64 de "Ed" + os 8 bytes do ID da chave (do fim para o começo, em hexa) + a assinatura
function Id-Da-Assinatura($arquivoSig) {
  $t = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String((Get-Content -LiteralPath $arquivoSig -Raw).Trim()))
  $bytes = [Convert]::FromBase64String((($t -split "`n")[1]).Trim())
  $id = $bytes[2..9]
  [Array]::Reverse($id)
  return (($id | ForEach-Object { $_.ToString("X2") }) -join "")
}

$configOriginal = $null   # os bytes do tauri.conf.json antes de mexer, para devolver se algo der errado
$commitFeito = $false
$subiu = $false       # o commit já foi para o GitHub
$publicada = $false   # a release já existe no GitHub (a partir daqui a versão é pública, mesmo que a conferência final falhe)
$parou = $false
try {
  Set-Location $projeto

  Passo "1/7  Conferindo o terreno"
  if ($Versao -notmatch '^\d+\.\d+\.\d+$') { Falha "A versão tem de ter o molde 0.2.0 (três números separados por ponto)." }
  if (-not (Test-Path -LiteralPath $Chave)) { Falha "Não achei a chave em $Chave." }
  if ((git branch --show-current) -ne "main") { Falha "Troque para o ramo main antes (git switch main)." }
  $estadoAntes = @(git status --porcelain)
  if ($estadoAntes.Count -gt 0) {
    $aviso = "Há mudanças ainda não commitadas:`n$($estadoAntes -join "`n")"
    if ($SemPublicar) { Write-Host "AVISO (ensaio): $aviso" -ForegroundColor Yellow }
    else { Falha "$aviso`nCommite antes: o instalador sairia com código que não está no GitHub." }
  }
  git fetch -q origin main
  Conferir "git fetch"
  if ([int](git rev-list --count "HEAD..origin/main") -gt 0) { Falha "O GitHub tem commits que este computador não tem. Rode: git pull" }
  Silencioso { gh auth status }
  Conferir "O login do gh (rode: gh auth login)"
  Silencioso { gh release view $tag --repo $repo }
  if ($LASTEXITCODE -eq 0) { Falha "A versão $Versao já está publicada. Use um número maior." }
  $etiquetas = git ls-remote --tags origin "refs/tags/$tag"
  Conferir "git ls-remote"
  if ($etiquetas) { Falha "O GitHub já tem a etiqueta $tag (sobra de uma tentativa antiga). Use um número maior." }
  $ultima = gh release list --repo $repo --limit 1 --json tagName --jq ".[0].tagName"
  Conferir "gh release list"
  if ($ultima -and $ultima -ne "null" -and ([version]$Versao) -le ([version]$ultima.TrimStart("v"))) {
    Falha "A última versão publicada é a $ultima; a nova tem de ser maior, senão o programa não oferece a atualização."
  }
  Write-Host "ok: versão $Versao, repositório $repo, chave $Chave"

  Passo "2/7  Senha da chave"
  if (-not $env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD) {
    $segura = Read-Host "Senha da chave (não aparece na tela)" -AsSecureString
    $env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = [Net.NetworkCredential]::new("", $segura).Password
  }
  # (o Windows apaga a variável quando ela recebe texto vazio; sem senha o assinador poderia ficar esperando uma digitação que não aparece)
  if (-not $env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD) { Falha "A senha veio vazia. Rode de novo e digite a senha da chave." }
  # Assina um arquivinho à toa só para ver se a senha abre a chave (o signer sign lê a chave por um caminho em ..._PATH)
  $teste = Join-Path $env:TEMP "teste-da-senha-da-chave.txt"
  Set-Content -LiteralPath $teste -Value "teste" -Encoding ASCII
  Remove-Item -LiteralPath "$teste.sig" -ErrorAction SilentlyContinue
  Remove-Item Env:TAURI_SIGNING_PRIVATE_KEY -ErrorAction SilentlyContinue
  $env:TAURI_SIGNING_PRIVATE_KEY_PATH = $Chave
  npm run tauri signer sign -- --app-version $Versao $teste | Out-Null   # a assinatura que ele imprime não interessa, só se deu certo
  $codigo = $LASTEXITCODE
  Remove-Item -LiteralPath $teste, "$teste.sig" -ErrorAction SilentlyContinue
  if ($codigo -ne 0) { Falha "A senha não abriu a chave. Confira a senha e rode de novo." }
  Write-Host "ok: a senha abriu a chave"

  Passo "3/7  Versão $Versao no tauri.conf.json"
  $configOriginal = [IO.File]::ReadAllBytes($config)
  $textoConfig = [IO.File]::ReadAllText($config)
  $versaoAntiga = [regex]::Match($textoConfig, '"version":\s*"([^"]+)"').Groups[1].Value
  $novoTexto = ([regex]'"version":\s*"[^"]+"').Replace($textoConfig, "`"version`": `"$Versao`"", 1)
  [IO.File]::WriteAllText($config, $novoTexto, $utf8)
  Write-Host "versão no arquivo: $versaoAntiga -> $Versao"

  Passo "4/7  Compilando e assinando (leva alguns minutos)"
  Remove-Item (Join-Path $pastaNsis "*_${Versao}_*") -Recurse -Force -ErrorAction SilentlyContinue   # restos de uma tentativa anterior
  Remove-Item $pastaPublicar -Recurse -Force -ErrorAction SilentlyContinue
  Push-Location (Join-Path $projeto "src-tauri")
  cargo clean -p atelie-ternura-kids --release   # o cargo nem sempre percebe que o src/ mudou: sem isto a versão poderia levar telas velhas
  $codigo = $LASTEXITCODE
  Pop-Location
  if ($codigo -ne 0) { Falha "cargo clean falhou (código $codigo)." }
  Remove-Item Env:TAURI_SIGNING_PRIVATE_KEY_PATH -ErrorAction SilentlyContinue
  $env:TAURI_SIGNING_PRIVATE_KEY = $Chave   # no tauri build pode ser o caminho do arquivo
  npm run tauri build -- --bundles nsis
  Conferir "O build"

  Passo "5/7  Conferindo o instalador e a assinatura"
  if (-not (Test-Path -LiteralPath $exe) -or -not (Test-Path -LiteralPath "$exe.sig")) { Falha "O build não gerou '$nomeExe' com a .sig ao lado." }
  $versaoDoPrograma = (Get-Item (Join-Path $projeto "src-tauri\target\release\atelie-ternura-kids.exe")).VersionInfo.ProductVersion
  if ($versaoDoPrograma -ne $Versao) { Falha "O programa compilado diz ser a $versaoDoPrograma, não a $Versao." }
  $textoSig = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String((Get-Content -LiteralPath "$exe.sig" -Raw).Trim()))
  if ($textoSig -notmatch "version:$([regex]::Escape($Versao))(\s|$)") { Falha "A assinatura não traz a versão $Versao dentro." }
  $idNoPrograma = Id-Da-Chave-Publica ((Get-Content -LiteralPath $config -Raw | ConvertFrom-Json).plugins.updater.pubkey)
  $idNaAssinatura = Id-Da-Assinatura "$exe.sig"
  if ($idNoPrograma -ne $idNaAssinatura) {
    $aviso = "A assinatura é da chave $idNaAssinatura, mas o programa só aceita a chave $idNoPrograma."
    if ($SemPublicar) { Write-Host "ATENÇÃO (ensaio): $aviso" -ForegroundColor Yellow } else { Falha "$aviso Use a chave de verdade." }
  }
  $novos = @(git status --porcelain | Where-Object { $_ -notin $estadoAntes -and $_ -notmatch 'src-tauri/tauri\.conf\.json$' })
  if ($novos.Count -gt 0) { Falha "O build mexeu em arquivos do projeto:`n$($novos -join "`n")`nVeja com git status antes de seguir." }
  $megas = [math]::Round((Get-Item -LiteralPath $exe).Length / 1MB, 1)
  Write-Host "ok: programa $versaoDoPrograma; instalador de $megas MB; assinatura com version:$Versao, da chave $idNaAssinatura"

  Passo "6/7  Montando o latest.json"
  New-Item -ItemType Directory -Force $pastaPublicar | Out-Null
  Copy-Item -LiteralPath $exe (Join-Path $pastaPublicar $nomeNaInternet) -Force
  Copy-Item -LiteralPath "$exe.sig" (Join-Path $pastaPublicar "$nomeNaInternet.sig") -Force
  $notas = if ($Novidades) { $Novidades } else { "Versão $Versao" }
  node (Join-Path $projeto "ferramentas\gerar-latest-json.mjs") (Join-Path $pastaPublicar $nomeNaInternet) "https://github.com/$repo/releases/download/$tag" $notas
  Conferir "gerar-latest-json"
  $arquivos = @((Join-Path $pastaPublicar $nomeNaInternet), (Join-Path $pastaPublicar "$nomeNaInternet.sig"), (Join-Path $pastaPublicar "latest.json"))

  if ($SemPublicar) {
    Write-Host "`nEnsaio terminado: nada foi commitado, enviado nem publicado. Arquivos prontos em: $pastaPublicar" -ForegroundColor Green
    return
  }

  Passo "7/7  Publicando no GitHub"
  Write-Host "Tudo conferido. Vou enviar a versão $Versao para https://github.com/$repo (público)."
  if ((Read-Host "Digite publicar para enviar (qualquer outra coisa cancela)") -ne "publicar") { Falha "Cancelado: nada foi enviado." }
  if (@(git status --porcelain).Count -gt 0) {   # só o tauri.conf.json mudou (conferido nos passos 1 e 5)
    $mensagem = Join-Path $env:TEMP "mensagem-commit-versao.txt"
    [IO.File]::WriteAllText($mensagem, "Versão $Versao`n", $utf8)   # por arquivo, porque o PowerShell 5.1 estraga acentos em -m
    git add src-tauri/tauri.conf.json
    git commit -q -F $mensagem
    Conferir "git commit"
  }
  $commitFeito = $true   # a partir daqui o tauri.conf.json já está no histórico: não devolver o antigo
  git push origin main
  Conferir "git push"
  $subiu = $true
  $arquivoNotas = Join-Path $env:TEMP "notas-da-versao.txt"
  [IO.File]::WriteAllText($arquivoNotas, "$notas`n", $utf8)
  gh release create $tag $arquivos --repo $repo --target main --title "Versão $Versao" --notes-file $arquivoNotas --latest
  Conferir "gh release create"
  $publicada = $true

  Write-Host "`nConferindo pelo endereço que o programa usa..."
  $url = "https://github.com/$repo/releases/latest/download/latest.json"
  $manifesto = $null
  for ($i = 1; $i -le 8; $i++) {
    try {
      $resposta = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 30
      $texto = if ($resposta.Content -is [byte[]]) { [Text.Encoding]::UTF8.GetString($resposta.Content) } else { $resposta.Content }
      $manifesto = $texto | ConvertFrom-Json
      if ($manifesto.version -eq $Versao) { break }
    } catch { }
    Start-Sleep -Seconds 5
  }
  if (-not $manifesto -or $manifesto.version -ne $Versao) { Falha "O endereço do atualizador ainda não mostra a versão $Versao. Espere um minuto e abra $url" }
  $plataforma = $manifesto.platforms.'windows-x86_64'
  if ($plataforma.signature -ne (Get-Content -LiteralPath "$exe.sig" -Raw).Trim()) { Falha "A assinatura do latest.json não é a do instalador." }
  $baixado = Join-Path $env:TEMP "instalador-baixado-para-conferir.exe"
  Invoke-WebRequest -UseBasicParsing -Uri $plataforma.url -OutFile $baixado -TimeoutSec 300
  $igual = (Get-FileHash -LiteralPath $baixado).Hash -eq (Get-FileHash -LiteralPath $exe).Hash
  Remove-Item -LiteralPath $baixado -Force -ErrorAction SilentlyContinue
  if (-not $igual) { Falha "O instalador baixado pelo endereço do latest.json é diferente do que foi compilado." }

  Write-Host "`nPronto: a versão $Versao está publicada e conferida (o instalador baixado é igual ao compilado)." -ForegroundColor Green
  Write-Host "Página da versão: https://github.com/$repo/releases/tag/$tag"
  Write-Host "Quem já tem um programa feito com a chave de verdade recebe o aviso sozinho."
}
catch {
  $parou = $true
  Write-Host "`nPAROU: $($_.Exception.Message)" -ForegroundColor Red
  if ($publicada) { Write-Host "ATENÇÃO: a versão $Versao JÁ está publicada no GitHub; só a conferência final falhou. NÃO rode o script de novo com esse número: chame o Claude." -ForegroundColor Yellow }
  elseif ($subiu) { Write-Host "O commit da versão já está no GitHub, mas a release não foi criada: pode rodar o script de novo com o mesmo número." -ForegroundColor Yellow }
}
finally {
  # A chave e a senha saem do ambiente; e, se nada foi para o GitHub, o tauri.conf.json volta exatamente ao que era
  Remove-Item Env:TAURI_SIGNING_PRIVATE_KEY, Env:TAURI_SIGNING_PRIVATE_KEY_PATH, Env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD -ErrorAction SilentlyContinue
  if ($configOriginal -and -not $commitFeito) { [IO.File]::WriteAllBytes($config, $configOriginal) }
}
if ($parou) { exit 1 }
