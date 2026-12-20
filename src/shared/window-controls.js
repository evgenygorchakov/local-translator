// popup привязан к панели браузера. Две панели внутри страницы можно ещё и двигать.
(() => {
  const ns = (globalThis.__ollamaTranslator ??= {});
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  ns.windowStyle = `
    .head { cursor: move; user-select: none; touch-action: none; }
    .head .toggle-width { font-size: 18px; line-height: 1; width: 28px; height: 28px; padding: 0; }
    .edge { position: absolute; touch-action: none; }
    .panel[hidden] ~ .edge { display: none; }
    .edge.n, .edge.s { left: 10px; right: 10px; height: 7px; cursor: ns-resize; }
    .edge.e, .edge.w { top: 10px; bottom: 10px; width: 7px; cursor: ew-resize; }
    .edge.nw, .edge.se, .edge.ne, .edge.sw { width: 14px; height: 14px; cursor: nwse-resize; }
    .edge.ne, .edge.sw { cursor: nesw-resize; }
    .edge.n, .edge.nw, .edge.ne { top: -3px; }
    .edge.s, .edge.sw, .edge.se { bottom: -3px; }
    .edge.w, .edge.nw, .edge.sw { left: -3px; }
    .edge.e, .edge.ne, .edge.se { right: -3px; }
    .edge.se::after, .edge.sw::after {
      content: ""; position: absolute; top: 0; left: 0; width: 9px; height: 9px;
      background: repeating-linear-gradient(135deg, transparent 0 2px, var(--muted) 2px 3px);
      clip-path: polygon(100% 10%, 100% 100%, 10% 100%);
    }
    .edge.sw::after { left: 5px; transform: scaleX(-1); }
  `;

  function bounds(margin) {
    const view = window.visualViewport;
    const left = (view?.offsetLeft ?? 0) + margin;
    const top = (view?.offsetTop ?? 0) + margin;
    const width = Math.max(1, (view?.width ?? document.documentElement.clientWidth) - 2 * margin);
    const height = Math.max(1, (view?.height ?? window.innerHeight) - 2 * margin);
    return { left, top, width, height, right: left + width, bottom: top + height };
  }

  ns.windowControls = ({ key, panel, host, head, margin, minHeight, toggle, grip, onResize }) => {
    const popup = !host;
    const compact = popup ? 360 : 380;
    const wide = popup ? 540 : 600;
    let width = compact;
    let height = null;
    let position = null;
    let changed = false;

    function save() {
      changed = true;
      chrome.storage.local.set({ [key]: { width, height } }).catch(console.warn);
    }

    // До ручного перемещения оставляем исходную привязку к выделению или правому краю.
    function place() {
      if (!position) return false;
      const area = bounds(margin);
      const left = clamp(position.left, area.left, area.right - panel.offsetWidth);
      const top = clamp(position.top, area.top, area.bottom - panel.offsetHeight);
      host.style.setProperty("right", "auto", "important");
      host.style.setProperty("left", `${left}px`, "important");
      host.style.setProperty("top", `${top}px`, "important");
      return true;
    }

    function render() {
      panel.style.width = `${width}px`;
      if (!popup) {
        const area = bounds(margin);
        panel.style.maxWidth = `${area.width}px`;
        panel.style.maxHeight = `${area.height}px`;
        panel.style.height = height ? `${height}px` : "";
        panel.toggleAttribute("data-sized", Boolean(height));
        place();
      }
      toggle.title = width > compact ? "Compact width" : "Expand width";
      toggle.setAttribute("aria-label", toggle.title);
      onResize?.();
    }

    function bindDrag(handle, direction) {
      let start;
      handle.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || !event.isPrimary || event.target.closest("button")) return;
        event.preventDefault();
        handle.setPointerCapture(event.pointerId);
        start = {
          x: popup ? event.screenX : event.clientX, y: event.clientY,
          rect: (host ?? panel).getBoundingClientRect(),
        };
      });
      handle.addEventListener("pointermove", (event) => {
        if (!start || !handle.hasPointerCapture(event.pointerId)) return;
        const { rect } = start;
        const dx = (popup ? event.screenX : event.clientX) - start.x;
        const dy = event.clientY - start.y;
        changed = true;
        if (popup) {
          width = clamp(rect.width - dx, compact, 800);
        } else {
          const area = bounds(margin);
          position = { left: rect.left, top: rect.top };
          if (direction === "move") {
            position.left += dx;
            position.top += dy;
          } else {
            if (direction.includes("w")) {
              width = clamp(rect.width - dx, compact, rect.right - area.left);
              position.left = rect.right - width;
            } else if (direction.includes("e")) {
              width = clamp(rect.width + dx, compact, area.right - rect.left);
            }
            if (direction.includes("n")) {
              height = clamp(rect.height - dy, minHeight, rect.bottom - area.top);
              position.top = rect.bottom - height;
            } else if (direction.includes("s")) {
              height = clamp(rect.height + dy, minHeight, area.bottom - rect.top);
            }
          }
        }
        render();
      });
      handle.addEventListener("lostpointercapture", () => {
        if (start && direction !== "move") save();
        start = null;
      });
    }

    let observer;
    if (popup) {
      bindDrag(grip, "w");
    } else {
      toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "toggle-width";
      toggle.textContent = "↔";
      head.insertBefore(toggle, head.lastElementChild.matches(".close") ? head.lastElementChild : null);
      bindDrag(head, "move");
      for (const direction of ["n", "s", "e", "w", "nw", "ne", "sw", "se"]) {
        const edge = document.createElement("div");
        edge.className = `edge ${direction}`;
        panel.parentNode.append(edge);
        bindDrag(edge, direction);
      }
      observer = new ResizeObserver(place);
      observer.observe(panel);
      window.addEventListener("resize", render);
      window.visualViewport?.addEventListener("resize", render);
      window.visualViewport?.addEventListener("scroll", place);
    }

    toggle.addEventListener("click", () => {
      width = width > compact ? compact : wide;
      render();
      save();
    });
    render();
    chrome.storage.local.get(key).then((values) => {
      const size = values[key];
      if (changed || !size) return;
      if (Number.isFinite(size.width)) width = clamp(size.width, compact, popup ? 800 : Infinity);
      if (!popup && Number.isFinite(size.height)) height = Math.max(minHeight, size.height);
      render();
    }).catch(console.warn);

    return {
      place,
      dispose() {
        observer?.disconnect();
        window.removeEventListener("resize", render);
        window.visualViewport?.removeEventListener("resize", render);
        window.visualViewport?.removeEventListener("scroll", place);
      },
    };
  };
})();
