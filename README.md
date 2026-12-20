# Local Translator

Local Translator translates English web pages in place in Chrome and Firefox. Hover over
a sentence to check the original or ask a question without leaving the article. Run
[llama.cpp](https://llama.app/) on your computer to translate and summarize text locally.

- **14 languages.** Translate a whole page or just the text you select. Give the model
  instructions about tone and terminology.
- **Reading help.** Get a short or detailed summary, ask what the author said, or select
  a passage for a separate conversation.
- **YouTube captions.** Summarize a video and ask questions about it. Add Silero to hear
  the captions read aloud in Russian.
- **Web search.** Connect SearXNG to let the model look up current information and link
  to its sources.

![An English paragraph about bees appears above its highlighted Russian translation on hover.](docs/translation.png)

[Get started](#get-started) · [Everyday use](#everyday-use) ·
[Troubleshooting](#troubleshooting) · [Development](#development) · [Usage guide](docs/usage.md)

---

## Get started

You need **Chrome 127+ or Firefox 140+** and a llama.cpp server. You can try translation,
summaries and questions with just one model. SearXNG and Silero are optional.

### 1. Start a model

[Install Llama](https://llama.app/docs/installation) and choose one way to start the server.

**Llama app on macOS or Windows 11.** Open the app from the menu bar or system tray.
Download a recommended model, select it, choose a context window and click
**Chat with the model**. [Llama quickstart with screenshots](https://llama.app/docs/quickstart)

**Terminal on Linux, macOS or Windows.** This example downloads a model on first use
and starts the server. Keep the terminal open while you use the extension.

```sh
llama serve -hf ggml-org/gemma-4-e4b-it-GGUF:Q4_0 --port 9931 -c 8192 --parallel 1
```

If you already have a GGUF file, replace the path below and run this command instead.

```sh
llama serve -m "/path/to/model.gguf" --port 9931 -c 8192 --parallel 1
```

Open [the model list](http://127.0.0.1:9931/v1/models) to check that the server lists
your model. For another address or an API key, use [connection settings](docs/usage.md#connect-to-llamacpp)
after loading the extension.

### 2. Load the extension

[Download the ZIP](https://github.com/evgenygorchakov/local-translator/archive/refs/heads/main.zip)
and extract it, or clone the repository with Git.

```sh
git clone https://github.com/evgenygorchakov/local-translator.git
cd local-translator
```

Keep the folder containing `manifest.json`. The browser loads the files directly.

| Browser | How to load Local Translator |
| --- | --- |
| Chrome | Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and select the folder. |
| Firefox | Open `about:debugging`, choose **This Firefox → Load Temporary Add-on** and select `manifest.json`. Repeat after restarting Firefox. |

### 3. Translate your first page

1. Open an English article and click **Local Translator** in the browser’s extensions menu.
   Look for **OK** and a model name. Use the dropdown to switch models.
2. The default language is **Russian**. To change it, click the gear icon, choose
   **Translation language**, click **Save** and return to the article.
3. Click **Translate page** in the popup. Scroll to translate more text. Hover over a
   translation to read or copy the original. Click **Show original** to restore the page.

For a quick test, select the sentence below on GitHub and right-click it.
With the default language, you should see a result like this.

```text
Select          The meeting starts at noon.
Right-click     Translate selection
Target          Russian
Example result  Встреча начинается в полдень.
```

## Everyday use

| To… | Use… |
| --- | --- |
| Translate a page or restore the original | **Alt+Shift+T** or right-click the page and choose **Translate page / show original**. |
| Change the translation style | Edit **Translation instructions** in the popup. [Examples and scope](docs/usage.md#translation-instructions) |
| Summarize an article or video | **Summary** in the popup, then **Short** or **Detailed**. |
| Ask about an article or video | **Ask** in the popup, then [choose a question field](docs/usage.md#page-questions). |
| Discuss a passage | Enable **Show Ask**, grant website access, select text and hover over **✦ Ask**. [Text workspace](docs/usage.md#text-workspace) |
| Look up current information | Connect [SearXNG](docs/usage.md#web-search), then ask in **Ask freely…** or Text workspace. |
| Listen to a video in Russian | Start [Silero](docs/usage.md#youtube-dubbing), open a captioned YouTube video and click **Translate** in the player. |
| Clear conversations | **Reset** in one panel or **Reset context** across tabs. [What gets cleared](docs/usage.md#reset-without-losing-the-source) |
| Stop model requests | **Stop** in the popup or **Alt+Shift+S**. In router mode this also unloads models used by the extension. |

> **Where your text goes.** The configured llama.cpp server receives text for translation,
> summaries and questions. Web searches send queries to SearXNG and its search engines.
> Dubbing sends translated captions to Silero. [Data and permissions](docs/usage.md#data-and-permissions)

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The popup cannot reach llama.cpp | Start the server, check its address in Settings and press **⟳** in the popup. |
| HTTP 401 | Enter the server key in **Settings → llama.cpp → API key (optional)**, click **Save** and refresh the popup. |
| HTTP 403 from llama.cpp | Copy the extension origin shown in Settings, allow it with `--cors-origins` and restart the server. |
| A model is missing | Serve the model, press **⟳** and choose an available model. |
| A passage shows ⚠ | Hover over the warning to read the error. Click it to retry. |
| A question exceeds the context window | Select less text, reset the conversation or [increase the context length](docs/usage.md#context-length-and-usage). |
| A panel does not open | Try an ordinary web page. Browser settings pages, extension stores and built-in PDF viewers restrict extensions. |
| Search or dubbing fails | Check the relevant server in Settings. [Search errors](docs/usage.md#search-errors) · [Dubbing setup](docs/usage.md#youtube-dubbing) |

## Development

Edit the JavaScript, HTML or CSS, reload the extension in the browser and refresh the
page you’re testing. The extension needs no build step or npm dependencies.

Run the tests from the repository root with Node.js (tested with Node.js 24).

```sh
node --test tests/*.test.mjs
```

Start with [page translation](src/page), [selection translation](src/selection),
[summary and questions](src/summary) or [Text workspace](src/text-workspace).
The [speech server](tools/silero) has its own Python environment.
