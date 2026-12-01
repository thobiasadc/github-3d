import * as THREE from "/node_modules/three/build/three.module.js";
import {
  criarPersonagem,
  animarCaminhada,
  animarPilotoMoto,
  animarFiguraAgachada
} from "/engine/personagens.js";
import {
  lerp,
  easeOutCubic,
  easeInOutCubic,
  progressoCena,
  aplicarCameraCinematografica
} from "/engine/camera.js";

function criarMotoLowPoly() {
  const moto = new THREE.Group();
  const matPneu = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.9, flatShading: true });
  const matAro = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.7, flatShading: true });
  const matTanque = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.45, metalness: 0.3, flatShading: true });
  const matMotor = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6, flatShading: true });

  // Rodas dianteira (-Z) e traseira (+Z)
  [-0.68, 0.68].forEach((zRoda) => {
    const pneu = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 8, 16), matPneu);
    pneu.rotation.y = Math.PI / 2;
    pneu.position.set(0, 0.35, zRoda);
    pneu.castShadow = true;
    const cubo = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 8), matAro);
    cubo.rotation.z = Math.PI / 2;
    cubo.position.set(0, 0.35, zRoda);
    moto.add(pneu, cubo);
  });

  // Quadro, motor e tanque
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.30, 0.44), matMotor);
  motor.position.set(0, 0.48, 0.02);
  motor.castShadow = true;
  moto.add(motor);

  const tanque = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.48), matTanque);
  tanque.position.set(0, 0.78, -0.16);
  tanque.rotation.x = 0.14;
  tanque.castShadow = true;
  moto.add(tanque);

  const banco = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.56), matPneu);
  banco.position.set(0, 0.73, 0.32);
  banco.castShadow = true;
  moto.add(banco);

  // Garfo dianteiro e guidao
  const garfo = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.66, 0.08), matAro);
  garfo.position.set(0, 0.66, -0.54);
  garfo.rotation.x = 0.32;
  moto.add(garfo);

  const guidao = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 8), matAro);
  guidao.rotation.z = Math.PI / 2;
  guidao.position.set(0, 0.98, -0.44);
  moto.add(guidao);

  // Bloco do farol redondo + lente amarela quente
  const carcacaFarol = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.085, 0.13, 10), matMotor);
  carcacaFarol.rotation.x = Math.PI / 2;
  carcacaFarol.position.set(0, 0.88, -0.58);
  moto.add(carcacaFarol);

  const lenteAmarela = new THREE.Mesh(
    new THREE.CylinderGeometry(0.092, 0.092, 0.02, 10),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  lenteAmarela.rotation.x = Math.PI / 2;
  lenteAmarela.position.set(0, 0.88, -0.645);
  moto.add(lenteAmarela);

  // Farol amarelo iluminando a reta de piçarra e a figura
  const farol = new THREE.SpotLight(0xffcf56, 130, 32, Math.PI / 4.2, 0.45, 1.0);
  farol.position.set(0, 0.88, -0.68);
  farol.castShadow = true;
  farol.shadow.mapSize.set(1024, 1024);

  const alvoFarol = new THREE.Object3D();
  alvoFarol.position.set(-1.15, 0.35, -13.0);
  farol.target = alvoFarol;
  moto.add(farol);

  return { moto, farol, alvoFarol };
}

export function criarCenarioParedaoAcude(scene) {
  const grupo = new THREE.Group();
  scene.add(grupo);

  scene.background = new THREE.Color(0x070c17);
  scene.fog = new THREE.FogExp2(0x070c17, 0.024);

  const luzLuar = new THREE.HemisphereLight(0x5b7bb2, 0x1e1a16, 1.05);
  grupo.add(luzLuar);

  const dirLuar = new THREE.DirectionalLight(0x8bb4f0, 1.15);
  dirLuar.position.set(12, 20, 8);
  dirLuar.castShadow = true;
  dirLuar.shadow.mapSize.set(1024, 1024);
  grupo.add(dirLuar);

  // 1. Agua escura parada do acude (lado direito x > 2.3)
  const agua = new THREE.Mesh(
    new THREE.PlaneGeometry(55, 95),
    new THREE.MeshStandardMaterial({
      color: 0x061322,
      roughness: 0.16,
      metalness: 0.82,
      flatShading: true
    })
  );
  agua.rotation.x = -Math.PI / 2;
  agua.position.set(28, -0.45, -20);
  grupo.add(agua);

  // 2. Paredao de pedra do acude (talude inclinado descendo para a agua)
  const taludePedra = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.4, 95),
    new THREE.MeshStandardMaterial({ color: 0x2e323b, roughness: 0.95, flatShading: true })
  );
  taludePedra.position.set(2.25, -0.45, -20);
  taludePedra.rotation.z = -0.58;
  taludePedra.receiveShadow = true;
  grupo.add(taludePedra);

  // Pedras irregulares ao longo da crista do paredao
  const matPedra = new THREE.MeshStandardMaterial({ color: 0x3b404a, roughness: 0.94, flatShading: true });
  for (let z = 4; z >= -34; z -= 2.1) {
    const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + Math.abs(Math.sin(z)) * 0.18, 0), matPedra);
    p.position.set(1.55 + Math.sin(z * 1.7) * 0.15, 0.10, z);
    p.castShadow = true;
    p.receiveShadow = true;
    grupo.add(p);
  }

  // 3. Estrada de piçarra seca sobre o paredao
  const estradaPicarra = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.12, 95),
    new THREE.MeshStandardMaterial({ color: 0x57422e, roughness: 0.94, flatShading: true })
  );
  estradaPicarra.position.set(0, -0.02, -20);
  estradaPicarra.receiveShadow = true;
  grupo.add(estradaPicarra);

  // Terreno seco do lado esquerdo da cerca (x < -1.7)
  const margemEsquerda = new THREE.Mesh(
    new THREE.BoxGeometry(30, 0.2, 95),
    new THREE.MeshStandardMaterial({ color: 0x261f18, roughness: 0.96, flatShading: true })
  );
  margemEsquerda.position.set(-16.5, -0.05, -20);
  margemEsquerda.receiveShadow = true;
  grupo.add(margemEsquerda);

  // 4. Cerca de estacas e arame na beira esquerda do atalho
  const matEstaca = new THREE.MeshStandardMaterial({ color: 0x332317, roughness: 0.95, flatShading: true });
  const matArame = new THREE.MeshBasicMaterial({ color: 0x475569 });
  for (let z = 4; z >= -34; z -= 2.8) {
    const estaca = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.068, 1.15, 5), matEstaca);
    estaca.position.set(-1.68, 0.55, z);
    estaca.rotation.z = Math.sin(z * 1.3) * 0.07;
    estaca.castShadow = true;
    grupo.add(estaca);
  }
  [0.42, 0.78].forEach((altFio) => {
    const fio = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 38), matArame);
    fio.position.set(-1.68, altFio, -15);
    grupo.add(fio);
  });

  // Mandacarus e arbustos secos na beira da cerca
  function criarMandacaru(x, z, esc) {
    const g = new THREE.Group();
    const matCacto = new THREE.MeshStandardMaterial({ color: 0x1b3322, roughness: 0.88, flatShading: true });
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 2.5, 6), matCacto);
    t.position.y = 1.25;
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.95, 6), matCacto);
    b1.position.set(0.24, 1.5, 0);
    b1.rotation.z = -0.38;
    g.add(t, b1);
    g.position.set(x, 0, z);
    g.scale.setScalar(esc);
    grupo.add(g);
  }
  criarMandacaru(-2.45, -6.5, 1.05);
  criarMandacaru(-2.65, -15.8, 1.25);
  criarMandacaru(-2.35, -22.5, 1.10);

  // Curva do sangradouro ao fundo (mureta de concreto e queda d'agua escura)
  const sangradouro = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 0.85, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x333842, roughness: 0.9, flatShading: true })
  );
  sangradouro.position.set(0.6, 0.35, -26.5);
  sangradouro.rotation.y = -0.35;
  grupo.add(sangradouro);

  // 5. Moto estacionada a 4 metros da figura (z = -9.0)
  const { moto, farol, alvoFarol } = criarMotoLowPoly();
  moto.position.set(0.15, 0, -9.0);
  moto.rotation.y = 0.08;
  grupo.add(moto);
  grupo.add(alvoFarol);

  // 6. Figura da mulher agachada chorando na beira da cerca (z = -13.0, x = -1.25)
  const mulher = criarPersonagem({
    modeloUrl: "/assets/personagens/mulher.fbx",
    comLanterna: false,
    comMochila: false,
    preservarMateriais: true,
    alturaCustom: 1.66,
    scene
  });
  grupo.add(mulher.raiz);

  // Poeira fina na luz amarela do farol
  const totalParticulas = 180;
  const posParticulas = new Float32Array(totalParticulas * 3);
  const metaParticulas = [];
  for (let i = 0; i < totalParticulas; i++) {
    const r1 = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const r2 = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const r3 = (Math.sin(i * 45.164) * 43758.5453) % 1;
    metaParticulas.push({
      x: (Math.abs(r1) - 0.5) * 4.5,
      y: 0.15 + Math.abs(r2) * 2.2,
      z: -7.5 - Math.abs(r3) * 9.0,
      phase: Math.abs(r1) * 6.28
    });
  }
  const geoPoeira = new THREE.BufferGeometry();
  geoPoeira.setAttribute("position", new THREE.BufferAttribute(posParticulas, 3));
  const poeira = new THREE.Points(
    geoPoeira,
    new THREE.PointsMaterial({ color: 0xfef08a, size: 0.038, transparent: true, opacity: 0.55, depthWrite: false })
  );
  grupo.add(poeira);

  function atualizar(t, cena, { protagonista, vulto }, camera) {
    // Esconde o vulto generico porque nesta cena a ameaca e a mulher agachada na cerca
    if (vulto && vulto.raiz) vulto.raiz.visible = false;

    const p = progressoCena(t, cena);
    const pSmooth = easeInOutCubic(p);

    // Fase 1 (0s - 18.5s): Moto chega ate z = -9.0 e freia
    // Fase 2 (18.5s - 28.5s): Motociclista desce e da 2 passos na poeira ate z = -10.3
    // Fase 3 (28.5s - 39.5s): Choro corta seco, mulher levanta devagar sem apoiar as maos e vira a cabeca pro farol
    const tFreio = 18.5;
    const tCorteChoro = 28.5;

    const zMoto = t < tFreio ? lerp(3.5, -9.0, easeOutCubic(t / tFreio)) : -9.0;
    const vibMotor = Math.sin(t * 48) * 0.004;
    moto.position.set(0.15, vibMotor, zMoto);

    // Farol amarelo aponta para a mulher agachada na cerca (-1.22, 0.45, -13.0)
    const progLevantar = t <= tCorteChoro
      ? 0
      : easeInOutCubic(Math.min(1, (t - tCorteChoro) / 6.2));

    alvoFarol.position.set(-1.22, lerp(0.42, 1.48, progLevantar), -13.0);
    farol.intensity = 135 * (0.95 + 0.05 * Math.sin(t * 41));

    // Posicao e animacao do protagonista (mecanico voltando da oficina)
    protagonista.raiz.visible = true;
    protagonista.cabeca.rotation.set(0, 0, 0);

    if (t < tFreio) {
      protagonista.raiz.position.set(0.15, 0, zMoto + 0.18);
      protagonista.raiz.rotation.y = 0.08;
      animarPilotoMoto(protagonista, t);
    } else if (t < 24.5) {
      // Desce ao lado esquerdo da moto e da dois passos na poeira chamando por ajuda
      const uPassos = easeInOutCubic((t - tFreio) / 6.0);
      protagonista.raiz.position.set(lerp(-0.42, -0.62, uPassos), 0, lerp(-9.1, -10.45, uPassos));
      protagonista.raiz.rotation.y = 0.24;
      animarCaminhada(protagonista, t, true, 5.2);
    } else {
      // Parado a 3-4 metros olhando para a figura
      protagonista.raiz.position.set(-0.62, 0, -10.45);
      protagonista.raiz.rotation.y = 0.28;
      animarCaminhada(protagonista, t, false, 5.2);
    }

    // Posicao e animacao da mulher na beira da cerca (-1.22, 0, -13.0)
    mulher.raiz.position.set(-1.22, 0, -13.0);
    mulher.raiz.rotation.y = -2.35; // De costas/perfil encolhida para a cerca, vira a cabeca para o farol
    mulher.cabeca.rotation.set(0, 0, 0);

    if (t > 34.2) {
      // Vira a cabeca direto para a luz do farol
      const uCabeca = easeOutCubic(Math.min(1, (t - 34.2) / 1.8));
      mulher.cabeca.rotation.y = lerp(0, -1.18, uCabeca);
      mulher.cabeca.rotation.x = lerp(0, -0.08, uCabeca);
    }
    animarFiguraAgachada(mulher, t, progLevantar);

    // Atualiza poeira
    for (let i = 0; i < totalParticulas; i++) {
      const m = metaParticulas[i];
      posParticulas[i * 3] = m.x + Math.sin(t * 0.7 + m.phase) * 0.2;
      posParticulas[i * 3 + 1] = m.y + Math.cos(t * 0.5 + m.phase) * 0.1;
      posParticulas[i * 3 + 2] = m.z;
    }
    geoPoeira.attributes.position.needsUpdate = true;

    // Cameras cinematograficas por cena
    let camX = 0, camY = 1.6, camZ = 0;
    let alvoX = 0, alvoY = 1.0, alvoZ = -10;
    let nivelTremor = 0.012;
    let fov = 48;

    if (cena.camera === "gancho_moto") {
      // Abertura: perfil/frente da moto no paredao do acude com agua escura ao lado
      camX = lerp(2.1, 1.5, pSmooth);
      camY = 1.45;
      camZ = zMoto - lerp(3.4, 2.8, pSmooth);
      alvoX = 0.0;
      alvoY = 0.95;
      alvoZ = zMoto;
      nivelTremor = 0.018;
      fov = 46;
    } else if (cena.camera === "atalho_acude") {
      // Plano aereo baixo mostrando o paredao de pedra, a agua parada e o farol amarelo
      camX = lerp(3.8, 2.4, pSmooth);
      camY = lerp(5.2, 3.6, pSmooth);
      camZ = zMoto + 3.8;
      alvoX = -0.3;
      alvoY = 0.6;
      alvoZ = zMoto - 5.5;
      nivelTremor = 0.012;
      fov = 50;
    } else if (cena.camera === "farol_figura") {
      // Facho amarelo bate na figura magra encolhida chorando na beira da cerca
      camX = lerp(0.55, 0.25, pSmooth);
      camY = 1.05;
      camZ = -10.2;
      alvoX = -1.22;
      alvoY = 0.55;
      alvoZ = -13.0;
      nivelTremor = 0.010;
      fov = lerp(46, 36, pSmooth);
    } else if (cena.camera === "passos_poeira") {
      // Moto parada, mecanico da dois passos na poeira em direcao a figura
      camX = lerp(1.35, 1.05, pSmooth);
      camY = 1.35;
      camZ = -8.2;
      alvoX = -0.75;
      alvoY = 0.95;
      alvoZ = -11.5;
      nivelTremor = 0.015;
      fov = 46;
    } else if (cena.camera === "corte_seco") {
      // Corte seco do choro: camera baixa perto da cerca enquadrando a figura comecando a subir
      camX = -0.15;
      camY = 0.68;
      camZ = -11.2;
      alvoX = -1.22;
      alvoY = lerp(0.52, 0.95, pSmooth);
      alvoZ = -13.0;
      nivelTremor = 0.004;
      fov = 42;
    } else if (cena.camera === "levantando_lento") {
      // Ela levanta o corpo devagar demais sem apoiar as maos na terra e abaixa os bracos moles
      camX = lerp(-0.25, -0.45, pSmooth);
      camY = lerp(0.85, 1.38, pSmooth);
      camZ = -11.0;
      alvoX = -1.22;
      alvoY = lerp(0.95, 1.32, pSmooth);
      alvoZ = -13.0;
      nivelTremor = 0.008;
      fov = lerp(42, 34, pSmooth);
    } else {
      // Climax Parte 1: close dramatico quando ela vira a cabeca direto para a luz amarela do farol
      camX = -0.68;
      camY = 1.54;
      camZ = -11.85;
      alvoX = -1.22;
      alvoY = 1.52;
      alvoZ = -13.0;
      nivelTremor = 0.014;
      fov = lerp(34, 26, pSmooth);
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

  return { grupo, atualizar };
}