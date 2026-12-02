import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const EXTS = new Set([".wav", ".mp3", ".ogg", ".m4a", ".flac", ".aac"]);
const normalizar = (s) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[_\-\.\/\\]+/g, " ").replace(/\s+/g, " ").trim();

function obterDuracao(fullPath) {
  try {
    const out = execFileSync("ffprobe", [
      "-v", "error", "-show_entries", "format=duration",
      "-of", "default=noprint_wrappers=1:nokey=1", fullPath
    ], { encoding: "utf8" }).trim();
    const n = parseFloat(out);
    return Number.isFinite(n) ? `${n.toFixed(1)}s` : "?";
  } catch {
    return "?";
  }
}

function escanearPasta(baseDir) {
  const pastas = new Map();
  const arquivos = [];
  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) walk(full);
      else if (EXTS.has(path.extname(item.name).toLowerCase())) {
        const rel = path.relative(baseDir, full);
        const dirRel = path.dirname(rel) === "." ? "(raiz)" : path.dirname(rel);
        pastas.set(dirRel, (pastas.get(dirRel) || 0) + 1);
        arquivos.push({ full, rel, nome: item.name, tokens: normalizar(rel) });
      }
    }
  }
  walk(baseDir);
  return { pastas, arquivos };
}

const trilhas = escanearPasta(path.resolve("assets/trilhas"));
const sfx = escanearPasta(path.resolve("assets/sfx_biblioteca"));

console.log("=========================================================");
console.log(`1. TRILHAS SONORAS (assets/trilhas): ${trilhas.arquivos.length} ARQUIVOS`);
console.log("=========================================================");
for (const t of trilhas.arquivos) {
  console.log(`  - [${obterDuracao(t.full).padStart(6, " ")}] ${t.rel}`);
}

console.log("\n=========================================================");
console.log(`2. BIBLIOTECA SFX (assets/sfx_biblioteca): ${sfx.arquivos.length} ARQUIVOS EM ${sfx.pastas.size} PASTAS`);
console.log("=========================================================");
for (const [pasta, qtd] of [...sfx.pastas.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  [${qtd.toString().padStart(4, " ")} arqs] ${pasta}`);
}

// Busca candidatos reais para os sons de foley e terror do acude_pt1
const buscas = [
  { label: "Moto / Motor / Veiculo", kws: ["moto", "motorcycle", "motorbike", "engine", "motor", "bike", "vehicle", "rev", "idle", "drive"] },
  { label: "Grilos / Noite / Natureza", kws: ["cricket", "grilo", "night", "noite", "cicada", "insect", "ambience", "ambient", "nature", "forest"] },
  { label: "Freada / Derrapagem / Cascalho", kws: ["skid", "brake", "freio", "gravel", "slide", "tire", "tires", "stop", "drift"] },
  { label: "Choro / Voz / Sussurro", kws: ["cry", "crying", "sob", "sobbing", "choro", "weep", "woman", "female", "girl", "whisper", "breath", "sigh"] },
  { label: "Passos / Terra / Caminhada", kws: ["footstep", "step", "passos", "walk", "walking", "dirt", "gravel", "sand", "grass"] },
  { label: "Vento / Frio / Atmosfera", kws: ["wind", "vento", "breeze", "howl", "cold", "drone", "eerie", "dark", "suspense"] },
  { label: "Impactos / Stingers / Terror", kws: ["boom", "impact", "stinger", "hit", "braam", "subdrop", "riser", "terror", "horror", "scream"] }
];

console.log("\n=========================================================");
console.log("3. MELHORES CANDIDATOS REAIS ENCONTRADOS POR CATEGORIA");
console.log("=========================================================");
for (const b of buscas) {
  const achados = sfx.arquivos
    .map((a) => {
      let score = 0;
      for (const kw of b.kws) {
        if (a.tokens.includes(kw)) score += kw.length * 2;
      }
      return { a, score };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, 6);

  console.log(`\n>> ${b.label} (${achados.length} exibidos):`);
  if (achados.length === 0) console.log("   (nenhum correspondente)");
  for (const { a } of achados) {
    console.log(`   - ${a.rel}`);
  }
}