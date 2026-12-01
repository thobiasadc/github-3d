import * as THREE from "/node_modules/three/build/three.module.js";
import { GLTFLoader } from "/node_modules/three/examples/jsm/loaders/GLTFLoader.js";

// ============================================================================
// CRIATURA: VISUAL ORIGINAL APROVADO (INTACTO)
// ============================================================================
function criarCriatura({
  corPele = 0x090c12,
  corCasaco = 0x090c12,
  corCalca = 0x090c12,
  corOlho = 0xff2424,
  corCabelo = 0x05070a
}) {
  const raiz = new THREE.Group();
  const matPele = new THREE.MeshStandardMaterial({ color: corPele, roughness: 0.85, flatShading: true });
  const matCasaco = new THREE.MeshStandardMaterial({ color: corCasaco, roughness: 0.88, flatShading: true });
  const matCalca = new THREE.MeshStandardMaterial({ color: corCalca, roughness: 0.9, flatShading: true });
  const matDetalhe = new THREE.MeshStandardMaterial({ color: corCabelo, roughness: 0.92, flatShading: true });

  const quadril = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.28), matCalca);
  quadril.position.y = 0.82;
  quadril.castShadow = true;
  raiz.add(quadril);

  const tronco = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.64, 0.32), matCasaco);
  tronco.position.y = 1.24;
  tronco.castShadow = true;
  raiz.add(tronco);

  const cabeca = new THREE.Group();
  cabeca.position.y = 1.78;
  const cranio = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), matPele);
  cranio.castShadow = true;
  cabeca.add(cranio);

  const matOlho = new THREE.MeshBasicMaterial({ color: corOlho });
  const olhoE = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.038, 0.04), matOlho);
  olhoE.position.set(-0.08, 0.02, -0.21);
  const olhoD = olhoE.clone();
  olhoD.position.x = 0.08;

  const sobrancelhaE = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.03), matDetalhe);
  sobrancelhaE.position.set(-0.08, 0.062, -0.215);
  sobrancelhaE.rotation.z = -0.35;
  const sobrancelhaD = sobrancelhaE.clone();
  sobrancelhaD.position.x = 0.08;
  sobrancelhaD.rotation.z = 0.35;

  const boca = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.03), matDetalhe);
  boca.position.set(0, -0.085, -0.215);

  cabeca.add(olhoE, olhoD, sobrancelhaE, sobrancelhaD, boca);
  raiz.add(cabeca);

  function criarMembro(larg, alt, mat) {
    const pivo = new THREE.Group();
    const malha = new THREE.Mesh(new THREE.BoxGeometry(larg, alt, larg), mat);
    malha.position.y = -alt / 2;
    malha.castShadow = true;
    pivo.add(malha);
    return pivo;
  }

  const pernaE = { quadrilPivo: criarMembro(0.19, 0.38, matCalca), joelhoPivo: criarMembro(0.17, 0.36, matCalca) };
  pernaE.quadrilPivo.position.set(-0.15, 0.76, 0);
  pernaE.joelhoPivo.position.set(0, -0.38, 0);
  pernaE.quadrilPivo.add(pernaE.joelhoPivo);

  const pernaD = { quadrilPivo: criarMembro(0.19, 0.38, matCalca), joelhoPivo: criarMembro(0.17, 0.36, matCalca) };
  pernaD.quadrilPivo.position.set(0.15, 0.76, 0);
  pernaD.joelhoPivo.position.set(0, -0.38, 0);
  pernaD.quadrilPivo.add(pernaD.joelhoPivo);

  const bracoE = { ombroPivo: criarMembro(0.15, 0.32, matCasaco), cotoveloPivo: criarMembro(0.13, 0.30, matCasaco) };
  bracoE.ombroPivo.position.set(-0.38, 1.50, 0);
  bracoE.cotoveloPivo.position.set(0, -0.32, 0);
  bracoE.ombroPivo.add(bracoE.cotoveloPivo);

  const bracoD = { ombroPivo: criarMembro(0.15, 0.32, matCasaco), cotoveloPivo: criarMembro(0.13, 0.30, matCasaco) };
  bracoD.ombroPivo.position.set(0.38, 1.50, 0);
  bracoD.cotoveloPivo.position.set(0, -0.32, 0);
  bracoD.ombroPivo.add(bracoD.cotoveloPivo);

  raiz.add(pernaE.quadrilPivo, pernaD.quadrilPivo, bracoE.ombroPivo, bracoD.ombroPivo);

  return {
    tipo: "criatura",
    raiz,
    cabeca,
    pernaE,
    pernaD,
    bracoE,
    bracoD,
    comLanterna: false
  };
}

// ============================================================================
// PROTAGONISTA HUMANO (.GLB RIGGED COM ANIMATIONMIXER SINCRONIZADO AO TEMPO T)
// ============================================================================
export function criarPersonagem({
  tipo = "humano",
  modeloUrl = "/assets/personagens/protagonista.glb",
  corPele = 0xdba886,
  corCasaco = 0x2d3f59,
  corCalca = 0x1a2230,
  corOlho = 0xf8fafc,
  comLanterna = false,
  scene = null
} = {}) {
  if (tipo === "criatura") {
    return criarCriatura({ corPele, corCasaco, corCalca, corOlho });
  }

  const raiz = new THREE.Group();
  const suporteModelo = new THREE.Group();
  // O GLTF olha para +Z; gira PI para olhar para -Z (direcao padrao do palco)
  suporteModelo.rotation.y = Math.PI;
  raiz.add(suporteModelo);

  // Objetos de compatibilidade caso algum cenario acesse cabeca ou bracoD diretamente
  const cabecaProxy = new THREE.Group();
  cabecaProxy.position.y = 1.68;
  raiz.add(cabecaProxy);

  const bracoDProxy = { ombroPivo: new THREE.Group(), cotoveloPivo: new THREE.Group() };
  bracoDProxy.ombroPivo.position.set(0.24, 1.38, 0);
  raiz.add(bracoDProxy.ombroPivo);

  let lanterna = null;
  let alvoLanterna = null;
  if (comLanterna) {
    const corpoLanterna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.025, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, flatShading: true })
    );
    corpoLanterna.rotation.x = Math.PI / 2;
    corpoLanterna.position.set(0.26, 1.05, -0.22);
    raiz.add(corpoLanterna);

    const lente = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.015, 8),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    lente.rotation.x = Math.PI / 2;
    lente.position.set(0.26, 1.05, -0.31);
    raiz.add(lente);

    lanterna = new THREE.SpotLight(0xe0f2fe, 62, 32, Math.PI / 5.2, 0.48, 1.1);
    lanterna.position.set(0.26, 1.05, -0.33);
    lanterna.castShadow = true;
    lanterna.shadow.mapSize.set(1024, 1024);

    alvoLanterna = new THREE.Object3D();
    if (scene) scene.add(alvoLanterna);
    lanterna.target = alvoLanterna;
    raiz.add(lanterna);
  }

  const personagem = {
    tipo: "glb",
    raiz,
    suporteModelo,
    cabeca: cabecaProxy,
    ossoCabeca: null,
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

        // Normaliza altura para 1.80m e centraliza os pes no chao (y = 0)
        const box = new THREE.Box3().setFromObject(cenaModelo);
        const tamanho = box.getSize(new THREE.Vector3());
        const escala = 1.80 / (tamanho.y || 1);
        cenaModelo.scale.setScalar(escala);

        const boxAjustada = new THREE.Box3().setFromObject(cenaModelo);
        const centro = boxAjustada.getCenter(new THREE.Vector3());
        cenaModelo.position.set(-centro.x, -boxAjustada.min.y, -centro.z);

        cenaModelo.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            if (obj.material) {
              obj.material.flatShading = true;
              obj.material.needsUpdate = true;
            }
          }
          if (obj.isBone && !personagem.ossoCabeca && /head/i.test(obj.name)) {
            personagem.ossoCabeca = obj;
          }
        });

        suporteModelo.add(cenaModelo);

        const clipes = gltf.animations || [];
        if (clipes.length > 0) {
          const mixer = new THREE.AnimationMixer(cenaModelo);
          personagem.mixer = mixer;

          const buscarClipe = (padrao) =>
            clipes.find((c) => padrao.test(c.name)) || clipes[0];

          const mapa = {
            idle: buscarClipe(/idle/i),
            walk: buscarClipe(/walk/i),
            run: buscarClipe(/run(?!ningjump)/i),
            death: buscarClipe(/death/i),
            standing: buscarClipe(/standing/i),
            sitting: buscarClipe(/sitting/i)
          };

          Object.entries(mapa).forEach(([chave, clipe]) => {
            if (clipe) {
              const act = mixer.clipAction(clipe);
              if (chave === "death") {
                act.setLoop(THREE.LoopOnce, 1);
                act.clampWhenFinished = true;
              }
              personagem.acoes[chave] = act;
            }
          });

          if (personagem.acoes.walk) {
            personagem.acoes.walk.play();
            personagem.acaoAtivaNome = "walk";
          }
        }

        resolve(personagem);
      },
      undefined,
      (err) => {
        console.error("Erro ao carregar GLB:", err);
        resolve(personagem);
      }
    );
  });

  return personagem;
}

export function aplicarExpressao(p, expressao = "neutro", t = 0) {
  if (p.tipo !== "glb") return;

  // Aplica giro sutil no osso da cabeca do GLB quando o cenario gira cabeca.rotation
  if (p.ossoCabeca) {
    const tremor = expressao === "assustado" ? Math.sin(t * 24) * 0.025 : 0;
    p.ossoCabeca.rotation.y = p.cabeca.rotation.y + tremor;
    p.ossoCabeca.rotation.x = p.cabeca.rotation.x + (expressao === "assustado" ? -0.08 : 0);
  }
}

export function animarCaminhada(p, t, andando = true, freq = 6.5) {
  if (p.tipo !== "glb") {
    if (!andando) {
      p.pernaE.quadrilPivo.rotation.x = 0;
      p.pernaD.quadrilPivo.rotation.x = 0;
      p.pernaE.joelhoPivo.rotation.x = -0.06;
      p.pernaD.joelhoPivo.rotation.x = -0.06;
      return 0;
    }
    const fase = t * freq;
    const balanco = Math.sin(fase) * 0.50;
    p.pernaE.quadrilPivo.rotation.x = balanco;
    p.pernaD.quadrilPivo.rotation.x = -balanco;
    p.pernaE.joelhoPivo.rotation.x = -Math.max(0, Math.sin(fase)) * 0.92 - 0.05;
    p.pernaD.joelhoPivo.rotation.x = -Math.max(0, -Math.sin(fase)) * 0.92 - 0.05;
    return Math.abs(Math.cos(fase)) * 0.042;
  }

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

  // Sincroniza a animacao exatamente com o relogio t (ideal para render frame a frame)
  const velocidade = alvoAcao === "run" ? 1.25 : alvoAcao === "walk" ? 1.05 : 1.0;
  p.mixer.setTime(t * velocidade);

  // Atualiza a orientacao do osso da cabeca depois do mixer calcular a pose
  if (p.ossoCabeca) {
    p.ossoCabeca.rotation.y += p.cabeca.rotation.y;
    p.ossoCabeca.rotation.x += p.cabeca.rotation.x;
  }

  return 0;
}