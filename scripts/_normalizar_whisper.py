import json, os

p = "roteiros/acude_pt1_whisper.json"
if not os.path.exists(p):
    raise SystemExit("acude_pt1_whisper.json nao encontrado.")

with open(p, "r", encoding="utf-8") as f:
    d = json.load(f)

if "transcription" in d and "segmentos" not in d:
    segs = []
    for item in d["transcription"]:
        off = item.get("offsets", {})
        segs.append({
            "inicio": round(off.get("from", 0) / 1000.0, 2),
            "fim": round(off.get("to", 0) / 1000.0, 2),
            "texto": item.get("text", "").strip()
        })
    d = {
        "duracao": segs[-1]["fim"] if segs else 0.0,
        "texto": " ".join(s["texto"] for s in segs),
        "segmentos": segs
    }
    with open(p, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)