import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const raiz = process.cwd();
const audioNarracao = path.join(raiz, "assets", "audio", "narracao_pt2_acude.wav");
const whisperOut = path.join(raiz, "roteiros", "acude_pt2_whisper.json");

const durStr = execFileSync("ffprobe", [
  "-v", "error", "-show_entries", "format=duration",
  "-of", "default=noprint_wrappers=1:nokey=1", audioNarracao
], { encoding: "utf8" }).trim();
const dur = Math.ceil(Number(durStr) * 10) / 10;

// Roda Whisper para obter timestamps exatos de cada frase da Parte 2
const pyScript = `
import json, whisper
model = whisper.load_model("base")
res = model.transcribe(r"${audioNarracao.replace(/\\/g, "\\\\")}", language="pt", word_timestamps=True)
with open(r"${whisperOut.replace(/\\/g, "\\\\")}", "w", encoding="utf-8") as f:
    json.dump(res, f, ensure_ascii=False, indent=2)
`;
fs.writeFileSync(path.join(raiz, "out", "_run_whisper_pt2.py"), pyScript, "utf8");
try {
  execFileSync("python", [path.join(raiz, "out", "_run_whisper_pt2.py")], { stdio: "inherit" });
} catch (e) {
  console.log("Aviso: Whisper Python indisponivel, usando divisao temporal limpa.");
}

const textoOficial = `Ela não piscava. Mesmo com o farol alto da moto batendo direto no rosto pálido, os olhos dela refletiam a luz iguais aos de um bicho na mata. Antes que eu conseguisse engatar a primeira marcha, a boca dela abriu sem fazer um único som, e um cheiro forte de lama podre e água parada invadiu a estrada. Ela deu o primeiro passo para frente com os joelhos travados, arrastando os pés na piçarra. Eu soltei a embreagem de uma vez e girei o acelerador até o talo, mas o pneu traseiro patinou na terra solta jogando poeira para todo lado. Pelo retrovisor esquerdo, eu vi aquela coisa correndo atrás da moto, com os braços balançando soltos e o corpo inclinado para frente, rápido demais para qualquer ser humano. Quando a moto finalmente pegou tração na subida do paredão, eu senti uma mão gelada raspar na minha jaqueta, bem na altura do ombro. Não olhei para trás até chegar nas primeiras luzes da cidade, mas no dia seguinte, quando fui lavar a moto na oficina, havia cinco marcas de dedos de barro seco gravadas no meu retrovisor. Comenta retrovisor se você nunca mais passaria por aquele açude à noite.`
  .split(/\s+/).filter(Boolean);

let palavrasRaw = [];
if (fs.existsSync(whisperOut)) {
  const wData = JSON.parse(fs.readFileSync(whisperOut, "utf8").replace(/^\uFEFF/, ""));
  for (const seg of (wData.segments || [])) {
    for (const w of (seg.words || [])) {
      const txt = String(w.word || "").trim();
      if (txt) palavrasRaw.push({ palavra: txt, inicio: Number(w.start), fim: Number(w.end) });
    }
  }
}

let palavrasAlinhadas = [];
if (palavrasRaw.length > 0) {
  palavrasAlinhadas = palavrasRaw.map((p, idx) => ({
    palavra: textoOficial[idx] || p.palavra,
    inicio: Number(p.inicio.toFixed(3)),
    fim: Number(p.fim.toFixed(3))
  }));
} else {
  const step = (dur - 0.6) / textoOficial.length;
  palavrasAlinhadas = textoOficial.map((palavra, i) => ({
    palavra,
    inicio: Number((0.2 + i * step).toFixed(3)),
    fim: Number((0.2 + (i + 1) * step).toFixed(3))
  }));
}

const legendasDinamicas = [];
let grupo = [];
for (let i = 0; i < palavrasAlinhadas.length; i++) {
  const item = palavrasAlinhadas[i];
  grupo.push(item);
  const fimFrase = /[.,!?…]$/.test(item.palavra);
  const prox = palavrasAlinhadas[i + 1];
  const pausa = prox && (prox.inicio - item.fim > 0.38);
  if (grupo.length >= 3 || fimFrase || pausa || i === palavrasAlinhadas.length - 1) {
    legendasDinamicas.push({
      inicio: grupo[0].inicio,
      fim: grupo[grupo.length - 1].fim,
      texto: grupo.map(g => g.palavra).join(" "),
      palavras: [...grupo]
    });
    grupo = [];
  }
}

// Helper para achar o timestamp exato de uma palavra-chave na narracao
function acharTempo(termo, fallbackFrac) {
  const achado = palavrasAlinhadas.find(p => p.palavra.toLowerCase().includes(termo));
  return achado ? Number(achado.inicio.toFixed(2)) : Number((dur * fallbackFrac).toFixed(2));
}

const m1 = acharTempo("mesmo", 0.05);
const m2 = acharTempo("olhos", 0.12);
const m3 = acharTempo("antes", 0.19);
const m4 = acharTempo("boca", 0.26);
const m5 = acharTempo("ela", 0.34);
const m6 = acharTempo("soltei", 0.43);
const m7 = acharTempo("pelo", 0.52);
const m8 = acharTempo("correndo", 0.60);
const m9 = acharTempo("quando", 0.68);
const m10 = acharTempo("não", 0.77);
const m11 = acharTempo("havia", 0.86);
const m12 = acharTempo("comenta", 0.93);

const marcos = [
  { t: 0,   modo: "encarando_farol",          cam: "over_shoulder", placa: "PAREDAO DO ACUDE - 02:02" },
  { t: m1,  modo: "close_rosto_palido",       cam: "close_mulher" },
  { t: m2,  modo: "close_piloto_tensao",      cam: "close" },
  { t: m3,  modo: "close_rosto_palido",       cam: "close_mulher" },
  { t: m4,  modo: "passos_arrastados",        cam: "plano_medio" },
  { t: m5,  modo: "close_piloto_tensao",      cam: "close" },
  { t: m6,  modo: "arrancada_derrapagem",     cam: "lateral_moto" },
  { t: m7,  modo: "perseguicao_lateral",      cam: "lateral_moto" },
  { t: m8,  modo: "retrovisor_perseguicao",   cam: "over_shoulder" },
  { t: m9,  modo: "mao_ombro_pov",            cam: "pov_maos" },
  { t: m10, modo: "oficina_moto_geral",       cam: "plano_medio",   placa: "OFICINA - DIA SEGUINTE" },
  { t: m11, modo: "oficina_close_retrovisor", cam: "close" },
  { t: m12, modo: "oficina_close_retrovisor", cam: "close" }
];

// Garante ordem crescente e monta array cenas sem sobreposicao
const cenas = [];
for (let i = 0; i < marcos.length; i++) {
  const ini = i === 0 ? 0 : Math.max(cenas[cenas.length - 1].inicio + 1.5, marcos[i].t);
  const proxT = i < marcos.length - 1 ? Math.max(ini + 1.5, marcos[i + 1].t) : dur;
  if (ini < dur - 0.5) {
    cenas.push({
      inicio: Number(ini.toFixed(2)),
      fim: Number(Math.min(dur, proxT).toFixed(2)),
      camera: marcos[i].cam,
      modo_pt2: marcos[i].modo,
      ...(marcos[i].placa ? { placa: marcos[i].placa } : {}),
      legenda: "",
      destaques: []
    });
  }
}
if (cenas.length > 0) cenas[cenas.length - 1].fim = dur;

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
  passos: { ativo: true, frequencia: 4.2, inicio: m4, fim: m6, volume: 0.45 },
  cenas,
  legendasDinamicas
};

fs.writeFileSync(path.join(raiz, "roteiros", "acude_pt2.json"), JSON.stringify(roteiro, null, 2), "utf8");
console.log(`roteiros/acude_pt2.json atualizado com ${cenas.length} cortes sincronizados pelo Whisper (${dur}s)!`);