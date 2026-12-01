import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

export function garantirSonsBase(raiz = process.cwd()) {
  const dirAudio = path.join(raiz, "audio");
  const dirSfx = path.join(dirAudio, "sfx");
  fs.mkdirSync(dirSfx, { recursive: true });

  const sons = [
    {
      arquivo: path.join(dirAudio, "trilha.mp3"),
      args: [
        "-y",
        "-f", "lavfi", "-i", "anoisesrc=color=brown:amplitude=0.18:d=30,lowpass=f=140",
        "-f", "lavfi", "-i", "sine=frequency=52:duration=30",
        "-f", "lavfi", "-i", "sine=frequency=55.5:duration=30",
        "-filter_complex", "[0:a]volume=0.9[vento];[1:a]volume=0.22[sub1];[2:a]volume=0.18[sub2];[vento][sub1][sub2]amix=inputs=3:normalize=0,lowpass=f=180,afade=t=in:st=0:d=2",
        "-c:a", "libmp3lame", "-q:a", "4"
      ]
    },
    {
      arquivo: path.join(dirSfx, "estatica_vhs.wav"),
      args: [
        "-y",
        "-f", "lavfi", "-i", "anoisesrc=color=white:amplitude=0.35:d=0.6",
        "-af", "bandpass=f=2200:width_type=h:w=1800,afade=t=in:st=0:d=0.05,afade=t=out:st=0.35:d=0.25"
      ]
    },
    {
      arquivo: path.join(dirSfx, "galho_quebrando.wav"),
      args: [
        "-y",
        "-f", "lavfi", "-i", "anoisesrc=color=white:amplitude=0.85:d=0.35",
        "-af", "highpass=f=900,lowpass=f=4500,afade=t=out:st=0.04:d=0.31"
      ]
    },
    {
      arquivo: path.join(dirSfx, "batida_grave.wav"),
      args: [
        "-y",
        "-f", "lavfi", "-i", "sine=frequency=95:duration=1.8",
        "-f", "lavfi", "-i", "anoisesrc=color=brown:amplitude=0.55:d=1.8",
        "-filter_complex", "[0:a]asetrate=44100*0.55,aresample=44100,afade=t=out:st=0.2:d=1.6[boom];[1:a]lowpass=f=220,afade=t=out:st=0.1:d=1.5[impact];[boom][impact]amix=inputs=2:normalize=0"
      ]
    },
    {
      arquivo: path.join(dirSfx, "passo_terra_1.wav"),
      args: [
        "-y",
        "-f", "lavfi", "-i", "anoisesrc=color=brown:amplitude=0.75:d=0.18",
        "-f", "lavfi", "-i", "sine=frequency=90:duration=0.12",
        "-filter_complex", "[0:a]bandpass=f=680:width_type=h:w=850,afade=t=in:st=0:d=0.015,afade=t=out:st=0.03:d=0.15[terra];[1:a]asetrate=44100*0.7,aresample=44100,volume=0.5,afade=t=out:st=0.02:d=0.10[peso];[terra][peso]amix=inputs=2:normalize=0"
      ]
    },
    {
      arquivo: path.join(dirSfx, "passo_terra_2.wav"),
      args: [
        "-y",
        "-f", "lavfi", "-i", "anoisesrc=color=brown:amplitude=0.72:d=0.17",
        "-f", "lavfi", "-i", "sine=frequency=98:duration=0.12",
        "-filter_complex", "[0:a]bandpass=f=820:width_type=h:w=900,afade=t=in:st=0:d=0.015,afade=t=out:st=0.03:d=0.14[terra];[1:a]asetrate=44100*0.75,aresample=44100,volume=0.45,afade=t=out:st=0.02:d=0.10[peso];[terra][peso]amix=inputs=2:normalize=0"
      ]
    }
  ];

  for (const item of sons) {
    if (!fs.existsSync(item.arquivo)) {
      console.log(`Gerando audio base: ${path.basename(item.arquivo)}...`);
      execFileSync("ffmpeg", [...item.args, item.arquivo], { stdio: "ignore" });
    }
  }
}

if (process.argv[1] && process.argv[1].endsWith("gerar-sfx-base.js")) {
  try {
    garantirSonsBase();
    console.log("Sons base (incluindo passos na terra) prontos em audio/sfx/!");
  } catch (err) {
    console.log("FFmpeg local nao encontrado no PATH — os sons serao gerados automaticamente no GitHub Actions.");
  }
}