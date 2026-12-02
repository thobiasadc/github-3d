import fs from "fs";

const p = "scripts/renderizar.js";
let code = fs.readFileSync(p, "utf8");
if (!code.includes("queimar-legenda.js")) {
  code = code.replace(
    'console.log(`\\nVIDEO PRONTO PARA POSTAR: ${saidaMp4}`);',
    'execFileSync("node", [path.join(raiz, "scripts", "queimar-legenda.js"), episodio], { stdio: "inherit" });\n  console.log(`\\nVIDEO PRONTO PARA POSTAR: ${saidaMp4}`);'
  );
  fs.writeFileSync(p, code, "utf8");
}