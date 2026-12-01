import * as THREE from "/node_modules/three/build/three.module.js";
import { aplicarExpressao, animarCaminhada } from "/engine/personagens.js";

export function criarCenarioEstradaSertao(scene) {
  const grupo = new THREE.Group();
  scene.add(grupo);

  scene.background = new THREE.Color(0x060a14);
  scene.fog = new THREE.FogExp2(0x060a14, 0.036);

  // Luar noturno equilibrado
  const luzLuar = new THREE.HemisphereLight(0x3a4d6e, 0x0b0f19, 0.58);
  grupo.add(luzLuar);

  const dirLuar = new THREE.DirectionalLight(0x6c8ec4, 0.68);
  dirLuar.position.set(10, 18, 8);
  dirLuar.castShadow = true;
  dirLuar.shadow.mapSize.set(1024, 1024);
  grupo.add(dirLuar);

  // Terreno Low Poly irregular
  const geoChao = new THREE.PlaneGeometry(70, 90, 32, 40);
  geoChao.rotateX(-Math.PI / 2);
  const pos = geoChao.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    if (Math.abs(x) > 1.7) {
      const relevo = Math.abs(Math.sin(x * 0.75 + z * 0.45) * Math.cos(z * 0.35)) * 1.15;
      pos.setY(i, relevo);
    }
  }
  geoChao.computeVertexNormals();
  const chao = new THREE.Mesh(
    geoChao,
    new THREE.MeshStandardMaterial({ color: 0x161c29, roughness: 0.92, flatShading: true })
  );
  chao.receiveShadow = true;
  grupo.add(chao);

  // Trilha de terra central
  const trilha = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.05, 90),
    new THREE.MeshStandardMaterial({ color: 0x26201b, roughness: 0.95, flatShading: true })
  );
  trilha.position.set(0, 0.01, -20);
  trilha.receiveShadow = true;
  grupo.add(trilha);

  // Pedras Low Poly na margem da trilha
  const matPedra = new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.95, flatShading: true });
  const pedras = [
    [-1.65, -2.5, 0.35], [1.75, -5.8, 0.45], [-1.8, -9.2, 0.30],
    [1.6, -14.0, 0.42], [-1.7, -18.5, 0.38]
  ];
  pedras.forEach(([x, z, r]) => {
    const pedra = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), matPedra);
    pedra.position.set(x, r * 0.55, z);
    pedra.castShadow = true;
    pedra.receiveShadow = true;
    grupo.add(pedra);
  });

  // Arvores secas Low Poly
  function criarArvoreMorta(x, z, escala, rotacao) {
    const arv = new THREE.Group();
    const matMadeira = new THREE.MeshStandardMaterial({ color: 0x1f1a16, roughness: 0.92, flatShading: true });

    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 3.8, 5), matMadeira);
    tronco.position.y = 1.9;
    tronco.castShadow = true;
    tronco.receiveShadow = true;
    arv.add(tronco);

    const galho1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 1.5, 4), matMadeira);
    galho1.position.set(0.45, 2.8, 0);
    galho1.rotation.z = -0.75;
    galho1.castShadow = true;
    arv.add(galho1);

    const galho2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 1.3, 4), matMadeira);
    galho2.position.set(-0.4, 2.4, 0.2);
    galho2.rotation.z = 0.85;
    galho2.rotation.x = 0.3;
    galho2.castShadow = true;
    arv.add(galho2);

    arv.position.set(x, 0, z);
    arv.scale.setScalar(escala);
    arv.rotation.y = rotacao;
    grupo.add(arv);
  }

  const arvores = [
    [-2.9, 1, 1.1, 0.3], [3.1, -2, 1.25, 1.2], [-3.4, -6, 1.3, 2.1],
    [2.8, -9, 1.05, 0.8], [-2.9, -12.6, 1.45, 1.7], [3.5, -15, 1.2, 2.8],
    [-3.3, -19, 1.15, 0.5], [2.9, -22, 1.35, 1.9], [-4.1, -25, 1.3, 2.4]
  ];
  arvores.forEach(([x, z, s, r]) => criarArvoreMorta(x, z, s, r));

  // Cabana isolada ao fundo
  const cabana = new THREE.Group();
  const parede = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 2.7, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x1a1411, roughness: 0.94, flatShading: true })
  );
  parede.position.y = 1.35;
  parede.castShadow = true;
  parede.receiveShadow = true;
  cabana.add(parede);

  const telhado = new THREE.Mesh(
    new THREE.ConeGeometry(3.5, 1.7, 4),
    new THREE.MeshStandardMaterial({ color: 0x100c0a, roughness: 0.9, flatShading: true })
  );
  telhado.position.y = 3.55;
  telhado.rotation.y = Math.PI / 4;
  telhado.castShadow = true;
  cabana.add(telhado);

  const janela = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.78, 0.12),
    new THREE.MeshStandardMaterial({
      color: 0x8a0000,
      emissive: 0xe61212,
      emissiveIntensity: 1.65,
      flatShading: true
    })
  );
  janela.position.set(1.0, 1.5, 1.81);
  cabana.add(janela);

  const luzCabana = new THREE.PointLight(0xe61212, 11.5, 17);
  luzCabana.position.set(1.0, 1.7, 2.9);
  cabana.add(luzCabana);

  cabana.position.set(0, 0, -25);
  grupo.add(cabana);

  // Particulas de poeira iluminadas
  const totalParticulas = 260;
  const particulasMeta = [];
  const posParticulas = new Float32Array(totalParticulas * 3);
  const corParticulas = new Float32Array(totalParticulas * 3);

  for (let i = 0; i < totalParticulas; i++) {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const s2 = Math.sin(i * 78.233) * 43758.5453;
    const r2 = s2 - Math.floor(s2);
    const s3 = Math.sin(i * 45.164) * 43758.5453;
    const r3 = s3 - Math.floor(s3);

    particulasMeta.push({
      x: (r1 - 0.5) * 9.0,
      y: r2 * 3.6,
      z: 3.0 - r3 * 30.0,
      phase: r1 * Math.PI * 2,
      speed: 0.4 + r2 * 0.7
    });
  }

  const geoParticulas = new THREE.BufferGeometry();
  geoParticulas.setAttribute("position", new THREE.BufferAttribute(posParticulas, 3));
  geoParticulas.setAttribute("color", new THREE.BufferAttribute(corParticulas, 3));

  const sistemaParticulas = new THREE.Points(
    geoParticulas,
    new THREE.PointsMaterial({ size: 0.055, vertexColors: true, transparent: true, opacity: 0.88, depthWrite: false })
  );
  grupo.add(sistemaParticulas);

  const vecOrigemLanterna = new THREE.Vector3();
  const vecDirLanterna = new THREE.Vector3();
  const vecParticula = new THREE.Vector3();

  function atualizar(t, cena, { protagonista, vulto }, camera) {
    const zAtual = Math.max(-15.5, 1.5 - t * 1.45);
    const andando = cena.andando !== undefined ? cena.andando : zAtual > -15.49;

    const quiqueY = animarCaminhada(protagonista, t, andando, 6.5);
    protagonista.raiz.position.set(0, quiqueY, zAtual);
    protagonista.raiz.rotation.y = 0;

    aplicarExpressao(protagonista, cena.expressao || "neutro", t, Boolean(cena.falando));
    aplicarExpressao(vulto, "sombrio", t, false);

    vulto.raiz.visible = true;
    vulto.raiz.scale.set(1.15, 1.32, 1.15);
    vulto.raiz.position.set(-2.35, 0, -13.1);
    vulto.raiz.rotation.y = -1.15;

    const flicker = 0.85 + 0.15 * Math.sin(t * 29) * Math.cos(t * 11);
    luzCabana.intensity = 11.5 * flicker;
    const intLanterna = 58 * (0.92 + 0.08 * Math.sin(t * 37));

    protagonista.cabeca.rotation.y = 0;
    protagonista.bracoD.ombroPivo.rotation.y = 0;

    let camX = 0, camY = 1.6, camZ = 0;
    let alvoX = 0, alvoY = 1.2, alvoZ = -5;
    let nivelTremor = 0.025;

    if (cena.camera === "seguir_costas") {
      if (protagonista.lanterna) {
        protagonista.lanterna.intensity = intLanterna;
        protagonista.alvoLanterna.position.set(0, 0.25, zAtual - 7.5);
      }
      camX = 0.95; camY = 2.15; camZ = zAtual + 3.8;
      alvoX = 0; alvoY = 1.15; alvoZ = zAtual - 5.5;
      nivelTremor = 0.032;
    } else if (cena.camera === "angulo_baixo_vulto") {
      protagonista.cabeca.rotation.y = 0.65;
      protagonista.bracoD.ombroPivo.rotation.y = 0.45;
      if (protagonista.lanterna) {
        protagonista.lanterna.intensity = intLanterna;
        protagonista.alvoLanterna.position.set(-2.35, 1.35, -13.1);
      }
      camX = 1.15; camY = 1.15; camZ = zAtual - 0.55;
      alvoX = -1.85; alvoY = 1.4; alvoZ = -13.0;
      nivelTremor = 0.062;
    } else if (cena.camera === "rosto_protagonista") {
      if (protagonista.lanterna) {
        protagonista.lanterna.intensity = 42;
        protagonista.alvoLanterna.position.set(-1.5, 1.0, zAtual - 5.0);
      }
      camX = -0.45; camY = 1.78; camZ = zAtual - 1.15;
      alvoX = 0.0; alvoY = 1.72; alvoZ = zAtual;
      nivelTremor = 0.045;
    } else {
      if (protagonista.lanterna) {
        protagonista.lanterna.intensity = 20;
        protagonista.alvoLanterna.position.set(0.4, 0.0, zAtual - 4.5);
      }
      const avancoCam = Math.max(0, t - cena.inicio) * 0.35;
      camX = -1.35; camY = 1.65; camZ = -16.8 - avancoCam;
      alvoX = 0.25; alvoY = 1.65; alvoZ = -24.5;
      nivelTremor = 0.022;
    }

    const shakeX = (Math.sin(t * 11.3) * 0.65 + Math.sin(t * 23.7) * 0.35) * nivelTremor;
    const shakeY = (Math.cos(t * 9.1) * 0.65 + Math.sin(t * 19.4) * 0.35) * nivelTremor;
    camera.position.set(camX + shakeX, camY + shakeY, camZ);
    camera.lookAt(alvoX + shakeX * 0.5, alvoY + shakeY * 0.5, alvoZ);

    scene.updateMatrixWorld();
    if (protagonista.lanterna) {
      protagonista.lanterna.getWorldPosition(vecOrigemLanterna);
      vecDirLanterna.subVectors(protagonista.alvoLanterna.position, vecOrigemLanterna).normalize();
    }

    for (let i = 0; i < totalParticulas; i++) {
      const m = particulasMeta[i];
      const px = m.x + Math.sin(t * m.speed + m.phase) * 0.45;
      const py = 0.25 + ((m.y + t * 0.14) % 3.5);
      const pz = m.z + Math.cos(t * m.speed * 0.8 + m.phase) * 0.45;

      posParticulas[i * 3] = px;
      posParticulas[i * 3 + 1] = py;
      posParticulas[i * 3 + 2] = pz;

      let fatorLanterna = 0;
      if (protagonista.lanterna) {
        vecParticula.set(px - vecOrigemLanterna.x, py - vecOrigemLanterna.y, pz - vecOrigemLanterna.z);
        const dist = vecParticula.length();
        if (dist > 0.25 && dist < 18.0) {
          const cosAngulo = vecParticula.dot(vecDirLanterna) / dist;
          if (cosAngulo > 0.81) {
            fatorLanterna = ((cosAngulo - 0.81) / 0.19) * (1 - dist / 18.0);
          }
        }
      }

      const dxCab = px - 1.0;
      const dyCab = py - 1.7;
      const dzCab = pz - (-22.1);
      const distCab = Math.sqrt(dxCab * dxCab + dyCab * dyCab + dzCab * dzCab);
      const fatorCabana = distCab < 11.0 ? (1 - distCab / 11.0) * 0.9 * flicker : 0;

      corParticulas[i * 3] = Math.min(1, 0.09 + fatorLanterna * 1.15 + fatorCabana * 1.1);
      corParticulas[i * 3 + 1] = Math.min(1, 0.11 + fatorLanterna * 1.25 + fatorCabana * 0.12);
      corParticulas[i * 3 + 2] = Math.min(1, 0.16 + fatorLanterna * 1.35 + fatorCabana * 0.12);
    }
    geoParticulas.attributes.position.needsUpdate = true;
    geoParticulas.attributes.color.needsUpdate = true;
  }

  return { grupo, atualizar };
}