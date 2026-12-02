import fs from "fs";

const p = "scripts/renderizar.js";
let code = fs.readFileSync(p, "utf8");

// Troca emulacao lenta de CPU (swiftshader) pela GPU nativa do Windows
code = code.replace(
  /"--use-gl=angle",\s*"--use-angle=swiftshader",/g,
  '"--ignore-gpu-blocklist", "--enable-gpu-rasterization",'
);

// Atualiza o progresso a cada 30 frames (1 segundo) em vez de 150
code = code.replace("if (f % 150 === 0 || f === totalFrames - 1)", "if (f % 30 === 0 || f === totalFrames - 1)");

// Usa JPEG qualidade 95 (4x mais rapido no screenshot/disco que PNG gigante)
code = code.replace(/frame_\$\{String\(f\)\.padStart\(5, "0"\)\}\.png/g, 'frame_${String(f).padStart(5, "0")}.jpg');
code = code.replace(/\.screenshot\(\{ path: path\.join\(tmpDir, nomeFrame\) \}\)/g, '.screenshot({ path: path.join(tmpDir, nomeFrame), type: "jpeg", quality: 95 })');
code = code.replace("frame_%05d.png", "frame_%05d.jpg");

fs.writeFileSync(p, code, "utf8");
console.log("scripts/renderizar.js otimizado com GPU nativa + progresso segundo a segundo!");