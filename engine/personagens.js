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
  scene = null
} = {}) {
  const ehCriatura = tipo === "criatura";
  const alturaAlvo = ehCriatura ? 2.28 : 1.80;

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

    // Cabo deslocado para +Z para que z=0 fique na palma da mao e a lente aponte para frente (+Z no lookAt)
    const corpoLanterna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.020, 0.17, 10),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, flatShading: true })
    );
    corpoLanterna.rotation.x = Math.PI / 2;
    corpoLanterna.position.z = 0.045;
    grupoLanterna.add(corpoLanterna);

    const lente = new THREE.Mesh(
      new THREE.CylinderGeometry(0.023, 0.023, 0.014, 10),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    lente.rotation.x = Math.PI / 2;
    lente.position.z = 0.132;
    grupoLanterna.add(lente);

    lanterna = new THREE.SpotLight(0xe0f2fe, 75, 34, Math.PI / 4.8, 0.45, 1.0);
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

    const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.020), matOlho);
    olhoE.position.set(-0.040, 0, 0);
    olhoE.rotation.z = -0.12;
    const olhoD = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.020), matOlho);
    olhoD.position.set(0.040, 0, 0);
    olhoD.rotation.z = 0.12;

    grupoOlhos.add(olhoE, olhoD);
    grupoOlhos.position.set(0, alturaAlvo * 0.915, -0.13);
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
    offsetFrenteOlhos: 0.13,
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

        const matCorpo = ehCriatura
          ? new THREE.MeshStandardMaterial({
              color: 0x05070c,
              roughness: 0.88,
              metalness: 0.05,
              flatShading: true
            })
          : new THREE.MeshStandardMaterial({
              color: 0x475569,
              roughness: 0.78,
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
        if (clipes.length > 0) {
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

          const inicial = ehCriatura ? "idle" : "walk";
          if (personagem.acoes[inicial]) {
            personagem.acoes[inicial].play();
            personagem.acaoAtivaNome = inicial;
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
            cenaModelo.scale.set(escala * 0.86, escala, escala * 0.88);
          } else {
            cenaModelo.scale.setScalar(escala);
          }

          suporteModelo.updateMatrixWorld(true);
          personagem.ossos.LeftToe_End.getWorldPosition(posPe);
          const posQuadril = new THREE.Vector3();
          personagem.ossos.Hips.getWorldPosition(posQuadril);

          cenaModelo.position.set(-posQuadril.x, -posPe.y + 0.015, -posQuadril.z);

          if (personagem.ossos.Head && personagem.ossos.HeadTop_End) {
            const pHead = new THREE.Vector3();
            const pTop = new THREE.Vector3();
            personagem.ossos.Head.getWorldPosition(pHead);
            personagem.ossos.HeadTop_End.getWorldPosition(pTop);
            const altCabeca = Math.max(0.15, pTop.y - pHead.y);
            personagem.offsetAlturaOlhos = altCabeca * 0.44;
            personagem.offsetFrenteOlhos = altCabeca * 0.58;

            // Adiciona capuz sombrio pontiagudo na cabeca do monstro para eliminar a silhueta do cabelo
            if (ehCriatura) {
              const inv = 1 / escala;
              const capuzGrupo = new THREE.Group();
              capuzGrupo.scale.setScalar(inv);

              const domoCapuz = new THREE.Mesh(
                new THREE.ConeGeometry(0.155, 0.34, 6),
                matCorpo
              );
              domoCapuz.position.set(0, 0.145, -0.025);
              domoCapuz.rotation.x = -0.35;
              capuzGrupo.add(domoCapuz);

              const golaSombria = new THREE.Mesh(
                new THREE.CylinderGeometry(0.145, 0.21, 0.16, 6),
                matCorpo
              );
              golaSombria.position.set(0, 0.02, -0.015);
              capuzGrupo.add(golaSombria);

              personagem.ossos.Head.add(capuzGrupo);
            }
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
  const tiltCriatura = p.ehCriatura ? 0.16 : 0;
  rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, tiltCriatura);
}

const _posPulso = new THREE.Vector3();
const _posDedo = new THREE.Vector3();
const _posCabeca = new THREE.Vector3();

export function animarCaminhada(p, t, andando = true, freq = 6.5) {
  const o = p.ossos;
  const b = p.bindPose;
  if (!o.Hips) return 0;

  if (p.mixer) {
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

  // Deforma postura e proporcoes do monstro para ficar corcunda e com bracos/maos longos
  if (p.ehCriatura) {
    if (o.Spine2) {
      o.Spine2.scale.set(1.18, 1.06, 1.15);
      rotacionarOssoNoEspacoPersonagem(o.Spine2, o.Spine2.quaternion.clone(), -0.32, 0, 0);
    }
    if (o.Neck) {
      o.Neck.scale.set(0.85, 1.42, 0.85);
      rotacionarOssoNoEspacoPersonagem(o.Neck, o.Neck.quaternion.clone(), -0.26, 0, 0);
    }
    if (o.LeftArm) {
      o.LeftArm.scale.set(0.92, 1.18, 0.92);
      rotacionarOssoNoEspacoPersonagem(o.LeftArm, o.LeftArm.quaternion.clone(), -0.10, 0, 0.14);
    }
    if (o.RightArm) {
      o.RightArm.scale.set(0.92, 1.18, 0.92);
      rotacionarOssoNoEspacoPersonagem(o.RightArm, o.RightArm.quaternion.clone(), -0.10, 0, -0.14);
    }
    if (o.LeftHand) o.LeftHand.scale.set(1.25, 1.38, 1.25);
    if (o.RightHand) o.RightHand.scale.set(1.25, 1.38, 1.25);
  }

  // Braco direito flexionado para frente (-rx levanta o braco que ja estava baixado)
  if (p.comLanterna) {
    const microBalanco = andando ? Math.sin(t * freq) * 0.035 : Math.sin(t * 2.2) * 0.015;
    rotacionarOssoNoEspacoPersonagem(o.RightArm, b.RightArm, -0.52 + microBalanco, -0.12, -0.10);
    rotacionarOssoNoEspacoPersonagem(o.RightForeArm, b.RightForeArm, -1.18, 0.15, 0.08);
    rotacionarOssoNoEspacoPersonagem(o.RightHand, b.RightHand, 0.22, -0.15, 0.0);

    for (const d of p.dedosD) {
      const ehPolegar = d.chave.includes("Thumb");
      rotacionarOssoNoEspacoPersonagem(d.osso, d.bind, ehPolegar ? -0.45 : -0.85, 0, 0);
    }
  }

  const baseHead = p.mixer ? o.Head.quaternion.clone() : b.Head;
  const tiltCriatura = p.ehCriatura ? 0.16 : 0;
  rotacionarOssoNoEspacoPersonagem(o.Head, baseHead, p.cabeca.rotation.x, p.cabeca.rotation.y, tiltCriatura);

  p.raiz.updateMatrixWorld(true);

  if (p.comLanterna && p.grupoLanterna && o.RightHand) {
    o.RightHand.getWorldPosition(_posPulso);
    const refDedo = o.RightHandIndex2 || o.RightHandThumb2;
    if (refDedo) {
      refDedo.getWorldPosition(_posDedo);
      _posPulso.lerp(_posDedo, 0.55);
    }
    p.raiz.worldToLocal(_posPulso);
    p.grupoLanterna.position.copy(_posPulso);
    if (p.alvoLanterna) {
      p.grupoLanterna.lookAt(p.alvoLanterna.position);
    }
  }

  if (p.grupoOlhos && o.Head) {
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