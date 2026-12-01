import * as THREE from "/node_modules/three/build/three.module.js";
import { GLTFLoader } from "/node_modules/three/examples/jsm/loaders/GLTFLoader.js";

// Aplica uma rotacao definida nos eixos do personagem (X=direita, Y=cima, Z=frente GLTF)
// convertendo automaticamente para o espaco local de qualquer osso mixamorig
const _qMundo = new THREE.Quaternion();
const _qPai = new THREE.Quaternion();
const _qLocal = new THREE.Quaternion();
const _eulerTemp = new THREE.Euler();

function rotacionarOssoNoEspacoPersonagem(osso, bindQuat, rx, ry, rz) {
  if (!osso) return;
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
            obj.material = matCorpo;
          }
          if (obj.isBone) {
            const chave = obj.name.replace(/^mixamorig:/i, "");
            personagem.ossos[chave] = obj;
            personagem.bindPose[chave] = obj.quaternion.clone();

            if (/^RightHand(Index|Middle|Ring|Pinky|Thumb)[123]$/.test(chave)) {
              personagem.dedosD.push({ osso: obj, bind: obj.quaternion.clone(), chave });
            }
          }
        });

        suporteModelo.add(cenaModelo);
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

  // 1. Quadril e coluna (respiracao quando parado, balanco e inclinacao andando/correndo)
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

    // Braco esquerdo relaxado ao lado do corpo
    rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, 0.04, 0, -1.28);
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

    // Pernas (coxa gira no eixo X do personagem; joelho dobra para tras em -X)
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

    // Braco esquerdo balanca em oposicao a perna esquerda
    const bracoE = -s * (correndo ? 0.75 : 0.45);
    const cotoveloE = (correndo ? 0.95 : 0.25) + Math.max(0, bracoE) * 0.45;
    rotacionarOssoNoEspacoPersonagem(o.LeftArm, b.LeftArm, bracoE, 0, -1.26);
    rotacionarOssoNoEspacoPersonagem(o.LeftForeArm, b.LeftForeArm, cotoveloE, 0.2, 0);
  }

  // 2. Braco direito: se tiver lanterna, dobra em L a frente do corpo com os dedos fechados
  if (p.comLanterna) {
    const microBalanco = andando ? Math.sin(fase) * 0.04 : Math.sin(t * 2.2) * 0.015;
    rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, 0.45 + microBalanco, -0.15, 1.18);
    rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, 1.25, -0.35, 0);
    rotacionarOssoNoEspacoPersonagem(o.RightHand, b.RightHand, 0.0, 0.25, -0.15);

    // Fecha os dedos da mao direita em torno do cabo da lanterna
    for (const d of p.dedosD) {
      const ehPolegar = d.chave.includes("Thumb");
      rotacionarOssoNoEspacoPersonagem(d.osso, d.bind, ehPolegar ? 0.35 : 0.65, 0, 0);
    }
  } else {
    const s = andando ? Math.sin(fase) : 0;
    const bracoD = s * (correndo ? 0.75 : 0.45);
    const cotoveloD = andando ? (correndo ? 0.95 : 0.25) + Math.max(0, bracoD) * 0.45 : 0.18;
    rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, bracoD, 0, 1.26);
    rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, cotoveloD, -0.2, 0);
  }

  // 3. Cabeca (aplica giro de olhar para o vulto)
  rotacionarOssoNoEspacoPersonagem(o.Head, b.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);

  // 4. Atualiza lanterna e olhos vermelhos pela posicao mundial exata dos ossos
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