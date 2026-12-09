// As cópias de segurança (Etapa 10): as regras dos nomes, como guardar o arquivo e quais cópias velhas apagar.
//
// Este arquivo NÃO usa o Tauri de propósito: assim os testes lá embaixo rodam sozinhos, em segundos.
// Quem conversa com o programa (os "comandos" listar_copias e salvar_copia) é o lib.rs.
//
// O nome de uma cópia é sempre  copia-AAAA-MM-DD_HH-MM-SS.json  (a data e a hora do computador, escritas pelo
// js/copia.js), por exemplo  copia-2026-12-09_14-30-05.json.  Ano, mês, dia, hora... têm sempre o mesmo tamanho,
// então a ordem alfabética dos nomes é também a ordem do tempo.
//
// Regra de ouro desta pasta: o programa só mexe em arquivos com ESSE nome, exatamente nesse molde. Qualquer outro
// arquivo que alguém ponha na pasta (uma anotação, uma cópia que ela mesma renomeou) nunca é lido, trocado nem apagado.

use std::fs::{self, File};
use std::io::{self, Write};
use std::ops::Range;
use std::path::Path;

/// Quantos DIAS de cópias ficam guardados: os 7 dias mais recentes QUE TÊM cópia (não "os últimos 7 dias do calendário").
/// Assim, se o programa ficar semanas sem abrir, as cópias que existem não somem quando a próxima for feita.
/// (O texto "7 dias" do cartão em Minha conta, no index.html, repete este número.)
pub const DIAS_GUARDADOS: usize = 7;

// O molde do nome: cada # é um algarismo, o resto tem de ser igual.
const MOLDE: &str = "copia-####-##-##_##-##-##.json";

/// Este nome é de uma cópia nossa? Só o molde exato vale (e com mês, dia, hora, minuto e segundo possíveis).
pub fn nome_valido(nome: &str) -> bool {
    // Confere byte por byte contra o molde ANTES de fatiar o texto: depois disso o nome é todo ASCII e as fatias são seguras.
    nome.len() == MOLDE.len()
        && nome.bytes().zip(MOLDE.bytes()).all(|(c, m)| if m == b'#' { c.is_ascii_digit() } else { c == m })
        && dentro(nome, 11..13, 1, 12) // mês
        && dentro(nome, 14..16, 1, 31) // dia
        && dentro(nome, 17..19, 0, 23) // hora
        && dentro(nome, 20..22, 0, 59) // minuto
        && dentro(nome, 23..25, 0, 59) // segundo
}

fn dentro(nome: &str, parte: Range<usize>, minimo: u32, maximo: u32) -> bool {
    nome[parte].parse::<u32>().is_ok_and(|numero| (minimo..=maximo).contains(&numero))
}

/// A data ("AAAA-MM-DD") de um nome que já passou por nome_valido.
fn dia_do_nome(nome: &str) -> &str {
    &nome[6..16]
}

/// Das cópias da lista, quais apagar: as que não são de nenhum dos `dias` dias mais recentes que têm cópia.
/// Só devolve nomes válidos, então um arquivo que não é nosso nunca entra aqui, aconteça o que acontecer.
pub fn quais_apagar(nomes: &[String], dias: usize) -> Vec<&str> {
    let nossos: Vec<&str> = nomes.iter().map(String::as_str).filter(|nome| nome_valido(nome)).collect();
    let mut datas: Vec<&str> = nossos.iter().map(|nome| dia_do_nome(nome)).collect();
    datas.sort_unstable_by(|a, b| b.cmp(a)); // do dia mais novo para o mais velho
    datas.dedup();
    datas.truncate(dias); // os dias que ficam
    nossos.into_iter().filter(|nome| !datas.contains(&dia_do_nome(nome))).collect()
}

/// Os nomes das cópias que existem na pasta, da mais nova para a mais velha. Pasta que ainda não existe = nenhuma cópia.
pub fn listar(pasta: &Path) -> Result<Vec<String>, String> {
    let entradas = match fs::read_dir(pasta) {
        Ok(entradas) => entradas,
        Err(erro) if erro.kind() == io::ErrorKind::NotFound => return Ok(Vec::new()),
        Err(erro) => return Err(format!("Não foi possível ler a pasta das cópias ({erro}).")),
    };
    let mut nomes: Vec<String> = entradas
        .filter_map(Result::ok)
        .filter_map(|entrada| entrada.file_name().into_string().ok())
        .filter(|nome| nome_valido(nome))
        .collect();
    nomes.sort_unstable_by(|a, b| b.cmp(a));
    Ok(nomes)
}

/// Guarda uma cópia nova na pasta (criando a pasta, se preciso). NUNCA troca uma cópia que já existe.
///
/// O texto vai primeiro para um arquivo provisório (nome.json.tmp) e só vira "nome.json" no fim, quando já está inteiro
/// e gravado no disco: se o computador desligar no meio, sobra um provisório esquecido, nunca uma cópia pela metade que
/// pareça boa. (Pasta dentro do OneDrive: o nome é sempre novo e o arquivo só é renomeado, nada é reescrito por cima.)
pub fn gravar(pasta: &Path, nome: &str, conteudo: &str) -> Result<(), String> {
    if !nome_valido(nome) {
        return Err("O nome da cópia não é válido.".to_string());
    }
    if conteudo.trim().is_empty() {
        return Err("A cópia veio vazia.".to_string());
    }
    fs::create_dir_all(pasta).map_err(|erro| format!("Não foi possível criar a pasta {} ({erro}).", pasta.display()))?;

    let destino = pasta.join(nome);
    if destino.exists() {
        // Já há uma cópia com este nome (dois pedidos no mesmo segundo): ela fica como está, e isto conta como feito.
        return Ok(());
    }
    let provisorio = pasta.join(format!("{nome}.tmp"));
    let escrever = || -> io::Result<()> {
        let mut arquivo = File::create(&provisorio)?;
        arquivo.write_all(conteudo.as_bytes())?;
        arquivo.sync_all()?; // só segue depois que o Windows terminou de gravar no disco
        fs::rename(&provisorio, &destino)
    };
    escrever().map_err(|erro| {
        let _ = fs::remove_file(&provisorio); // não deixa o provisório para trás
        format!("Não foi possível guardar a cópia em {} ({erro}).", pasta.display())
    })
}

/// Apaga as cópias velhas (veja quais_apagar). Melhor esforço: um arquivo que o Windows (ou o OneDrive, que às vezes
/// segura o arquivo enquanto envia) não deixar apagar fica para a próxima vez, e isso nunca faz uma cópia nova "falhar".
// ponytail: um provisório (.tmp) esquecido por uma queda de energia no meio da gravação não é apagado por aqui; é pequeno e raro.
pub fn podar(pasta: &Path, dias: usize) {
    let Ok(nomes) = listar(pasta) else { return };
    for nome in quais_apagar(&nomes, dias) {
        if let Err(erro) = fs::remove_file(pasta.join(nome)) {
            eprintln!("Cópia velha não apagada ({nome}): {erro}");
        }
    }
}


// =============================================================================
// TESTES: rodam com  rustc --test copias.rs  (ou  cargo test ) e usam uma pasta temporária que apagam no fim
// =============================================================================
#[cfg(test)]
mod testes {
    use super::*;

    fn nomes(lista: &[&str]) -> Vec<String> {
        lista.iter().map(|n| n.to_string()).collect()
    }

    // Uma pasta temporária só deste teste (e deste processo), vazia.
    fn pasta_de_teste(nome: &str) -> std::path::PathBuf {
        let pasta = std::env::temp_dir().join(format!("atelie-copias-{nome}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&pasta);
        pasta
    }

    #[test]
    fn so_o_molde_exato_vale() {
        for bom in ["copia-2026-12-09_14-30-05.json", "copia-2026-01-01_00-00-00.json", "copia-2026-12-31_23-59-59.json"] {
            assert!(nome_valido(bom), "devia valer: {bom}");
        }
        let ruins = [
            "",
            "copia-2026-12-09_14-30-05.json.tmp",   // o provisório não é uma cópia
            "copia-2026-12-09_14-30-05.JSON",       // maiúsculas
            "COPIA-2026-12-09_14-30-05.json",
            "copia-2026-12-09_14-30-05.jso",
            "copia-2026-12-09_14-30-05.json ",      // espaço no fim
            " copia-2026-12-09_14-30-05.json",
            "../copia-2026-12-09_14-30-05.json",    // tentativa de sair da pasta
            "..\\copia-2026-12-09_14-30-05.json",
            "copia/2026-12-09_14-30-05.json",
            "copia-2026-12-09_14-30\\05.json",
            "C:\\copia-2026-12-09_14-30-05.json",
            "copia-2026-12-09 14-30-05.json",       // espaço no lugar do _
            "copia-2026-13-09_14-30-05.json",       // mês 13
            "copia-2026-00-09_14-30-05.json",       // mês 0
            "copia-2026-12-00_14-30-05.json",       // dia 0
            "copia-2026-12-32_14-30-05.json",       // dia 32
            "copia-2026-12-09_24-30-05.json",       // hora 24
            "copia-2026-12-09_14-60-05.json",       // minuto 60
            "copia-2026-12-09_14-30-60.json",       // segundo 60
            "copia-2026-1-09_14-30-05.json",        // falta um algarismo
            "copia-2026-12-09_14-30-05x.json",      // sobra um
            "copia-2026-12-09_14-30-é.json",        // 30 bytes, mas com um é (2 bytes): não pode nem estourar na fatia
            "copia-２０２６-12-09_14-30-05.json",    // algarismos "largos" de outro alfabeto
            "copia-2026-12-09_14-30-05.json\0",
        ];
        for ruim in ruins {
            assert!(!nome_valido(ruim), "não devia valer: {ruim:?}");
        }
    }

    #[test]
    fn apaga_so_os_dias_mais_velhos() {
        let lista = nomes(&[
            "copia-2026-12-09_14-30-05.json", // dia 09, duas cópias: as duas ficam ou as duas saem
            "copia-2026-12-09_08-00-00.json",
            "copia-2026-12-08_10-00-00.json",
            "copia-2026-12-07_10-00-00.json",
            "copia-2026-12-01_10-00-00.json", // um dia que ficou bem para trás
            "copia-2025-12-31_23-59-59.json", // outro ano
        ]);
        // Fica o dia 09 e o dia 08; saem o 07, o 01 e o do ano passado.
        let mut apagar = quais_apagar(&lista, 2);
        apagar.sort();
        assert_eq!(apagar, ["copia-2025-12-31_23-59-59.json", "copia-2026-12-01_10-00-00.json", "copia-2026-12-07_10-00-00.json"]);
        // Com mais dias do que os que existem, nada sai; sem lista, nada também.
        assert!(quais_apagar(&lista, 7).is_empty());
        assert!(quais_apagar(&[], 7).is_empty());
        // A ordem da lista não importa.
        let mut ao_contrario = lista.clone();
        ao_contrario.reverse();
        let mut outra = quais_apagar(&ao_contrario, 2);
        outra.sort();
        assert_eq!(outra, apagar);
    }

    #[test]
    fn nunca_manda_apagar_o_que_nao_e_copia() {
        let lista = nomes(&["anotacoes.txt", "copia-velha.json", "copia-2026-12-09_14-30-05.json.tmp", "copia-2026-12-01_10-00-00.json", "copia-2026-12-02_10-00-00.json"]);
        assert_eq!(quais_apagar(&lista, 1), ["copia-2026-12-01_10-00-00.json"]); // só a cópia velha de verdade
    }

    #[test]
    fn pasta_que_nao_existe_e_sem_copias() {
        let pasta = pasta_de_teste("inexistente");
        assert_eq!(listar(&pasta), Ok(Vec::new()));
        assert!(!pasta.exists(), "listar não pode criar a pasta");
        podar(&pasta, 7); // não pode dar erro nem criar nada
        assert!(!pasta.exists());
        // Um nome inválido é recusado antes de qualquer coisa: a pasta nem chega a ser criada.
        assert!(gravar(&pasta, "../fora.json", "{}").is_err());
        assert!(gravar(&pasta, "copia-2026-12-09_14-30-05.json", "   ").is_err());
        assert!(!pasta.exists());
    }

    #[test]
    fn guarda_lista_e_poda_no_disco() {
        let pasta = pasta_de_teste("disco");

        // Nove cópias, uma por dia (do dia 01 ao 09).
        for dia in 1..=9 {
            let nome = format!("copia-2026-12-{dia:02}_10-00-00.json");
            gravar(&pasta, &nome, &format!("{{\"dia\": {dia}}}")).unwrap();
        }
        // Arquivos que não são cópias: ficam intocados, e nem aparecem na lista.
        fs::write(pasta.join("anotacoes.txt"), "minhas anotações").unwrap();
        fs::write(pasta.join("copia-velha.json"), "{}").unwrap();
        fs::write(pasta.join("copia-2026-01-01_00-00-00.json.tmp"), "{").unwrap();

        let lista = listar(&pasta).unwrap();
        assert_eq!(lista.len(), 9);
        assert_eq!(lista[0], "copia-2026-12-09_10-00-00.json"); // a mais nova primeiro
        assert_eq!(lista[8], "copia-2026-12-01_10-00-00.json");

        // Nunca troca uma cópia que já existe: o mesmo nome com outro texto não muda nada, e não dá erro.
        gravar(&pasta, "copia-2026-12-09_10-00-00.json", "{\"outro\": true}").unwrap();
        assert_eq!(fs::read_to_string(pasta.join("copia-2026-12-09_10-00-00.json")).unwrap(), "{\"dia\": 9}");

        // A poda deixa os 7 dias mais recentes (03 a 09) e apaga o 01 e o 02.
        podar(&pasta, DIAS_GUARDADOS);
        let depois = listar(&pasta).unwrap();
        assert_eq!(depois.len(), 7);
        assert_eq!(depois[6], "copia-2026-12-03_10-00-00.json");
        assert!(!pasta.join("copia-2026-12-01_10-00-00.json").exists());
        assert!(!pasta.join("copia-2026-12-02_10-00-00.json").exists());

        // O que não é cópia continua lá, igualzinho.
        assert_eq!(fs::read_to_string(pasta.join("anotacoes.txt")).unwrap(), "minhas anotações");
        assert!(pasta.join("copia-velha.json").exists());
        assert!(pasta.join("copia-2026-01-01_00-00-00.json.tmp").exists());

        // Gravar uma cópia nova não deixa arquivo provisório para trás, e o texto sai inteiro (com acentos).
        gravar(&pasta, "copia-2026-12-10_09-15-30.json", "{\"nome\": \"Ateliê Ternura Kids — Cópia\"}").unwrap();
        assert!(!pasta.join("copia-2026-12-10_09-15-30.json.tmp").exists());
        assert_eq!(fs::read_to_string(pasta.join("copia-2026-12-10_09-15-30.json")).unwrap(), "{\"nome\": \"Ateliê Ternura Kids — Cópia\"}");

        let _ = fs::remove_dir_all(&pasta);
    }
}
