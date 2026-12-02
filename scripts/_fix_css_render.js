import fs from "fs";

const p = "engine/palco.html";
let html = fs.readFileSync(p, "utf8");

html = html.replace(
  /body\.modo-render \*:not\(canvas\):not\(html\):not\(body\) \{[\s\S]*?\}/,
  `body.modo-render button,
  body.modo-render input,
  body.modo-render #badge-audio-status,
  body.modo-render .controles {
    display: none !important;
  }`
);

fs.writeFileSync(p, html, "utf8");
console.log("CSS do modo-render corrigido: palco 3D e legenda 100% visiveis, sem botoes nem badge.");