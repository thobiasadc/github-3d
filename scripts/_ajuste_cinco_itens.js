import fs from "fs";

// ============================================================================
// 1. GARANTE OS DOIS RETROVISORES NO GUIDAO EM engine/veiculos.js
// ============================================================================
const pVeiculos = "engine/veiculos.js";
let codeV = fs.readFileSync(pVeiculos, "utf8");

if (!codeV.includes("__DOIS_RETROVISORES__")) {
  const blocoRetrovisores = `
  // __DOIS_RETROVISORES__ - Retrovisor esquerdo e direito no guidao
  if (conjuntoGuidao) {
    const matHasteRetro = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.3 });
    const matCarcacaRetro = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, flatShading: true });
    const matEspelhoRetro = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.12 });

    [-1, 1].forEach((lado) => {
      const grpRetro = new THREE.Group();
      const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.22, 6), matHasteRetro);
      haste.position.set(lado * 0.34, 0.14, 0.02);
      haste.rotation.z = -lado * 0.28;

      const carcaca = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.022), matCarcacaRetro);
      carcaca.position.set(lado * 0.40, 0.24, 0.02);
      carcaca.rotation.y = -lado * 0.18;

      const espelho = new THREE.Mesh(new THREE.PlaneGeometry(0.132, 0.074), matEspelhoRetro);
      espelho.position.set(lado * 0.40, 0.24, 0.032);
      espelho.rotation.y = -lado * 0.18;

      grpRetro.add(haste, carcaca, espelho);
      conjuntoGuidao.add(grpRetro);
    });
  }
  return {`;

  codeV = codeV.replace(/return\s*\{\s*moto\s*,/, blocoRetrovisores + " moto,");
  fs.writeFileSync(pVeiculos, codeV, "utf8");
  console.log("Dois retrovisores adicionados ao guidao em engine/veiculos.js!");
}

// ============================================================================
// 2. ATUALIZA cenarios/paredao_acude.js:
//    - Remove obstaculo (sangradouro) do meio da pista
//    - Adiciona boca abrindo no rosto palido dela
//    - Adiciona particulas de terra voando do pneu traseiro
//    - Abre o enquadramento da fuga (FOV 52, camera afastada)
// ============================================================================
const pCenario = "cenarios/paredao_acude.js";
let codeC = fs.readFileSync(pCenario, "utf8");

// 2.1 Tira o sangradouro do meio da pista (x = 0.8 -> x = 5.8 fora da pista)
codeC = codeC.replace(
  /sangradouro\.position\.set\([^)]+\);/,
  "sangradouro.position.set(5.8, 0.35, -34.0);"
);

// 2.2 Adiciona boca escura animada na cabeca dela + particulas de terra do pneu traseiro
if (!codeC.includes("__BOCA_E_TERRA_PNEU__")) {
  const alvoAncora = "const _alvoMulherLocal = new THREE.Vector3();";
  const objetosExtras = `const _alvoMulherLocal = new THREE.Vector3();
  // __BOCA_E_TERRA_PNEU__
  const bocaMulher = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x050304 })
  );
  bocaMulher.scale.set(0.85, 0.15, 0.45);
  bocaMulher.position.set(0, -0.048, -0.105);
  bocaMulher.visible = false;
  if (mulher && mulher.cabeca) {
    mulher.cabeca.add(bocaMulher);
  }

  // Sistema de particulas de terra/picarra voando do pneu traseiro
  const totalTerra = 160;
  const posTerra = new Float32Array(totalTerra * 3);
  const velTerra = [];
  for (let i = 0; i < totalTerra; i++) {
    velTerra.push({
      vx: (Math.random() - 0.5) * 0.9,
      vy: 0.6 + Math.random() * 1.8,
      vz: 1.8 + Math.random() * 3.4,
      fase: Math.random()
    });
  }
  const geoTerra = new THREE.BufferGeometry();
  geoTerra.setAttribute("position", new THREE.BufferAttribute(posTerra, 3));
  const matTerra = new THREE.PointsMaterial({
    color: 0x8c6239,
    size: 0.065,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const particulasTerra = new THREE.Points(geoTerra, matTerra);
  grupo.add(particulasTerra);`;

  codeC = codeC.replace(alvoAncora, objetosExtras);
}

// 2.3 Atualiza o bloco da Parte 2 com boca abrindo, terra voando do pneu e camera bem aberta na fuga
const inicioBloco = "// FLUXO EXCLUSIVO DA PARTE 2 (quando cena.modo_pt2 esta definido)";
const fimBloco = "// FLUXO ORIGINAL DA PARTE 1 (100% preservado)";
const idxIni = codeC.indexOf(inicioBloco);
const idxFim = codeC.indexOf(fimBloco);

if (idxIni !== -1 && idxFim !== -1) {
  const blocoAtualizado = `// FLUXO EXCLUSIVO DA PARTE 2 (quando cena.modo_pt2 esta definido)
    // =========================================================================
    if (cena && cena.modo_pt2) {
      const pSmooth = easeInOutCubic(progressoCena(t, cena));
      const modo = cena.modo_pt2;
      let camX = 0, camY = 1.6, camZ = 0;
      let alvoX = 0, alvoY = 1.0, alvoZ = -10;
      let nivelTremor = 0.004;
      let fov = 42;

      luzClose.intensity = 0;
      protagonista.raiz.visible = true;
      mulher.raiz.visible = true;
      mulher.cabeca.rotation.set(0, 0, 0);
      bocaMulher.visible = false;
      matTerra.opacity = 0.0;

      for (let i = 0; i < totalParticulas; i++) {
        const m = metaParticulas[i];
        posParticulas[i * 3] = m.x + Math.sin(t * 1.1 + m.phase) * 0.25;
        posParticulas[i * 3 + 1] = m.y + Math.cos(t * 0.9 + m.phase) * 0.12;
        posParticulas[i * 3 + 2] = m.z;
      }
      geoPoeira.attributes.position.needsUpdate = true;

      // Helper para animar particulas de terra voando do pneu traseiro da moto
      const atualizarTerraPneu = (intensidade) => {
        matTerra.opacity = intensidade;
        const baseX = moto.position.x;
        const baseY = moto.position.y + 0.14;
        const baseZ = moto.position.z + 0.72;
        for (let i = 0; i < totalTerra; i++) {
          const v = velTerra[i];
          const ciclo = (t * 2.6 + v.fase) % 1;
          posTerra[i * 3] = baseX + v.vx * ciclo;
          posTerra[i * 3 + 1] = Math.max(0.05, baseY + v.vy * ciclo - 1.9 * ciclo * ciclo);
          posTerra[i * 3 + 2] = baseZ + v.vz * ciclo;
        }
        geoTerra.attributes.position.needsUpdate = true;
      };

      const olharMulherPara = (tx, tz) => {
        const dx = tx - mulher.raiz.position.x;
        const dz = tz - mulher.raiz.position.z;
        mulher.raiz.rotation.y = Math.atan2(-dx, -dz);
      };

      if (modo === "encarando_farol") {
        moto.position.set(0.32, 0.04 + Math.sin(t * 44) * 0.002, -11.5);
        moto.rotation.y = 0.15;
        moto.updateMatrixWorld(true);

        protagonista.raiz.position.set(0.32, 0.04, -11.5);
        protagonista.raiz.rotation.y = 0.15;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        mulher.raiz.position.set(-0.95, 0.04, -15.2);
        aplicarPosturaParada(mulher, t);
        olharMulherPara(0.32, -11.5);
        mulher.cabeca.rotation.set(-0.02, 0.0, 0.10);

        _alvoMulherLocal.set(-0.95, 1.32, -15.2);
        moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
        alvoFarol.position.copy(_alvoMulherLocal);
        farol.intensity = 50;

        camX = lerp(1.65, 1.35, pSmooth);
        camY = 1.68;
        camZ = lerp(-9.1, -9.7, pSmooth);
        alvoX = -0.35;
        alvoY = 1.02;
        alvoZ = -13.8;
        nivelTremor = 0.004;
        fov = 42;
      } else if (modo === "close_rosto_palido") {
        // Boca dela abre sem fazer nenhum som no close do rosto palido
        moto.position.set(0.32, 0.04, -11.5);
        moto.rotation.y = 0.15;
        moto.updateMatrixWorld(true);

        protagonista.raiz.position.set(0.32, 0.04, -11.5);
        protagonista.raiz.rotation.y = 0.15;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        mulher.raiz.position.set(-0.95, 0.04, -15.2);
        aplicarPosturaParada(mulher, t);

        bocaMulher.visible = true;
        const aberturaBoca = lerp(0.15, 1.45, easeInOutCubic(pSmooth));
        bocaMulher.scale.set(0.95, aberturaBoca, 0.55);

        _alvoMulherLocal.set(-0.95, 1.38, -15.2);
        moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
        alvoFarol.position.copy(_alvoMulherLocal);
        farol.intensity = 54;

        obterPosicaoCabecaMundo(mulher, _posCabecaMulher);
        const dist = lerp(1.65, 1.35, pSmooth);
        camX = _posCabecaMulher.x + 0.25;
        camY = _posCabecaMulher.y - 0.05;
        camZ = _posCabecaMulher.z + dist;
        olharMulherPara(camX, camZ);
        mulher.cabeca.rotation.set(-0.02, 0.0, 0.11);

        alvoX = _posCabecaMulher.x;
        alvoY = _posCabecaMulher.y - 0.14;
        alvoZ = _posCabecaMulher.z;

        luzClose.intensity = 2.4;
        luzClose.color.setHex(0xfef08a);
        luzClose.position.set(camX + 0.2, camY + 0.2, camZ + 0.3);
        nivelTremor = 0.004;
        fov = 36;
      } else if (modo === "close_piloto_tensao") {
        moto.position.set(0.32, 0.04, -11.5);
        moto.rotation.y = 0.15;
        moto.updateMatrixWorld(true);

        protagonista.raiz.position.set(0.32, 0.04, -11.5);
        protagonista.raiz.rotation.y = 0.15;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        mulher.raiz.position.set(-0.95, 0.04, -15.2);
        aplicarPosturaParada(mulher, t);
        olharMulherPara(0.32, -11.5);

        obterPosicaoCabecaMundo(protagonista, _posCabecaProtag);
        camX = _posCabecaProtag.x + lerp(1.22, 1.02, pSmooth);
        camY = _posCabecaProtag.y - 0.06;
        camZ = _posCabecaProtag.z - lerp(1.62, 1.42, pSmooth);
        alvoX = _posCabecaProtag.x;
        alvoY = _posCabecaProtag.y - 0.20;
        alvoZ = _posCabecaProtag.z;

        luzClose.intensity = 1.5;
        luzClose.color.setHex(0xfde047);
        luzClose.position.set(camX, camY + 0.2, camZ - 0.3);
        nivelTremor = 0.004;
        fov = 38;
      } else if (modo === "passos_arrastados") {
        moto.position.set(0.32, 0.04, -11.5);
        moto.rotation.y = 0.15;
        moto.updateMatrixWorld(true);

        protagonista.raiz.position.set(0.32, 0.04, -11.5);
        protagonista.raiz.rotation.y = 0.15;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        const xM = lerp(-0.95, -0.35, pSmooth);
        const zM = lerp(-15.2, -13.3, pSmooth);
        mulher.raiz.position.set(xM, 0.04, zM);
        animarCaminhada(mulher, t, true, 3.0, 0.85);
        olharMulherPara(0.32, -11.5);
        mulher.cabeca.rotation.set(0.05, 0.0, -0.10);

        bocaMulher.visible = true;
        bocaMulher.scale.set(0.95, 1.25, 0.55);

        _alvoMulherLocal.set(xM, 1.15, zM);
        moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
        alvoFarol.position.copy(_alvoMulherLocal);
        farol.intensity = 50;

        camX = lerp(1.05, 0.85, pSmooth);
        camY = 1.08;
        camZ = zM + lerp(2.95, 2.55, pSmooth);
        alvoX = xM;
        alvoY = 0.82;
        alvoZ = zM;
        nivelTremor = 0.004;
        fov = 40;
      } else if (modo === "arrancada_derrapagem") {
        // Enquadramento BEM ABERTO na fuga + particulas de terra voando do pneu traseiro
        const zM = lerp(-11.5, -18.5, easeInOutCubic(pSmooth));
        moto.position.set(0.28 + Math.sin(t * 45) * 0.015, 0.04, zM);
        moto.rotation.y = 0.04;
        moto.userData.ancoras.rodas.forEach((r, idx) => { r.rotation.x -= idx === 1 ? 1.65 : 0.65; });
        moto.updateMatrixWorld(true);

        atualizarTerraPneu(0.92);

        protagonista.raiz.position.set(moto.position.x, 0.04, zM);
        protagonista.raiz.rotation.y = 0.04;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        mulher.raiz.position.set(-0.32, 0.04, -13.1);
        animarCaminhada(mulher, t, true, 8.5, 1.0);
        olharMulherPara(moto.position.x, zM);

        _alvoMulherLocal.set(0.1, 0.85, zM - 12);
        moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
        alvoFarol.position.copy(_alvoMulherLocal);
        farol.intensity = 46;

        // Camera bem mais aberta mostrando moto inteira, terra voando e a entidade atras
        camX = lerp(3.85, 3.45, pSmooth);
        camY = 1.55;
        camZ = zM + 2.45;
        alvoX = 0.05;
        alvoY = 0.85;
        alvoZ = zM + 0.85;
        nivelTremor = 0.007;
        fov = 52;
      } else if (modo === "perseguicao_lateral") {
        // Plano aberto de perseguicao mostrando moto fugindo, terra voando e ela correndo atras
        const zM = lerp(-18.5, -33.0, pSmooth);
        moto.position.set(0.24, 0.04, zM);
        moto.rotation.y = 0.02;
        moto.userData.ancoras.rodas.forEach((r) => { r.rotation.x -= 1.35; });
        moto.updateMatrixWorld(true);

        atualizarTerraPneu(0.85);

        protagonista.raiz.position.set(0.24, 0.04, zM);
        protagonista.raiz.rotation.y = 0.02;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        const distAtras = lerp(2.9, 1.85, pSmooth);
        mulher.raiz.position.set(-0.12, 0.04 + Math.abs(Math.sin(t * 18)) * 0.05, zM + distAtras);
        animarCaminhada(mulher, t, true, 11.5, 1.0);
        olharMulherPara(moto.position.x, zM);

        _alvoMulherLocal.set(0.0, 0.85, zM - 14);
        moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
        alvoFarol.position.copy(_alvoMulherLocal);
        farol.intensity = 46;

        camX = 4.25;
        camY = 1.85;
        camZ = zM + 2.15;
        alvoX = 0.05;
        alvoY = 0.92;
        alvoZ = zM + 1.35;
        nivelTremor = 0.006;
        fov = 52;
      } else if (modo === "retrovisor_perseguicao") {
        const zM = lerp(-33.0, -44.0, pSmooth);
        moto.position.set(0.20, 0.04, zM);
        moto.rotation.y = 0.0;
        moto.userData.ancoras.rodas.forEach((r) => { r.rotation.x -= 1.35; });
        moto.updateMatrixWorld(true);

        atualizarTerraPneu(0.80);

        protagonista.raiz.position.set(0.20, 0.04, zM);
        protagonista.raiz.rotation.y = 0.0;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        mulher.raiz.position.set(-0.18, 0.04 + Math.abs(Math.sin(t * 20)) * 0.06, zM + lerp(2.55, 1.75, pSmooth));
        animarCaminhada(mulher, t, true, 12.0, 1.0);
        olharMulherPara(moto.position.x - 0.55, zM - 0.85);

        _alvoMulherLocal.set(0.0, 0.85, zM - 14);
        moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
        alvoFarol.position.copy(_alvoMulherLocal);
        farol.intensity = 46;

        camX = moto.position.x - 0.72;
        camY = 1.42;
        camZ = zM - 1.05;
        alvoX = mulher.raiz.position.x;
        alvoY = 1.02;
        alvoZ = mulher.raiz.position.z;
        nivelTremor = 0.007;
        fov = 42;
      } else if (modo === "mao_ombro_pov") {
        const zM = lerp(-44.0, -52.0, pSmooth);
        moto.position.set(0.18, 0.04, zM);
        moto.rotation.y = 0.0;
        moto.userData.ancoras.rodas.forEach((r) => { r.rotation.x -= 1.4; });
        moto.updateMatrixWorld(true);

        atualizarTerraPneu(0.75);

        protagonista.raiz.position.set(0.18, 0.04, zM);
        protagonista.raiz.rotation.y = 0.0;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        mulher.raiz.position.set(-0.42, 0.04, zM + 0.68);
        animarCaminhada(mulher, t, true, 12.0, 1.0);
        olharMulherPara(moto.position.x, zM - 1.0);

        camX = moto.position.x - 1.15;
        camY = 1.58;
        camZ = zM + 1.65;
        alvoX = moto.position.x - 0.15;
        alvoY = 1.10;
        alvoZ = zM - 0.35;
        nivelTremor = 0.010;
        fov = 45;
      } else if (modo === "oficina_moto_geral") {
        mulher.raiz.visible = false;
        protagonista.raiz.visible = false;
        farol.intensity = 0;

        scene.background.setHex(0x282e3b);
        scene.fog.color.setHex(0x282e3b);
        scene.fog.density = 0.004;
        luzLuar.intensity = 2.5;
        dirLuar.intensity = 2.3;
        luzOficina.intensity = 28;
        luzOficina.position.set(0.3, 3.8, -10.5);

        moto.position.set(0.32, 0.04, -11.5);
        moto.rotation.y = 0.18;
        moto.updateMatrixWorld(true);

        moto.userData.ancoras.conjuntoGuidao.getWorldPosition(_posGuidaoMundo);
        retrovisorOficina.visible = true;
        retrovisorOficina.position.set(_posGuidaoMundo.x - 0.38, _posGuidaoMundo.y + 0.22, _posGuidaoMundo.z - 0.02);
        retrovisorOficina.rotation.set(-0.06, 0.18, 0.03);

        camX = lerp(-1.55, -1.25, pSmooth);
        camY = 1.38;
        camZ = lerp(-9.3, -9.7, pSmooth);
        alvoX = 0.22;
        alvoY = 0.92;
        alvoZ = -11.5;
        nivelTremor = 0.002;
        fov = 40;
      } else if (modo === "oficina_close_retrovisor") {
        mulher.raiz.visible = false;
        protagonista.raiz.visible = false;
        farol.intensity = 0;

        scene.background.setHex(0x282e3b);
        scene.fog.color.setHex(0x282e3b);
        scene.fog.density = 0.004;
        luzLuar.intensity = 2.5;
        dirLuar.intensity = 2.3;
        luzOficina.intensity = 28;
        luzOficina.position.set(0.3, 3.8, -10.5);

        moto.position.set(0.32, 0.04, -11.5);
        moto.rotation.y = 0.18;
        moto.updateMatrixWorld(true);

        moto.userData.ancoras.conjuntoGuidao.getWorldPosition(_posGuidaoMundo);
        retrovisorOficina.visible = true;
        retrovisorOficina.position.set(_posGuidaoMundo.x - 0.38, _posGuidaoMundo.y + 0.22, _posGuidaoMundo.z - 0.02);
        retrovisorOficina.rotation.set(-0.06, 0.18, 0.03);

        const distEsp = lerp(0.72, 0.54, pSmooth);
        camX = retrovisorOficina.position.x + 0.06;
        camY = retrovisorOficina.position.y + 0.02;
        camZ = retrovisorOficina.position.z + distEsp;
        alvoX = retrovisorOficina.position.x;
        alvoY = retrovisorOficina.position.y - 0.02;
        alvoZ = retrovisorOficina.position.z;
        nivelTremor = 0.001;
        fov = 34;
      }

      aplicarCameraCinematografica({
        camera,
        t,
        cena,
        camX,
        camY,
        camZ,
        alvoX,
        alvoY,
        alvoZ,
        nivelTremor,
        fov
      });
      return;
    }

    `;
  codeC = codeC.slice(0, idxIni) + blocoAtualizado + codeC.slice(idxFim);
}

fs.writeFileSync(pCenario, codeC, "utf8");
console.log("Cenario atualizado: fuga aberta (FOV 52), particulas de terra no pneu, boca abrindo, pista sem pedra e 2 retrovisores!");