// Conexão com o Supabase: é por aqui que o programa conversa com o banco de dados e com o login.
//
// `supabase` (com "s" minúsculo) é uma variável global criada pelo arquivo vendor/supabase.js,
// que o index.html carrega antes deste código. É uma cópia de @supabase/supabase-js 2.120.0.

// Endereço do projeto do ateliê no Supabase.
const ENDERECO = "https://hwfjggjlzdkfdhdujhxt.supabase.co";

// Chave PÚBLICA ("publishable"): ela foi feita para ficar dentro do programa. Quem protege os
// dados são as regras de acesso (RLS) do banco: sem login, esta chave não abre nada.
// A chave secreta ("service_role") NUNCA entra neste código nem no GitHub.
const CHAVE_PUBLICA = "sb_publishable_CHeASb5fRLGaHTHF78MhEg_g9APPN8i";

// Nome com que o login fica guardado no computador (no armazenamento da janela do programa).
// O js/main.js também usa este nome, para saber se existe um login guardado.
export const CHAVE_DO_LOGIN = "atelie-ternura-login";

// `banco` é o objeto que todas as telas usam: banco.auth (login), banco.from("tabela") (dados)...
export const banco = supabase.createClient(ENDERECO, CHAVE_PUBLICA, {
  auth: {
    storageKey: CHAVE_DO_LOGIN, // com que nome guardar o login (definido acima)
    persistSession: true, // guarda o login no computador: ela não digita a senha toda vez que abre o programa
    autoRefreshToken: true, // renova o "crachá" do login sozinho, de tempos em tempos
    detectSessionInUrl: false, // não usamos login por link de e-mail; as abas usam o "#" do endereço
  },
});
