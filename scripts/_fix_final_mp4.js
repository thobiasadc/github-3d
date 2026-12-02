import fs from "fs";

const p = "engine/palco.html";
let html = fs.readFileSync(p, "utf8");

// Remove o estilo anterior para substituir por uma regra completa e limpa
html = html.replace(/<style id="estilo-render-limpo">[\s\S]*?<\/script>\s*/g, "");

const blocoRenderLimpo = `
<style id="estilo-render-limpo">
  body.modo-render button,
  body.modo-render input,
  body.modo-render div[style*="right:"],
  body.modo-render div[style*="right :"] {
    display: none !important;
    opacity: 0 !important;
    visibility: hidden !important;
  }
  #canvas-legenda-dinamica {
    z-index: 9999 !important;
  }
</style>
<script>
  if (location.search.includes("render=1")) {
    document.addEventListener("DOMContentLoaded", () => document.body.classList.add("modo-render"));
    if (document.body) document.body.classList.add("modo-render");
  }
</script>
`;

html = html.replace("</head>", blocoRenderLimpo + "\n</head>");

// Garante que window.carregarRoteiro exponha o roteiro em window.__ROTEIRO_ATUAL__
if (!html.includes("window.__ROTEIRO_ATUAL__")) {
  html = html.replace(
    "window.carregarRoteiro = async function (dados) {",
    "window.carregarRoteiro = async function (dados) {\n    window.__ROTEIRO_ATUAL__ = dados;"
  );
}

// Faz atualizarLegendaDinamica1Linha ler de window.__ROTEIRO_ATUAL__ (funciona no preview E no render)
html = html.replace(
  /const lista = \(typeof roteiro !== "undefined" && roteiro && Array\.isArray\(roteiro\.legendasDinamicas\)\)\s*\? roteiro\.legendasDinamicas\s*: \[\];/,
  `const rAtivo = window.__ROTEIRO_ATUAL__ || (typeof roteiro !== "undefined" ? roteiro : null);
    const lista = (rAtivo && Array.isArray(rAtivo.legendasDinamicas)) ? rAtivo.legendasDinamicas : [];`
);

fs.writeFileSync(p, html, "utf8");
console.log("engine/palco.html corrigido: zero caixinha de erro e legenda dinamica conectada ao render!");