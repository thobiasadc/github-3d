import * as THREE from "/node_modules/three/build/three.module.js";
import { aplicarExpressao, animarCaminhada } from "/engine/personagens.js";

export function criarCenarioInteriorCabana(scene) {
  const grupo = new THREE.Group();
  scene.add(grupo);

  scene.background = new THREE.Color(0x04060c);
  scene.fog = new THREE.FogExp2(0x04060c, 0.055);

  const amb = new THREE.HemisphereLight(0x273449, 0x090706, 0.42);
  grupo.add(amb);

  const matMadeiraEscura = new THREE.MeshStandardMaterial({ color: 0x241a14, roughness: 0.92, flatShading: true });
  const matChaoMadeira = new THREE.MeshStandardMaterial({ color: 0x1c140f, roughness: 0.95, flatShading: true });

  // Chao e teto
  const piso = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.15, 9.0), matChaoMadeira);
  piso.position.set(0, -0.075, -0.5);
  piso.receiveShadow = true;
  grupo.add(piso);

  const teto = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.15, 9.0), matMadeiraEscura);
  teto.position.set(0, 3.25, -0.5);
  grupo.add(teto);

  // Paredes laterais
  const paredeE = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.3, 9.0), matMadeiraEscura);
  paredeE.position.set(-3.1, 1.6, -0.5);
  paredeE.receiveShadow = true;
  const paredeD = paredeE.clone();
  paredeD.position.x = 3.1;
  grupo.add(paredeE, paredeD);

  // Parede do fundo com porta aberta para corredor escuro
  const fundoE = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.3, 0.25), matMadeiraEscura);
  fundoE.position.set(-1.95, 1.6, -3.5);
  const fundoD = fundoE.clone();
  fundoD.position.x = 1.95;
  const vergaPorta = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.95, 0.25), matMadeiraEscura);
  vergaPorta.position.set(0, 2.78, -3.5);
  grupo.add(fundoE, fundoD, vergaPorta);

  // Mesa de madeira com radio antigo
  const mesa = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.82, 0.85), matMadeiraEscura);
  mesa.position.set(1.65, 0.41, -1.6);
  mesa.castShadow = true;
  mesa.receiveShadow = true;
  grupo.add(mesa);

  const radio = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.24, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7, flatShading: true })
  );
  radio.position.set(1.65, 0.94, -1.6);
  radio.rotation.y = -0.35;
  grupo.add(radio);

  // Lampada pendurada no teto oscilando
  const pivoLampada = new THREE.Group();
  pivoLampada.position.set(0, 3.2, -1.4);
  const fio = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.75, 4),
    new THREE.MeshBasicMaterial({ color: 0x09090b })
  );
  fio.position.y = -0.375;
  const bulbo = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.08, 0),
    new THREE.MeshBasicMaterial({ color: 0xffedd5 })
  );
  bulbo.position.y = -0.78;
  const luzTeto = new THREE.PointLight(0xffb76b, 14, 11);
  luzTeto.position.y = -0.85;
  luzTeto.castShadow = true;
  pivoLampada.add(fio, bulbo, luzTeto);
  grupo.add(pivoLampada);

  // Luz vermelha vindo da janela lateral
  const luzJanelaVermelha = new THREE.PointLight(0xdc1414, 9, 9);
  luzJanelaVermelha.position.set(-2.7, 1.7, -1.5);
  grupo.add(luzJanelaVermelha);

  function atualizar(t, cena, { protagonista, vulto }, camera) {
    pivoLampada.rotation.z = Math.sin(t * 2.4) * 0.14;
    const flicker = 0.75 + 0.25 * Math.sin(t * 33) * Math.cos(t * 17);
    luzTeto.intensity = 14 * flicker;

    const andando = Boolean(cena.andando);
    const quiqueY = animarCaminhada(protagonista, t, andando, 6.0);
    protagonista.raiz.position.set(-0.25, quiqueY, 0.9);
    protagonista.raiz.rotation.y = 0;

    aplicarExpressao(protagonista, cena.expressao || "assustado", t, Boolean(cena.falando));
    aplicarExpressao(vulto, "sombrio", t, false);

    vulto.raiz.visible = true;
    vulto.raiz.scale.set(1.12, 1.30, 1.12);
    vulto.raiz.position.set(0.0, 0, -4.1);
    vulto.raiz.rotation.y = Math.PI;

    if (protagonista.lanterna) {
      protagonista.lanterna.intensity = 52;
      protagonista.alvoLanterna.position.set(0.0, 1.35, -4.1);
    }

    if (cena.camera === "rosto_protagonista") {
      camera.position.set(0.35, 1.75, -0.35);
      camera.lookAt(-0.25, 1.70, 0.9);
    } else if (cena.camera === "angulo_baixo_vulto") {
      camera.position.set(-0.85, 1.15, 0.1);
      camera.lookAt(0.0, 1.45, -4.1);
    } else {
      camera.position.set(0.95, 1.85, 2.65);
      camera.lookAt(-0.1, 1.35, -2.5);
    }
  }

  return { grupo, atualizar };
}