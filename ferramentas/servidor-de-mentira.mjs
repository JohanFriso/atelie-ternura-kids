// Servidor de MENTIRA do Supabase: serve só para testar o copia-diaria.ps1 sem encostar no banco de verdade.
// Quem liga e desliga é o ferramentas/testar-copia-diaria.ps1:   node servidor-de-mentira.mjs <porta>
// Escuta só em 127.0.0.1 (este computador). Os testes trocam o "cenário" por  POST /__cenario?nome=...  e leem o que foi
// chamado em  GET /__chamadas  (sem corpos: a senha nunca é guardada aqui).
import http from "node:http";

const PORTA = Number(process.argv[2]);
const CHAVE = "chave-de-teste"; // o "apikey" que o script tem de mandar em toda chamada
const EMAIL = "mae@exemplo.invalid";
const SENHA = "senha-certa";
const TOKEN = "token-de-teste-123";
// A "cópia" que o banco devolveria. Tem acento, centavos com zero no fim (190.50) e data com fuso: o arquivo guardado tem de
// conter ESTE texto igualzinho, letra por letra (o script não pode reescrever o JSON do banco).
const DADOS =
  '{"maes": [{"id": "m1", "nome": "Fátima Gonçalves", "telefone": "11999998888", "criado_em": "2026-12-09T10:51:10.691454+00:00"}], ' +
  '"atelie": null, "pedidos": [{"id": "p1", "produto": "Vestido de festa", "valor_total": 190.50}], "criancas": [], ' +
  '"pagamentos": [{"id": "g1", "valor": 100.00}, {"id": "g2", "valor": 90.50}], "materiais_pedido": [], "despesas": [{"id": "d1", "valor": 12.50}]}';

let cenario = "ok"; // ok | formato (devolve {}) | lixo (não é JSON) | erro500
const chamadas = [];

const servidor = http.createServer((pedido, resposta) => {
  const url = new URL(pedido.url, "http://127.0.0.1");
  let corpo = "";
  pedido.on("data", (pedaco) => (corpo += pedaco));
  pedido.on("end", () => {
    const responder = (codigo, texto) => {
      resposta.writeHead(codigo, { "Content-Type": "application/json; charset=utf-8" });
      resposta.end(texto);
    };

    // Rotas só dos testes (não entram na lista de chamadas).
    if (url.pathname === "/__cenario") { cenario = url.searchParams.get("nome"); return responder(200, "{}"); }
    if (url.pathname === "/__zerar") { chamadas.length = 0; return responder(200, "{}"); }
    if (url.pathname === "/__chamadas") return responder(200, JSON.stringify(chamadas));
    if (url.pathname === "/__dados") return responder(200, JSON.stringify({ dados: DADOS }));

    chamadas.push({
      metodo: pedido.method,
      caminho: url.pathname + url.search,
      autorizacao: pedido.headers.authorization ?? null,
      chave_certa: pedido.headers.apikey === CHAVE,
    });
    if (pedido.headers.apikey !== CHAVE) return responder(401, '{"message":"chave invalida"}');

    // O login por e-mail e senha.
    if (pedido.method === "POST" && url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "password") {
      let enviado = {};
      try { enviado = JSON.parse(corpo); } catch { /* corpo torto: cai no "recusado" */ }
      if (enviado.email === EMAIL && enviado.password === SENHA) {
        return responder(200, JSON.stringify({ access_token: TOKEN, token_type: "bearer", expires_in: 3600 }));
      }
      return responder(400, '{"code":400,"error_code":"invalid_credentials","msg":"Invalid login credentials"}');
    }

    // A cópia: a função exportar_dados() do banco.
    if (pedido.method === "POST" && url.pathname === "/rest/v1/rpc/exportar_dados") {
      if (pedido.headers.authorization !== `Bearer ${TOKEN}`) return responder(401, '{"code":"42501","message":"permission denied for function exportar_dados"}');
      if (cenario === "formato") return responder(200, "{}");
      if (cenario === "lixo") return responder(200, "isto nao e json");
      if (cenario === "erro500") return responder(500, '{"message":"erro do servidor"}');
      return responder(200, DADOS);
    }

    if (pedido.method === "POST" && url.pathname === "/auth/v1/logout") return responder(204, "");
    responder(404, '{"message":"rota desconhecida"}');
  });
});

servidor.listen(PORTA, "127.0.0.1", () => console.log(`servidor de mentira pronto na porta ${PORTA}`));
