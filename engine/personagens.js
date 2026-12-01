import * as THREE from "/node_modules/three/build/three.module.js";
import { GLTFLoader } from "/node_modules/three/examples/jsm/loaders/GLTFLoader.js";

export function criarPersonagem({
  tipo = "humano",
  modeloUrl = "/assets/personagens/protagonista.glb",
  corOlho = 0xff1e1e,
  comLanterna = false,
  scene = null
} = {}) {
  const ehCriatura = tipo === "criatura";
  const alturaAlvo = ehCriatura ? 2.25 : 1.80;

  const raiz = new THREE.Group();
  const suporteModelo = new THREE.Group();
  // O GLTF olha para +Z; gira PI para olhar para -Z (direcao da estrada)
  suporteModelo.rotation.y = Math.PI;
  raiz.add(suporteModelo);

  const cabecaProxy = new THREE.Group();
  cabecaProxy.position.y = alturaAlvo * 0.91;
  raiz.add(cabecaProxy);

  const bracoDProxy = { ombroPivo: new THREE.Group(), cotoveloPivo: new THREE.Group() };
  raiz.add(bracoDProxy.ombroPivo);

  let lanterna = null;
  let alvoLanterna = null;
  let grupoLanterna = null;

  if (comLanterna) {
    grupoLanterna = new THREE.Group();

    const corpoLanterna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.022, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, flatShading: true })
    );
    corpoLanterna.rotation.x = Math.PI / 2;
    grupoLanterna.add(corpoLanterna);

    const lente = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.014, 8),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    lente.rotation.x = Math.PI / 2;
    lente.position.z = 0.082;
    grupoLanterna.add(lente);

    lanterna = new THREE.SpotLight(0xe0f2fe, 75, 34, Math.PI / 4.8, 0.45, 1.0);
    lanterna.position.set(0, 0, 0.09);
    lanterna.castShadow = true;
    lanterna.shadow.mapSize.set(1024, 1024);

    alvoLanterna = new THREE.Object3D();
    if (scene) scene.add(alvoLanterna);
    lanterna.target = alvoLanterna;
    grupoLanterna.add(lanterna);

    grupoLanterna.position.set(0.24, 1.15, -0.22);
    raiz.add(grupoLanterna);
  }

  let grupoOlhos = null;
  if (ehCriatura) {
    grupoOlhos = new THREE.Group();
    const matOlho = new THREE.MeshBasicMaterial({ color: corOlho });

    const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.020, 0.022), matOlho);
    olhoE.position.set(-0.048, 0, 0);
    const olhoD = olhoE.clone();
    olhoD.position.x = 0.048;

    grupoOlhos.add(olhoE, olhoD);
    grupoOlhos.position.set(0, alturaAlvo * 0.915, -0.135);
    raiz.add(grupoOlhos);
  }

  const personagem = {
    tipo: ehCriatura ? "criatura_glb" : "glb",
    raiz,
    suporteModelo,
    cabeca: cabecaProxy,
    ossoCabeca: null,
    ossoMaoD: null,
    ossoAntebracoD: null,
    ossoBracoD: null,
    grupoLanterna,
    grupoOlhos,
    bracoD: bracoDProxy,
    lanterna,
    alvoLanterna,
    comLanterna,
    alturaAlvo,
    mixer: null,
    acoes: {},
    acaoAtivaNome: "",
    pronto: null
  };

  const loader = new GLTFLoader();
  personagem.pronto = new Promise((resolve) => {
    loader.load(
      modeloUrl,
      (gltf) => {
        const cenaModelo = gltf.scene;

        const box = new THREE.Box3().setFromObject(cenaModelo);
        const tamanho = box.getSize(new THREE.Vector3());
        const escala = alturaAlvo / (tamanho.y || 1);

        if (ehCriatura) {
          cenaModelo.scale.set(escala * 0.90, escala, escala * 0.90);
        } else {
          cenaModelo.scale.setScalar(escala);
        }

        const boxAjustada = new THREE.Box3().setFromObject(cenaModelo);
        const centro = boxAjustada.getCenter(new THREE.Vector3());
        cenaModelo.position.set(-centro.x, -boxAjustada.min.y, -centro.z);

        const matMonstro = ehCriatura
          ? new THREE.MeshStandardMaterial({
              color: 0x0b0f17,
              roughness: 0.72,
              metalness: 0.15,
              flatShading: true
            })
          : null;

        cenaModelo.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            if (ehCriatura) {
              obj.material = matMonstro;
            } else if (obj.material) {
              obj.material.flatShading = true;
              obj.material.needsUpdate = true;
            }
          }
          if (obj.isBone) {
            const n = obj.name;
            if (!personagem.ossoCabeca && /^head$/i.test(n)) {
              personagem.ossoCabeca = obj;
            }
            if (!personagem.ossoMaoD && /(hand\.r|righthand|r_hand)/i.test(n)) {
              personagem.ossoMaoD = obj;
            }
            if (!personagem.ossoAntebracoD && /(lowerarm\.r|forearm\.r|rightforearm)/i.test(n)) {
              personagem.ossoAntebracoD = obj;
            }
            if (!personagem.ossoBracoD && /(upperarm\.r|arm\.r|rightarm)/i.test(n) && !/lower|fore/i.test(n)) {
              personagem.ossoBracoD = obj;
            }
          }
        });

        suporteModelo.add(cenaModelo);

        const clipes = gltf.animations || [];
        if (clipes.length > 0) {
          const mixer = new THREE.AnimationMixer(cenaModelo);
          personagem.mixer = mixer;

          const buscar = (re) => clipes.find((c) => re.test(c.name)) || clipes[0];
          const mapa = {
            idle: buscar(/idle/i),
            walk: buscar(/walk/i),
            run: buscar(/run(?!ningjump)/i),
            death: buscar(/death/i)
          };

          Object.entries(mapa).forEach(([k, clipe]) => {
            if (clipe) {
              const act = mixer.clipAction(clipe);
              if (k === "death") {
                act.setLoop(THREE.LoopOnce, 1);
                act.clampWhenFinished = true;
              }
              personagem.acoes[k] = act;
            }
          });

          const inicial = ehCriatura ? "idle" : "walk";
          if (personagem.acoes[inicial]) {
            personagem.acoes[inicial].play();
            personagem.acaoAtivaNome = inicial;
          }
        }

        resolve(personagem);
      },
      undefined,
      () => resolve(personagem)
    );
  });

  return personagem;
}

export function aplicarExpressao(p) {
  // Mantem rosto totalmente neutro e estavel, aplicando apenas giro intencional da cabeca
  if (!p.ossoCabeca) return;
  p.ossoCabeca.rotation.y = p.cabeca.rotation.y;
  p.ossoCabeca.rotation.x = p.cabeca.rotation.x;
}

export function animarCaminhada(p, t, andando = true, freq = 6.5) {
  if (!p.mixer) return 0;

  let alvoAcao = "idle";
  if (andando) {
    alvoAcao = freq >= 9.5 ? "run" : "walk";
  }

  if (!p.acoes[alvoAcao]) {
    alvoAcao = Object.keys(p.acoes)[0] || "";
  }

  if (alvoAcao && p.acaoAtivaNome !== alvoAcao) {
    Object.values(p.acoes).forEach((act) => act.stop());
    p.acoes[alvoAcao].reset().play();
    p.acaoAtivaNome = alvoAcao;
  }

  const vel = alvoAcao === "run" ? 1.25 : alvoAcao === "walk" ? 1.05 : 1.0;
  p.mixer.setTime(t * vel);

  // Flexiona o braco direito em L para segurar a lanterna firmemente a frente
  if (p.comLanterna) {
    const balancoSutil = andando ? Math.sin(t * freq) * 0.04 : Math.sin(t * 2.0) * 0.015;
    if (p.ossoBracoD) {
      p.ossoBracoD.rotation.x = -0.32 + balancoSutil;
      p.ossoBracoD.rotation.z = -0.12;
    }
    if (p.ossoAntebracoD) {
      p.ossoAntebracoD.rotation.x = -1.18;
      p.ossoAntebracoD.rotation.y = 0.15;
    }

    p.raiz.updateMatrixWorld(true);
    if (p.grupoLanterna && p.ossoMaoD) {
      const posMao = new THREE.Vector3();
      p.ossoMaoD.getWorldPosition(posMao);
      p.raiz.worldToLocal(posMao);
      p.grupoLanterna.position.copy(posMao);
      p.grupoLanterna.position.z -= 0.05;
      if (p.alvoLanterna) {
        p.grupoLanterna.lookAt(p.alvoLanterna.position);
      }
    }
  }

  // Sincroniza os olhos vermelhos do monstro na frente do rosto sem herdar escala do osso
  if (p.grupoOlhos && p.ossoCabeca) {
    p.raiz.updateMatrixWorld(true);
    const posCabeca = new THREE.Vector3();
    p.ossoCabeca.getWorldPosition(posCabeca);
    p.raiz.worldToLocal(posCabeca);
    p.grupoOlhos.position.set(posCabeca.x, posCabeca.y + 0.07, posCabeca.z - 0.145);
  }

  if (p.ossoCabeca) {
    p.ossoCabeca.rotation.y += p.cabeca.rotation.y;
    p.ossoCabeca.rotation.x += p.cabeca.rotation.x;
  }

  return 0;
}