import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const raiz = process.cwd();
const audioNarracao = path.join(raiz, "assets", "audio", "narracao_pt2_acude.wav");
const whisperJson = path.join(raiz, "out", "whisper_pt2.json");

const durStr = execFileSync("ffprobe", [
  "-v", "error",
  "-show_entries", "format=duration",
  "-of", "default=noprint_wrappers=1:nokey=1",
  audioNarracao
], { encoding: "utf8" }).trim();
const dur = Math.ceil(Number(durStr) * 10) / 10;

const palavrasRaw = JSON.parse(fs.readFileSync(whisperJson, "utf8").replace(/^\uFEFF/, ""));
const textoOficial = `Ela não piscava. Mesmo com o farol alto da moto batendo direto no rosto pálido, os olhos dela refletiam a luz iguais aos de um bicho na mata. Antes que eu conseguisse engatar a primeira marcha, a boca dela abriu sem fazer um único som, e um cheiro forte de lama podre e água parada invadiu a estrada. Ela deu o primeiro passo para frente com os joelhos travados, arrastando os pés na piçarra. Eu soltei a embreagem de uma vez e girei o acelerador até o talo, mas o pneu traseiro patinou na terra solta jogando poeira para todo lado. Pelo retrovisor esquerdo, eu vi aquela coisa correndo atrás da moto, com os braços balançando soltos e o corpo inclinado para frente, rápido demais para qualquer ser humano. Quando a moto finalmente pegou tração na subida do paredão, eu senti uma mão gelada raspar na minha jaqueta, bem na altura do ombro. Não olhei para trás até chegar nas primeiras luzes da cidade, mas no dia seguinte, quando fui lavar a moto na oficina, havia cinco marcas de dedos de barro seco gravadas no meu retrovisor. Comenta retrovisor se você nunca mais passaria por aquele açude à noite.`
  .split(/\s+/)
  .filter(Boolean);

const palavrasAlinhadas = palavrasRaw.map((p, idx) => ({
  palavra: textoOficial[idx] || p.palavra,
  inicio: p.inicio,
  fim: p.fim
}));

const legendasDinamicas = [];
let grupo = [];
for (let i = 0; i < palavrasAlinhadas.length; i++) {
  const item = palavrasAlinhadas[i];
  grupo.push(item);
  const terminaPontuacao = /[.,!?…]$/.test(item.palavra);
  const prox = palavrasAlinhadas[i + 1];
  const pausaGrande = prox && (prox.inicio - item.fim > 0.42);
  if (grupo.length >= 3 || terminaPontuacao || pausaGrande || i === palavrasAlinhadas.length - 1) {
    legendasDinamicas.push({
      inicio: grupo[0].inicio,
      fim: grupo[grupo.length - 1].fim,
      texto: grupo.map(g => g.palavra).join(" "),
      palavras: [...grupo]
    });
    grupo = [];
  }
}

const t1 = Number((dur * 0.16).toFixed(2));
const t2 = Number((dur * 0.34).toFixed(2));
const t3 = Number((dur * 0.50).toFixed(2));
const t4 = Number((dur * 0.68).toFixed(2));
const t5 = Number((dur * 0.83).toFixed(2));

const roteiro = {
  titulo: "O Paredao do Acude - Parte 2",
  cenario: "paredao_acude",
  estilo: "vhs",
  voz: "pt-BR-AntonioNeural",
  rate: "+5%",
  duracaoTotal: dur,
  duracao: dur,
  narracao: "/assets/audio/narracao_pt2_acude.wav",
  sfx: "/assets/audio/acude_pt2_sfx.wav",
  passos: {
    ativo: true,
    frequencia: 4.5,
    inicio: t1,
    fim: t2,
    volume: 0.45
  },
  cenas: [
    { inicio: 0,  fim: t1,  camera: "close",         modo_pt2: "rosto_palido",           placa: "PAREDAO DO ACUDE - 02:02", legenda: "", destaques: [] },
    { inicio: t1, fim: t2,  camera: "plano_medio",   modo_pt2: "passos_arrastados",      legenda: "", destaques: [] },
    { inicio: t2, fim: t3,  camera: "lateral_moto",  modo_pt2: "derrapagem_fuga",        legenda: "", destaques: [] },
    { inicio: t3, fim: t4,  camera: "over_shoulder", modo_pt2: "perseguicao_retrovisor", legenda: "", destaques: [] },
    { inicio: t4, fim: t5,  camera: "pov_maos",      modo_pt2: "mao_ombro",              legenda: "", destaques: [] },
    { inicio: t5, fim: dur, camera: "close",         modo_pt2: "oficina_retrovisor",     placa: "OFICINA - DIA SEGUINTE",   legenda: "", destaques: [] }
  ],
  legendasDinamicas
};

fs.writeFileSync(path.join(raiz, "roteiros", "acude_pt2.json"), JSON.stringify(roteiro, null, 2), "utf8");
console.log(`roteiros/acude_pt2.json reconstruido com ${dur}s, 6 cenas e ${legendasDinamicas.length} blocos de legenda!`);