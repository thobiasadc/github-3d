import fs from "node:fs";
import path from "node:path";

const SAMPLE_RATE = 44100;
const DURACAO = 52.0;
const TOTAL_SAMPLES = Math.floor(SAMPLE_RATE * DURACAO);

const bufL = new Float32Array(TOTAL_SAMPLES);
const bufR = new Float32Array(TOTAL_SAMPLES);

let seed = 1337;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2 - 1;
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

// Filtros simples (low-pass) para suavizar ruidos
let lpVento = 0;
let lpCascalho = 0;
let lpMotor = 0;
let lpChoro = 0;
let lpSub = 0;

let faseMotor = 0;

for (let i = 0; i < TOTAL_SAMPLES; i++) {
  const t = i / SAMPLE_RATE;
  let sL = 0;
  let sR = 0;

  // 1. VENTO SECO NOTURNO (continuo, mais gelado apos 12.5s)
  const ruido = rand();
  lpVento = lpVento * 0.985 + ruido * 0.015;
  const rajada = 0.55 + 0.45 * Math.sin(t * 0.65) * Math.sin(t * 0.23);
  const volVento = t < 12.5 ? 0.14 : 0.20;
  sL += lpVento * rajada * volVento;
  sR += lpVento * rajada * volVento * 0.95;

  // 2. GRILOS DO SERTAO (0.0s -> 12.5s, cortam de uma vez aos 12.5s)
  if (t < 12.5) {
    const fadeGrilo = t > 12.2 ? (12.5 - t) / 0.3 : 1.0;
    const ciclo1 = (t * 2.2) % 1;
    const pulso1 = ciclo1 < 0.35 ? Math.sin(ciclo1 * Math.PI * 18) * 0.5 + 0.5 : 0;
    const grilo1 = Math.sin(2 * Math.PI * 4350 * t) * pulso1 * 0.045 * fadeGrilo;

    const ciclo2 = ((t + 0.37) * 1.7) % 1;
    const pulso2 = ciclo2 < 0.28 ? Math.sin(ciclo2 * Math.PI * 22) * 0.5 + 0.5 : 0;
    const grilo2 = Math.sin(2 * Math.PI * 4820 * t) * pulso2 * 0.032 * fadeGrilo;

    sL += grilo1 * 0.8 + grilo2 * 0.3;
    sR += grilo1 * 0.3 + grilo2 * 0.85;
  }

  // 3. MOTOR DA MOTO (0.0s-16.5s alta velocidade, 16.5s-25.5s freando, 25.5s-52.0s marcha lenta)
  let rpmHz = 56;
  let volMotor = 0.22;
  if (t < 16.5) {
    rpmHz = 58 + Math.sin(t * 1.3) * 3.5;
    volMotor = 0.24;
  } else if (t < 25.5) {
    const u = (t - 16.5) / 9.0;
    rpmHz = 58 - u * 40; // Desacelera ate 18Hz (marcha lenta)
    volMotor = 0.24 - u * 0.12;
  } else {
    rpmHz = 17.5 + Math.sin(t * 5.0) * 0.8;
    volMotor = 0.095;
  }

  faseMotor += (2 * Math.PI * rpmHz) / SAMPLE_RATE;
  const pulsoEscape =
    Math.sin(faseMotor) * 0.55 +
    Math.sin(faseMotor * 2.0) * 0.30 +
    Math.sin(faseMotor * 3.0) * 0.15 +
    (rand() * 0.18);
  lpMotor = lpMotor * 0.86 + pulsoEscape * 0.14;
  sL += lpMotor * volMotor;
  sR += lpMotor * volMotor;

  // 4. PNEU NA PICARRA / FREIO NO CASCALHO (0.0s -> 25.5s)
  if (t < 25.5) {
    const freando = t >= 16.5 && t <= 25.2;
    const volPicarra = freando ? 0.18 * (1 - (t - 16.5) / 9.0) + 0.06 : 0.07;
    lpCascalho = lpCascalho * 0.72 + ruido * 0.28;
    const graos = Math.abs(ruido) > 0.96 ? ruido * 0.22 : 0;
    const somPicarra = (lpCascalho + graos) * volPicarra;
    sL += somPicarra;
    sR += somPicarra;
  }

  // 5. CHORO ABAFADO DISTANTE (16.5s -> 33.5s, corta seco em 33.5s)
  if (t >= 16.5 && t < 33.5) {
    const envEntrada = Math.min(1, (t - 16.5) / 2.0);
    const soluco = Math.pow(Math.max(0, Math.sin((t - 16.5) * 3.8)), 2.2);
    const freqVoz = 340 + Math.sin(t * 7.5) * 28 - soluco * 45;
    const voz =
      Math.sin(2 * Math.PI * freqVoz * t) * 0.55 +
      Math.sin(2 * Math.PI * freqVoz * 2.01 * t) * 0.28 +
      ruido * 0.08;
    lpChoro = lpChoro * 0.82 + voz * 0.18;
    const volChoro = 0.14 * envEntrada * (0.25 + 0.75 * soluco);
    // Levemente a esquerda (onde esta a cerca)
    sL += lpChoro * volChoro * 1.15;
    sR += lpChoro * volChoro * 0.65;
  }

  // 6. PASSOS NA PICARRA (28.5s -> 33.5s)
  if (t >= 28.5 && t < 33.2) {
    const passoT = (t - 28.5) % 0.78;
    if (passoT < 0.14) {
      const envPasso = Math.sin((passoT / 0.14) * Math.PI);
      const impacto = (ruido * 0.65 + Math.sin(2 * Math.PI * 95 * passoT) * 0.5) * envPasso * 0.30;
      sL += impacto;
      sR += impacto;
    }
  }

  // 7. CORTE SECO DO CHORO / ESTALO DE RADIO (33.5s)
  if (t >= 33.5 && t < 34.4) {
    const dt = t - 33.5;
    const click = dt < 0.025 ? rand() * (1 - dt / 0.025) * 0.45 : 0;
    const subHit = Math.sin(2 * Math.PI * (65 - dt * 35) * dt) * Math.exp(-dt * 4.2) * 0.55;
    sL += click + subHit;
    sR += click + subHit;
  }

  // 8. DRONE DE TERROR CRESCENTE (37.5s -> 52.0s) + IMPACTO REVELACAO (44.5s)
  if (t >= 37.5) {
    const u = Math.min(1, (t - 37.5) / 10.0);
    const drone =
      Math.sin(2 * Math.PI * 46 * t) * 0.30 +
      Math.sin(2 * Math.PI * 47.4 * t) * 0.25 +
      Math.sin(2 * Math.PI * 92.5 * t) * 0.12;
    const tensaoAguda = Math.sin(2 * Math.PI * (620 + u * 240) * t) * 0.045 * u * u;
    lpSub = lpSub * 0.90 + (drone + tensaoAguda) * 0.10;
    const volDrone = 0.42 * u;
    sL += lpSub * volDrone;
    sR += lpSub * volDrone;
  }

  if (t >= 44.5 && t < 47.0) {
    const dt = t - 44.5;
    const boom = Math.sin(2 * Math.PI * (52 - dt * 14) * dt) * Math.exp(-dt * 1.8) * 0.65;
    const metal = Math.sin(2 * Math.PI * 880 * dt) * Math.exp(-dt * 3.5) * 0.12;
    sL += boom + metal;
    sR += boom + metal;
  }

  // Soft-clipping leve para nunca estourar
  bufL[i] = Math.tanh(sL * 1.15);
  bufR[i] = Math.tanh(sR * 1.15);
}

// Escreve arquivo WAV PCM 16-bit estereo
fs.mkdirSync("assets/audio", { recursive: true });
const numChannels = 2;
const bitsPerSample = 16;
const dataSize = TOTAL_SAMPLES * numChannels * (bitsPerSample / 8);
const wav = Buffer.alloc(44 + dataSize);

wav.write("RIFF", 0);
wav.writeUInt32LE(36 + dataSize, 4);
wav.write("WAVE", 8);
wav.write("fmt ", 12);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(numChannels, 22);
wav.writeUInt32LE(SAMPLE_RATE, 24);
wav.writeUInt32LE(SAMPLE_RATE * numChannels * (bitsPerSample / 8), 28);
wav.writeUInt16LE(numChannels * (bitsPerSample / 8), 32);
wav.writeUInt16LE(bitsPerSample, 34);
wav.write("data", 36);
wav.writeUInt32LE(dataSize, 40);

let offset = 44;
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  const l = Math.round(clamp(bufL[i], -1, 1) * 32767);
  const r = Math.round(clamp(bufR[i], -1, 1) * 32767);
  wav.writeInt16LE(l, offset);
  wav.writeInt16LE(r, offset + 2);
  offset += 4;
}

const outPath = path.join("assets", "audio", "acude_pt1_sfx.wav");
fs.writeFileSync(outPath, wav);
console.log(`[OK] Efeitos sonoros gerados em ${outPath} (${(wav.length / 1024 / 1024).toFixed(2)} MB)`);

