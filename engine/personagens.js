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
  modeloUrl = "/assets/personagens/protagonista.glb",
  corOlho = 0xff1e1e,
  corRoupa = null,
  comLanterna = false,
  alturaCustom = null,
  scene = null
} = {}) {
  const ehCriatura = tipo === "criatura";
  const ehMulher = tipo === "mulher";
  const alturaAlvo = alturaCustom || (ehCriatura ? 2.35 : ehMulher ? 1.65 : 1.80);
  const corPadrao = ehCriatura ? 0x05070c : ehMulher ? 0xf1f5f9 : 0x3b4859;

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
    lanterna = new THREE.SpotLight(0xe0f2fe, 80, 36, Math.PI / 4.8, 0.45, 1.0);
    alvoLanterna = new THREE.Object3D();
    if (scene) scene.add(alvoLanterna);
    lanterna.target = alvoLanterna;
    grupoLanterna.add(lanterna);
    raiz.add(grupoLanterna);
  }

  let grupoOlhos = null;
  if (ehCriatura) {
    grupoOlhos = new THREE.Group();
    const matOlho = new THREE.MeshBasicMaterial({ color: corOlho });
    const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.022), matOlho);
    olhoE.position.set(-0.042, 0, 0);
    const olhoD = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.022), matOlho);
    olhoD.position.set(0.042, 0, 0);
    grupoOlhos.add(olhoE, olhoD);
    raiz.add(grupoOlhos);
  }

  const personagem = {
    tipo,
    ehCriatura,
    ehMulher,
    raiz,
    suporteModelo,
    cabeca: cabecaProxy,
    ossos: {},
    bindPose: {},
    grupoLanterna,
    grupoOlhos,
    bracoD: bracoDProxy,
    lanterna,
    alvoLanterna,
    comLanterna,
    alturaAlvo,
    baseY: 0,
    baseX: 0,
    baseZ: 0,
    mixer: null,
    acaoWalk: null,
    pronto: null
  };

  const loader = new GLTFLoader();
  personagem.pronto = new Promise((resolve) => {
    loader.load(
      modeloUrl,
      (gltf) => {
        const cenaModelo = gltf.scene;
        const clipes = gltf.animations || [];

        const matCorpo = new THREE.MeshStandardMaterial({
          color: corRoupa !== null ? corRoupa : corPadrao,
          roughness: ehCriatura ? 0.92 : 0.65,
          metalness: 0.08,
          flatShading: true
        });

        const mapaNomesReais = {};
        cenaModelo.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
            obj.material = matCorpo;
          }
          if (obj.isBone) {
            const chave = obj.name.replace(/^mixamorig:?/i, "");
            if (!personagem.ossos[chave]) {
              personagem.ossos[chave] = obj;
              personagem.bindPose[chave] = obj.quaternion.clone();
              mapaNomesReais[chave] = obj.name;
            }
          }
        });

        suporteModelo.add(cenaModelo);

        // Normaliza os nomes das tracks do clipe mixamo.com para bater 100% com os ossos carregados
        if (clipes.length > 0) {
          const clipe = clipes[0].clone();
          clipe.tracks.forEach((tr) => {
            const partes = tr.name.split(".");
            const prop = partes.pop();
            const ossoRaw = partes.join(".").replace(/^mixamorig:?/i, "");
            if (mapaNomesReais[ossoRaw]) {
              tr.name = `${mapaNomesReais[ossoRaw]}.${prop}`;
            }
          });
          const mixer = new THREE.AnimationMixer(cenaModelo);
          personagem.mixer = mixer;
          const act = mixer.clipAction(clipe);
          act.setLoop(THREE.LoopRepeat, Infinity);
          personagem.acaoWalk = act;
        }

        // Calcula altura usando ossos (HeadTop_End -> LeftFoot) ou Box3
        suporteModelo.updateMatrixWorld(true);
        const posTopo = new THREE.Vector3();
        const posPe = new THREE.Vector3();
        const ossoTopo = personagem.ossos.HeadTop_End || personagem.ossos.Head;
        const ossoPe = personagem.ossos.LeftToe_End || personagem.ossos.LeftFoot;

        let altRef = 1.0;
        if (ossoTopo && ossoPe) {
          ossoTopo.getWorldPosition(posTopo);
          ossoPe.getWorldPosition(posPe);
          altRef = Math.max(0.05, Math.abs(posTopo.y - posPe.y));
        } else {
          const boxInicial = new THREE.Box3().setFromObject(cenaModelo);
          altRef = boxInicial.getSize(new THREE.Vector3()).y || 1;
        }

        const escala = alturaAlvo / altRef;
        if (ehCriatura) {
          cenaModelo.scale.set(escala * 0.84, escala, escala * 0.84);
        } else if (ehMulher) {
          cenaModelo.scale.set(escala * 0.86, escala, escala * 0.86);
        } else {
          cenaModelo.scale.setScalar(escala);
        }

        suporteModelo.updateMatrixWorld(true);
        if (ossoPe) {
          ossoPe.getWorldPosition(posPe);
          const posQuadril = new THREE.Vector3();
          if (personagem.ossos.Hips) personagem.ossos.Hips.getWorldPosition(posQuadril);
          personagem.baseX = -posQuadril.x;
          personagem.baseY = -posPe.y + 0.015;
          personagem.baseZ = -posQuadril.z;
        }
        cenaModelo.position.set(personagem.baseX, personagem.baseY, personagem.baseZ);

        // Cabelo escuro e vestido na variacao "mulher"
        if (ehMulher) {
          const invEscala = 1 / escala;
          const matCabelo = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88, flatShading: true });
          const matSaia = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82, flatShading: true });

          if (personagem.ossos.Head) {
            const cabelo = new THREE.Group();
            cabelo.scale.setScalar(invEscala);
            const topo = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), matCabelo);
            topo.position.set(0, 0.13, -0.02);
            const cauda = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.45, 8), matCabelo);
            cauda.position.set(0, -0.05, -0.09);
            cauda.rotation.x = 0.22;
            cabelo.add(topo, cauda);
            personagem.ossos.Head.add(cabelo);
          }

          if (personagem.ossos.Hips) {
            const vestido = new THREE.Group();
            vestido.scale.setScalar(invEscala);
            const saia = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 0.45, 10), matSaia);
            saia.position.set(0, -0.10, 0);
            vestido.add(saia);
            personagem.ossos.Hips.add(vestido);
          }
        }

        aplicarPosturaParada(personagem, 0);
        resolve(personagem);
      },
      undefined,
      (err) => {
        console.error("Falha ao carregar modelo:", modeloUrl, err);
        resolve(personagem);
      }
    );
  });

  return personagem;
}

export function obterPosicaoCabecaMundo(p, destino = new THREE.Vector3()) {
  p.raiz.updateMatrixWorld(true);
  if (p.ossos.Head) {
    p.ossos.Head.getWorldPosition(destino);
    destino.y += 0.10;
  } else {
    p.raiz.getWorldPosition(destino);
    destino.y += p.alturaAlvo * 0.90;
  }
  return destino;
}

export function aplicarExpressao(p) {
  const o = p.ossos;
  if (!o.Head || !p.bindPose.Head) return;
  rotacionarOssoNoEspacoPersonagem(o.Head, p.bindPose.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
}

const _posMao = new THREE.Vector3();
const _posCabeca = new THREE.Vector3();

// Abaixa os bracos da Pose-T do Mixamo (eixo local X do osso do braco)
function baixarBracosPoseT(o, b, abertura = 0.10) {
  if (o.LeftArm && b.LeftArm) {
    o.LeftArm.quaternion.copy(b.LeftArm);
    o.LeftArm.rotateX(1.36 - abertura);
  }
  if (o.RightArm && b.RightArm) {
    o.RightArm.quaternion.copy(b.RightArm);
    o.RightArm.rotateX(1.36 - abertura);
  }
  if (o.LeftForeArm && b.LeftForeArm) {
    o.LeftForeArm.quaternion.copy(b.LeftForeArm);
    o.LeftForeArm.rotateZ(-0.08);
  }
  if (o.RightForeArm && b.RightForeArm) {
    o.RightForeArm.quaternion.copy(b.RightForeArm);
    o.RightForeArm.rotateZ(0.08);
  }
}

export function aplicarPosturaParada(p, t) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips || !modelo) return;

  if (p.mixer && p.acaoWalk) {
    p.acaoWalk.stop();
  }

  Object.entries(b).forEach(([nome, quat]) => {
    if (o[nome]) o[nome].quaternion.copy(quat);
  });

  modelo.position.set(p.baseX, p.baseY, p.baseZ);

  const resp = Math.sin(t * 2.0) * 0.015;
  if (o.Spine && b.Spine) rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, resp, 0, 0);

  baixarBracosPoseT(o, b, 0.08);

  if (o.Head && b.Head) {
    rotacionarOssoNoEspacoPersonagem(o.Head, b.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
  }

  p.raiz.updateMatrixWorld(true);
  atualizarAcessorio(p);
}

// Mulher agachada chorando na beira da cerca -> levantando devagar com bracos moles ao lado do corpo
export function animarFiguraAgachada(p, t, progressoLevantar = 0) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips || !modelo) return;

  if (p.mixer && p.acaoWalk) {
    p.acaoWalk.stop();
  }

  const u = Math.max(0, Math.min(1, progressoLevantar));
  const agachado = 1 - u;
  const choro = agachado * Math.sin(t * 14) * 0.055;

  Object.entries(b).forEach(([nome, quat]) => {
    if (o[nome]) o[nome].quaternion.copy(quat);
  });

  modelo.position.set(p.baseX, p.baseY - agachado * 0.56, p.baseZ);

  // Dobra coxas e joelhos (eixo X local do Mixamo)
  if (o.LeftUpLeg && b.LeftUpLeg) { o.LeftUpLeg.quaternion.copy(b.LeftUpLeg); o.LeftUpLeg.rotateX(-agachado * 1.45); }
  if (o.RightUpLeg && b.RightUpLeg) { o.RightUpLeg.quaternion.copy(b.RightUpLeg); o.RightUpLeg.rotateX(-agachado * 1.45); }
  if (o.LeftLeg && b.LeftLeg) { o.LeftLeg.quaternion.copy(b.LeftLeg); o.LeftLeg.rotateX(agachado * 2.15); }
  if (o.RightLeg && b.RightLeg) { o.RightLeg.quaternion.copy(b.RightLeg); o.RightLeg.rotateX(agachado * 2.15); }

  if (o.Spine && b.Spine) rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, agachado * 0.35 + choro, 0, 0);
  if (o.Spine1 && b.Spine1) rotacionarOssoNoEspacoPersonagem(o.Spine1, b.Spine1, agachado * 0.32 + choro, 0, 0);

  // Bracos baixados quando em pe; dobrados para o rosto quando agachada
  baixarBracosPoseT(o, b, 0.05);
  if (agachado > 0.02) {
    if (o.LeftArm) { o.LeftArm.rotateZ(-agachado * 1.15); }
    if (o.RightArm) { o.RightArm.rotateZ(agachado * 1.15); }
    if (o.LeftForeArm && b.LeftForeArm) { o.LeftForeArm.quaternion.copy(b.LeftForeArm); o.LeftForeArm.rotateX(agachado * 1.75); }
    if (o.RightForeArm && b.RightForeArm) { o.RightForeArm.quaternion.copy(b.RightForeArm); o.RightForeArm.rotateX(agachado * 1.75); }
  }

  if (o.Head && b.Head) {
    rotacionarOssoNoEspacoPersonagem(
      o.Head,
      b.Head,
      agachado * 0.42 + p.cabeca.rotation.x,
      p.cabeca.rotation.y,
      u * 0.06
    );
  }

  p.raiz.updateMatrixWorld(true);
}

export function animarPilotoMoto(p, t) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips || !modelo) return;

  if (p.mixer && p.acaoWalk) p.acaoWalk.stop();

  Object.entries(b).forEach(([nome, quat]) => {
    if (o[nome]) o[nome].quaternion.copy(quat);
  });

  modelo.position.set(p.baseX, p.baseY - 0.36, p.baseZ);

  const vib = Math.sin(t * 42) * 0.008;
  if (o.Spine && b.Spine) rotacionarOssoNoEspacoPersonagem(o.Spine, b.Spine, 0.22 + vib, 0, 0);
  if (o.LeftUpLeg && b.LeftUpLeg) { o.LeftUpLeg.quaternion.copy(b.LeftUpLeg); o.LeftUpLeg.rotateX(-0.95); }
  if (o.RightUpLeg && b.RightUpLeg) { o.RightUpLeg.quaternion.copy(b.RightUpLeg); o.RightUpLeg.rotateX(-0.95); }
  if (o.LeftLeg && b.LeftLeg) { o.LeftLeg.quaternion.copy(b.LeftLeg); o.LeftLeg.rotateX(1.35); }
  if (o.RightLeg && b.RightLeg) { o.RightLeg.quaternion.copy(b.RightLeg); o.RightLeg.rotateX(1.35); }

  baixarBracosPoseT(o, b, 0.20);
  if (o.LeftArm) o.LeftArm.rotateZ(-0.85);
  if (o.RightArm) o.RightArm.rotateZ(0.85);

  if (o.Head && b.Head) rotacionarOssoNoEspacoPersonagem(o.Head, b.Head, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
  p.raiz.updateMatrixWorld(true);
}

function atualizarAcessorio(p) {
  const o = p.ossos;
  if (p.comLanterna && p.grupoLanterna && o.RightHand) {
    o.RightHand.getWorldPosition(_posMao);
    p.raiz.worldToLocal(_posMao);
    p.grupoLanterna.position.copy(_posMao);
    if (p.alvoLanterna) {
      p.grupoLanterna.lookAt(p.alvoLanterna.position);
    }
  }
  if (p.ehCriatura && p.grupoOlhos && o.Head) {
    o.Head.getWorldPosition(_posCabeca);
    p.raiz.worldToLocal(_posCabeca);
    p.grupoOlhos.position.set(_posCabeca.x, _posCabeca.y + 0.10, _posCabeca.z - 0.12);
  }
}

export function animarCaminhada(p, t, andando = true, freq = 6.5, pesoSuave = 1.0) {
  const o = p.ossos;
  const b = p.bindPose;
  const modelo = p.suporteModelo.children[0];
  if (!o.Hips) return 0;

  if (!andando || pesoSuave <= 0.02) {
    aplicarPosturaParada(p, t);
    return 0;
  }

  if (modelo) {
    modelo.position.set(p.baseX, p.baseY, p.baseZ);
  }

  if (p.mixer && p.acaoWalk) {
    p.acaoWalk.enabled = true;
    p.acaoWalk.setEffectiveWeight(pesoSuave);
    p.acaoWalk.play();
    const vel = freq >= 9.5 ? 1.35 : 1.05;
    p.mixer.setTime(t * vel);
  }

  const baseHead = (p.mixer && o.Head) ? o.Head.quaternion.clone() : b.Head;
  if (o.Head && baseHead) {
    rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, 0);
  }
  p.raiz.updateMatrixWorld(true);
  atualizarAcessorio(p);
  return 0;
}