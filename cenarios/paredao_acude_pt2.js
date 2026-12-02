import * as THREE from "/node_modules/three/build/three.module.js";
import {
  criarPersonagem,
  animarCaminhada,
  animarPilotoMoto,
  aplicarPosturaParada,
  aplicarExpressao,
  obterPosicaoCabecaMundo
} from "/engine/personagens.js";
import { criarMotoLowPoly } from "/engine/veiculos.js";
import {
  lerp,
  easeInOutCubic,
  progressoCena,
  aplicarCameraCinematografica
} from "/engine/camera.js";

export function criarCenarioParedaoAcudePt2(scene) {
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

  const luzOficina = new THREE.PointLight(0xfff4e0, 0, 26);
  luzOficina.position.set(0.3, 4.2, -10.5);
  grupo.add(luzOficina);

  // Espelho d'agua do acude (lado direito)
  const agua = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 180),
    new THREE.MeshStandardMaterial({ color: 0x0c2747, roughness: 0.18, metalness: 0.78, flatShading: true })
  );
  agua.rotation.x = -Math.PI / 2;
  agua.position.set(57, -1.65, -25);
  grupo.add(agua);

  const reflexoLua = new THREE.Mesh(
    new THREE.PlaneGeometry(7.5, 110),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.30 })
  );
  reflexoLua.rotation.x = -Math.PI / 2;
  reflexoLua.position.set(11.5, -1.61, -25);
  grupo.add(reflexoLua);

  // Corpo da barragem e talude de pedras (fora da pista)
  const corpoBarragem = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 2.2, 180),
    new THREE.MeshStandardMaterial({ color: 0x3b3127, roughness: 0.95, flatShading: true })
  );
  corpoBarragem.position.set(-0.2, -1.10, -25);
  corpoBarragem.receiveShadow = true;
  grupo.add(corpoBarragem);

  const matGranito = new THREE.MeshStandardMaterial({ color: 0x475161, roughness: 0.90, flatShading: true });
  const taludePedra = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.5, 180), matGranito);
  taludePedra.position.set(3.25, -1.15, -25);
  taludePedra.rotation.z = -0.68;
  taludePedra.receiveShadow = true;
  grupo.add(taludePedra);

  const matConcreto = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85, flatShading: true });
  for (let z = 34; z >= -75; z -= 3.8) {
    const balizador = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.22), matConcreto);
    balizador.position.set(2.45, 0.27, z);
    balizador.castShadow = true;
    grupo.add(balizador);
  }

  // Pista de picarra 100% desobstruida
  const pistaPicarra = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, 0.08, 180),
    new THREE.MeshStandardMaterial({ color: 0x5c4631, roughness: 0.94, flatShading: true })
  );
  pistaPicarra.position.set(-0.2, 0.0, -25);
  pistaPicarra.receiveShadow = true;
  grupo.add(pistaPicarra);

  const matTrilho = new THREE.MeshStandardMaterial({ color: 0x423121, roughness: 0.96, flatShading: true });
  [-0.55, 0.55].forEach((xTrilho) => {
    const sulco = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 180), matTrilho);
    sulco.position.set(xTrilho, 0.045, -25);
    sulco.receiveShadow = true;
    grupo.add(sulco);
  });

  const margemEsquerda = new THREE.Mesh(
    new THREE.BoxGeometry(26, 0.08, 180),
    new THREE.MeshStandardMaterial({ color: 0x261f18, roughness: 0.96, flatShading: true })
  );
  margemEsquerda.position.set(-15.6, -0.01, -25);
  margemEsquerda.receiveShadow = true;
  grupo.add(margemEsquerda);

  // Cerca lateral esquerda
  const matEstaca = new THREE.MeshStandardMaterial({ color: 0x3b281a, roughness: 0.95, flatShading: true });
  const matArame = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.8 });
  for (let z = 32; z >= -75; z -= 3.6) {
    const estaca = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.052, 1.15, 5), matEstaca);
    estaca.position.set(-2.35, 0.58, z);
    estaca.castShadow = true;
    grupo.add(estaca);
  }
  [0.35, 0.65, 0.95].forEach((altFio) => {
    const fio = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 108, 4), matArame);
    fio.rotation.x = Math.PI / 2;
    fio.position.set(-2.35, altFio, -22);
    grupo.add(fio);
  });

  // Moto com dois retrovisores identicos ancorados direto no guidao
  const { moto, farol, alvoFarol } = criarMotoLowPoly({ corTanque: 0x991b1b, comLuzFarol: true });
  grupo.add(moto);

  const retrovisorEsqGrupo = new THREE.Group();
  const retrovisorDirGrupo = new THREE.Group();
  const matHaste = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.3 });
  const matCarcaca = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, flatShading: true });
  const matEspelho = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.12 });

  [[-1, retrovisorEsqGrupo], [1, retrovisorDirGrupo]].forEach(([lado, grpRet]) => {
    grpRet.position.set(lado * 0.40, 0.24, 0.02);
    grpRet.rotation.y = -lado * 0.18;

    const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.22, 6), matHaste);
    haste.position.set(-lado * 0.06, -0.10, 0);
    haste.rotation.z = -lado * 0.28;

    const carcaca = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.022), matCarcaca);
    const espelho = new THREE.Mesh(new THREE.PlaneGeometry(0.132, 0.074), matEspelho);
    espelho.position.set(0, 0, 0.012);

    grpRet.add(haste, carcaca, espelho);
    moto.userData.ancoras.conjuntoGuidao.add(grpRet);
  });

  // 5 manchas pequenas de dedos de barro seco apenas no espelho esquerdo
  const marcasBarro = new THREE.Group();
  const matBarro = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.96 });
  for (let i = 0; i < 5; i++) {
    const dedo = new THREE.Mesh(
      new THREE.BoxGeometry(0.010, 0.036 + (i === 2 ? 0.008 : 0), 0.004),
      matBarro
    );
    dedo.position.set(-0.030 + i * 0.015, -0.002 + Math.sin(i * 1.4) * 0.004, 0.014);
    dedo.rotation.z = -0.18 + i * 0.07;
    marcasBarro.add(dedo);
  }
  marcasBarro.visible = false;
  retrovisorEsqGrupo.add(marcasBarro);

  // Mulher identica a do estudio (mulher.glb)
  const mulher = criarPersonagem({
    tipo: "mulher",
    modeloUrl: "/assets/personagens/mulher.glb",
    comLanterna: false,
    scene
  });
  grupo.add(mulher.raiz);

  // Boca escura posicionada no rosto (y = +0.092, z = -0.116)
  const bocaMulher = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x050304 })
  );
  bocaMulher.scale.set(0.85, 0.15, 0.45);
  bocaMulher.position.set(0, 0.092, -0.116);
  bocaMulher.visible = false;
  if (mulher.cabeca) mulher.cabeca.add(bocaMulher);

  // Particulas de terra voando do pneu traseiro
  const totalTerra = 180;
  const posTerra = new Float32Array(totalTerra * 3);
  const velTerra = [];
  for (let i = 0; i < totalTerra; i++) {
    velTerra.push({
      vx: (Math.random() - 0.5) * 0.95,
      vy: 0.65 + Math.random() * 1.9,
      vz: 1.9 + Math.random() * 3.6,
      fase: Math.random()
    });
  }
  const geoTerra = new THREE.BufferGeometry();
  geoTerra.setAttribute("position", new THREE.BufferAttribute(posTerra, 3));
  const matTerra = new THREE.PointsMaterial({
    color: 0x8c6239,
    size: 0.068,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const particulasTerra = new THREE.Points(geoTerra, matTerra);
  grupo.add(particulasTerra);

  const _posCabecaProtag = new THREE.Vector3();
  const _posCabecaMulher = new THREE.Vector3();
  const _posRetroEsqMundo = new THREE.Vector3();
  const _alvoMulherLocal = new THREE.Vector3();

  function atualizar(t, cena, { protagonista, vulto }, camera) {
    if (vulto && vulto.raiz) vulto.raiz.visible = false;
    if (protagonista.lanterna) protagonista.lanterna.intensity = 0;

    const pSmooth = easeInOutCubic(progressoCena(t, cena));
    const ato = (cena && cena.ato) || "encarando_farol";

    let camX = 0, camY = 1.6, camZ = 0;
    let alvoX = 0, alvoY = 1.0, alvoZ = -10;
    let nivelTremor = 0.004;
    let fov = 42;

    // Reset estado base noturno
    marcasBarro.visible = false;
    bocaMulher.visible = false;
    matTerra.opacity = 0.0;
    luzClose.intensity = 0;
    luzOficina.intensity = 0;
    scene.background.setHex(0x070d1c);
    scene.fog.color.setHex(0x070d1c);
    scene.fog.density = 0.013;
    luzLuar.intensity = 1.55;
    dirLuar.intensity = 1.50;
    protagonista.raiz.visible = true;
    mulher.raiz.visible = true;
    mulher.cabeca.rotation.set(0, 0, 0);

    const atualizarTerraPneu = (intensidade) => {
      matTerra.opacity = intensidade;
      const baseX = moto.position.x;
      const baseY = moto.position.y + 0.14;
      const baseZ = moto.position.z + 0.72;
      for (let i = 0; i < totalTerra; i++) {
        const v = velTerra[i];
        const ciclo = (t * 2.7 + v.fase) % 1;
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

    if (ato === "encarando_farol") {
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
      farol.intensity = 52;

      camX = lerp(1.65, 1.35, pSmooth);
      camY = 1.65;
      camZ = lerp(-9.0, -9.6, pSmooth);
      alvoX = -0.35;
      alvoY = 1.02;
      alvoZ = -13.8;
      fov = 42;
    } else if (ato === "piloto_marcha") {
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
      alvoY = _posCabecaProtag.y - 0.18;
      alvoZ = _posCabecaProtag.z;

      luzClose.intensity = 1.5;
      luzClose.color.setHex(0xfde047);
      luzClose.position.set(camX, camY + 0.2, camZ - 0.3);
      fov = 38;
    } else if (ato === "boca_abrindo") {
      // Close nela abrindo a boca sem fazer som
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
      const abertura = lerp(0.18, 1.38, easeInOutCubic(pSmooth));
      bocaMulher.scale.set(0.95, abertura, 0.55);

      _alvoMulherLocal.set(-0.95, 1.38, -15.2);
      moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
      alvoFarol.position.copy(_alvoMulherLocal);
      farol.intensity = 56;

      obterPosicaoCabecaMundo(mulher, _posCabecaMulher);
      const dist = lerp(1.58, 1.30, pSmooth);
      camX = _posCabecaMulher.x + 0.24;
      camY = _posCabecaMulher.y - 0.04;
      camZ = _posCabecaMulher.z + dist;
      olharMulherPara(camX, camZ);
      mulher.cabeca.rotation.set(-0.02, 0.0, 0.10);

      alvoX = _posCabecaMulher.x;
      alvoY = _posCabecaMulher.y - 0.13;
      alvoZ = _posCabecaMulher.z;

      luzClose.intensity = 2.4;
      luzClose.color.setHex(0xfef08a);
      luzClose.position.set(camX + 0.2, camY + 0.2, camZ + 0.3);
      fov = 36;
    } else if (ato === "passos_picarra") {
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
      farol.intensity = 52;

      camX = lerp(1.05, 0.85, pSmooth);
      camY = 1.08;
      camZ = zM + lerp(2.95, 2.55, pSmooth);
      alvoX = xM;
      alvoY = 0.82;
      alvoZ = zM;
      fov = 40;
    } else if (ato === "fuga_aberta") {
      // Corte bem aberto na fuga + particulas de terra voando do pneu traseiro
      const zM = lerp(-11.5, -24.0, easeInOutCubic(pSmooth));
      moto.position.set(0.26 + Math.sin(t * 45) * 0.015, 0.04, zM);
      moto.rotation.y = 0.03;
      moto.userData.ancoras.rodas.forEach((r, idx) => { r.rotation.x -= idx === 1 ? 1.65 : 0.75; });
      moto.updateMatrixWorld(true);

      atualizarTerraPneu(0.95);

      protagonista.raiz.position.set(moto.position.x, 0.04, zM);
      protagonista.raiz.rotation.y = 0.03;
      animarPilotoMoto(protagonista, t, moto);
      aplicarExpressao(protagonista, "assustado", t, false);

      const distAtras = lerp(2.4, 2.8, pSmooth);
      mulher.raiz.position.set(-0.22, 0.04 + Math.abs(Math.sin(t * 18)) * 0.05, zM + distAtras);
      animarCaminhada(mulher, t, true, 10.5, 1.0);
      olharMulherPara(moto.position.x, zM);

      _alvoMulherLocal.set(0.1, 0.85, zM - 14);
      moto.userData.ancoras.conjuntoGuidao.worldToLocal(_alvoMulherLocal);
      alvoFarol.position.copy(_alvoMulherLocal);
      farol.intensity = 46;

      camX = lerp(4.15, 3.85, pSmooth);
      camY = 1.75;
      camZ = zM + 2.45;
      alvoX = 0.05;
      alvoY = 0.88;
      alvoZ = zM + 1.15;
      nivelTremor = 0.007;
      fov = 52;
    } else if (ato === "perseguicao_retrovisor") {
      const zM = lerp(-24.0, -39.0, pSmooth);
      moto.position.set(0.20, 0.04, zM);
      moto.rotation.y = 0.0;
      moto.userData.ancoras.rodas.forEach((r) => { r.rotation.x -= 1.35; });
      moto.updateMatrixWorld(true);

      atualizarTerraPneu(0.85);

      protagonista.raiz.position.set(0.20, 0.04, zM);
      protagonista.raiz.rotation.y = 0.0;
      animarPilotoMoto(protagonista, t, moto);
      aplicarExpressao(protagonista, "assustado", t, false);

      mulher.raiz.position.set(-0.18, 0.04 + Math.abs(Math.sin(t * 20)) * 0.06, zM + lerp(2.65, 1.75, pSmooth));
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
    } else if (ato === "mao_ombro") {
      const zM = lerp(-39.0, -49.0, pSmooth);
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

      camX = moto.position.x - 1.25;
      camY = 1.62;
      camZ = zM + 1.75;
      alvoX = moto.position.x - 0.15;
      alvoY = 1.10;
      alvoZ = zM - 0.35;
      nivelTremor = 0.010;
      fov = 45;
    } else if (ato === "oficina_geral") {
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

      marcasBarro.visible = true;

      camX = lerp(-1.45, -1.15, pSmooth);
      camY = 1.38;
      camZ = lerp(-9.3, -9.7, pSmooth);
      alvoX = 0.22;
      alvoY = 0.92;
      alvoZ = -11.5;
      nivelTremor = 0.002;
      fov = 40;
    } else if (ato === "oficina_retrovisor") {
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

      marcasBarro.visible = true;
      retrovisorEsqGrupo.getWorldPosition(_posRetroEsqMundo);

      const distEsp = lerp(0.56, 0.38, pSmooth);
      camX = _posRetroEsqMundo.x + 0.04;
      camY = _posRetroEsqMundo.y + 0.01;
      camZ = _posRetroEsqMundo.z + distEsp;
      alvoX = _posRetroEsqMundo.x;
      alvoY = _posRetroEsqMundo.y;
      alvoZ = _posRetroEsqMundo.z;
      nivelTremor = 0.001;
      fov = 32;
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

  return { grupo, atualizar, pronto: Promise.all([mulher.pronto].filter(Boolean)) };
}