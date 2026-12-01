import * as THREE from "/node_modules/three/build/three.module.js";
import { GLTFLoader } from "/node_modules/three/examples/jsm/loaders/GLTFLoader.js";

const _qMundo = new THREE.Quaternion();
const _qPai = new THREE.Quaternion();
const _qLocal = new THREE.Quaternion();
const _eulerTemp = new THREE.Euler();

function rotacionarOssoNoEspacoPersonagem(osso, refQuat, rx, ry, rz) {
  if (!osso || !refQuat) return;
  osso.quaternion.copy(refQuat);
  if (rx === 0 && ry === 0 && rz === 0) return;

  _eulerTemp.set(rx, ry, rz, "YXZ");
  _qMundo.setFromEuler(_eulerTemp);

  if (osso.parent) {
    osso.parent.updateWorldMatrix(true, false);
    osso.parent.getWorldQuaternion(_qPai);
    _qLocal.copy(_qPai).invert().multiply(_qMundo).multiply(_qPai);
    osso.quaternion.premultiply(_qLocal);
  } else {
    osso.quaternion.premultiply(_qMundo);
  }
}

export function criarPersonagem({
  tipo = "humano",
  modeloUrl = "/assets/personagens/protagonista3.glb",
  corOlho = 0xff1e1e,
  comLanterna = false,
  comMochila = true,
  scene = null
} = {}) {
  const ehCriatura = tipo === "criatura";
  const alturaAlvo = ehCriatura ? 2.35 : 1.80;

  const raiz = new THREE.Group();
  const suporteModelo = new THREE.Group();
  // O GLTF olha para +Z; gira PI para olhar para -Z (frente da estrada)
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

    const caboLanterna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.017, 0.15, 10),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.4, flatShading: true })
    );
    caboLanterna.rotation.x = Math.PI / 2;
    caboLanterna.position.z = 0.015;
    grupoLanterna.add(caboLanterna);

    const cabecaLanterna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.021, 0.055, 10),
      new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.35, metalness: 0.5, flatShading: true })
    );
    cabecaLanterna.rotation.x = Math.PI / 2;
    cabecaLanterna.position.z = 0.105;
    grupoLanterna.add(cabecaLanterna);

    const lente = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.012, 10),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    lente.rotation.x = Math.PI / 2;
    lente.position.z = 0.134;
    grupoLanterna.add(lente);

    lanterna = new THREE.SpotLight(0xe0f2fe, 80, 36, Math.PI / 4.8, 0.45, 1.0);
    lanterna.position.set(0, 0, 0.145);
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

    const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.013, 0.020), matOlho);
    olhoE.position.set(-0.038, 0, 0);
    olhoE.rotation.z = -0.10;
    const olhoD = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.013, 0.020), matOlho);
    olhoD.position.set(0.038, 0, 0);
    olhoD.rotation.z = 0.10;

    grupoOlhos.add(olhoE, olhoD);
    grupoOlhos.position.set(0, alturaAlvo * 0.915, -0.12);
    raiz.add(grupoOlhos);
  }

  const personagem = {
    tipo: ehCriatura ? "criatura_glb" : "glb",
    ehCriatura,
    raiz,
    suporteModelo,
    cabeca: cabecaProxy,
    ossos: {},
    bindPose: {},
    dedosD: [],
    grupoLanterna,
    grupoOlhos,
    offsetFrenteOlhos: 0.12,
    offsetAlturaOlhos: 0.07,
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

        // Entregador com jaqueta escura; criatura em preto fosco
        const matCorpo = ehCriatura
          ? new THREE.MeshStandardMaterial({
              color: 0x05070c,
              roughness: 0.92,
              metalness: 0.04,
              flatShading: true
            })
          : new THREE.MeshStandardMaterial({
              color: 0x262b36,
              roughness: 0.78,
              metalness: 0.12,
              flatShading: true
            });

        cenaModelo.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
            obj.material = matCorpo;
          }
          if (obj.isBone) {
            const chave = obj.name.replace(/^mixamorig:?/i, "");
            personagem.ossos[chave] = obj;
            personagem.bindPose[chave] = obj.quaternion.clone();

            if (/^RightHand(Index|Middle|Ring|Pinky|Thumb)[123]$/.test(chave)) {
              personagem.dedosD.push({ osso: obj, bind: obj.quaternion.clone(), chave });
            }
          }
        });

        suporteModelo.add(cenaModelo);

        const clipes = gltf.animations || [];
        if (!ehCriatura && clipes.length > 0) {
          const mixer = new THREE.AnimationMixer(cenaModelo);
          personagem.mixer = mixer;

          const buscar = (re) => clipes.find((c) => re.test(c.name)) || clipes[0];
          const mapa = {
            idle: buscar(/\|idle$/i),
            walk: buscar(/\|walk$/i),
            run: buscar(/\|run$/i),
            death: buscar(/\|death$/i),
            working: buscar(/\|working$/i)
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

          if (personagem.acoes.walk) {
            personagem.acoes.walk.play();
            personagem.acaoAtivaNome = "walk";
            mixer.setTime(0);
          }
        }

        suporteModelo.updateMatrixWorld(true);

        const posTopo = new THREE.Vector3();
        const posPe = new THREE.Vector3();
        if (personagem.ossos.HeadTop_End && personagem.ossos.LeftToe_End) {
          personagem.ossos.HeadTop_End.getWorldPosition(posTopo);
          personagem.ossos.LeftToe_End.getWorldPosition(posPe);
          const altOssos = Math.max(0.1, posTopo.y - posPe.y);
          const escala = alturaAlvo / altOssos;

          if (ehCriatura) {
            cenaModelo.scale.set(escala * 0.80, escala, escala * 0.82);
          } else {
            cenaModelo.scale.setScalar(escala);
          }

          suporteModelo.updateMatrixWorld(true);
          personagem.ossos.LeftToe_End.getWorldPosition(posPe);
          const posQuadril = new THREE.Vector3();
          personagem.ossos.Hips.getWorldPosition(posQuadril);

          cenaModelo.position.set(-posQuadril.x, -posPe.y + 0.015, -posQuadril.z);

          const invEscala = 1 / (escala * 69.18);

          // Capacete de motoboy vermelho com viseira escura no entregador
          if (!ehCriatura && personagem.ossos.Head) {
            const matCasco = new THREE.MeshStandardMaterial({
              color: 0xdc2626,
              roughness: 0.32,
              metalness: 0.25,
              flatShading: true
            });
            const matViseira = new THREE.MeshStandardMaterial({
              color: 0x090d16,
              roughness: 0.15,
              metalness: 0.8,
              flatShading: true
            });
            const matFaixaCapacete = new THREE.MeshStandardMaterial({
              color: 0xf8fafc,
              roughness: 0.4,
              flatShading: true
            });

            const capacete = new THREE.Group();
            capacete.scale.setScalar(invEscala);

            const casco = new THREE.Mesh(new THREE.DodecahedronGeometry(0.145, 1), matCasco);
            casco.position.set(0, 0.095, -0.005);
            casco.scale.set(0.95, 1.05, 1.08);

            const queixeira = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.14), matCasco);
            queixeira.position.set(0, 0.025, 0.075);

            // Viseira apontando para +Z (frente do GLTF)
            const viseira = new THREE.Mesh(
              new THREE.CylinderGeometry(0.138, 0.138, 0.075, 10, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
              matViseira
            );
            viseira.position.set(0, 0.088, 0.018);

            const faixaCentral = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.22, 0.27), matFaixaCapacete);
            faixaCentral.position.set(0, 0.115, -0.012);

            capacete.add(casco, queixeira, viseira, faixaCentral);
            personagem.ossos.Head.add(capacete);
          }

          // Bag térmica vermelha estilo iFood com faixas refletivas nas costas
          if (!ehCriatura && comMochila && personagem.ossos.Spine2) {
            const matBagVermelha = new THREE.MeshStandardMaterial({
              color: 0xe11d48,
              roughness: 0.55,
              metalness: 0.08,
              flatShading: true
            });
            const matBagEscura = new THREE.MeshStandardMaterial({
              color: 0x111827,
              roughness: 0.8,
              flatShading: true
            });
            const matRefletivo = new THREE.MeshStandardMaterial({
              color: 0xe2e8f0,
              emissive: 0x64748b,
              emissiveIntensity: 0.45,
              roughness: 0.3,
              flatShading: true
            });

            const bag = new THREE.Group();
            bag.scale.setScalar(invEscala);

            // Caixa térmica principal (-Z são as costas no espaço local do GLTF)
            const caixa = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.34), matBagVermelha);
            caixa.position.set(0, 0.09, -0.25);

            // Tampa superior preta e zíper
            const tampa = new THREE.Mesh(new THREE.BoxGeometry(0.395, 0.055, 0.355), matBagEscura);
            tampa.position.set(0, 0.30, -0.25);

            // Faixas refletivas horizontais e verticais atrás e nas laterais
            const faixaTraseira1 = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.032, 0.015), matRefletivo);
            faixaTraseira1.position.set(0, 0.18, -0.422);

            const faixaTraseira2 = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.032, 0.015), matRefletivo);
            faixaTraseira2.position.set(0, 0.01, -0.422);

            const detalheBranco = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.065, 0.016), matRefletivo);
            detalheBranco.position.set(0, 0.095, -0.422);

            // Alças nos ombros
            const alcaE = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.14), matBagEscura);
            alcaE.position.set(-0.13, 0.11, -0.06);
            const alcaD = alcaE.clone();
            alcaD.position.x = 0.13;

            bag.add(caixa, tampa, faixaTraseira1, faixaTraseira2, detalheBranco, alcaE, alcaD);
            personagem.ossos.Spine2.add(bag);
          }

          if (ehCriatura && personagem.ossos.Head) {
            const capuz = new THREE.Group();
            capuz.scale.setScalar(invEscala);

            const mantoCabeca = new THREE.Mesh(
              new THREE.ConeGeometry(0.14, 0.28, 7),
              matCorpo
            );
            mantoCabeca.position.set(0, 0.125, -0.02);
            mantoCabeca.rotation.x = -0.22;

            const gola = new THREE.Mesh(
              new THREE.CylinderGeometry(0.125, 0.19, 0.16, 7),
              matCorpo
            );
            gola.position.set(0, 0.01, -0.01);

            capuz.add(mantoCabeca, gola);
            personagem.ossos.Head.add(capuz);
          }

          if (personagem.ossos.Head && personagem.ossos.HeadTop_End) {
            const pHead = new THREE.Vector3();
            const pTop = new THREE.Vector3();
            personagem.ossos.Head.getWorldPosition(pHead);
            personagem.ossos.HeadTop_End.getWorldPosition(pTop);
            const altCabeca = Math.max(0.15, pTop.y - pHead.y);
            personagem.offsetAlturaOlhos = altCabeca * 0.44;
            personagem.offsetFrenteOlhos = altCabeca * 0.56;
          }
        }

        animarCaminhada(personagem, 0, !ehCriatura, 6.5);
        resolve(personagem);
      },
      undefined,
      () => resolve(personagem)
    );
  });

  return personagem;
}

export function aplicarExpressao(p) {
  const o = p.ossos;
  if (!o.Head) return;
  const baseHead = p.mixer ? o.Head.quaternion.clone() : p.bindPose.Head;
  const tiltCriatura = p.ehCriatura ? 0.08 : 0;
  rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, tiltCriatura);
}

const _posPulso = new THREE.Vector3();
const _posDedo = new THREE.Vector3();
const _posCabeca = new THREE.Vector3();
const _qDedoTemp = new THREE.Quaternion();
const _eDedoTemp = new THREE.Euler();

export function animarCaminhada(p, t, andando = true, freq = 6.5) {
  const o = p.ossos;
  const b = p.bindPose;
  if (!o.Hips) return 0;

  if (p.ehCriatura) {
    const resp = Math.sin(t * 1.6) * 0.015;
    rotacionarOssoNoEspacoPersonagem(o.Hips, b.Hips, 0, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, resp, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.Spine1, b.Spine1, resp, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.Spine2, b.Spine2, 0.06 + resp, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.Neck, b.Neck, 0.05, 0, 0);

    rotacionarOssoNoEspacoPersonagem(o.LeftUpLeg, b.LeftUpLeg, -0.06, -0.18, 0.08);
    rotacionarOssoNoEspacoPersonagem(o.RightUpLeg, b.RightUpLeg, 0.10, 0.05, -0.10);
    rotacionarOssoNoEspacoPersonagem(o.LeftLeg, b.LeftLeg, 0.28, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.RightLeg, b.RightLeg, 0.28, 0, 0);

    rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, -0.35, 0, -0.05);
    rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, -0.35, 0, 0.05);
    rotacionarOssoNoEspacoPersonagem(o.LeftForeArm, b.LeftForeArm, 0, 0, -0.36);
    rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, 0, 0, 0.36);
    if (o.LeftHand) o.LeftHand.scale.set(1.25, 1.38, 1.25);
    if (o.RightHand) o.RightHand.scale.set(1.25, 1.38, 1.25);
  } else if (p.mixer) {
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
    const vel = alvoAcao === "run" ? 1.2 : alvoAcao === "walk" ? 1.05 : 1.0;
    p.mixer.setTime(t * vel);
  }

  if (p.comLanterna) {
    const microBalanco = andando ? Math.sin(t * freq) * 0.03 : Math.sin(t * 2.2) * 0.012;
    rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, 0.42 + microBalanco, -0.12, -0.05);
    rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, 1.15, -0.22, 0.12);
    rotacionarOssoNoEspacoPersonagem(o.RightHand, b.RightHand, -0.15, 0.25, -0.15);

    for (const d of p.dedosD) {
      d.osso.quaternion.copy(d.bind);
      if (d.chave.includes("Thumb")) {
        _eDedoTemp.set(0.65, 0.25, -0.45, "XYZ");
      } else if (d.chave.endsWith("1")) {
        _eDedoTemp.set(1.25, 0, 0, "XYZ");
      } else if (d.chave.endsWith("2")) {
        _eDedoTemp.set(1.45, 0, 0, "XYZ");
      } else {
        _eDedoTemp.set(1.15, 0, 0, "XYZ");
      }
      _qDedoTemp.setFromEuler(_eDedoTemp);
      d.osso.quaternion.multiply(_qDedoTemp);
    }
  }

  const baseHead = p.mixer ? o.Head.quaternion.clone() : b.Head;
  const tiltCriatura = p.ehCriatura ? 0.08 : 0;
  rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, tiltCriatura);

  p.raiz.updateMatrixWorld(true);

  if (p.comLanterna && p.grupoLanterna && o.RightHand) {
    o.RightHand.getWorldPosition(_posPulso);
    const refDedo = o.RightHandIndex2 || o.RightHandIndex1;
    if (refDedo) {
      refDedo.getWorldPosition(_posDedo);
      _posPulso.lerp(_posDedo, 0.48);
    }
    p.raiz.worldToLocal(_posPulso);
    _posPulso.x -= 0.018;
    _posPulso.y -= 0.012;
    p.grupoLanterna.position.copy(_posPulso);
    if (p.alvoLanterna) {
      p.grupoLanterna.lookAt(p.alvoLanterna.position);
    }
  }

  if (p.ehCriatura && o.Head && p.grupoOlhos) {
    o.Head.getWorldPosition(_posCabeca);
    p.raiz.worldToLocal(_posCabeca);
    p.grupoOlhos.position.set(
      _posCabeca.x,
      _posCabeca.y + p.offsetAlturaOlhos,
      _posCabeca.z - p.offsetFrenteOlhos
    );
  }

  return 0;
}