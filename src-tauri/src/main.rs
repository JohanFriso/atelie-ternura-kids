// Ponto de partida do programa no Windows.

// Esconde a janela preta de terminal quando o programa está na versão final
// (a que vai para o computador da sua mãe). NÃO REMOVER esta linha.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // Chama a função `run` do arquivo lib.rs, onde o programa realmente começa.
    atelie_ternura_kids_lib::run()
}
