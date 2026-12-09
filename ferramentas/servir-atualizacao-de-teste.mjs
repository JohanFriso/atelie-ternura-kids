// Servidor de MENTIRA para testar a atualização automática (Etapa 12) sem o GitHub: entrega os arquivos de uma pasta em
// http://127.0.0.1:<porta>/ (só o próprio computador alcança). Quem testa é um programa instalado cujo `endpoints`
// (tauri.conf.json > plugins > updater) aponta para cá.
//
// Uso:  node ferramentas/servir-atualizacao-de-teste.mjs "<pasta>" [porta] [devagar]
//   <pasta>   onde estão o latest.json e o instalador (o gerar-latest-json.mjs escreve o latest.json)
//   porta     padrão 8765
//   devagar   entrega o instalador aos pouquinhos (uns 5 segundos), para dar para ver a porcentagem andar na faixa do programa
// Cada pedido aparece na tela: é assim que se vê que o programa veio mesmo procurar (GET /latest.json) e baixar (GET no .exe).
// Para parar: Ctrl+C.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";

const [pasta, porta = "8765", modo] = process.argv.slice(2);
if (!pasta) {
  console.error('Uso: node ferramentas/servir-atualizacao-de-teste.mjs "<pasta>" [porta] [devagar]');
  process.exit(1);
}

function anotar(pedido, codigo) {
  console.log(`${new Date().toLocaleTimeString("pt-BR")}  ${pedido.method} ${pedido.url}  ->  ${codigo}`);
}

createServer(async (pedido, resposta) => {
  // Só o NOME do arquivo conta (o resto do caminho é ignorado): nada de "../" para sair da pasta.
  const nome = basename(decodeURIComponent(new URL(pedido.url, "http://x").pathname));
  try {
    const dados = await readFile(join(pasta, nome));
    resposta.writeHead(200, {
      "content-type": nome.endsWith(".json") ? "application/json" : "application/octet-stream",
      "content-length": dados.length,
    });
    anotar(pedido, 200);
    if (modo !== "devagar" || nome.endsWith(".json")) return resposta.end(dados);
    for (let inicio = 0; inicio < dados.length; inicio += 65536) {
      resposta.write(dados.subarray(inicio, inicio + 65536));
      await new Promise((pronto) => setTimeout(pronto, 150));
    }
    resposta.end();
  } catch {
    resposta.writeHead(404);
    resposta.end("não achei");
    anotar(pedido, 404);
  }
}).listen(Number(porta), "127.0.0.1", () => console.log(`Servindo "${pasta}" em http://127.0.0.1:${porta}/ (Ctrl+C para parar)`));
