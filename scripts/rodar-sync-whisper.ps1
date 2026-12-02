$ErrorActionPreference = "Continue"
$projDir = (Get-Location).Path

# 1. Libera a porta 3000
Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | ForEach-Object {
  Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
}

$whisperRelease = "$HOME\Documents\studio-faceless-v2\whisper\Release"
$whisperBin     = "$whisperRelease\whisper-cli.exe"
$modeloBin      = "$HOME\Documents\studio-faceless-v2\whisper\ggml-small.bin"
$audioOrig      = "$projDir\assets\audio\narracao_pt1_acude.wav"
$audio16k       = "$env:TEMP\narracao_16k.wav"
$outBase        = "$projDir\roteiros\acude_pt1_whisper"

if (Test-Path "$outBase.json") { Remove-Item "$outBase.json" -Force }

# 2. Converte o WAV para 16kHz mono 16-bit PCM (formato exigido pelo whisper.cpp)
$ffmpegCmd = Get-Command ffmpeg -ErrorAction SilentlyContinue
if ($ffmpegCmd) {
  & $ffmpegCmd.Source -y -i $audioOrig -ar 16000 -ac 1 -c:a pcm_s16le $audio16k 2>$null
} else {
  # Fallback em Node puro caso ffmpeg nao esteja no PATH
  node --input-type=commonjs -e '
    const fs = require("fs");
    const buf = fs.readFileSync(process.argv[1]);
    let pos = 12, sr = 44100, ch = 1, bits = 16, off = 44, sz = buf.length - 44;
    while (pos + 8 <= buf.length) {
      const id = buf.toString("ascii", pos, pos + 4);
      const s = buf.readUInt32LE(pos + 4);
      if (id === "fmt ") { ch = buf.readUInt16LE(pos + 10); sr = buf.readUInt32LE(pos + 12); bits = buf.readUInt16LE(pos + 22); }
      else if (id === "data") { off = pos + 8; sz = Math.min(s, buf.length - off); break; }
      pos += 8 + s + (s % 2);
    }
    const bps = (bits / 8) * ch;
    const total = Math.floor(sz / bps);
    const outSamples = Math.floor(total * 16000 / sr);
    const outData = Buffer.alloc(outSamples * 2);
    for (let i = 0; i < outSamples; i++) {
      const srcIdx = Math.min(total - 1, Math.floor(i * sr / 16000));
      const p = off + srcIdx * bps;
      const val = bits === 16 ? buf.readInt16LE(p) : (buf.readUInt8(p) - 128) * 256;
      outData.writeInt16LE(val, i * 2);
    }
    const hdr = Buffer.alloc(44);
    hdr.write("RIFF", 0); hdr.writeUInt32LE(36 + outData.length, 4);
    hdr.write("WAVEfmt ", 8); hdr.writeUInt32LE(16, 16);
    hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(1, 22);
    hdr.writeUInt32LE(16000, 24); hdr.writeUInt32LE(32000, 28);
    hdr.writeUInt16LE(2, 32); hdr.writeUInt16LE(16, 34);
    hdr.write("data", 36); hdr.writeUInt32LE(outData.length, 40);
    fs.writeFileSync(process.argv[2], Buffer.concat([hdr, outData]));
  ' $audioOrig $audio16k
}

# 3. Roda main.exe dentro de Release/ para carregar as DLLs
Push-Location $whisperRelease
$whisperOut = & $whisperBin -m $modeloBin -f $audio16k -l pt -oj -of $outBase 2>&1 | Out-String
$exitCode = $LASTEXITCODE
Pop-Location

$relatorio = "=== WHISPER EXIT CODE: $exitCode ===`n$whisperOut`n"

if (Test-Path "$outBase.json") {
  $syncOut = node "$projDir\scripts\sincronizar-whisper.js" 2>&1 | Out-String
  $relatorio += $syncOut
  git add roteiros/acude_pt1.json roteiros/acude_pt1_whisper.json engine/palco.html scripts/
  git commit -m "Transcreve narracao com Whisper local e sincroniza cortes e legendas de acude_pt1"
  git push origin main
} else {
  $relatorio += "`n[ERRO] JSON nao gerado. Arquivos em Release:`n" + ((Get-ChildItem $whisperRelease | Select-Object -ExpandProperty Name) -join ", ")
}

$relatorio | Write-Host
$relatorio | Set-Clipboard
Write-Host "`n>>> SAIDA COPIADA PARA O CTRL+V! <<<" -ForegroundColor Green