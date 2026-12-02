import fs from "fs";

const p = "engine/palco.html";
let html = fs.readFileSync(p, "utf8");

html = html.replace(
  /Impact,\s*"Arial Black",\s*"Segoe UI Black",\s*sans-serif/g,
  'system-ui, -apple-system, "Segoe UI", sans-serif'
);
html = html.replace(/"Courier New",\s*Consolas,\s*monospace/g, 'system-ui, -apple-system, "Segoe UI", sans-serif');
html = html.replace(/let fontSize = 56;/g, "let fontSize = 50;");
html = html.replace(/ctxLegenda\.lineWidth = Math\.round\(fontSize \* 0\.16\);/g, "ctxLegenda.lineWidth = 10;");
html = html.replace(/ctxLegenda\.shadowBlur = 8;\s*ctxLegenda\.shadowOffsetY = 5;/g, "ctxLegenda.shadowBlur = 10;\n    ctxLegenda.shadowOffsetY = 3;");

fs.writeFileSync(p, html, "utf8");
console.log("Fonte original restaurada no engine/palco.html.");