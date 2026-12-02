import { criarCenarioEstradaSertao } from "/cenarios/estrada_sertao.js";
import { criarCenarioInteriorCabana } from "/cenarios/interior_cabana.js";
import { criarCenarioParedaoAcude } from "/cenarios/paredao_acude.js";
import { criarCenarioParedaoAcudePt2 } from "/cenarios/paredao_acude_pt2.js";

export function carregarCenario(scene, nome) {
  if (nome === "interior_cabana") return criarCenarioInteriorCabana(scene);
  if (nome === "paredao_acude") return criarCenarioParedaoAcude(scene);
  if (nome === "paredao_acude_pt2") return criarCenarioParedaoAcudePt2(scene);
  return criarCenarioEstradaSertao(scene);
}
