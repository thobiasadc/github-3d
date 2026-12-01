import { criarCenarioEstradaSertao } from "/cenarios/estrada_sertao.js";
import { criarCenarioInteriorCabana } from "/cenarios/interior_cabana.js";
import { criarCenarioParedaoAcude } from "/cenarios/paredao_acude.js";

export function carregarCenario(scene, nome) {
  if (nome === "interior_cabana") return criarCenarioInteriorCabana(scene);
  if (nome === "paredao_acude") return criarCenarioParedaoAcude(scene);
  return criarCenarioEstradaSertao(scene);
}