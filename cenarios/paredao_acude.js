import * as THREE from "/node_modules/three/build/three.module.js";
import {
  criarPersonagem,
  animarCaminhada,
  animarPilotoMoto,
  animarFiguraAgachada,
  aplicarPosturaParada,
  aplicarExpressao,
  obterPosicaoCabecaMundo
} from "/engine/personagens.js";
import { criarMotoLowPoly } from "/engine/veiculos.js";
import {
  lerp,
  easeOutCubic,
  easeInOutCubic,
  progressoCena,
  aplicarCameraCinematografica
} from "/engine/camera.js";

export function criarCenarioParedaoAcude(scene) {
  const grupo = new THREE.Group();
  scene.add(grupo);

  scene.background = new THREE.Color(0x070d1c);
  scene.fog = new THREE.FogExp2(0x070d1c, 0.013);

  const luzLuar = new THREE.HemisphereLight(0x8bb0ed, 0x2c241d, 1.55);
  grupo.add(luzLuar);

  const dirLuar = new THREE.DirectionalLight(0xb6d0ff, 1.50);
  dirLuar.position.set(18, 28, 12);
  dirLuar.castShadow = true;
  dirLuar.shadow.mapSize.set(1024, 1024);
  grupo.add(dirLuar);

  const luzClose = new THREE.PointLight(0xdbeafe, 1.0, 4.8);
  grupo.add(luzClose);

  // 1. Espelho d'agua profundo do acude (lado direito x > 3.2) com reflexo nitido do luar
  const agua = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 160),
    new THREE.MeshStandardMaterial({ color: 0x0c2747, roughness: 0.18, metalness: 0.78, flatShading: true })
  );
  agua.rotation.x = -Math.PI / 2;
  agua.position.set(57, -1.65, -20);
  grupo.add(agua);

  const reflexoLua = new THREE.Mesh(
    new THREE.PlaneGeometry(7.5, 95),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.30 })
  );
  reflexoLua.rotation.x = -Math.PI / 2;
  reflexoLua.position.set(11.5, -1.61, -18);
  grupo.add(reflexoLua);

  // 2. Macico do paredao + talude de granito
  const corpoBarragem = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 2.2, 150),
    new THREE.MeshStandardMaterial({ color: 0x3b3127, roughness: 0.95, flatShading: true })
  );
  corpoBarragem.position.set(-0.2, -1.10, -15);
  corpoBarragem.receiveShadow = true;
  grupo.add(corpoBarragem);

  const matGranito = new THREE.MeshStandardMaterial({ color: 0x475161, roughness: 0.90, flatShading: true });
  const taludePedra = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.5, 150), matGranito);
  taludePedra.position.set(3.25, -1.15, -15);
  taludePedra.rotation.z = -0.68;
  taludePedra.receiveShadow = true;
  grupo.add(taludePedra);

  for (let z = 34; z >= -52; z -= 1.8) {
    for (let camada = 0; camada < 3; camada++) {
      const r = 0.28 + Math.abs(Math.sin(z * 1.3 + camada)) * 0.22;
      const bloco = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), matGranito);
      bloco.position.set(2.65 + camada * 0.65 + Math.sin(z + camada) * 0.14, -0.18 - camada * 0.52, z + (camada % 2) * 0.8);
      bloco.castShadow = true;
      bloco.receiveShadow = true;
      grupo.add(bloco);
    }
  }

  const matConcreto = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85, flatShading: true });
  for (let z = 34; z >= -48; z -= 3.5) {
    const balizador = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.22), matConcreto);
    balizador.position.set(2.45, 0.27, z);
    balizador.castShadow = true;
    grupo.add(balizador);
  }

  // 3. Pista de picarra
  const pistaPicarra = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, 0.08, 150),
    new THREE.MeshStandardMaterial({ color: 0x5c4631, roughness: 0.94, flatShading: true })
  );
  pistaPicarra.position.set(-0.2, 0.0, -15);
  pistaPicarra.receiveShadow = true;
  grupo.add(pistaPicarra);

  const matTrilho = new THREE.MeshStandardMaterial({ color: 0x423121, roughness: 0.96, flatShading: true });
  [-0.55, 0.55].forEach((xTrilho) => {
    const sulco = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 150), matTrilho);
    sulco.position.set(xTrilho, 0.045, -15);
    sulco.receiveShadow = true;
    grupo.add(sulco);
  });

  const margemEsquerda = new THREE.Mesh(
    new THREE.BoxGeometry(26, 0.08, 150),
    new THREE.MeshStandardMaterial({ color: 0x261f18, roughness: 0.96, flatShading: true })
  );
  margemEsquerda.position.set(-15.6, -0.01, -15);
  margemEsquerda.receiveShadow = true;
  grupo.add(margemEsquerda);

  const matSerrote = new THREE.MeshStandardMaterial({ color: 0x0b1324, roughness: 0.95, flatShading: true });
  [[-18, -58, 16, 8.5], [4, -62, 22, 11.0], [28, -56, 18, 9.0]].forEach(([sx, sz, sr, sh]) => {
    const serrote = new THREE.Mesh(new THREE.ConeGeometry(sr, sh, 6), matSerrote);
    serrote.position.set(sx, sh * 0.42 - 1.5, sz);
    grupo.add(serrote);
  });

  // 4. Cerca de estacas e arames
  const matEstaca = new THREE.MeshStandardMaterial({ color: 0x3b281a, roughness: 0.95, flatShading: true });
  const matArame = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.8 });
  for (let z = 32; z >= -46; z -= 3.4) {
    const estaca = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.052, 1.15, 5), matEstaca);
    estaca.position.set(-2.35, 0.58, z);
    estaca.rotation.z = Math.sin(z * 1.3) * 0.04;
    estaca.castShadow = true;
    grupo.add(estaca);
  }
  [0.35, 0.65, 0.95].forEach((altFio) => {
    const fio = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 78, 4), matArame);
    fio.rotation.x = Math.PI / 2;
    fio.position.set(-2.35, altFio, -7);
    grupo.add(fio);
  });

  function criarMandacaru(x, z, esc) {
    const g = new THREE.Group();
    const matCacto = new THREE.MeshStandardMaterial({ color: 0x1e3a27, roughness: 0.88, flatShading: true });
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.6, 6), matCacto);
    t.position.y = 1.3;
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 1.0, 6), matCacto);
    b1.position.set(0.25, 1.55, 0);
    b1.rotation.z = -0.38;
    g.add(t, b1);
    g.position.set(x, 0.02, z);
    g.scale.setScalar(esc);
    grupo.add(g);
  }
  criarMandacaru(-3.8, 14.0, 1.10);
  criarMandacaru(-3.7, -5.0, 1.05);
  criarMandacaru(-4.3, -21.0, 1.25);

  const sangradouro = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.2, 2.2), matConcreto);
  sangradouro.position.set(0.8, 0.35, -34.0);
  sangradouro.rotation.y = -0.32;
  grupo.add(sangradouro);

  const { moto, farol, alvoFarol } = criarMotoLowPoly({ corTanque: 0x991b1b, comLuzFarol: true });
  grupo.add(moto);

  const mulher = criarPersonagem({
    tipo: "mulher",
    comLanterna: false,
    scene
  });
  grupo.add(mulher.raiz);

  const totalParticulas = 180;
  const posParticulas = new Float32Array(totalParticulas * 3);
  const metaParticulas = [];
  for (let i = 0; i < totalParticulas; i++) {
    const r1 = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const r2 = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const r3 = (Math.sin(i * 45.164) * 43758.5453) % 1;
    metaParticulas.push({
      x: (Math.abs(r1) - 0.5) * 4.5,
      y: 0.15 + Math.abs(r2) * 2.1,
      z: -10.5 - Math.abs(r3) * 9.5,
      phase: Math.abs(r1) * 6.28
    });
  }
  const geoPoeira = new THREE.BufferGeometry();
  geoPoeira.setAttribute("position", new THREE.BufferAttribute(posParticulas, 3));
  const poeira = new THREE.Points(
    geoPoeira,
    new THREE.PointsMaterial({ color: 0xfef08a, size: 0.036, transparent: true, opacity: 0.50, depthWrite: false })
  );
  grupo.add(poeira);

  const _posCabecaProtag = new THREE.Vector3();
  const _posCabecaMulher = new THREE.Vector3();
  const _posGuidaoMundo = new THREE.Vector3();
  const _alvoMulherLocal = new THREE.Vector3();

  function atualizar(t, cena, { protagonista, vulto }, camera) {
    if (vulto && vulto.raiz) vulto.raiz.visible = false;
    if (protagonista.lanterna) protagonista.lanterna.intensity = 0;

    // Marcos temporais sincronizados com a transcricao Whisper (78.0s):
    // 0.00 - 29.60s: Moto trafegando pelo paredao e curva do sangradouro
    // 29.60 - 50.02s: Farol ilumina a figura encolhida e moto desacelera ate parar a 4m (z = -11.5)
    // 50.02 - 52.20s: Moto parada com motor ligado, piloto desce
    // 52.20 - 55.78s: Da dois passos na poeira chamando por ajuda
    // 55.78 - 61.74s: Choro corta seco, imobilidade total
    // 61.74 - 68.22s: Levanta o corpo devagar demais, sem apoiar as maos na terra
    // 68.22 - 73.18s: Abaixa os bracos mole ao lado do corpo e vira a cabeca direto para o farol
    // 73.18 - 78.00s: Encara o protagonista / CTA
    const tIluminaFarol = 29.60;
    const tFreandoFim   = 50.02;
    const tDesceMoto    = 52.20;
    const tInicioPassos = 52.20;
    const tFimPassos    = 55.78;
    const tCorteChoro   = 61.74;
    const tFimLevantar  = 68.22;
    const tInicioCabeca = 68.22;
    const tFimCabeca    = 73.18;

    let zMoto = 28.0;
    if (t < tIluminaFarol) {
      zMoto = lerp(28.0, 2.0, t / tIluminaFarol);
    } else if (t < tFreandoFim) {
      zMoto = lerp(2.0, -11.5, easeOutCubic((t - tIluminaFarol) / (tFreandoFim - tIluminaFarol)));
    } else {
      zMoto = -11.5;
    }

    const vibMotor = Math.sin(t * 48) * 0.003;
    const rotMoto = t < 44.0 ? 0.03 : lerp(0.03, 0.15, easeOutCubic(Math.min(1, (t - 44.0) / 5.5)));
    moto.position.set(0.32, 0.04 + vibMotor, zMoto);
    moto.rotation.y = rotMoto;

    const giroRodas = (28.0 - zMoto) * 5.2;
    moto.userData.ancoras.rodas.forEach((r) => { r.rotation.x = -giroRodas; });
    moto.updateMatrixWorld(true);

    // Progresso de levantar entre 61.74s e 68.22s ("levantou o corpo devagar demais, sem apoiar as maos na terra")
    const progLevantar = t <= tCorteChoro
      ? 0
      : easeInOutCubic(Math.min(1, (t - tCorteChoro) / (tFimLevantar - tCorteChoro)));

    _alvoMulherLocal.set(-1.45, lerp(0.55, 1.25, progLevantar), -15.5);
    moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
    alvoFarol.position.copy(_alvoMulherLocal);
    farol.intensity = 40 * (0.96 + 0.04 * Math.sin(t * 41));

    // Protagonista sem animacao de boca (narracao em off)
    protagonista.raiz.visible = true;
    protagonista.cabeca.rotation.set(0, 0, 0);
    const exprProtag = t < 55.78 ? "tenso" : "assustado";
    aplicarExpressao(protagonista, exprProtag, t, false);

    if (t < tDesceMoto) {
      protagonista.raiz.position.set(0.32, 0.04, zMoto);
      protagonista.raiz.rotation.y = rotMoto;
      animarPilotoMoto(protagonista, t, moto);
    } else if (t >= tInicioPassos && t < tFimPassos) {
      const uPassos = easeInOutCubic((t - tInicioPassos) / (tFimPassos - tInicioPassos));
      const tempoRestante = tFimPassos - t;
      const pesoPasso = tempoRestante < 0.45 ? Math.max(0, tempoRestante / 0.45) : 1.0;
      protagonista.raiz.position.set(lerp(-0.35, -0.62, uPassos), 0.04, lerp(-11.5, -12.8, uPassos));
      protagonista.raiz.rotation.y = 0.24;
      animarCaminhada(protagonista, t, true, 5.2, pesoPasso);
    } else {
      protagonista.raiz.position.set(-0.62, 0.04, -12.8);
      protagonista.raiz.rotation.y = 0.26;
      aplicarPosturaParada(protagonista, t);
    }

    // Mulher encolhida junto a cerca (z = -15.5, 4m a frente da moto parada em z = -11.5)
    mulher.raiz.visible = true;
    mulher.raiz.position.set(-1.45, 0.04, -15.5);
    mulher.raiz.rotation.y = -0.82;
    mulher.cabeca.rotation.set(0, 0, 0);

    // Entre 55.78s e 61.74s ("o choro cortou seco"), congela o tremor do choro
    const tempoChoro = t < 55.78 ? t : 55.78;
    animarFiguraAgachada(mulher, tempoChoro, progLevantar);

    // Entre 68.22s e 73.18s: tranco seco e antinatural no pescoco direto para a luz do farol + tremor de terror
    if (t > tInicioCabeca) {
      const dtCab = t - tInicioCabeca;
      const uTranco = Math.min(1, dtCab / 0.55);
      const easeSnap = 1 - Math.pow(1 - uTranco, 4);
      const espasmo = dtCab < 1.2 ? Math.sin(dtCab * 42) * 0.045 * (1 - dtCab / 1.2) : 0;
      mulher.cabeca.rotation.y = lerp(0, -1.32, easeSnap) + espasmo;
      mulher.cabeca.rotation.x = lerp(0, -0.06, easeSnap);
      mulher.cabeca.rotation.z = lerp(0, 0.14, easeSnap) - espasmo * 0.6;
      // Farol oscila em tensao quando ela encara a luz
      farol.intensity = 46 * (0.72 + 0.28 * Math.abs(Math.sin(t * 29)));
    }

    for (let i = 0; i < totalParticulas; i++) {
      const m = metaParticulas[i];
      posParticulas[i * 3] = m.x + Math.sin(t * 0.7 + m.phase) * 0.2;
      posParticulas[i * 3 + 1] = m.y + Math.cos(t * 0.5 + m.phase) * 0.1;
      posParticulas[i * 3 + 2] = m.z;
    }
    geoPoeira.attributes.position.needsUpdate = true;

    const pSmooth = easeInOutCubic(progressoCena(t, cena));
    let camX = 0, camY = 1.6, camZ = 0;
    let alvoX = 0, alvoY = 1.0, alvoZ = -10;
    let nivelTremor = 0.006;
    let fov = 46;

    luzClose.intensity = 0;

    if (cena.camera === "aerea") {
      camX = lerp(12.2, 9.4, pSmooth);
      camY = lerp(16.0, 12.8, pSmooth);
      camZ = zMoto + lerp(11.5, 8.5, pSmooth);
      alvoX = -0.2;
      alvoY = 0.4;
      alvoZ = zMoto - 6.5;
      nivelTremor = 0.004;
      fov = 48;
    } else if (cena.camera === "pov_maos") {
      moto.userData.ancoras.conjuntoGuidao.getWorldPosition(_posGuidaoMundo);
      camX = _posGuidaoMundo.x + 0.05;
      camY = 1.18;
      camZ = _posGuidaoMundo.z + 0.26;
      alvoX = _posGuidaoMundo.x - 0.12;
      alvoY = 0.78;
      alvoZ = _posGuidaoMundo.z - 2.4;
      nivelTremor = 0.011;
      fov = 58;
    } else if (cena.camera === "agua_parada") {
      camX = -1.65;
      camY = 2.45;
      camZ = zMoto + 2.6;
      alvoX = 5.8;
      alvoY = -0.45;
      alvoZ = zMoto - 5.2;
      nivelTremor = 0.005;
      fov = 50;
    } else if (cena.camera === "lateral_moto") {
      camX = lerp(2.55, 2.25, pSmooth);
      camY = 1.08;
      camZ = zMoto - 1.35;
      alvoX = 0.25;
      alvoY = 0.78;
      alvoZ = zMoto - 0.15;
      nivelTremor = 0.009;
      fov = 44;
    } else if (cena.camera === "close") {
      obterPosicaoCabecaMundo(protagonista, _posCabecaProtag);
      const rotY = protagonista.raiz.rotation.y;
      const frenteX = -Math.sin(rotY);
      const frenteZ = -Math.cos(rotY);
      const dirX = Math.cos(rotY);
      const dirZ = -Math.sin(rotY);
      const dist = lerp(1.52, 1.38, pSmooth);

      camX = _posCabecaProtag.x + frenteX * dist + dirX * 0.28;
      camY = _posCabecaProtag.y - 0.04;
      camZ = _posCabecaProtag.z + frenteZ * dist + dirZ * 0.28;
      alvoX = _posCabecaProtag.x;
      alvoY = _posCabecaProtag.y - 0.14;
      alvoZ = _posCabecaProtag.z;

      luzClose.intensity = 1.15;
      luzClose.color.setHex(0xdbeafe);
      luzClose.position.set(camX + 0.2, camY + 0.3, camZ);
      nivelTremor = 0.003;
      fov = 38;
    } else if (cena.camera === "over_shoulder") {
      const px = protagonista.raiz.position.x;
      const pz = protagonista.raiz.position.z;
      camX = px + lerp(1.65, 1.45, pSmooth);
      camY = 1.72;
      camZ = pz + lerp(2.65, 2.35, pSmooth);
      alvoX = -1.15;
      alvoY = lerp(0.62, 1.05, progLevantar);
      alvoZ = -15.5;
      nivelTremor = 0.006;
      fov = 46;
    } else if (cena.camera === "costas_mulher") {
      // Camera atras das costas/ombros da mulher encolhida, contra o feixe do farol (esconde o rosto)
      const mx = mulher.raiz.position.x;
      const mz = mulher.raiz.position.z;
      const rotM = mulher.raiz.rotation.y;
      const trasX = Math.sin(rotM);
      const trasZ = Math.cos(rotM);
      const dist = lerp(1.45, 1.22, pSmooth);

      camX = mx + trasX * dist - 0.18;
      camY = lerp(0.88, 0.80, pSmooth);
      camZ = mz + trasZ * dist + 0.12;
      alvoX = mx - trasX * 0.6;
      alvoY = 0.56;
      alvoZ = mz - trasZ * 0.6;
      nivelTremor = 0.005;
      fov = 42;
    } else if (cena.camera === "close_mulher") {
      obterPosicaoCabecaMundo(mulher, _posCabecaMulher);
      const distM = lerp(1.58, 1.36, pSmooth);
      camX = _posCabecaMulher.x + distM * 0.65;
      camY = _posCabecaMulher.y - 0.03;
      camZ = _posCabecaMulher.z + distM * 0.82;
      alvoX = _posCabecaMulher.x;
      alvoY = _posCabecaMulher.y - 0.13;
      alvoZ = _posCabecaMulher.z;

      luzClose.intensity = t > 68.22 ? 2.45 : 1.75;
      luzClose.color.setHex(t > 68.22 ? 0xfef08a : 0xfde047);
      luzClose.position.set(camX + 0.3, camY + 0.25, camZ + 0.4);
      nivelTremor = t > 68.22 ? 0.016 : 0.004;
      fov = t > 68.22 ? lerp(42, 31, pSmooth) : 38;
    } else {
      camX = lerp(2.35, 1.95, pSmooth);
      camY = 1.68;
      camZ = lerp(-8.6, -9.2, pSmooth);
      alvoX = -0.85;
      alvoY = lerp(0.68, 0.92, progLevantar);
      alvoZ = -14.2;
      nivelTremor = 0.006;
      fov = 46;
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
  }

  return { grupo, atualizar, pronto: Promise.resolve(true) };
}