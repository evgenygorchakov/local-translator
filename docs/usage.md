# Local Translator usage guide

[Back to the README](../README.md)

Use this guide to configure optional features and understand what each conversation keeps,
sends and clears.

[Settings](#settings) · [Page questions](#page-questions) ·
[Text workspace](#text-workspace) · [Web search](#web-search) · [YouTube dubbing](#youtube-dubbing) ·
[Context and usage](#context-length-and-usage)

## Settings

The popup saves the model, **Show Ask** and **Translation instructions** as you edit them.
On the Settings page, press **Save** to apply your changes.

### Translation instructions

Edit the text above **Translate page** to change the translation style. For example, add
“Leave framework names in English.” You can write in your own language. The extension adds
the target language, formatting rules and response format automatically.

Your instructions apply across tabs to page translation and **Translate selection**.
Summary, Ask, Text workspace and dubbing use their own instructions. Editing the field
doesn't retranslate text already on the page.

Choose **↺ Reset** to restore the default immediately, or clear the field and reopen
the popup. An existing **Advanced** prompt appears in this field after an upgrade.

### Window sizes

Click **↔** to switch between compact and wide. Drag the left edge of the popup to
choose a width. Its instructions field grows from three to eight lines, then scrolls.

Drag the header of the **Summary / Ask** or **Show Ask** panel to move it. Drag any
edge or corner to resize it. Each panel and the popup remember their own size.

### Connect to llama.cpp

Open the gear icon in the popup. Under **llama.cpp**, enter the server address as seen
from the browser. The default is `http://127.0.0.1:9931`. If the browser and Llama app
both run in Windows, use that address even when the extension files are in WSL.
An address ending in `/v1` also works.

If you started the server with `--api-key`, enter the same key in **API key (optional)**.
Leave the field empty for a server that accepts requests without a key. **Check** tests
the address and key currently in the form. Grant access to the server if prompted, then
click **Save** to use the connection from the popup.

Local Translator supports a standalone model and llama.cpp’s router mode. With models in the
local cache, `llama serve --port 9931` starts the router and the selected model loads
when you use it. [Llama API guide](https://llama.app/docs/api)

### Choose a model and language

When no model is saved, a successful popup connection check selects and saves the first
available model alphabetically. An existing choice stays selected even if that model is
missing from the server: choose a replacement manually. A failed connection or an empty
model list does not change the saved choice.

**Translation language** controls translations and the response language for summaries and
questions. Russian is the default. Text workspace also uses this language for explanations
and rewrites, unless the question explicitly requests another language. YouTube dubbing
always uses Russian.

If you upgraded from the Ollama version, Local Translator resets the server address and model.
Your language, prompts, Silero and SearXNG settings carry over. Reload the
extension and open the popup to choose a llama.cpp model.

### Reasoning

Under **Settings → Reasoning**, choose **Off** (the default), **Low**, **High** or **XHigh**
for each group and press **Save**.

- **Translation** applies to pages, selected text and subtitle translation for dubbing.
- **Summaries and questions** applies to page and video summaries, Ask and Text workspace.

Higher levels can increase response time and use more of the context window. To keep page
translation fast while giving summaries more time, leave **Translation** off and try **Low**
for **Summaries and questions**. If llama.cpp reports that the model lacks the selected
level, the extension requests reasoning without specifying a level. If the server only
reports this when it rejects a request, the extension retries once without the level.
Models without reasoning support may ignore the setting.

For requests with a fixed output limit, the extension asks llama.cpp to spend at most
half of that limit on reasoning. Support depends on the model and server. If a long
summary stops while taking notes, choose **Retry** to resume from the interrupted part.
The extension keeps separate notes for each reasoning level.

## Page questions

Open **Summary** for a summary and follow-up questions, or **Ask** to go directly to questions.
On a YouTube video, the panel reads the captions. Choose **Short** or **Detailed** to
change the summary length. Each question field keeps its own conversation.

| Field | Sources available to the answer |
| --- | --- |
| **Ask about the page…** | The source text only. |
| **Ask freely…** | The source text, the model's knowledge and reasoning, plus search excerpts when needed and available. |

Each field uses the selected llama.cpp model and response language, and has its own history
and context indicator. Translation, summarization and intermediate page-reading requests
do not overwrite those indicators.

**Reset** in the Summary / Ask panel clears both histories, both indicators and their
warnings. To clear conversations in all open Summary / Ask and Text workspace panels,
use **Reset context** in the extension popup.

## Text workspace

Work with a selected passage without opening a separate page conversation. Select
**Show Ask** in the extension popup and grant website access when
the browser asks. The switch is off by default and applies immediately to open and future
HTTP(S) pages.

### Open and use the panel

1. Select ordinary page text. **✦ Ask** appears beside the pointer where the selection ends,
   moves inward near window edges and follows the text when you scroll. Keyboard selections
   place it beside the selected text.
2. Hover over **✦ Ask** to reveal the panel. Click the button or press **Alt+Enter** while it
   is visible to focus the question field.
3. Ask a question, or click **Translate**, **Explain** or **Summarize** to send a request
   immediately. **Enter** sends; **Shift+Enter** inserts a line break.
4. Read the streaming answer. Use **Stop** to cancel, **Copy** to copy the answer and its
   source links, or **Reset** to clear the conversation while keeping the selection.

Selecting or hovering alone sends no request. Requests contain the selection and the
panel's completed questions and answers, along with search excerpts when web search is
used. Follow-up questions retain references from earlier answers.

### Conversation lifetime

Each selection starts an independent conversation. History stays in memory, never on disk,
and is not shared with translations or either page-question field. The panel uses the same
selected model and llama.cpp context setting as the rest of the extension.

**Closing the panel discards its conversation.** Escape, ×, a click outside, selecting
another passage or disabling the mode cancels the request and clears the history. Stop and
closing also cancel an in-progress search. Reset keeps the selection for a new conversation.

### Appearance and supported pages

The extension uses blue accents in both light and dark mode. Animations respect
reduced-motion preferences.

The automatic button works on ordinary page text, not form fields or editable areas.
Browser internal pages, extension stores and the built-in PDF viewer do not allow this UI.

### Limits

| Item | Limit |
| --- | --- |
| Selected passage | 12,000 characters |
| Question | 2,000 characters |
| Retained history | Up to 24 complete exchanges and 64,000 characters, subject to the model's context budget |

An oversized selection is rejected rather than silently shortened. Even a selection below
the character limit may not fit the loaded model's context. Web search reserves room for
results, leaving less room for the passage and history.

The panel warns when older exchanges are omitted, search excerpts are shortened or an
answer reaches its generation limit. Estimates are approximate; llama.cpp's final token counts
appear after a completed answer.

## Web search

Give **Ask freely** and **Text workspace** access to current information through your own
SearXNG server. **Ask about the page…** always uses only the source text.

### Configure SearXNG

1. Run [SearXNG](https://docs.searxng.org/admin/installation.html) at an address reachable
   from the browser. The extension defaults to `http://127.0.0.1:8888`. With Docker, use the
   published host port, not the container name.
2. Enable JSON in SearXNG's `settings.yml`. Merge this into the existing `search` section,
   then restart SearXNG:

   ```yaml
   search:
     formats:
       - html
       - json
   ```

3. Select a llama.cpp model that supports tools and set context length to at least **8192**
   in llama.cpp.
4. The default address works automatically. For a custom address, enter it in Settings,
   press **Save** and grant access when prompted. You can save it while SearXNG is offline.
   **Check** runs a sample JSON search against the address in the field.

You can open the panel before starting SearXNG. Ordinary questions still work. If a
lookup fails before any sources arrive, the panel shows the reason. Start SearXNG
and ask again in the same conversation. If a later lookup fails, the model can finish
its answer using the sources already found for that question.

### What search sends and returns

The model decides when to search. Translation, rewriting, explanations and simple questions
can be answered without a search. While searching, the panel displays the query; answers
include numbered references and clickable sources.

- Search queries go to your SearXNG server and its configured search engines. Your selected
  llama.cpp model generates the answer. No cloud model or cloud search API key is used.
- The model receives search excerpts, not full page downloads. SearXNG does not provide
  `web_fetch` here.
- Each question permits up to 6 tool calls across 3 rounds. Retrieved text is limited to
  fit the available context.

### Search errors

| Error or symptom | Check |
| --- | --- |
| HTTP 403 | JSON output may be disabled. Check `search.formats` and the [SearXNG Search API](https://docs.searxng.org/dev/search_api.html). |
| HTTP 429 | Requests are being rate limited. |
| Few or no results | Individual engines may have CAPTCHA challenges or rate limits even when the JSON API works. |
| Permission error | Save the search settings again and grant access to the server address. |
| Tool or context error | For web answers, choose a model with tool support and at least 8192 context tokens. |

## YouTube dubbing

1. Start the Silero speech server. Its default address is `http://127.0.0.1:5011`.
   [Silero installation and startup](../tools/silero/README.md#windows)
2. In **Settings → Video dubbing**, use **Check** beside **Silero address** to test the
   connection. Choose a **Voice**, preview it with **Listen** and click **Save**.
3. Open a YouTube video with captions and click **Translate** in the player. Use the menu
   beside **Translate** to adjust the original audio volume, speech speed-up and Russian
   subtitles.

Local Translator translates the captions with your selected llama.cpp model and sends the
translated lines to Silero for speech. Dubbing always uses Russian.

## Context length and usage

Increase context length when you need room for longer passages, conversation history or
search results. Choose the context window in **Llama app** before starting the model, or
use `llama serve -c 16384` when starting a server from a terminal. The extension does not
override the server's context size.

The extension reads the actual context available to one request from
`/props?model=…` (`default_generation_settings.n_ctx`). In router mode, this also loads
the selected model on demand. It does not use the model's training context limit, which
can be much larger than the allocated window. Restart or reload the model after changing
its server configuration; the next operation reads the new capacity. The popup displays
context recorded by those operations. Opening it, pressing **⟳**, or selecting a model
checks the server and model list without loading a model into memory.

### Read the indicators

**Context: used / total tokens · percent** shows the final request's input plus generated
tokens, including thinking, as reported by llama.cpp. History is already included in the input;
independent requests and intermediate web tool calls are not added together. Hover over the
indicator for the input/output breakdown.

- Each question field tracks its own conversation. The popup has a separate counter for
  the last completed request across operations.
- The block is hidden until both usage and capacity are available. During generation or
  after an interrupted attempt, it stays hidden until a final response completes. Errors
  do not add partial answers to history.
- A request can process more tokens than the window retains. The count and percentage show
  that overflow; the meter stops at 100%.

The **estimated history budget** describes room available for conversation history after
allowing for source text, prompts, an answer and search results. Page conversations estimate
3 characters per token; Text workspace uses a more conservative estimate for non-ASCII
text. For long pages, the smallest budget across page-reading and final-answer steps is
used. After a reply, the estimate includes that reply for the next turn.

Warnings appear at 80% of the context or history budget. If request preparation omits old
messages, shortens earlier answers or trims search text, its warning persists even at low
usage, after retries and after stopping. It is shown with the context block when usage is
available. The next question and the model's tokenizer can change the actual fit.

### Reset without losing the source

**Reset context** in the popup clears conversations, usage counters, warnings and cached
summary notes across open Summary / Ask and Text workspace panels. It cancels pending
answers and keeps the source text, selected passage and loaded model available.

Page translation and dubbing continue. Their next completed request can update the popup
counter again. To cancel model work, use the popup's **Stop** button or **Alt+Shift+S**.
In router mode, Stop also unloads the models used by the extension. A standalone server
has no model-unload API: requests stop, but the model stays in memory until you stop its
server in Llama app or close the server process. The popup reports this when you press Stop.
Stop is available whenever a model is selected, even with no requests running. Closing
the popup or browser does not unload a model already loaded in the separate server.

### Source limits and slow requests

| Operation | Limit |
| --- | --- |
| Selection translation | 5,000 characters |
| Source text for summaries and page questions | 150,000 characters |
| Summaries, page questions and Text workspace | At least 2048 context tokens |
| Automatic web search | At least 8192 context tokens and a model with tool support |

While loading a model or waiting for a chat response to begin, the extension checks llama.cpp
via `/health` every 30 seconds and allows 10 seconds for each check. HTTP 503 while loading
is treated as a live server. Each model context check has a five-minute limit. If it fails,
Local Translator reports the error so you can retry when ready. Stop cancels the wait immediately.
