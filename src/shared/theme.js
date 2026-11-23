// Общая тема extension pages и закрытых shadow roots. Без зависимостей от отдельных функций.
(() => {
  const ns = (globalThis.__ollamaTranslator ??= {});
  if (ns.uiTheme) return;

  const colors = Object.freeze([
    { id: "orange", label: "Orange", fill: "#f76b4f", ink: "#a8321b" },
    { id: "amber", label: "Amber", fill: "#e8ac26", ink: "#805500" },
    { id: "green", label: "Green", fill: "#51b879", ink: "#216d3f" },
    { id: "teal", label: "Teal", fill: "#38b8ae", ink: "#176b65" },
    { id: "blue", label: "Blue", fill: "#71a5f8", ink: "#2458a8" },
    { id: "violet", label: "Violet", fill: "#b08af0", ink: "#6734a6" },
    { id: "rose", label: "Rose", fill: "#ed85ae", ink: "#9b2856" },
  ].map(Object.freeze));
  const color = (value) => colors.find(({ id }) => id === value) ?? colors[0];
  const colorKey = "textWorkspaceColor";
  const BASE = `
    :root, :host {
      --bg: #fff; --fg: #27272a; --muted: #54545b; --line: #dedee3;
      --surface: #f4f4f6; --accent: var(--accent-ink); --error: #c12f4b;
      --ok: #216d3f; --warn: #805500; --hint-bg: #fff6e3;
      --tint: color-mix(in srgb, var(--accent-fill) 12%, var(--bg));
      --button-fg: #231f20;
      --button-hover: color-mix(in srgb, var(--accent-fill) 88%, white);
      --border: var(--line); --btn-hover: var(--surface);
      --panel-shadow: 0 16px 48px #00000029, 0 2px 8px #00000014;
      --ui-font: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      color-scheme: light;
    }
    @media (prefers-color-scheme: dark) {
      :root, :host {
        --bg: #232326; --fg: #f7f7fa; --muted: #c4c4cc; --line: #444449;
        --surface: #2f2f33; --error: #ff94a5; --ok: #8bdaa8; --warn: #e8c276;
        --hint-bg: #363022;
        --accent: color-mix(in srgb, var(--accent-fill) 85%, white);
        --tint: color-mix(in srgb, var(--accent-fill) 16%, var(--bg));
        color-scheme: dark;
      }
    }
    *, *::before, *::after { box-sizing: border-box; }
    [hidden] { display: none !important; }
    input, meter { accent-color: var(--accent); }
    meter::-webkit-meter-bar { border: 0; border-radius: 3px; background: var(--line); }
    meter::-webkit-meter-optimum-value { background: var(--accent); }
    meter::-moz-meter-bar { background: var(--accent); }
    a { color: var(--accent); text-underline-offset: 3px; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation: none !important; transition: none !important; }
    }
    @media (forced-colors: active) {
      button, input, select, textarea { border: 1px solid ButtonText; }
    }
  `;

  let sheet = null;
  function render(selected) {
    sheet.replaceSync(`${BASE}
      :root, :host { --accent-fill: ${selected.fill}; --accent-ink: ${selected.ink}; }`);
  }

  function attach(root) {
    if (!sheet) {
      sheet = new CSSStyleSheet();
      render(colors[0]);
      // Первое чтение не должно затирать более свежее изменение цвета.
      let colorChanged = false;
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== "local" || !(colorKey in changes)) return;
        colorChanged = true;
        render(color(changes[colorKey].newValue));
      });
      chrome.storage.local.get({ [colorKey]: colors[0].id }).then((stored) => {
        if (!colorChanged) render(color(stored[colorKey]));
      }).catch(() => { /* После перезагрузки расширения остаётся тема по умолчанию. */ });
    }
    if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  }

  ns.uiTheme = Object.freeze({ colors, color, attach });
})();
