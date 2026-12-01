import { criarCenarioEstradaSertao } from "/cenarios/estrada_sertao.js";
import { criarCenarioInteriorCabana } from "/cenarios/interior_cabana.js";

const catalogo = {
  estrada_sertao: criarCenarioEstradaSertao,
  interior_cabana: criarCenarioInteriorCabana
};

export function carregarCenario(scene, nome = "estrada_sertao") {
  const construtor = catalogo[nome] || catalogo.estrada_sertao;
  return construtor(scene);
}