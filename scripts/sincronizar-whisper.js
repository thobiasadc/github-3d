import fs from "fs";

const lerJsonSemBom = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));

const whisperPath = "roteiros/acude_pt1_whisper.json";
const roteiroPath = "roteiros/acude_pt1.json";
const palcoPath = "engine/palco.html";

const wData = lerJsonSemBom(whisperPath);
const roteiro = lerJsonSemBom(roteiroPath);

const corrigirTexto = (txt) =>
  txt
    .replace(/\bpissarra\b/gi, "piçarra")
    .replace(/\bse friou\b/gi, "esfriou")
    .replace(/\ba sude\b/gi, "açude")
    .replace(/\s+/g, " ")
    .trim();

let segmentos = [];
if (Array.isArray(wData.transcription)) {
  segmentos = wData.transcription.map((item) => ({
    inicio: Number(((item.offsets?.from ?? 0) / 1000).toFixed(2)),
    fim: Number(((item.offsets?.to ?? 0) / 1000).toFixed(2)),
    texto: corrigirTexto(item.text || "")
  }));
} else if (Array.isArray(wData.segmentos) || Array.isArray(wData.segments)) {
  const raw = wData.segmentos || wData.segments;
  segmentos = raw.map((s) => ({
    inicio: Number((s.inicio ?? s.start ?? 0).toFixed(2)),
    fim: Number((s.fim ?? s.end ?? 0).toFixed(2)),
    texto: corrigirTexto(s.texto || s.text || "")
  }));
}

const duracaoTotal = 78.0;
roteiro.duracao = duracaoTotal;
roteiro.narracao = "/assets/audio/narracao_pt1_acude.wav";
roteiro.sfx = "/assets/audio/acude_pt1_sfx.wav";
roteiro.legendas = segmentos.filter((s) => s.texto);

// Marcos narrativos exatos extraidos da sua narracao de 78s:
// 0.00 - 11.18: Hook ("E se voce passasse pelo paredao do acude... nao freia a moto.")
// 11.18 - 14.20: Virada ("Eu freiei.")
// 14.20 - 23.06: Contexto ("Eram quase duas da madrugada... turno dobrado na oficina.")
// 23.06 - 29.60: Tensao ("Pouco antes da curva do sangradouro, os grilos pararam... esfriou.")
// 29.60 - 45.86: Descoberta no farol ("Perto da agua parada, quando o farol amarelo bateu... choro baixo.")
// 45.86 - 55.78: Aproximacao ("Achei que fosse acidente... Parei a moto a quatro metros... dois passos na poeira...")
// 55.78 - 73.18: Climax ("Naquele exato segundo, o choro cortou seco... levantou o corpo devagar demais... virou a cabeca...")
// 73.18 - 78.00: CTA ("Comenta acude se voce teria acelerado na hora, a parte dois ja vai sair.")
const blocosNarrativos = [
  { inicio: 0.00,  fim: 11.18, fase: "hook_cerca" },
  { inicio: 11.18, fim: 14.20, fase: "eu_freiei" },
  { inicio: 14.20, fim: 23.06, fase: "atalho_picarra" },
  { inicio: 23.06, fim: 29.60, fase: "curva_sangradouro" },
  { inicio: 29.60, fim: 45.86, fase: "farol_figura_encolhida" },
  { inicio: 45.86, fim: 55.78, fase: "parar_moto_passos" },
  { inicio: 55.78, fim: 73.18, fase: "levantar_sem_maos_virar_cabeca" },
  { inicio: 73.18, fim: 78.00, fase: "cta_final" }
];

if (Array.isArray(roteiro.cenas) && roteiro.cenas.length > 0) {
  const nCenas = roteiro.cenas.length;
  roteiro.cenas = roteiro.cenas.map((cena, i) => {
    const bIni = Math.min(blocosNarrativos.length - 1, Math.floor((i * blocosNarrativos.length) / nCenas));
    const bFim = Math.min(blocosNarrativos.length - 1, Math.max(bIni, Math.floor(((i + 1) * blocosNarrativos.length) / nCenas) - 1));
    const inicio = i === 0 ? 0.0 : blocosNarrativos[bIni].inicio;
    const fim = i === nCenas - 1 ? duracaoTotal : blocosNarrativos[bFim].fim;
    const trecho = segmentos
      .filter((s) => s.fim > inicio && s.inicio < fim)
      .map((s) => s.texto)
      .join(" ");

    const atualizada = { ...cena };
    if ("inicio" in atualizada || !("t" in atualizada)) atualizada.inicio = Number(inicio.toFixed(2));
    if ("t" in atualizada) atualizada.t = Number(inicio.toFixed(2));
    if ("fim" in atualizada) atualizada.fim = Number(fim.toFixed(2));
    if ("duracao" in atualizada) atualizada.duracao = Number(Math.max(0.5, fim - inicio).toFixed(2));
    atualizada.narracaoTrecho = trecho;
    return atualizada;
  });
}

fs.writeFileSync(roteiroPath, JSON.stringify(roteiro, null, 2), "utf8");

let html = fs.readFileSync(palcoPath, "utf8");
if (!html.includes("legenda-whisper-box")) {
  const legendaHook = `
  const boxLegenda = document.createElement("div");
  boxLegenda.id = "legenda-whisper-box";
  boxLegenda.style.cssText = "position:fixed;bottom:68px;left:50%;transform:translateX(-50%);z-index:99998;max-width:82vw;background:rgba(2,6,23,0.82);color:#f8fafc;border:1px solid rgba(56,189,248,0.35);padding:10px 18px;border-radius:8px;font:600 18px/1.35 system-ui,sans-serif;text-align:center;text-shadow:0 2px 6px #000;pointer-events:none;transition:opacity 0.12s;";
  boxLegenda.style.opacity = "0";
  document.body.appendChild(boxLegenda);
`;
  const legendaTick = `
    if (roteiro && Array.isArray(roteiro.legendas)) {
      const atual = roteiro.legendas.find((l) => t >= l.inicio && t <= l.fim + 0.15);
      if (atual && atual.texto) {
        boxLegenda.textContent = atual.texto;
        boxLegenda.style.opacity = "1";
      } else {
        boxLegenda.style.opacity = "0";
      }
    }
`;
  html = html.replace("document.body.appendChild(badge);", "document.body.appendChild(badge);\n" + legendaHook);
  html = html.replace("sincronizarFaixa(audioSfx, t, pausado);", "sincronizarFaixa(audioSfx, t, pausado);\n" + legendaTick);
  fs.writeFileSync(palcoPath, html, "utf8");
}

console.log("=== ROTEIRO MODULADO (78s) ===");
console.log(JSON.stringify(roteiro, null, 2));
console.log("\n=== CENARIO (cenarios/paredao_acude.js) ===");
console.log(fs.readFileSync("cenarios/paredao_acude.js", "utf8"));