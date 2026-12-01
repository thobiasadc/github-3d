import * as THREE from "/node_modules/three/build/three.module.js";
import { GLTFLoader } from "/node_modules/three/examples/jsm/loaders/GLTFLoader.js";

const _qMundo = new THREE.Quaternion();
const _qPai = new THREE.Quaternion();
const _qLocal = new THREE.Quaternion();
const _eulerTemp = new THREE.Euler();

function rotacionarOssoNoEspacoPersonagem(osso, bindQuat, rx, ry, rz) {
  if (!osso || !bindQuat) return;
  osso.quaternion.copy(bindQuat);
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
      new THREE.CylinderGeometry(0.026, 0.021, 0.16, 10),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, flatShading: true })
    );
    corpoLanterna.rotation.x = Math.PI / 2;
    grupoLanterna.add(corpoLanterna);

    const lente = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.014, 10),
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

    const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.018, 0.020), matOlho);
    olhoE.position.set(-0.044, 0, 0);
    const olhoD = olhoE.clone();
    olhoD.position.x = 0.044;

    grupoOlhos.add(olhoE, olhoD);
    grupoOlhos.position.set(0, alturaAlvo * 0.915, -0.13);
    raiz.add(grupoOlhos);
  }

  const personagem = {
    tipo: ehCriatura ? "criatura_glb" : "glb",
    raiz,
    suporteModelo,
    cabeca: cabecaProxy,
    ossos: {},
    bindPose: {},
    dedosD: [],
    grupoLanterna,
    grupoOlhos,
    bracoD: bracoDProxy,
    lanterna,
    alvoLanterna,
    comLanterna,
    alturaAlvo,
    pronto: null
  };

  const loader = new GLTFLoader();
  personagem.pronto = new Promise((resolve) => {
    loader.load(
      modeloUrl,
      (gltf) => {
        const cenaModelo = gltf.scene;

        const matCorpo = ehCriatura
          ? new THREE.MeshStandardMaterial({
              color: 0x090d14,
              roughness: 0.78,
              metalness: 0.12,
              flatShading: true
            })
          : new THREE.MeshStandardMaterial({
              color: 0x475569,
              roughness: 0.82,
              metalness: 0.08,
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
            // GLTFLoader remove o ":" de "mixamorig:Hips" -> "mixamorigHips"
            const chave = obj.name.replace(/^mixamorig:?/i, "");
            personagem.ossos[chave] = obj;
            personagem.bindPose[chave] = obj.quaternion.clone();

            if (/^RightHand(Index|Middle|Ring|Pinky|Thumb)[123]$/.test(chave)) {
              personagem.dedosD.push({ osso: obj, bind: obj.quaternion.clone(), chave });
            }
          }
        });

        suporteModelo.add(cenaModelo);
        suporteModelo.updateMatrixWorld(true);

        // Calcula altura real pelos ossos (topo da cabeca ate a ponta do pe)
        const posTopo = new THREE.Vector3();
        const posPe = new THREE.Vector3();
        if (personagem.ossos.HeadTop_End && personagem.ossos.LeftToe_End) {
          personagem.ossos.HeadTop_End.getWorldPosition(posTopo);
          personagem.ossos.LeftToe_End.getWorldPosition(posPe);
          const altOssos = Math.max(0.1, posTopo.y - posPe.y);
          const escala = alturaAlvo / altOssos;

          if (ehCriatura) {
            cenaModelo.scale.set(escala * 0.90, escala, escala * 0.90);
          } else {
            cenaModelo.scale.setScalar(escala);
          }

          suporteModelo.updateMatrixWorld(true);
          personagem.ossos.LeftToe_End.getWorldPosition(posPe);
          const posQuadril = new THREE.Vector3();
          personagem.ossos.Hips.getWorldPosition(posQuadril);

          cenaModelo.position.set(-posQuadril.x, -posPe.y + 0.015, -posQuadril.z);
        } else {
          const box = new THREE.Box3().setFromObject(cenaModelo);
          const tamanho = box.getSize(new THREE.Vector3());
          const escala = alturaAlvo / (tamanho.y || 1);
          cenaModelo.scale.setScalar(escala);
          const boxAjustada = new THREE.Box3().setFromObject(cenaModelo);
          const centro = boxAjustada.getCenter(new THREE.Vector3());
          cenaModelo.position.set(-centro.x, -boxAjustada.min.y, -centro.z);
        }

        // Aplica pose inicial imediata para nao aparecer em T-pose no frame 0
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
  const b = p.bindPose;
  if (!o.Head || !b.Head) return;
  rotacionarOssoNoEspacoPersonagem(o.Head, b.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
}

const _posOsso = new THREE.Vector3();

export function animarCaminhada(p, t, andando = true, freq = 6.5) {
  const o = p.ossos;
  const b = p.bindPose;
  if (!o.Hips) return 0;

  const correndo = andando && freq >= 9.5;
  const fase = t * freq;

  if (!andando) {
    const resp = Math.sin(t * 2.2);
    rotacionarOssoNoEspacoPersonagem(o.Hips, b.Hips, 0, Math.sin(t * 1.1) * 0.02, 0);
    rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, -0.02 + resp * 0.015, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.Spine1, b.Spine1, resp * 0.015, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.Spine2, b.Spine2, resp * 0.015, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.Neck, b.Neck, 0.02, 0, 0);

    rotacionarOssoNoEspacoPersonagem(o.LeftUpLeg, b.LeftUpLeg, 0, 0, 0.02);
    rotacionarOssoNoEspacoPersonagem(o.RightUpLeg, b.RightUpLeg, 0, 0, -0.02);
    rotacionarOssoNoEspacoPersonagem(o.LeftLeg, b.LeftLeg, -0.04, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.RightLeg, b.RightLeg, -0.04, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.LeftFoot, b.LeftFoot, 0.04, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.RightFoot, b.RightFoot, 0.04, 0, 0);

    // Baixa o braco esquerdo da pose T para ao lado do corpo
    rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, 0.04, 0, -1.32);
    rotacionarOssoNoEspacoPersonagem(o.LeftForeArm, b.LeftForeArm, 0.18, 0.15, 0);
  } else {
    const ampCoxa = correndo ? 0.72 : 0.48;
    const ampJoelho = correndo ? 1.25 : 0.85;
    const s = Math.sin(fase);
    const c = Math.cos(fase);

    rotacionarOssoNoEspacoPersonagem(o.Hips, b.Hips, correndo ? 0.08 : 0.03, s * 0.07, c * 0.035);
    rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, correndo ? 0.12 : 0.04, -s * 0.05, -c * 0.02);
    rotacionarOssoNoEspacoPersonagem(o.Spine1, b.Spine1, correndo ? 0.08 : 0.02, -s * 0.05, 0);
    rotacionarOssoNoEspacoPersonagem(o.Spine2, b.Spine2, 0, -s * 0.04, 0);
    rotacionarOssoNoEspacoPersonagem(o.Neck, b.Neck, correndo ? -0.14 : -0.04, 0, 0);

    const coxaE = s * ampCoxa;
    const coxaD = -s * ampCoxa;
    const joelhoE = -Math.max(0, Math.sin(fase + 0.4)) * ampJoelho - 0.06;
    const joelhoD = -Math.max(0, -Math.sin(fase + 0.4)) * ampJoelho - 0.06;

    rotacionarOssoNoEspacoPersonagem(o.LeftUpLeg, b.LeftUpLeg, coxaE, 0, 0.02);
    rotacionarOssoNoEspacoPersonagem(o.RightUpLeg, b.RightUpLeg, coxaD, 0, -0.02);
    rotacionarOssoNoEspacoPersonagem(o.LeftLeg, b.LeftLeg, joelhoE, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.RightLeg, b.RightLeg, joelhoD, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.LeftFoot, b.LeftFoot, -joelhoE * 0.4 - coxaE * 0.25, 0, 0);
    rotacionarOssoNoEspacoPersonagem(o.RightFoot, b.RightFoot, -joelhoD * 0.4 - coxaD * 0.25, 0, 0);

    const bracoE = -s * (correndo ? 0.75 : 0.45);
    const cotoveloE = (correndo ? 0.95 : 0.25) + Math.max(0, bracoE) * 0.45;
    rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, bracoE, 0, -1.30);
    rotacionarOssoNoEspacoPersonagem(o.LeftForeArm, b.LeftForeArm, cotoveloE, 0.2, 0);
  }

  if (p.comLanterna) {
    const microBalanco = andando ? Math.sin(fase) * 0.04 : Math.sin(t * 2.2) * 0.015;
    rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, 0.45 + microBalanco, -0.15, 1.22);
    rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, 1.25, -0.35, 0);
    rotacionarOssoNoEspacoPersonagem(o.RightHand, b.RightHand, 0.0, 0.25, -0.15);

    for (const d of p.dedosD) {
      const ehPolegar = d.chave.includes("Thumb");
      rotacionarOssoNoEspacoPersonagem(d.osso, d.bind, ehPolegar ? 0.35 : 0.65, 0, 0);
    }
  } else {
    const s = andando ? Math.sin(fase) : 0;
    const bracoD = s * (correndo ? 0.75 : 0.45);
    const cotoveloD = andando ? (correndo ? 0.95 : 0.25) + Math.max(0, bracoD) * 0.45 : 0.18;
    rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, bracoD, 0, 1.30);
    rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, cotoveloD, -0.2, 0);
  }

  rotacionarOssoNoEspacoPersonagem(o.Head, b.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);

  p.raiz.updateMatrixWorld(true);

  if (p.comLanterna && p.grupoLanterna && o.RightHand) {
    o.RightHand.getWorldPosition(_posOsso);
    p.raiz.worldToLocal(_posOsso);
    p.grupoLanterna.position.copy(_posOsso);
    p.grupoLanterna.position.y -= 0.01;
    p.grupoLanterna.position.z -= 0.05;
    if (p.alvoLanterna) {
      p.grupoLanterna.lookAt(p.alvoLanterna.position);
    }
  }

  if (p.grupoOlhos && o.Head) {
    o.Head.getWorldPosition(_posOsso);
    p.raiz.worldToLocal(_posOsso);
    p.grupoOlhos.position.set(_posOsso.x, _posOsso.y + 0.065, _posOsso.z - 0.125);
  }

  return andando ? Math.abs(Math.cos(fase)) * (correndo ? 0.045 : 0.022) : 0;
}