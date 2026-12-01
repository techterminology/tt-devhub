# `stt/`: voice typing on the server (optional)

Desktop Chrome and Edge recognise speech inside the browser. Phones and the iOS home-screen app cannot. For those, the portal sends the recording to the hub, and this worker turns it into text. The audio never leaves your server.

| File | What |
|---|---|
| `worker.py` | Long-running [faster-whisper](https://github.com/SYSTRAN/faster-whisper) process. It reads one JSON line per request (`{id, file, lang}`) and answers `{id, text, lang, secs}`. It is tuned for mixed Gujarati, Hindi and English. |
| `requirements.txt` | Pinned Python packages |
| `venv/` | Created by the installer. It is **not** in git or the zip. |

## Install

`bash install.sh` asks "Install server-side voice typing?". You can also install it by hand:

```bash
sudo apt install -y python3-venv          # once, if missing
python3 -m venv stt/venv
stt/venv/bin/pip install -r stt/requirements.txt
```

The model (`small`, about 500 MB) downloads on the first voice message. Set `STT_MODEL` in `.env` to use another faster-whisper model.

## How it runs

`server.js` (route `POST /api/stt`) starts the worker on the first request and keeps it loaded. It stops the worker after 10 idle minutes. Each user can send at most 12 voice messages a minute, each about 3 minutes or shorter.
