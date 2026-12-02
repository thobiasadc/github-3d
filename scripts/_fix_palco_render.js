import fs from "fs";

const p = "engine/palco.html";
let html = fs.readFileSync(p, "utf8");

// Garante que no modo ?render=1 nenhum botao, badge ou aviso de erro HTML apareca na tela
const estiloRenderLimpo = `
<style id="estilo-render-limpo">
  body.modo-render *:not(canvas):not(html):not(body) {
    display: none !important;
    opacity: 0 !important;
    visibility: hidden !important;
  }
</style>
<script>
  if (location.search.includes("render=1")) {
    document.addEventListener("DOMContentLoaded", () => document.body.classList.add("modo-render"));
    if (document.body) document.body.classList.add("modo-render");
  }
</script>
`;

if (!html.includes("estilo-render-limpo")) {
  html = html.replace("</head>", estiloRenderLimpo + "\n</head>");
}

// Garante que atualizarLegendaDinamica1Linha(t) rode tambem dentro de window.renderizarInstante(t)
if (!html.includes("__CHAMADA_LEGENDA_RENDER__")) {
  html = html.replace(
    "window.renderizarInstante = async function (t) {",
    `window.renderizarInstante = async function (t) {
    // __CHAMADA_LEGENDA_RENDER__
    document.body.classList.add("modo-render");
    if (typeof atualizarLegendaDinamica1Linha === "function") atualizarLegendaDinamica1Linha(t);`
  );
}

fs.writeFileSync(p, html, "utf8");
console.log("engine/palco.html atualizado: zero UI/erros na tela e legenda sincronizada no renderizarInstante.");