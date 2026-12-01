import * as THREE from "/node_modules/three/build/three.module.js";
import { GLTFLoader } from "/node_modules/three/examples/jsm/loaders/GLTFLoader.js";

export function criarPersonagem({
  tipo = "humano",
  modeloUrl = "/assets/personagens/protagonista.glb",
  corOlho = 0xff2424,
  comLanterna = false,
  scene = null
} = {}) {
  const ehCriatura = tipo === "criatura";
  const alturaAlvo = ehCriatura ? 2.25 : 1.80;

  const raiz = new THREE.Group();
  const suporteModelo = new THREE.Group();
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
      new THREE.CylinderGeometry(0.032, 0.025, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, flatShading: true })
    );
    corpoLanterna.rotation.x = Math.PI / 2;
    grupoLanterna.add(corpoLanterna);

    const lente = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.015, 8),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    lente.rotation.x = Math.PI / 2;
    lente.position.z = -0.092;
    grupoLanterna.add(lente);

    lanterna = new THREE.SpotLight(0xe0f2fe, 75, 34, Math.PI / 4.8, 0.45, 1.0);
    lanterna.position.set(0, 0, -0.10);
    lanterna.castShadow = true;
    lanterna.shadow.mapSize.set(1024, 1024);

    alvoLanterna = new THREE.Object3D();
    if (scene) scene.add(alvoLanterna);
    lanterna.target = alvoLanterna;
    grupoLanterna.add(lanterna);

    grupoLanterna.position.set(0.26, 0.96, -0.16);
    raiz.add(grupoLanterna);
  }

  const personagem = {
    tipo: ehCriatura ? "criatura_glb" : "glb",
    raiz,
    suporteModelo,
    cabeca: cabecaProxy,
    ossoCabeca: null,
    ossoMaoD: null,
    grupoLanterna,
    bracoD: bracoDProxy,
    lanterna,
    alvoLanterna,
    comLanterna,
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
            if (!personagem.ossoCabeca && /head/i.test(n) && !/end|top/i.test(n)) {
              personagem.ossoCabeca = obj;
            }
            if (!personagem.ossoMaoD && /(hand.*r|r.*hand|righthand)/i.test(n) && !/thumb|index|middle|ring|pinky|end/i.test(n)) {
              personagem.ossoMaoD = obj;
            }
          }
        });

        suporteModelo.add(cenaModelo);

        // Olhos vermelhos brilhantes no monstro alinhados a altura real da cabeca
        if (ehCriatura) {
          const matOlho = new THREE.MeshBasicMaterial({ color: corOlho });
          const grupoOlhos = new THREE.Group();
          grupoOlhos.position.set(0, alturaAlvo * 0.915, -0.105);

          const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.024, 0.024), matOlho);
          olhoE.position.set(-0.056, 0, 0);
          const olhoD = olhoE.clone();
          olhoD.position.x = 0.056;

          const luzOlhos = new THREE.PointLight(corOlho, 2.2, 3.0);
          luzOlhos.position.set(0, 0, -0.10);

          grupoOlhos.add(olhoE, olhoD, luzOlhos);
          raiz.add(grupoOlhos);
        }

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

export function aplicarExpressao(p, expressao = "neutro", t = 0) {
  if (!p.ossoCabeca) return;
  const tremor = expressao === "assustado" ? Math.sin(t * 24) * 0.025 : 0;
  p.ossoCabeca.rotation.y = p.cabeca.rotation.y + tremor;
  p.ossoCabeca.rotation.x = p.cabeca.rotation.x + (expressao === "assustado" ? -0.06 : 0);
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

  // Sincroniza a lanterna com a posicao mundial da mao direita sem distorcer o rig
  if (p.comLanterna && p.grupoLanterna && p.ossoMaoD) {
    p.raiz.updateMatrixWorld(true);
    const posMao = new THREE.Vector3();
    p.ossoMaoD.getWorldPosition(posMao);
    p.raiz.worldToLocal(posMao);
    p.grupoLanterna.position.copy(posMao);
    p.grupoLanterna.position.z -= 0.06;
    if (p.alvoLanterna) {
      p.grupoLanterna.lookAt(p.alvoLanterna.position);
    }
  }

  if (p.ossoCabeca) {
    p.ossoCabeca.rotation.y += p.cabeca.rotation.y;
    p.ossoCabeca.rotation.x += p.cabeca.rotation.x;
  }

  return 0;
}