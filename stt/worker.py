#!/usr/bin/env python3
# TT DevHub speech-to-text worker: keeps a faster-whisper model in memory and answers one JSON line per request.
# in:  {"id": "...", "file": "/tmp/x.webm", "lang": "gu"|"hi"|"en"|null}
# out: {"id": "...", "text": "...", "lang": "gu", "secs": 3.2}  or  {"id": "...", "error": "..."}
import json, os, sys, time
from faster_whisper import WhisperModel

MODEL = os.environ.get("STT_MODEL", "small")
model = WhisperModel(MODEL, device="cpu", compute_type="int8", cpu_threads=max(1, (os.cpu_count() or 2) - 1))
# People speak Gujarati, Hindi and English mixed. Decoding as Gujarati with a romanised example makes Whisper write every
# language the way the team types it ("fix karo ane test chalavo"), English stays English. Tested on gu / mix / hi / en.
HINT = "Checkout page par total khotu aave che, fix karo ane test chalavo. Server par website down che. Please deploy karo."
print(json.dumps({"ready": True, "model": MODEL}), flush=True)
for line in sys.stdin:
    try:
        req = json.loads(line)
    except Exception:
        continue
    t0 = time.time()
    try:
        segs, info = model.transcribe(req["file"], language=req.get("lang") or "gu", vad_filter=True, beam_size=3,
                                      initial_prompt=HINT, condition_on_previous_text=False)
        text = " ".join(s.text.strip() for s in segs).strip()
        print(json.dumps({"id": req.get("id"), "text": text, "lang": info.language, "secs": round(time.time() - t0, 2)}), flush=True)
    except Exception as e:
        print(json.dumps({"id": req.get("id"), "error": str(e)[:300]}), flush=True)
