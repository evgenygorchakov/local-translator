# Local Translator

Local Translator translates web pages in place and lets you ask questions about what you’re
reading. It runs in Chrome and Firefox and sends the text to the llama.cpp model you
choose. Run the model on your computer to keep the article and your questions there.

- **Translation.** Read in any of 14 target languages. Hover over a translated passage to
  see the original, or translate a single selection from the right-click menu.
- **Page questions.** Summarize an article or a captioned YouTube video. Ask a follow-up
  using the source text, or use **Ask freely…** to draw on the model’s knowledge.
- **Text workspace.** Select a passage and discuss it beside the text. Each selection
  gets its own temporary conversation.
- **Optional services.** Connect SearXNG for web answers with source links, or Silero
  for Russian dubbing of captioned YouTube videos.

Try a selection translation with the default language:

```text
Select          The meeting starts at noon.
Right-click     Translate selection
Target          Russian
Example result  Встреча начинается в полдень.
```

[Get started](#get-started) · [Everyday use](#everyday-use) ·
[Troubleshooting](#troubleshooting) · [Development](#development) · [Usage guide](docs/usage.md)

---

## Get started

You need **Chrome 127+ or Firefox 140+** and a llama.cpp server with a downloaded model.

### 1. Start your model

On macOS or Windows 11, open Llama app from the menu bar or system tray. Download a model,
select it, choose a context window and click **Chat with the model**. Local Translator connects
to `http://127.0.0.1:9931` by default. [Install Llama app](https://llama.app/docs/installation) ·
[Llama quickstart](https://llama.app/docs/quickstart)

On Linux, or if you prefer a terminal, install the Llama CLI from the same installation
guide. To serve a local GGUF model, replace the quoted path with your file and keep the
terminal open:

```sh
llama serve -m "/path/to/model.gguf" --port 9931 -c 8192
```

### 2. Load Local Translator in your browser

Clone the repository, or choose **Code → Download ZIP** on GitHub and extract it.
The browser loads the files directly, so keep the folder after installation.
[Download Local Translator](https://github.com/evgenygorchakov/local-translator)

```sh
git clone https://github.com/evgenygorchakov/local-translator.git
cd local-translator
```

| Browser | How to load the extension |
| --- | --- |
| Chrome | Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and select the folder containing `manifest.json`. |
| Firefox | Open `about:debugging`, choose **This Firefox → Load Temporary Add-on** and select `manifest.json`. Repeat after restarting Firefox. |

### 3. Translate your first page

1. Open an article and click the **Local Translator** icon. When the server is ready, the popup
   shows **OK** and selects a model. You can change the model in the dropdown.
2. Click **Translate page**. Read the translation as you scroll and hover over a passage
   to see its original wording. Click **Show original** to restore the whole page.
3. To change the default language from Russian, open the gear icon in the popup,
   choose **Translation language** and click **Save**.

If you use a different server address or your server requires an API key, enter those in
**Settings → llama.cpp**. Click **Check**, grant access if prompted, then click **Save**.
[Connection settings](docs/usage.md#connect-to-llamacpp)

## Everyday use

| To… | Use… |
| --- | --- |
| Translate a page or restore the original | **Alt+Shift+T** |
| Summarize the current article or video captions | **Summary** in the popup, then **Short** or **Detailed** |
| Ask about a source | **Ask → Ask about the page…** on an article. On YouTube the panel uses the video captions. |
| Ask about a passage | **Show Ask** in the popup or Settings, then allow website access. Select text and hover over **✦ Ask**. [Text workspace controls](docs/usage.md#text-workspace) |
| Look up current information | Configure SearXNG, then ask in **Ask freely…** or Text workspace. [Web search setup](docs/usage.md#web-search) |
| Listen to a video in Russian | Start Silero, open a YouTube video with captions and click **Translate** in the player. [Dubbing setup](docs/usage.md#youtube-dubbing) |
| Clear a conversation | **Reset** in its panel, or **Reset context** in the popup to clear conversations across tabs. [What gets cleared](docs/usage.md#reset-without-losing-the-source) |
| Stop model requests | **Stop** in the popup or **Alt+Shift+S**. In router mode this also unloads models used by Local Translator. |

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The popup cannot reach llama.cpp | Start the server, confirm its address in Settings and press **⟳** in the popup. |
| HTTP 401 | Enter your server’s key in **Settings → llama.cpp → API key (optional)**, click **Save** and refresh the popup. |
| HTTP 403 from llama.cpp | Copy the extension origin shown in Settings, allow it with `--cors-origins` and restart the server. |
| The model list is empty or a saved model is missing | Download and serve a model, press **⟳** and select an available model. |
| A question exceeds the context window | Select less text, reset the conversation or increase the model’s context length. [Context and limits](docs/usage.md#context-length-and-usage) |
| A panel does not open | Try an ordinary web page. Browser settings pages, extension stores and built-in PDF viewers restrict extensions. |
| Search or dubbing fails | Check the relevant server in Settings. [Search errors](docs/usage.md#search-errors) · [Dubbing setup](docs/usage.md#youtube-dubbing) |

## Development

Edit the JavaScript, HTML or CSS, reload the extension from the browser’s extensions page,
then reload the page you’re testing. The extension needs no build step or npm dependencies.

Page and selection translation live in [src/page](src/page) and [src/selection](src/selection).
The other features have their own directories under [src](src). The speech server lives in
[tools/silero](tools/silero).
