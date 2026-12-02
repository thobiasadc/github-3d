import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const pastaLib = path.resolve("assets/sfx_biblioteca");
const roteiroPath = path.resolve("roteiros/acude_pt1.json");
const saidaSfx = path.resolve("assets/audio/acude_pt1_sfx.wav");
const narracaoPath = path.resolve("assets/audio/narracao_pt1_acude.wav");

function acharArquivoPorTrecho(trecho) {
  const alvo = trecho.toLowerCase();
  let encontrado = null;
  function buscar(dir) {
    if (encontrado || !fs.existsSync(dir)) return;
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) buscar(full);
      else if (full.toLowerCase().includes(alvo)) {
        encontrado = full;
        return;
      }
    }
  }
  buscar(pastaLib);
  return encontrado;
}

// Selecao curada dos melhores arquivos reais do seu pacote 1000+UR.FASTEDITOR SFX
const droneGrave = acharArquivoPorTrecho("DEEP DRONE (32).wav");
const whooshSuspense = acharArquivoPorTrecho("Whoosh low slow suspense_BLASTWAVEFX_09971.mp3");
const boomImpacto = acharArquivoPorTrecho("BOOM IMPACT (23).wav");
const braamTensao = acharArquivoPorTrecho("critical-tension-cinematic-braam-impact-184273.mp3");
const stingerTerror = acharArquivoPorTrecho("gd_salman-tension-stinger-ambience-355381.mp3");
const gritoTerror = acharArquivoPorTrecho("jusatti890-scream-horror-sfx-490908.mp3");

console.log("=== SFX REAIS SELECIONADOS DO SEU PACOTE ===");
console.log("Drone sombrio :", droneGrave || "(nao achado)");
console.log("Whoosh frio   :", whooshSuspense || "(nao achado)");
console.log("Boom impacto  :", boomImpacto || "(nao achado)");
console.log("Braam tensao  :", braamTensao || "(nao achado)");
console.log("Stinger final :", stingerTerror || "(nao achado)");

const args = ["-y"];
const filtros = [];
const labels = [];
let idx = 0;

// Camada 1: Motor da moto andando na picarra (0s -> 49.5s, reduzindo rotacao na freada aos 47s)
args.push("-f", "lavfi", "-t", "50.0", "-i", "anoisesrc=color=brown:amplitude=0.18:sample_rate=44100");
filtros.push(
  `[${idx}:a]lowpass=f=185,tremolo=f=14:d=0.45,afade=t=in:st=0:d=0.6,afade=t=out:st=47.5:d=2.2,volume=0.55[${"s" + idx}]`
);
labels.push(`[s${idx}]`);
idx++;

// Camada 2: Grilos da noite (0s -> 23.06s, cortando seco quando voce diz "os grilos pararam de cantar de uma vez")
args.push("-f", "lavfi", "-t", "23.06", "-i", "sine=frequency=4350:sample_rate=44100");
filtros.push(
  `[${idx}:a]tremolo=f=19:d=0.95,highpass=f=3600,afade=t=in:st=0:d=0.4,afade=t=out:st=22.95:d=0.10,volume=0.065[s${idx}]`
);
labels.push(`[s${idx}]`);
idx++;

// Camada 3: Freada da moto na picarra (47.2s -> 49.8s)
args.push("-f", "lavfi", "-t", "2.6", "-i", "anoisesrc=color=pink:amplitude=0.35:sample_rate=44100");
filtros.push(
  `[${idx}:a]bandpass=f=950:w=700,afade=t=in:st=0:d=0.15,afade=t=out:st=1.4:d=1.1,volume=0.45,adelay=47200|47200[s${idx}]`
);
labels.push(`[s${idx}]`);
idx++;

// Camada 4: Dois passos na poeira (52.2s e 53.3s)
args.push("-f", "lavfi", "-t", "0.35", "-i", "anoisesrc=color=brown:amplitude=0.6:sample_rate=44100");
filtros.push(
  `[${idx}:a]bandpass=f=420:w=380,afade=t=in:st=0:d=0.03,afade=t=out:st=0.12:d=0.22,volume=0.85,adelay=52200|52200[s${idx}]`
);
labels.push(`[s${idx}]`);
idx++;

args.push("-f", "lavfi", "-t", "0.35", "-i", "anoisesrc=color=brown:amplitude=0.6:sample_rate=44100");
filtros.push(
  `[${idx}:a]bandpass=f=400:w=360,afade=t=in:st=0:d=0.03,afade=t=out:st=0.12:d=0.22,volume=0.85,adelay=53300|53300[s${idx}]`
);
labels.push(`[s${idx}]`);
idx++;

// Camadas reais da sua pasta 1000+UR.FASTEDITOR SFX
const camadasReais = [
  { arq: whooshSuspense, inicio: 23.06, duracao: 6.5, volume: 0.55, loop: false },
  { arq: droneGrave,     inicio: 23.50, duracao: 54.0, volume: 0.42, loop: true },
  { arq: boomImpacto,    inicio: 55.78, duracao: 5.0, volume: 0.85, loop: false },
  { arq: braamTensao,    inicio: 61.74, duracao: 7.0, volume: 0.72, loop: false },
  { arq: stingerTerror,  inicio: 68.22, duracao: 9.2, volume: 0.85, loop: false },
  { arq: gritoTerror,    inicio: 70.50, duracao: 6.5, volume: 0.38, loop: false }
];

for (const c of camadasReais) {
  if (!c.arq) continue;
  if (c.loop) args.push("-stream_loop", "-1");
  args.push("-i", c.arq);
  const delayMs = Math.round(c.inicio * 1000);
  const fadeOut = Math.max(0.2, c.duracao - 0.4);
  filtros.push(
    `[${idx}:a]atrim=0:${c.duracao},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.12,afade=t=out:st=${fadeOut}:d=0.4,volume=${c.volume},adelay=${delayMs}|${delayMs}[s${idx}]`
  );
  labels.push(`[s${idx}]`);
  idx++;
}

let filterComplex = filtros.join(";") + `;${labels.join("")}amix=inputs=${labels.length}:duration=longest:normalize=0[sfxraw]`;

if (fs.existsSync(narracaoPath)) {
  args.push("-i", narracaoPath);
  filterComplex += `;[sfxraw][${idx}:a]sidechaincompress=threshold=0.03:ratio=2.6:attack=20:release=220[sfxout]`;
} else {
  filterComplex += `;[sfxraw]anull[sfxout]`;
}

args.push("-filter_complex", filterComplex, "-map", "[sfxout]", "-t", "78.0", "-ar", "44100", "-ac", "2", saidaSfx);
execFileSync("ffmpeg", args, { stdio: "inherit" });

const roteiro = JSON.parse(fs.readFileSync(roteiroPath, "utf8"));
roteiro.sfx = "/assets/audio/acude_pt1_sfx.wav";
fs.writeFileSync(roteiroPath, JSON.stringify(roteiro, null, 2), "utf8");
console.log("\nSUCESSO: Trilha SFX hibrida (foley + 1000+UR.FASTEDITOR SFX) pronta em assets/audio/acude_pt1_sfx.wav!");