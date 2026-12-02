import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const pastaTrilhas = path.resolve("assets/trilhas");
const pastaLib = path.resolve("assets/sfx_biblioteca");
const roteiroPath = path.resolve("roteiros/acude_pt1.json");
const saidaSfx = path.resolve("assets/audio/acude_pt1_sfx.wav");
const narracaoPath = path.resolve("assets/audio/narracao_pt1_acude.wav");

function acharArquivo(baseDir, trecho) {
  const alvo = trecho.toLowerCase();
  let achado = null;
  function walk(dir) {
    if (achado || !fs.existsSync(dir)) return;
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) walk(full);
      else if (full.toLowerCase().includes(alvo)) {
        achado = full;
        return;
      }
    }
  }
  walk(baseDir);
  return achado;
}

const ato01 = acharArquivo(pastaTrilhas, "ato01");
const ato02 = acharArquivo(pastaTrilhas, "ato02");
const ato03 = acharArquivo(pastaTrilhas, "ato03");

const grilosNoite = acharArquivo(pastaLib, "Crickets Chirping -  Country Night.MP3") || acharArquivo(pastaLib, "Crickets Chirping - Country Night 2.MP3");
const whooshFrio = acharArquivo(pastaLib, "Whoosh low slow suspense_BLASTWAVEFX_09971.mp3");
const rumbleAr = acharArquivo(pastaLib, "RUMBLE AMBIENT (10).wav");
const suspiroMulher = acharArquivo(pastaLib, "Gasp - Female 1.MP3");
const passosPoeira = acharArquivo(pastaLib, "Footsteps - Creepy.MP3") || acharArquivo(pastaLib, "Footsteps.MP3");
const boomCorte = acharArquivo(pastaLib, "BOOM IMPACT (23).wav");
const braamLevantar = acharArquivo(pastaLib, "critical-tension-cinematic-braam-impact-184273.mp3");
const riserSubida = acharArquivo(pastaLib, "Riser Dark.wav") || acharArquivo(pastaLib, "360-riser-impact-370401.mp3");
const subdropPescoco = acharArquivo(pastaLib, "Subdrop") || acharArquivo(pastaLib, "BOOM IMPACT (23).wav");
const gritoDistante = acharArquivo(pastaLib, "jusatti890-scream-horror-sfx-490908.mp3");
const stingerFarol = acharArquivo(pastaLib, "gd_salman-tension-stinger-ambience-355381.mp3");

const trilhas = [
  { nome: "Trilha Ato 01 (0.00s -> 30.20s)", arq: ato01, inicio: 0.0,   duracao: 30.20, volume: 0.24, fadeIn: 0.6, fadeOut: 1.0 },
  { nome: "Trilha Ato 02 (29.20s -> 56.20s)", arq: ato02, inicio: 29.20, duracao: 27.00, volume: 0.26, fadeIn: 1.0, fadeOut: 0.8 },
  { nome: "Trilha Ato 03 (55.78s -> 78.00s)", arq: ato03, inicio: 55.78, duracao: 22.22, volume: 0.30, fadeIn: 0.4, fadeOut: 1.5 }
];

const efeitos = [
  { nome: "Grilos da noite cortando seco aos 23.06s", arq: grilosNoite, inicio: 0.0,   duracao: 23.06, volume: 0.34, fadeIn: 0.4, fadeOut: 0.08, loop: true },
  { nome: "Ar esfriando na curva do sangradouro",      arq: whooshFrio,  inicio: 23.06, duracao: 6.40,  volume: 0.48, fadeIn: 0.1, fadeOut: 0.50, loop: false },
  { nome: "Atmosfera grave noturna apos os grilos",    arq: rumbleAr,    inicio: 23.20, duracao: 32.50, volume: 0.25, fadeIn: 0.8, fadeOut: 0.60, loop: true },
  { nome: "Respiracao/choro baixo perto da cerca",     arq: suspiroMulher, inicio: 37.50, duracao: 3.20, volume: 0.32, fadeIn: 0.3, fadeOut: 0.30, loop: false },
  { nome: "Dois passos na poeira chamando por ajuda",  arq: passosPoeira, inicio: 52.20, duracao: 3.55, volume: 0.68, fadeIn: 0.08, fadeOut: 0.25, loop: false },
  { nome: "Corte seco + impacto grave (55.78s)",       arq: boomCorte,   inicio: 55.78, duracao: 5.20,  volume: 0.78, fadeIn: 0.02, fadeOut: 0.60, loop: false },
  { nome: "Braam ao levantar sem apoiar as maos",      arq: braamLevantar, inicio: 61.74, duracao: 6.40, volume: 0.65, fadeIn: 0.15, fadeOut: 0.60, loop: false },
  { nome: "Riser sombrio enquanto ela levanta (61.74s)", arq: riserSubida, inicio: 61.74, duracao: 6.48, volume: 0.68, fadeIn: 0.20, fadeOut: 0.05, loop: false },
  { nome: "Subdrop seco no tranco do pescoco (68.22s)", arq: subdropPescoco, inicio: 68.22, duracao: 4.50, volume: 0.92, fadeIn: 0.01, fadeOut: 0.60, loop: false },
  { nome: "Stinger final ao virar a cabeca ao farol",  arq: stingerFarol, inicio: 68.22, duracao: 9.50, volume: 0.88, fadeIn: 0.05, fadeOut: 0.80, loop: false },
  { nome: "Efeito horror distante na encarada (68.60s)", arq: gritoDistante, inicio: 68.60, duracao: 7.50, volume: 0.42, fadeIn: 0.15, fadeOut: 0.90, loop: false }
];

console.log("=== MIXAGEM 100% REAL (ZERO PROCEDURAL) ===");
[...trilhas, ...efeitos].forEach((item) => {
  console.log(`- [${item.inicio.toFixed(2)}s] ${item.nome}: ${item.arq ? path.basename(item.arq) : "FALTANDO"}`);
});

const args = ["-y"];
const filtros = [];
const labelsTrilha = [];
const labelsSfx = [];
let idx = 0;

for (const tr of trilhas) {
  if (!tr.arq) continue;
  args.push("-i", tr.arq);
  const delayMs = Math.round(tr.inicio * 1000);
  const stOut = Math.max(0.1, tr.duracao - tr.fadeOut).toFixed(2);
  filtros.push(
    `[${idx}:a]aformat=sample_rates=44100:channel_layouts=stereo,atrim=0:${tr.duracao},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=${tr.fadeIn},afade=t=out:st=${stOut}:d=${tr.fadeOut},volume=${tr.volume},adelay=${delayMs}|${delayMs}[t${idx}]`
  );
  labelsTrilha.push(`[t${idx}]`);
  idx++;
}

for (const ef of efeitos) {
  if (!ef.arq) continue;
  if (ef.loop) args.push("-stream_loop", "-1");
  args.push("-i", ef.arq);
  const delayMs = Math.round(ef.inicio * 1000);
  const stOut = Math.max(0.05, ef.duracao - ef.fadeOut).toFixed(2);
  filtros.push(
    `[${idx}:a]aformat=sample_rates=44100:channel_layouts=stereo,atrim=0:${ef.duracao},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=${ef.fadeIn},afade=t=out:st=${stOut}:d=${ef.fadeOut},volume=${ef.volume},adelay=${delayMs}|${delayMs}[e${idx}]`
  );
  labelsSfx.push(`[e${idx}]`);
  idx++;
}

const partes = [];
if (labelsTrilha.length > 0) {
  partes.push(`${labelsTrilha.join("")}amix=inputs=${labelsTrilha.length}:duration=longest:normalize=0[bgm]`);
}
if (labelsSfx.length > 0) {
  partes.push(`${labelsSfx.join("")}amix=inputs=${labelsSfx.length}:duration=longest:normalize=0[sfx]`);
}

let busFinal = "";
if (labelsTrilha.length > 0 && labelsSfx.length > 0) {
  partes.push(`[bgm][sfx]amix=inputs=2:duration=longest:normalize=0[cama_raw]`);
  busFinal = "[cama_raw]";
} else {
  busFinal = labelsTrilha.length > 0 ? "[bgm]" : "[sfx]";
}

// Ducking automatico sincronizado com a narracao (abaixa trilha/SFX quando voce fala e sobe nas pausas)
if (fs.existsSync(narracaoPath)) {
  args.push("-i", narracaoPath);
  partes.push(
    `[${idx}:a]aformat=sample_rates=44100:channel_layouts=stereo[voz_sc]`,
    `${busFinal}[voz_sc]sidechaincompress=threshold=0.025:ratio=3.5:attack=20:release=260[master_cama]`
  );
  busFinal = "[master_cama]";
}

const filterComplex = [...filtros, ...partes].join(";");
args.push("-filter_complex", filterComplex, "-map", busFinal, "-t", "78.0", "-ar", "44100", "-ac", "2", saidaSfx);

execFileSync("ffmpeg", args, { stdio: "inherit" });

const roteiro = JSON.parse(fs.readFileSync(roteiroPath, "utf8"));
roteiro.sfx = "/assets/audio/acude_pt1_sfx.wav";
if (roteiro.passos) roteiro.passos.ativo = false;
fs.writeFileSync(roteiroPath, JSON.stringify(roteiro, null, 2), "utf8");

console.log("\nCONCLUIDO: Trilha sonora (Ato 01/02/03) + SFX 100% reais mixados com ducking em assets/audio/acude_pt1_sfx.wav!");