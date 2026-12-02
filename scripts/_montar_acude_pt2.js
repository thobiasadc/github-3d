import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const raiz = process.cwd();
const audioNarracao = path.join(raiz, "assets", "audio", "narracao_pt2_acude.wav");
const outDir = path.join(raiz, "out");
fs.mkdirSync(outDir, { recursive: true });

// 2.1 Mede a duracao exata da narracao via ffprobe
const durStr = execFileSync("ffprobe", [
  "-v", "error",
  "-show_entries", "format=duration",
  "-of", "default=noprint_wrappers=1:nokey=1",
  audioNarracao
], { encoding: "utf8" }).trim();
const duracaoTotal = Math.ceil(Number(durStr) * 10) / 10;
console.log(`Duracao exata de narracao_pt2_acude.wav: ${duracaoTotal}s`);

// 2.2 Extrai timestamps palavra por palavra usando Whisper (Python)
const whisperPy = `
import json, whisper
model = whisper.load_model("base")
res = model.transcribe(r"${audioNarracao.replace(/\\/g, "\\\\")}", language="pt", word_timestamps=True)
palavras = []
for seg in res.get("segments", []):
    for w in seg.get("words", []):
        txt = w["word"].strip()
        if txt:
            palavras.append({"palavra": txt, "inicio": round(float(w["start"]), 3), "fim": round(float(w["end"]), 3)})
with open(r"${path.join(outDir, "whisper_pt2.json").replace(/\\/g, "\\\\")}", "w", encoding="utf-8") as f:
    json.dump(palavras, f, ensure_ascii=False, indent=2)
print(f"Total de palavras alinhadas: {len(palavras)}")
`;
fs.writeFileSync(path.join(outDir, "_whisper_pt2.py"), whisperPy, "utf8");
execFileSync("python", [path.join(outDir, "_whisper_pt2.py")], { stdio: "inherit" });

const palavrasRaw = JSON.parse(fs.readFileSync(path.join(outDir, "whisper_pt2.json"), "utf8"));

// Texto oficial limpo para corrigir ortografia/acentuacao mantendo os timestamps exatos do Whisper
const textoOficial = `Ela não piscava. Mesmo com o farol alto da moto batendo direto no rosto pálido, os olhos dela refletiam a luz iguais aos de um bicho na mata. Antes que eu conseguisse engatar a primeira marcha, a boca dela abriu sem fazer um único som, e um cheiro forte de lama podre e água parada invadiu a estrada. Ela deu o primeiro passo para frente com os joelhos travados, arrastando os pés na piçarra. Eu soltei a embreagem de uma vez e girei o acelerador até o talo, mas o pneu traseiro patinou na terra solta jogando poeira para todo lado. Pelo retrovisor esquerdo, eu vi aquela coisa correndo atrás da moto, com os braços balançando soltos e o corpo inclinado para frente, rápido demais para qualquer ser humano. Quando a moto finalmente pegou tração na subida do paredão, eu senti uma mão gelada raspar na minha jaqueta, bem na altura do ombro. Não olhei para trás até chegar nas primeiras luzes da cidade, mas no dia seguinte, quando fui lavar a moto na oficina, havia cinco marcas de dedos de barro seco gravadas no meu retrovisor. Comenta retrovisor se você nunca mais passaria por aquele açude à noite.`
  .split(/\s+/)
  .filter(Boolean);

const palavrasAlinhadas = palavrasRaw.map((p, idx) => ({
  palavra: textoOficial[idx] || p.palavra,
  inicio: p.inicio,
  fim: p.fim
}));

// Agrupa em blocos dinamicos de 1 linha (max 3 palavras ou quebra em pontuacao forte)
const legendasDinamicas = [];
let grupo = [];
for (let i = 0; i < palavrasAlinhadas.length; i++) {
  const item = palavrasAlinhadas[i];
  grupo.push(item);
  const terminaPontuacao = /[.,!?…]$/.test(item.palavra);
  const prox = palavrasAlinhadas[i + 1];
  const pausaGrande = prox && (prox.inicio - item.fim > 0.42);
  if (grupo.length >= 3 || terminaPontuacao || pausaGrande || i === palavrasAlinhadas.length - 1) {
    legendasDinamicas.push({
      inicio: grupo[0].inicio,
      fim: grupo[grupo.length - 1].fim,
      texto: grupo.map(g => g.palavra).join(" "),
      palavras: [...grupo]
    });
    grupo = [];
  }
}

// 2.3 Mixa trilha/SFX de tensao com ducking suave sob a narracao para assets/audio/acude_pt2_sfx.wav
const trilhaBase = fs.existsSync(path.join(raiz, "assets", "audio", "trilha.mp3"))
  ? path.join(raiz, "assets", "audio", "trilha.mp3")
  : path.join(raiz, "assets", "audio", "acude_pt1_sfx.wav");
const sfxOut = path.join(raiz, "assets", "audio", "acude_pt2_sfx.wav");

execFileSync("ffmpeg", [
  "-y",
  "-stream_loop", "-1",
  "-i", trilhaBase,
  "-i", audioNarracao,
  "-filter_complex",
  `[0:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.32[bg];[1:a]aformat=sample_rates=44100:channel_layouts=stereo[vo];[bg][vo]sidechaincompress=threshold=0.03:ratio=5:attack=25:release=350[ducked];[ducked]afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0, duracaoTotal - 2)}:d=2,atrim=0:${duracaoTotal}[out]`,
  "-map", "[out]",
  "-c:a", "pcm_s16le",
  sfxOut
], { stdio: "inherit" });

// 2.4 Cria o cenario 3D Low Poly estilizado de acude_pt2 (Close no rosto -> Passos arrastados -> Derrapagem e fuga -> Retrovisor com perseguição -> Mão gelada no ombro -> Oficina com 5 dedos de barro no retrovisor)
const cenarioJs = `import * as THREE from "three";

export function criarCenario(scene, camera, renderer) {
  scene.background = new THREE.Color(0x040711);
  scene.fog = new THREE.FogExp2(0x050914, 0.032);

  // Iluminacao noturna azul-profundo + farol quente
  const ambient = new THREE.AmbientLight(0x162238, 0.95);
  scene.add(ambient);

  const lua = new THREE.DirectionalLight(0x4b6cb7, 0.85);
  lua.position.set(-18, 28, -22);
  scene.add(lua);

  // Luz da oficina (ativada no ato final)
  const luzOficina = new THREE.PointLight(0xfff1d6, 0, 22);
  luzOficina.position.set(0, 4.5, 2);
  scene.add(luzOficina);

  // Estrada de picarra e paredao do acude
  const chaoGeo = new THREE.PlaneGeometry(14, 240, 28, 120);
  const posChao = chaoGeo.attributes.position;
  for (let i = 0; i < posChao.count; i++) {
    const x = posChao.getX(i);
    const y = posChao.getY(i);
    posChao.setZ(i, (Math.sin(x * 1.7 + y * 0.4) * 0.08) + (Math.abs(x) > 4.2 ? 0.35 : 0));
  }
  chaoGeo.computeVertexNormals();
  const chao = new THREE.Mesh(
    chaoGeo,
    new THREE.MeshStandardMaterial({ color: 0x26201b, roughness: 0.95, flatShading: true })
  );
  chao.rotation.x = -Math.PI / 2;
  scene.add(chao);

  // Agua escura do acude ao lado esquerdo
  const agua = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 240),
    new THREE.MeshStandardMaterial({ color: 0x050d1a, roughness: 0.25, metalness: 0.6 })
  );
  agua.rotation.x = -Math.PI / 2;
  agua.position.set(-45, -0.35, 0);
  scene.add(agua);

  // Cerca de arame e estacas + mandacarus low poly ao longo do paredao
  const estacaMat = new THREE.MeshStandardMaterial({ color: 0x2a1d15, roughness: 0.9, flatShading: true });
  const cactoMat = new THREE.MeshStandardMaterial({ color: 0x132b1c, roughness: 0.85, flatShading: true });
  const grupoCenario = new THREE.Group();
  for (let z = -110; z <= 110; z += 4.5) {
    const estaca = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.35, 6), estacaMat);
    estaca.position.set(-4.3, 0.65, z);
    estaca.rotation.z = Math.sin(z) * 0.06;
    grupoCenario.add(estaca);

    if (Math.abs(z % 13.5) < 2) {
      const cacto = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.8, 7), cactoMat);
      cacto.position.set(5.4 + Math.sin(z) * 0.8, 1.4, z);
      grupoCenario.add(cacto);
    }
  }
  scene.add(grupoCenario);

  // Motociclista & Moto Low Poly Estilizada
  const motoGroup = new THREE.Group();
  const quadro = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.52, 1.75),
    new THREE.MeshStandardMaterial({ color: 0x8b1e1e, roughness: 0.45, flatShading: true })
  );
  quadro.position.y = 0.68;
  motoGroup.add(quadro);

  const rodaGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.18, 12);
  const rodaMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.8, flatShading: true });
  const rodaDiant = new THREE.Mesh(rodaGeo, rodaMat);
  rodaDiant.rotation.z = Math.PI / 2;
  rodaDiant.position.set(0, 0.36, -0.78);
  const rodaTras = rodaDiant.clone();
  rodaTras.position.z = 0.78;
  motoGroup.add(rodaDiant, rodaTras);

  // Guidao + Retrovisor Esquerdo (com 5 marcas de dedos de barro reveladas no final)
  const guidao = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.06, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.6, roughness: 0.3 })
  );
  guidao.position.set(0, 1.08, -0.52);
  motoGroup.add(guidao);

  const hasteRetro = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.24, 6),
    new THREE.MeshStandardMaterial({ color: 0x1a1d24 })
  );
  hasteRetro.position.set(-0.42, 1.18, -0.52);
  hasteRetro.rotation.z = 0.25;
  motoGroup.add(hasteRetro);

  const espelhoGroup = new THREE.Group();
  espelhoGroup.position.set(-0.48, 1.29, -0.52);
  const moldura = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.13, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x14171f, flatShading: true })
  );
  const vidro = new THREE.Mesh(
    new THREE.PlaneGeometry(0.19, 0.105),
    new THREE.MeshStandardMaterial({ color: 0x6c7c94, roughness: 0.15, metalness: 0.85 })
  );
  vidro.position.z = 0.018;
  espelhoGroup.add(moldura, vidro);

  // 5 marcas de dedos de barro seco gravadas no vidro do retrovisor
  const dedosGroup = new THREE.Group();
  const barroMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.95 });
  for (let d = 0; d < 5; d++) {
    const dedo = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.045 + (d === 2 ? 0.012 : 0), 4, 6), barroMat);
    dedo.position.set(-0.055 + d * 0.026, -0.005 + Math.sin(d) * 0.008, 0.021);
    dedo.rotation.z = -0.18 + d * 0.06;
    dedosGroup.add(dedo);
  }
  dedosGroup.visible = false;
  espelhoGroup.add(dedosGroup);
  motoGroup.add(espelhoGroup);

  // Piloto (jaqueta azul escura + capacete)
  const piloto = new THREE.Group();
  const tronco = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.62, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x16325c, roughness: 0.7, flatShading: true })
  );
  tronco.position.set(0, 1.15, 0.12);
  tronco.rotation.x = 0.24;
  const cabecaPiloto = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.17, 1),
    new THREE.MeshStandardMaterial({ color: 0x10141c, roughness: 0.35, flatShading: true })
  );
  cabecaPiloto.position.set(0, 1.56, -0.02);
  piloto.add(tronco, cabecaPiloto);
  motoGroup.add(piloto);

  // Farol alto amarelo cortando a noite
  const farol = new THREE.SpotLight(0xffdf7a, 18, 34, Math.PI / 5.5, 0.45, 1.1);
  farol.position.set(0, 1.02, -0.78);
  const farolTarget = new THREE.Object3D();
  farolTarget.position.set(0, 0.75, -14);
  motoGroup.add(farol, farolTarget);
  farol.target = farolTarget;

  // Lanterna traseira vermelha
  const lanterna = new THREE.PointLight(0xff1e1e, 3.2, 7);
  lanterna.position.set(0, 0.85, 0.95);
  motoGroup.add(lanterna);

  motoGroup.position.set(0.4, 0, 2.5);
  scene.add(motoGroup);

  // Entidade do Acude (mulher palida, bracos longos moles, olhos brilhando no farol)
  const entidade = new THREE.Group();
  const vestido = new THREE.Mesh(
    new THREE.ConeGeometry(0.34, 1.48, 7),
    new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.9, flatShading: true })
  );
  vestido.position.y = 0.82;
  entidade.add(vestido);

  const cabecaEnt = new THREE.Group();
  cabecaEnt.position.set(0, 1.68, 0);
  const cranio = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.16, 1),
    new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.65, flatShading: true })
  );
  const cabelo = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.68, 7),
    new THREE.MeshStandardMaterial({ color: 0x090a0d, roughness: 0.95, flatShading: true })
  );
  cabelo.position.set(0, -0.14, -0.05);

  const olhoMat = new THREE.MeshBasicMaterial({ color: 0xfff6cc });
  const olhoE = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), olhoMat);
  olhoE.position.set(-0.055, 0.02, 0.135);
  const olhoD = olhoE.clone();
  olhoD.position.x = 0.055;

  const boca = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.015, 0.03),
    new THREE.MeshBasicMaterial({ color: 0x050507 })
  );
  boca.position.set(0, -0.055, 0.14);

  cabecaEnt.add(cranio, cabelo, olhoE, olhoD, boca);
  entidade.add(cabecaEnt);

  const bracoGeo = new THREE.CylinderGeometry(0.04, 0.035, 0.86, 6);
  const bracoMat = new THREE.MeshStandardMaterial({ color: 0xb8bec7, roughness: 0.7, flatShading: true });
  const bracoE = new THREE.Mesh(bracoGeo, bracoMat);
  bracoE.position.set(-0.26, 1.08, 0);
  const bracoD = bracoE.clone();
  bracoD.position.x = 0.26;
  entidade.add(bracoE, bracoD);

  entidade.position.set(-0.85, 0, -2.2);
  scene.add(entidade);

  // Mao gelada raspando no ombro durante a fuga
  const maoSusto = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.04, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.8, flatShading: true })
  );
  maoSusto.visible = false;
  motoGroup.add(maoSusto);

  // Particulas de poeira levantadas na picarra
  const poeiraCount = 90;
  const poeiraGeo = new THREE.BufferGeometry();
  const poeiraPos = new Float32Array(poeiraCount * 3);
  for (let i = 0; i < poeiraCount; i++) {
    poeiraPos[i * 3] = (Math.random() - 0.5) * 1.4;
    poeiraPos[i * 3 + 1] = Math.random() * 0.9;
    poeiraPos[i * 3 + 2] = Math.random() * 3.5;
  }
  poeiraGeo.setAttribute("position", new THREE.BufferAttribute(poeiraPos, 3));
  const poeiraPts = new THREE.Points(
    poeiraGeo,
    new THREE.PointsMaterial({ color: 0x7c6a56, size: 0.09, transparent: true, opacity: 0.0 })
  );
  motoGroup.add(poeiraPts);

  return {
    atualizar(t, duracao) {
      const p = t / Math.max(1, duracao);

      // Ato 1 (0s - 11s): Close tenso no rosto palido iluminado pelo farol; boca abre sem som
      if (t < 11) {
        const k = t / 11;
        motoGroup.position.set(0.4, 0, 2.5);
        entidade.position.set(-0.85, 0, -2.2);
        cabecaEnt.rotation.set(0.05, 0.22, -0.14);
        boca.scale.y = 1 + Math.max(0, (t - 5.5) / 5.5) * 4.5;
        camera.position.set(-0.25, 1.58, -0.35 - k * 0.85);
        camera.lookAt(-0.82, 1.62, -2.2);
      }
      // Ato 2 (11s - 24s): Ela da o primeiro passo rigido arrastando os pes na picarra
      else if (t < 24) {
        const k = (t - 11) / 13;
        const passo = Math.sin(k * Math.PI * 3);
        entidade.position.set(-0.85 + k * 0.65, Math.abs(passo) * 0.04, -2.2 + k * 2.1);
        entidade.rotation.z = passo * 0.09;
        bracoE.rotation.x = -passo * 0.22;
        bracoD.rotation.x = passo * 0.22;
        camera.position.set(0.35, 0.65 + k * 0.35, 1.15);
        camera.lookAt(entidade.position.x, 0.85, entidade.position.z);
      }
      // Ato 3 (24s - 36s): Acelerador no talo, pneu patinando e levantando nuvem de poeira
      else if (t < 36) {
        const k = (t - 24) / 12;
        rodaTras.rotation.x -= 0.85;
        poeiraPts.material.opacity = Math.min(0.65, k * 1.1);
        const shake = Math.sin(t * 48) * 0.035;
        motoGroup.position.set(0.4 + shake, Math.abs(shake) * 0.4, 2.5 - k * 2.5);
        entidade.position.set(-0.2, 0, -0.1 + k * 0.8);
        camera.position.set(1.45 + shake, 0.72, 3.1 - k * 2.2);
        camera.lookAt(0.3, 0.68, 2.5 - k * 2.5);
      }
      // Ato 4 (36s - 51s): Perseguicao vista pelo retrovisor esquerdo da moto em velocidade
      else if (t < 51) {
        const k = (t - 36) / 15;
        const distZ = 2.5 - k * 42;
        motoGroup.position.set(0.35 + Math.sin(t * 9) * 0.08, 0, distZ);
        rodaDiant.rotation.x -= 0.9;
        rodaTras.rotation.x -= 0.9;
        poeiraPts.material.opacity = 0.45;

        // Entidade correndo atras inclinada para frente com bracos soltos
        entidade.position.set(0.28 + Math.sin(t * 14) * 0.18, Math.abs(Math.sin(t * 18)) * 0.14, distZ + 3.2 - k * 1.1);
        entidade.rotation.set(0.36, Math.PI, Math.sin(t * 16) * 0.16);
        bracoE.rotation.x = Math.sin(t * 20) * 0.95;
        bracoD.rotation.x = -Math.sin(t * 20) * 0.95;

        // Enquadramento focado no retrovisor esquerdo mostrando a perseguicao atras
        camera.position.set(motoGroup.position.x - 0.56, 1.33, distZ - 0.88);
        camera.lookAt(entidade.position.x, 1.18, entidade.position.z);
      }
      // Ato 5 (51s - 63s): Subida do paredao e mao gelada raspando na jaqueta/ombro
      else if (t < 63) {
        const k = (t - 51) / 12;
        const distZ = -39.5 - k * 34;
        motoGroup.position.set(0.25 + Math.sin(t * 14) * 0.1, k * 1.6, distZ);
        motoGroup.rotation.x = 0.08;
        entidade.position.set(-0.35, k * 1.6, distZ + 0.85);
        maoSusto.visible = k > 0.25 && k < 0.85;
        maoSusto.position.set(-0.32 + Math.sin(k * Math.PI) * 0.14, 1.24, 0.08);
        const tremor = maoSusto.visible ? Math.sin(t * 55) * 0.045 : 0.015;
        camera.position.set(motoGroup.position.x - 0.12 + tremor, 1.62 + k * 1.6, distZ - 0.25);
        camera.lookAt(motoGroup.position.x - 0.2, 1.38 + k * 1.6, distZ - 1.2);
      }
      // Ato 6 (63s - fim): Dia seguinte na oficina — close nas 5 marcas de dedos de barro seco no retrovisor
      else {
        const k = Math.min(1, (t - 63) / Math.max(1, duracao - 63));
        entidade.visible = false;
        maoSusto.visible = false;
        poeiraPts.material.opacity = 0;
        farol.intensity = 0;
        lanterna.intensity = 0;
        luzOficina.intensity = 16;
        scene.background.setHex(0x1a1d24);
        scene.fog.density = 0.008;

        motoGroup.position.set(0, 0, 0);
        motoGroup.rotation.set(0, 0, 0.08);
        dedosGroup.visible = true;

        // Close lento no espelho do retrovisor esquerdo com as 5 marcas de barro
        camera.position.set(-0.52 + k * 0.04, 1.31, -0.12 - k * 0.24);
        camera.lookAt(-0.48, 1.29, -0.52);
      }
    }
  };
}
`;
fs.writeFileSync(path.join(raiz, "cenarios", "acude_pt2.js"), cenarioJs, "utf8");

// 2.5 Salva roteiros/acude_pt2.json
const roteiroPt2 = {
  id: "acude_pt2",
  titulo: "O Paredão do Açude - Parte 2",
  fps: 30,
  duracao: duracaoTotal,
  duracaoTotal: duracaoTotal,
  cenario: "/cenarios/acude_pt2.js",
  narracao: "/assets/audio/narracao_pt2_acude.wav",
  sfx: "/assets/audio/acude_pt2_sfx.wav",
  legendasDinamicas
};
fs.writeFileSync(path.join(raiz, "roteiros", "acude_pt2.json"), JSON.stringify(roteiroPt2, null, 2), "utf8");
console.log("Roteiro e cenario de acude_pt2 gerados com sucesso!");