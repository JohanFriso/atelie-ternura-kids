// Lado Rust do programa.
//
// Quase tudo no programa do ateliê é feito em HTML/CSS/JavaScript (pasta `src`).
// Este arquivo abre a janela, liga os "plugins" (recursos extras do Windows que o JavaScript pode pedir
// emprestados, como abrir o WhatsApp no navegador ou procurar versão nova do programa) e oferece dois
// "comandos" ao JavaScript, para a cópia de segurança (Etapa 10): ele não pode gravar arquivos no computador
// sozinho, então pede aqui.

// As regras da cópia de segurança (nomes, gravar, apagar as velhas): src/copias.rs.
mod copias;

use std::path::PathBuf;
use tauri::Manager; // dá ao programa o `.path()`, que sabe onde ficam as pastas do Windows

/// A pasta das cópias: Documentos\Ateliê Ternura Kids\Cópias de segurança. Quem diz onde fica "Documentos" é o Windows
/// (no computador do Johan, por exemplo, ela mora dentro do OneDrive).
fn pasta_das_copias(programa: &tauri::AppHandle) -> Result<PathBuf, String> {
    let documentos = programa
        .path()
        .document_dir()
        .map_err(|erro| format!("Não foi possível achar a pasta Documentos ({erro})."))?;
    Ok(documentos.join("Ateliê Ternura Kids").join("Cópias de segurança"))
}

/// O que o js/copia.js recebe dos dois comandos: uma lista com [a pasta, os nomes das cópias] (da mais nova para a mais velha).
type Copias = (String, Vec<String>);

/// Comando: quais cópias existem. (Pasta que ainda não existe = nenhuma cópia; ela só é criada ao guardar a primeira.)
// Os comandos do programa (`#[tauri::command]` + o `generate_handler!` lá embaixo) valem para a janela sem nenhuma
// permissão extra: o arquivo capabilities/default.json só controla os plugins.
#[tauri::command]
async fn listar_copias(programa: tauri::AppHandle) -> Result<Copias, String> {
    let pasta = pasta_das_copias(&programa)?;
    let nomes = copias::listar(&pasta)?;
    Ok((pasta.display().to_string(), nomes))
}

/// Comando: guarda uma cópia nova e apaga as velhas. `nome` e `conteudo` vêm do js/copia.js.
/// Quem decide ONDE e COMO guardar é o copias.rs: o JavaScript só entrega um nome no molde certo e o texto.
// ponytail: o arquivo é gravado aqui mesmo (alguns milissegundos para um ateliê pequeno); se um dia as cópias passarem de
// dezenas de MB, mover a gravação para tauri::async_runtime::spawn_blocking.
#[tauri::command]
async fn salvar_copia(programa: tauri::AppHandle, nome: String, conteudo: String) -> Result<Copias, String> {
    let pasta = pasta_das_copias(&programa)?;
    copias::gravar(&pasta, &nome, &conteudo)?;
    copias::podar(&pasta, copias::DIAS_GUARDADOS);
    // A cópia já está guardada: se a lista não puder ser lida agora, ela vem vazia em vez de virar um erro.
    Ok((pasta.display().to_string(), copias::listar(&pasta).unwrap_or_default()))
}

// A linha abaixo só serve para celular; no Windows ela não faz nada. Pode ficar.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // O `Builder` monta o programa passo a passo, como uma receita.
    tauri::Builder::default()
        // Plugin "opener": deixa o JavaScript abrir links no navegador do Windows. Só os botões de WhatsApp usam,
        // então o capabilities/default.json libera apenas endereços https://wa.me/... (nenhum outro link, e-mail ou pasta).
        .plugin(tauri_plugin_opener::init())
        // Plugin "updater" (Etapa 12): procura versão nova no GitHub, confere a assinatura com a chave pública do tauri.conf.json
        // e instala. Quem pede é o js/atualizacao.js; o capabilities/default.json libera só procurar e instalar. No Windows o
        // instalador abre o programa de novo sozinho, então não precisamos do plugin de reiniciar.
        .plugin(tauri_plugin_updater::Builder::new().build())
        // Os comandos que o JavaScript pode chamar (Etapa 10: cópia de segurança). Só os desta lista existem para ele.
        .invoke_handler(tauri::generate_handler![listar_copias, salvar_copia])
        // Abre a janela usando as configurações de `tauri.conf.json`.
        .run(tauri::generate_context!())
        // Se algo der errado ao abrir, o programa para com esta mensagem.
        .expect("erro ao iniciar o programa do ateliê");
}
