import fs from "fs";

const whisperPath = "roteiros/acude_pt1_whisper.json";
const roteiroPath = "roteiros/acude_pt1.json";
const palcoPath = "engine/palco.html";

if (!fs.existsSync(whisperPath)) {
  throw new Error("Arquivo roteiros/acude_pt1_whisper.json nao foi gerado.");
}

const wData = JSON.parse(fs.readFileSync(whisperPath, "utf8"));
const roteiro = JSON.parse(fs.readFileSync(roteiroPath, "utf8"));

let segmentos = [];
if (Array.isArray(wData.segmentos) || Array.isArray(wData.segments)) {
  const raw = wData.segmentos || wData.segments;
  segmentos = raw.map((s) => ({
    inicio: Number((s.inicio ?? s.start ?? 0).toFixed(2)),
    fim: Number((s.fim ?? s.end ?? 0).toFixed(2)),
    texto: (s.texto || s.text || "").trim()
  }));
} else if (Array.isArray(wData.transcription)) {
  segmentos = wData.transcription.map((item) => ({
    inicio: Number(((item.offsets?.from ?? 0) / 1000).toFixed(2)),
    fim: Number(((item.offsets?.to ?? 0) / 1000).toFixed(2)),
    texto: (item.text || "").trim()
  }));
}

const duracaoTotal = wData.duracao || (segmentos.length ? segmentos[segmentos.length - 1].fim : roteiro.duracao || 30);

roteiro.duracao = duracaoTotal;
roteiro.narracao = "/assets/audio/narracao_pt1_acude.wav";
roteiro.sfx = "/assets/audio/acude_pt1_sfx.wav";
roteiro.legendas = segmentos.filter((s) => s.texto);

if (Array.isArray(roteiro.cenas) && roteiro.cenas.length > 0 && segmentos.length > 0) {
  const nCenas = roteiro.cenas.length;
  const nSegs = segmentos.length;

  roteiro.cenas = roteiro.cenas.map((cena, i) => {
    const segIdxIni = Math.min(nSegs - 1, Math.floor((i * nSegs) / nCenas));
    const segIdxFim = Math.min(nSegs - 1, Math.max(segIdxIni, Math.floor(((i + 1) * nSegs) / nCenas) - 1));

    const inicio = i === 0 ? 0 : segmentos[segIdxIni].inicio;
    const fim = i === nCenas - 1 ? duracaoTotal : segmentos[segIdxFim].fim;
    const trechoFala = segmentos.slice(segIdxIni, segIdxFim + 1).map((s) => s.texto).join(" ");

    const atualizada = { ...cena };
    if ("inicio" in atualizada || !("t" in atualizada)) atualizada.inicio = Number(inicio.toFixed(2));
    if ("t" in atualizada) atualizada.t = Number(inicio.toFixed(2));
    if ("fim" in atualizada) atualizada.fim = Number(fim.toFixed(2));
    if ("duracao" in atualizada) atualizada.duracao = Number(Math.max(0.5, fim - inicio).toFixed(2));
    atualizada.narracaoTrecho = trechoFala;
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

console.log("\n=== ROTEIRO MODULADO PELO WHISPER ===");
console.log(JSON.stringify(roteiro, null, 2));
console.log("\n=== CENARIO (cenarios/paredao_acude.js) ===");
console.log(fs.readFileSync("cenarios/paredao_acude.js", "utf8"));