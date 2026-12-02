import fs from "fs";

const p = "cenarios/paredao_acude.js";
let code = fs.readFileSync(p, "utf8");

if (!code.includes("__ACUDE_PT2_MODOS__")) {
  // Insere os 5 dedos de barro seco (visiveis apenas na cena da oficina) e hooks de camera/animacao da Parte 2
  const hookExport = `export function criarCenarioParedaoAcude(scene) {`;
  const initPt2 = `export function criarCenarioParedaoAcude(scene) {
  // __ACUDE_PT2_MODOS__
  const grupoDedosBarro = new THREE.Group();
  const matBarro = new THREE.MeshStandardMaterial({ color: 0x4d3624, roughness: 0.95 });
  for (let i = 0; i < 5; i++) {
    const marca = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.095 + (i === 2 ? 0.02 : 0), 0.015), matBarro);
    marca.position.set(-0.07 + i * 0.034, 0, 0);
    marca.rotation.z = -0.16 + i * 0.06;
    grupoDedosBarro.add(marca);
  }
  grupoDedosBarro.visible = false;
  scene.add(grupoDedosBarro);

  const luzOficinaPt2 = new THREE.PointLight(0xfff2d9, 0, 28);
  luzOficinaPt2.position.set(0, 4.5, 2.5);
  scene.add(luzOficinaPt2);
`;
  code = code.replace(hookExport, initPt2);

  // Intercepta o retorno de atualizar(t, cena, personagens, camera) para executar os planos da Parte 2
  code = code.replace(
    /atualizar\s*\(\s*t\s*,\s*cena\s*,\s*personagens\s*,\s*camera\s*\)\s*\{/,
    `atualizar(t, cena, personagens, camera) {
      const modoPt2 = cena && cena.modo_pt2;
      grupoDedosBarro.visible = false;
      luzOficinaPt2.intensity = 0;
      if (scene.fog) scene.fog.density = 0.028;
      if (scene.background && scene.background.setHex) scene.background.setHex(0x040711);`
  );

  // Antes do fechamento de atualizar(...), aplica movimentos de camera/personagens especificos da Parte 2
  const alvoFimAtualizar = `    }\n  };\n}`;
  const blocoModosPt2 = `
      if (modoPt2 === "rosto_palido") {
        const prot = personagens && personagens.protagonista && personagens.protagonista.grupo;
        const vult = personagens && personagens.vulto && personagens.vulto.grupo;
        if (vult && prot) {
          vult.visible = true;
          vult.position.set(prot.position.x - 0.65, prot.position.y, prot.position.z - 3.4);
          vult.lookAt(prot.position.x, vult.position.y + 1.4, prot.position.z);
          camera.position.set(prot.position.x - 0.25, prot.position.y + 1.52, prot.position.z - 1.15 - ((t % 6) * 0.14));
          camera.lookAt(vult.position.x, vult.position.y + 1.52, vult.position.z);
        }
      } else if (modoPt2 === "passos_arrastados") {
        const prot = personagens && personagens.protagonista && personagens.protagonista.grupo;
        const vult = personagens && personagens.vulto && personagens.vulto.grupo;
        if (vult && prot) {
          const passo = Math.sin(t * 7);
          vult.visible = true;
          vult.position.set(prot.position.x - 0.45, prot.position.y + Math.abs(passo) * 0.04, prot.position.z - 2.3 + Math.sin(t * 0.8) * 0.4);
          vult.rotation.z = passo * 0.09;
          camera.position.set(prot.position.x + 0.45, prot.position.y + 0.62, prot.position.z - 0.6);
          camera.lookAt(vult.position.x, vult.position.y + 0.78, vult.position.z);
        }
      } else if (modoPt2 === "derrapagem_fuga") {
        const prot = personagens && personagens.protagonista && personagens.protagonista.grupo;
        if (prot) {
          const shake = Math.sin(t * 52) * 0.04;
          camera.position.set(prot.position.x + 1.35 + shake, prot.position.y + 0.78, prot.position.z + 1.35);
          camera.lookAt(prot.position.x, prot.position.y + 0.75, prot.position.z - 0.4);
        }
      } else if (modoPt2 === "perseguicao_retrovisor") {
        const prot = personagens && personagens.protagonista && personagens.protagonista.grupo;
        const vult = personagens && personagens.vulto && personagens.vulto.grupo;
        if (prot && vult) {
          vult.visible = true;
          vult.position.set(prot.position.x + 0.22 + Math.sin(t * 14) * 0.18, prot.position.y + Math.abs(Math.sin(t * 18)) * 0.14, prot.position.z + 3.1);
          vult.rotation.set(0.35, 0, Math.sin(t * 16) * 0.18);
          camera.position.set(prot.position.x - 0.52, prot.position.y + 1.36, prot.position.z - 0.75);
          camera.lookAt(vult.position.x, vult.position.y + 1.25, vult.position.z);
        }
      } else if (modoPt2 === "mao_ombro") {
        const prot = personagens && personagens.protagonista && personagens.protagonista.grupo;
        const vult = personagens && personagens.vulto && personagens.vulto.grupo;
        if (prot && vult) {
          vult.visible = true;
          vult.position.set(prot.position.x - 0.42, prot.position.y + 0.05, prot.position.z + 0.72);
          const tremor = Math.sin(t * 58) * 0.045;
          camera.position.set(prot.position.x - 0.12 + tremor, prot.position.y + 1.62, prot.position.z - 0.22);
          camera.lookAt(prot.position.x - 0.25, prot.position.y + 1.42, prot.position.z - 1.3);
        }
      } else if (modoPt2 === "oficina_retrovisor") {
        const prot = personagens && personagens.protagonista && personagens.protagonista.grupo;
        const vult = personagens && personagens.vulto && personagens.vulto.grupo;
        if (vult) vult.visible = false;
        if (scene.background && scene.background.setHex) scene.background.setHex(0x1e222b);
        if (scene.fog) scene.fog.density = 0.005;
        luzOficinaPt2.intensity = 18;
        if (prot) {
          luzOficinaPt2.position.set(prot.position.x, prot.position.y + 3.8, prot.position.z + 1.2);
          grupoDedosBarro.visible = true;
          grupoDedosBarro.position.set(prot.position.x - 0.46, prot.position.y + 1.32, prot.position.z - 0.48);
          grupoDedosBarro.lookAt(prot.position.x - 0.46, prot.position.y + 1.32, prot.position.z + 0.5);
          camera.position.set(prot.position.x - 0.46, prot.position.y + 1.33, prot.position.z - 0.02);
          camera.lookAt(grupoDedosBarro.position.x, grupoDedosBarro.position.y, grupoDedosBarro.position.z);
        }
      }
    }
  };
}`;

  if (code.includes(alvoFimAtualizar)) {
    code = code.replace(alvoFimAtualizar, blocoModosPt2);
  }
  fs.writeFileSync(p, code, "utf8");
  console.log("cenarios/paredao_acude.js atualizado com os modos 3D da Parte 2!");
}