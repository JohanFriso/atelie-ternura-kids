// Monta o latest.json, o arquivo que o atualizador do programa lê para saber se há versão nova (Etapa 12).
//
// Uso:  node ferramentas/gerar-latest-json.mjs "<instalador.exe>" <endereço-base> ["<novidades>"]
//   <instalador.exe>  o ..._x64-setup.exe que o `npm run tauri build` gerou; o .sig (a assinatura) tem de estar ao lado dele
//   <endereço-base>   onde o instalador ficará na internet, sem a barra do fim. No GitHub:
//                     https://github.com/JohanFriso/atelie-ternura-kids/releases/download/v0.1.2
//   <novidades>       uma frase sobre a versão (opcional; o programa ainda não a mostra)
// Escreve o latest.json na MESMA pasta do instalador e diz com que nome o instalador precisa estar no <endereço-base>.
//
// O GitHub troca os espaços do nome de um arquivo enviado por pontos ("Atelie Ternura Kids_0.1.2..." vira
// "Atelie.Ternura.Kids_0.1.2..."). O endereço que vai no latest.json já usa o nome com pontos: envie o arquivo com esse nome.
import { readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const [instalador, base, novidades = ""] = process.argv.slice(2);
const versao = instalador && basename(instalador).match(/_(\d+\.\d+\.\d+)_x64-setup\.exe$/)?.[1];
if (!versao || !base) {
  console.error('Uso: node ferramentas/gerar-latest-json.mjs "<instalador.exe>" <endereço-base> ["<novidades>"]');
  process.exit(1);
}

const nomeNaInternet = basename(instalador).replaceAll(" ", ".");
const manifesto = {
  version: versao,
  notes: novidades,
  pub_date: new Date().toISOString(),
  platforms: {
    "windows-x86_64": {
      signature: readFileSync(`${instalador}.sig`, "utf8").trim(), // o TEXTO do .sig, não o caminho dele
      url: `${base}/${nomeNaInternet}`,
    },
  },
};

const saida = join(dirname(instalador), "latest.json");
writeFileSync(saida, JSON.stringify(manifesto, null, 2) + "\n");
console.log(`Escrevi ${saida}\nVersão ${versao}. Em ${base}/ precisa existir o arquivo "${nomeNaInternet}".`);
