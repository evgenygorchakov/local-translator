# Silero for YouTube dubbing

This optional speech server reads translated YouTube captions aloud in Russian.
Local Translator sends captions to llama.cpp for translation and the translated lines
to Silero for speech. You only need Silero for dubbing.

- **Local synthesis.** The server runs on the CPU and listens on `http://127.0.0.1:5011`.
- **Five voices.** The default model `v5_6_ru` provides `aidar`, `baya`, `eugene`,
  `kseniya` and `xenia`. Preview them in the extension’s settings.
- **First launch.** Allow time for the model download. Keep the server running while
  you watch videos.

[Linux](#linux) · [Windows](#windows) · [Model downloads](#model-downloads) · [Try dubbing](#try-dubbing) ·
[Windows autostart](#windows-autostart) · [Server settings](#server-settings)

## Linux

Install Python 3 with `venv` and `pip` support. From the repository root, create a
virtual environment and install the CPU version of PyTorch before the other packages.

```sh
cd tools/silero
python3 -m venv .venv
.venv/bin/python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python server.py
```

Wait for `Running on http://127.0.0.1:5011`, then [try dubbing](#try-dubbing).
Press **Ctrl+C** to stop. On subsequent runs, use just `.venv/bin/python server.py`
from this directory.

## Windows

Install [uv](https://docs.astral.sh/uv/) with `winget install astral-sh.uv`.
Open a new PowerShell window at the repository root and run the following commands.

```powershell
Set-Location tools\silero
uv venv --python 3.12 .venv
uv pip install --python .venv\Scripts\python.exe torch --index-url https://download.pytorch.org/whl/cpu
uv pip install --python .venv\Scripts\python.exe -r requirements.txt
.\start-silero.cmd
```

Wait for `Running on http://127.0.0.1:5011`, then [try dubbing](#try-dubbing).
Press **Ctrl+C** or close the window to stop. Next time, double-click
[start-silero.cmd](start-silero.cmd). It checks the health endpoint first and
skips startup if a server is already responding.

## Model downloads

On first launch, Silero downloads `latest_silero_models.yml` from GitHub and
`v5_6_ru.pt` from `models.silero.ai`. If the download times out or the TLS connection
closes early, check access to those hosts and restart the server.

If you already have a trusted copy of the same model from another Silero installation,
you can reuse it. With the server stopped, copy `v5_6_ru.pt` into the appropriate
directory, creating the `model` folder if necessary.

- **Linux** uses `.venv/lib/python3.X/site-packages/silero/model/`. Replace `3.X` with
  your Python version, such as `3.14`.
- **Windows** uses `.venv\Lib\site-packages\silero\model\`.

The server still needs the model list in `tools/silero`. If GitHub is also unavailable,
copy `latest_silero_models.yml` from the same installation, then restart the server.

## Try dubbing

1. Open [the health endpoint](http://127.0.0.1:5011/health) in your browser.
   Look for `"model": "v5_6_ru"` and `"voices": 5`.
2. In Local Translator, open **Settings → Video dubbing**. Click **Check**, choose
   a **Voice**, click **Listen** to preview it and click **Save**.
3. With [llama.cpp running](../../README.md#get-started), open a YouTube video
   with captions and click **Translate** in the player. The adjacent menu controls
   original audio volume, speech speed-up and Russian subtitles.

## Windows autostart

To start Silero at sign-in without a window, run this once from `tools\silero`
in PowerShell. It creates the **Silero TTS** scheduled task and starts the server.

```powershell
powershell -ExecutionPolicy Bypass -File .\install-autostart.ps1
```

The task runs [silero-serve.cmd](silero-serve.cmd) and rewrites `silero.log` on
each start. Use these commands individually from the same directory.

```powershell
# Follow the log
Get-Content .\silero.log -Wait

# Stop this environment’s Python server
Get-Process python | Where-Object { $_.Path -like "$PWD\.venv\*" } | Stop-Process

# Start the task again
Start-ScheduledTask "Silero TTS"

# Stop the server and remove the task
powershell -ExecutionPolicy Bypass -File .\install-autostart.ps1 -Remove
```

### When WSL is running

If you run Silero in both WSL and Windows, requests to port 5011 may reach the
other instance. The scheduled task skips the manual launcher’s port check.
Check [the active model and default rate](http://127.0.0.1:5011/health), then
identify the listener in PowerShell.

```powershell
Get-NetTCPConnection -LocalPort 5011 -State Listen | Select-Object LocalAddress, OwningProcess
```

If `wslrelay.exe` owns the port, check the server inside WSL. Keep one instance
running on that port. If `default_rate` is missing, restart with the current
[server.py](server.py) to enable speech rate changes.

## Server settings

[server.py](server.py) lists the `SILERO_*` environment variables and their defaults.
For example, to change the default voice on Linux, run
`SILERO_VOICE=baya .venv/bin/python server.py`. On Windows, add `set SILERO_VOICE=baya`
before the Python command in the launcher you use. Restart the server after changes.

If you set `SILERO_PORT`, update **Silero address** in the extension and the port
in the Windows launcher’s health check.

| Request | Response |
| --- | --- |
| `GET /health` | Model, voice count, default voice and rate, device, language, sample rate and accentor status. |
| `GET /voices` | Voice names and rates with their defaults. |
| `POST /synthesize` | Send JSON such as `{"text":"Привет!","voice":"aidar","rate":"medium"}`. Returns mono WAV at 48 kHz by default, HTTP 204 for no words or HTTP 404 for an unknown voice or rate. |

Both `voice` and `rate` are optional. Available rates are `x-slow`, `slow`,
`medium`, `fast` and `x-fast`.

To update the Windows packages, run
`uv pip install --python .venv\Scripts\python.exe -U -r requirements.txt`.
To uninstall, stop the server, remove any scheduled task and delete the `.venv`
directory in `tools/silero`.

**Maintainers.** Keep `server.py` and `requirements.txt` in sync with their copies
in `sup/optional/voice/silero` when maintaining both projects.
