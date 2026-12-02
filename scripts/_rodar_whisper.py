import sys, os, json

audio_path = sys.argv[1]
out_json = sys.argv[2]

resultado = {"duracao": 0.0, "texto": "", "segmentos": []}

try:
    from faster_whisper import WhisperModel
    model = WhisperModel("base", device="cpu", compute_type="int8")
    segments, info = model.transcribe(audio_path, language="pt", word_timestamps=True)
    segs = []
    texto_total = []
    for s in segments:
        texto_total.append(s.text.strip())
        palavras = []
        if s.words:
            for w in s.words:
                palavras.append({"word": w.word.strip(), "start": round(w.start, 2), "end": round(w.end, 2)})
        segs.append({
            "inicio": round(s.start, 2),
            "fim": round(s.end, 2),
            "texto": s.text.strip(),
            "palavras": palavras
        })
    resultado["duracao"] = round(info.duration, 2)
    resultado["texto"] = " ".join(texto_total).strip()
    resultado["segmentos"] = segs
except ImportError:
    import whisper
    model = whisper.load_model("base")
    res = model.transcribe(audio_path, language="pt", word_timestamps=True)
    segs = []
    for s in res.get("segments", []):
        palavras = []
        for w in s.get("words", []):
            palavras.append({"word": w["word"].strip(), "start": round(w["start"], 2), "end": round(w["end"], 2)})
        segs.append({
            "inicio": round(s["start"], 2),
            "fim": round(s["end"], 2),
            "texto": s["text"].strip(),
            "palavras": palavras
        })
    resultado["duracao"] = segs[-1]["fim"] if segs else 0.0
    resultado["texto"] = res.get("text", "").strip()
    resultado["segmentos"] = segs

with open(out_json, "w", encoding="utf-8") as f:
    json.dump(resultado, f, ensure_ascii=False, indent=2)

print(f"Whisper OK: {len(resultado['segmentos'])} segmentos | Duracao: {resultado['duracao']}s")