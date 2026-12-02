import fs from "fs";

const p = "cenarios/paredao_acude.js";
let code = fs.readFileSync(p, "utf8");

const inicioBloco = "// FLUXO EXCLUSIVO DA PARTE 2 (quando cena.modo_pt2 esta definido)";
const fimBloco = "// FLUXO ORIGINAL DA PARTE 1 (100% preservado)";

const idxIni = code.indexOf(inicioBloco);
const idxFim = code.indexOf(fimBloco);

if (idxIni !== -1 && idxFim !== -1) {
  const novoBlocoPt2 = `// FLUXO EXCLUSIVO DA PARTE 2 (quando cena.modo_pt2 esta definido)
    // =========================================================================
    if (cena && cena.modo_pt2) {
      const pSmooth = easeInOutCubic(progressoCena(t, cena));
      const modo = cena.modo_pt2;
      let camX = 0, camY = 1.6, camZ = 0;
      let alvoX = 0, alvoY = 1.0, alvoZ = -10;
      let nivelTremor = 0.004;
      let fov = 44;

      luzClose.intensity = 0;
      protagonista.raiz.visible = true;
      mulher.raiz.visible = true;

      for (let i = 0; i < totalParticulas; i++) {
        const m = metaParticulas[i];
        posParticulas[i * 3] = m.x + Math.sin(t * 1.1 + m.phase) * 0.25;
        posParticulas[i * 3 + 1] = m.y + Math.cos(t * 0.9 + m.phase) * 0.12;
        posParticulas[i * 3 + 2] = m.z;
      }
      geoPoeira.attributes.position.needsUpdate = true;

      if (modo === "encarando_farol") {
        // Moto parada a 4m; mulher de pe na cerca encarando o farol sem piscar
        moto.position.set(0.32, 0.04 + Math.sin(t * 44) * 0.002, -11.5);
        moto.rotation.y = 0.15;
        moto.updateMatrixWorld(true);

        protagonista.raiz.position.set(0.32, 0.04, -11.5);
        protagonista.raiz.rotation.y = 0.15;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        mulher.raiz.position.set(-1.35, 0.04, -15.4);
        mulher.raiz.rotation.y = -0.38;
        aplicarPosturaParada(mulher, t);
        mulher.cabeca.rotation.set(-0.04, 0.18, 0.12);

        _alvoMulherLocal.set(-1.35, 1.45, -15.4);
        moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
        alvoFarol.position.copy(_alvoMulherLocal);
        farol.intensity = 46;

        // Enquadramento over-shoulder da moto para ela no feixe do farol
        camX = lerp(1.55, 1.25, pSmooth);
        camY = 1.62;
        camZ = lerp(-9.4, -10.1, pSmooth);
        alvoX = -0.75;
        alvoY = 1.18;
        alvoZ = -14.8;
        nivelTremor = 0.004;
        fov = 44;
      } else if (modo === "close_rosto_palido") {
        // Close cinematografico no rosto dela iluminado pelo farol alto
        moto.position.set(0.32, 0.04, -11.5);
        moto.rotation.y = 0.15;
        moto.updateMatrixWorld(true);

        protagonista.raiz.position.set(0.32, 0.04, -11.5);
        protagonista.raiz.rotation.y = 0.15;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        mulher.raiz.position.set(-1.35, 0.04, -15.4);
        mulher.raiz.rotation.y = -0.38;
        aplicarPosturaParada(mulher, t);
        mulher.cabeca.rotation.set(-0.03, 0.22, 0.14);

        _alvoMulherLocal.set(-1.35, 1.48, -15.4);
        moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
        alvoFarol.position.copy(_alvoMulherLocal);
        farol.intensity = 52;

        obterPosicaoCabecaMundo(mulher, _posCabecaMulher);
        const dist = lerp(1.55, 1.22, pSmooth);
        camX = _posCabecaMulher.x + dist * 0.55;
        camY = _posCabecaMulher.y - 0.02;
        camZ = _posCabecaMulher.z + dist * 0.85;
        alvoX = _posCabecaMulher.x;
        alvoY = _posCabecaMulher.y - 0.10;
        alvoZ = _posCabecaMulher.z;

        luzClose.intensity = 2.4;
        luzClose.color.setHex(0xfef08a);
        luzClose.position.set(camX + 0.25, camY + 0.2, camZ + 0.35);
        nivelTremor = 0.005;
        fov = lerp(38, 31, pSmooth);
      } else if (modo === "close_piloto_tensao") {
        // Reacao do piloto na moto engatando a marcha
        moto.position.set(0.32, 0.04, -11.5);
        moto.rotation.y = 0.15;
        moto.updateMatrixWorld(true);

        protagonista.raiz.position.set(0.32, 0.04, -11.5);
        protagonista.raiz.rotation.y = 0.15;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        mulher.raiz.position.set(-1.35, 0.04, -15.4);
        mulher.raiz.rotation.y = -0.38;
        aplicarPosturaParada(mulher, t);

        obterPosicaoCabecaMundo(protagonista, _posCabecaProtag);
        camX = _posCabecaProtag.x + lerp(0.85, 0.72, pSmooth);
        camY = _posCabecaProtag.y - 0.02;
        camZ = _posCabecaProtag.z - lerp(1.15, 0.98, pSmooth);
        alvoX = _posCabecaProtag.x;
        alvoY = _posCabecaProtag.y - 0.08;
        alvoZ = _posCabecaProtag.z;

        luzClose.intensity = 1.4;
        luzClose.color.setHex(0xfde047);
        luzClose.position.set(camX, camY + 0.2, camZ - 0.3);
        nivelTremor = 0.005;
        fov = 38;
      } else if (modo === "passos_arrastados") {
        // Ela avanca devagar arrastando os pes na picarra sob o farol
        moto.position.set(0.32, 0.04, -11.5);
        moto.rotation.y = 0.15;
        moto.updateMatrixWorld(true);

        protagonista.raiz.position.set(0.32, 0.04, -11.5);
        protagonista.raiz.rotation.y = 0.15;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        const xM = lerp(-1.35, -0.55, pSmooth);
        const zM = lerp(-15.4, -13.4, pSmooth);
        mulher.raiz.position.set(xM, 0.04, zM);
        mulher.raiz.rotation.y = -0.35;
        animarCaminhada(mulher, t, true, 3.0, 0.85);
        mulher.cabeca.rotation.set(0.06, 0.12, -0.14);

        _alvoMulherLocal.set(xM, 1.15, zM);
        moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
        alvoFarol.position.copy(_alvoMulherLocal);
        farol.intensity = 48;

        camX = lerp(1.45, 1.15, pSmooth);
        camY = 0.78;
        camZ = -11.2;
        alvoX = xM;
        alvoY = 0.85;
        alvoZ = zM;
        nivelTremor = 0.005;
        fov = 42;
      } else if (modo === "arrancada_derrapagem") {
        // Pneu traseiro patina na picarra e moto arranca fugindo
        const zM = lerp(-11.5, -17.5, easeInOutCubic(pSmooth));
        moto.position.set(0.28 + Math.sin(t * 45) * 0.015, 0.04, zM);
        moto.rotation.y = 0.04;
        moto.userData.ancoras.rodas.forEach((r, idx) => { r.rotation.x -= idx === 1 ? 1.4 : 0.6; });
        moto.updateMatrixWorld(true);

        protagonista.raiz.position.set(moto.position.x, 0.04, zM);
        protagonista.raiz.rotation.y = 0.04;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        mulher.raiz.position.set(-0.55, 0.04, -13.3);
        mulher.raiz.rotation.y = Math.PI;
        animarCaminhada(mulher, t, true, 7.0, 1.0);

        _alvoMulherLocal.set(0.1, 0.85, zM - 12);
        moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
        alvoFarol.position.copy(_alvoMulherLocal);
        farol.intensity = 44;

        camX = lerp(2.15, 1.85, pSmooth);
        camY = 0.88;
        camZ = zM + 1.4;
        alvoX = moto.position.x;
        alvoY = 0.78;
        alvoZ = zM - 0.3;
        nivelTremor = 0.010;
        fov = 45;
      } else if (modo === "perseguicao_lateral") {
        // Plano aberto lateral/diagonal mostrando a moto fugindo e a entidade correndo atras
        const zM = lerp(-17.5, -31.0, pSmooth);
        moto.position.set(0.24, 0.04, zM);
        moto.rotation.y = 0.02;
        moto.userData.ancoras.rodas.forEach((r) => { r.rotation.x -= 1.25; });
        moto.updateMatrixWorld(true);

        protagonista.raiz.position.set(0.24, 0.04, zM);
        protagonista.raiz.rotation.y = 0.02;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        const distAtras = lerp(3.4, 2.1, pSmooth);
        mulher.raiz.position.set(-0.15, 0.04 + Math.abs(Math.sin(t * 18)) * 0.06, zM + distAtras);
        mulher.raiz.rotation.y = Math.PI;
        animarCaminhada(mulher, t, true, 11.0, 1.0);

        _alvoMulherLocal.set(0.0, 0.85, zM - 14);
        moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
        alvoFarol.position.copy(_alvoMulherLocal);
        farol.intensity = 44;

        camX = 2.45;
        camY = 1.45;
        camZ = zM + 1.2;
        alvoX = 0.0;
        alvoY = 0.95;
        alvoZ = zM + 1.4;
        nivelTremor = 0.008;
        fov = 48;
      } else if (modo === "retrovisor_perseguicao") {
        // Enquadramento fechado olhando para tras pelo lado esquerdo (retrovisor) com ela alcançando
        const zM = lerp(-31.0, -42.0, pSmooth);
        moto.position.set(0.20, 0.04, zM);
        moto.rotation.y = 0.0;
        moto.userData.ancoras.rodas.forEach((r) => { r.rotation.x -= 1.3; });
        moto.updateMatrixWorld(true);

        protagonista.raiz.position.set(0.20, 0.04, zM);
        protagonista.raiz.rotation.y = 0.0;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        mulher.raiz.position.set(-0.22, 0.04 + Math.abs(Math.sin(t * 20)) * 0.07, zM + lerp(2.1, 1.25, pSmooth));
        mulher.raiz.rotation.y = Math.PI;
        animarCaminhada(mulher, t, true, 12.0, 1.0);

        _alvoMulherLocal.set(0.0, 0.85, zM - 14);
        moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
        alvoFarol.position.copy(_alvoMulherLocal);
        farol.intensity = 44;

        camX = moto.position.x - 0.62;
        camY = 1.32;
        camZ = zM - 0.65;
        alvoX = mulher.raiz.position.x;
        alvoY = 1.25;
        alvoZ = mulher.raiz.position.z;
        nivelTremor = 0.010;
        fov = 38;
      } else if (modo === "mao_ombro_pov") {
        // POV no guidao subindo o paredao quando a mao gelada raspa no ombro esquerdo
        const zM = lerp(-42.0, -50.0, pSmooth);
        moto.position.set(0.18, 0.04, zM);
        moto.rotation.y = 0.0;
        moto.userData.ancoras.rodas.forEach((r) => { r.rotation.x -= 1.35; });
        moto.updateMatrixWorld(true);

        protagonista.raiz.position.set(0.18, 0.04, zM);
        protagonista.raiz.rotation.y = 0.0;
        animarPilotoMoto(protagonista, t, moto);
        aplicarExpressao(protagonista, "assustado", t, false);

        mulher.raiz.position.set(-0.42, 0.04, zM + 0.65);
        mulher.raiz.rotation.y = Math.PI;
        animarCaminhada(mulher, t, true, 12.0, 1.0);

        moto.userData.ancoras.conjuntoGuidao.getWorldPosition(_posGuidaoMundo);
        camX = _posGuidaoMundo.x - 0.06;
        camY = 1.32;
        camZ = _posGuidaoMundo.z + 0.25;
        alvoX = _posGuidaoMundo.x - 0.28;
        alvoY = 1.08;
        alvoZ = _posGuidaoMundo.z - 2.2;
        nivelTremor = 0.016;
        fov = 54;
      } else if (modo === "oficina_moto_geral") {
        // Dia seguinte na oficina: plano medio da moto estacionada sob luz clara
        mulher.raiz.visible = false;
        protagonista.raiz.visible = false;
        farol.intensity = 0;

        scene.background.setHex(0x282e3b);
        scene.fog.color.setHex(0x282e3b);
        scene.fog.density = 0.004;
        luzLuar.intensity = 2.5;
        dirLuar.intensity = 2.3;
        luzOficina.intensity = 26;
        luzOficina.position.set(0.3, 3.8, -10.5);

        moto.position.set(0.32, 0.04, -11.5);
        moto.rotation.y = 0.12;
        moto.updateMatrixWorld(true);

        moto.userData.ancoras.conjuntoGuidao.getWorldPosition(_posGuidaoMundo);
        retrovisorOficina.visible = true;
        retrovisorOficina.position.set(_posGuidaoMundo.x - 0.38, _posGuidaoMundo.y + 0.22, _posGuidaoMundo.z - 0.02);
        retrovisorOficina.rotation.set(-0.06, 0.18, 0.03);

        camX = lerp(-0.85, -0.55, pSmooth);
        camY = 1.38;
        camZ = lerp(-10.1, -10.6, pSmooth);
        alvoX = retrovisorOficina.position.x + 0.15;
        alvoY = retrovisorOficina.position.y - 0.05;
        alvoZ = retrovisorOficina.position.z;
        nivelTremor = 0.002;
        fov = 42;
      } else if (modo === "oficina_close_retrovisor") {
        // Close final nitido nas 5 marcas de dedos de barro seco gravadas no espelho do retrovisor
        mulher.raiz.visible = false;
        protagonista.raiz.visible = false;
        farol.intensity = 0;

        scene.background.setHex(0x282e3b);
        scene.fog.color.setHex(0x282e3b);
        scene.fog.density = 0.004;
        luzLuar.intensity = 2.5;
        dirLuar.intensity = 2.3;
        luzOficina.intensity = 26;
        luzOficina.position.set(0.3, 3.8, -10.5);

        moto.position.set(0.32, 0.04, -11.5);
        moto.rotation.y = 0.12;
        moto.updateMatrixWorld(true);

        moto.userData.ancoras.conjuntoGuidao.getWorldPosition(_posGuidaoMundo);
        retrovisorOficina.visible = true;
        retrovisorOficina.position.set(_posGuidaoMundo.x - 0.38, _posGuidaoMundo.y + 0.22, _posGuidaoMundo.z - 0.02);
        retrovisorOficina.rotation.set(-0.06, 0.18, 0.03);

        const distEsp = lerp(0.52, 0.32, pSmooth);
        camX = retrovisorOficina.position.x + 0.05;
        camY = retrovisorOficina.position.y + 0.02;
        camZ = retrovisorOficina.position.z + distEsp;
        alvoX = retrovisorOficina.position.x;
        alvoY = retrovisorOficina.position.y;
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
  code = code.slice(0, idxIni) + novoBlocoPt2 + code.slice(idxFim);
  fs.writeFileSync(p, code, "utf8");
  console.log("cenarios/paredao_acude.js atualizado com 10 planos cinematograficos suaves para a Parte 2!");
}