#!/usr/bin/env python3
# TT DevHub speech-to-text worker: keeps a faster-whisper model in memory and answers one JSON line per request.
# in:  {"id": "...", "file": "/tmp/x.webm", "lang": "gu"|"hi"|"en"|null, "from": 0.0, "partial": false, "prev": "..."}
# out: {"id": "...", "text": "...", "lang": "gu", "secs": 3.2, "upto": 12.4, "dur": 14.0}  or  {"id": "...", "error": "..."}
# Incremental use (phones): while you speak the hub sends the recording so far with partial=true; the worker transcribes only
# the audio after "from" and returns the words that are safely finished (not touching the still-growing end) plus "upto",
# the point to continue from. The last call (partial=false) only has the final few seconds left, so the text is back fast.
import json, os, sys, time
from faster_whisper import WhisperModel, decode_audio

MODEL = os.environ.get("STT_MODEL", "small")
SR = 16000
model = WhisperModel(MODEL, device="cpu", compute_type="int8", cpu_threads=max(1, (os.cpu_count() or 2) - 1))
# People speak Gujarati, Hindi and English mixed. Decoding as Gujarati with a romanised example makes Whisper write every
# language the way the team types it ("fix karo ane test chalavo"), English stays English. Tested on gu / mix / hi / en.
HINT = "Checkout page par total khotu aave che, fix karo ane test chalavo. Server par website down che. Please deploy karo."
TAIL_GUARD = 1.2  # seconds at the growing end of a partial recording that may hold a half-spoken word
print(json.dumps({"ready": True, "model": MODEL}), flush=True)
for line in sys.stdin:
    try:
        req = json.loads(line)
    except Exception:
        continue
    t0 = time.time()
    try:
        audio = decode_audio(req["file"], sampling_rate=SR)
        dur = len(audio) / SR
        start = max(0.0, min(float(req.get("from") or 0), dur))
        part = audio[int(start * SR):]
        partial = bool(req.get("partial"))
        prev = str(req.get("prev") or "")[-200:]
        if len(part) < SR * (2.5 if partial else 0.3):
            print(json.dumps({"id": req.get("id"), "text": "", "lang": req.get("lang") or "gu", "secs": 0, "upto": start, "dur": round(dur, 2)}), flush=True)
            continue
        segs, info = model.transcribe(part, language=req.get("lang") or "gu", vad_filter=True, beam_size=3,
                                      initial_prompt=(HINT + " " + prev).strip(), condition_on_previous_text=False)
        words, upto, limit = [], start, len(part) / SR - TAIL_GUARD
        for s in segs:
            if partial and s.end > limit:
                break
            if s.text.strip():
                words.append(s.text.strip())
            upto = start + s.end
        if not partial:
            upto = dur
        print(json.dumps({"id": req.get("id"), "text": " ".join(words).strip(), "lang": info.language, "secs": round(time.time() - t0, 2),
                          "upto": round(upto, 2), "dur": round(dur, 2)}), flush=True)
    except Exception as e:
        print(json.dumps({"id": req.get("id"), "error": str(e)[:300]}), flush=True)
