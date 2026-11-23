import "../../shared/theme.js";
import "../config.js";

export const CONFIG = globalThis.__ollamaTranslator.textWorkspaceConfig;
export const DEFAULTS = Object.freeze({
  [CONFIG.enabledKey]: false,
  [CONFIG.colorKey]: CONFIG.defaultColor,
});

export async function getWorkspaceSettings() {
  const stored = await chrome.storage.local.get(DEFAULTS);
  return {
    [CONFIG.enabledKey]: stored[CONFIG.enabledKey] === true,
    [CONFIG.colorKey]: CONFIG.color(stored[CONFIG.colorKey]).id,
  };
}

export async function setWorkspaceEnabled(enabled) {
  // Запрос прав должен происходить непосредственно по клику, до других await.
  if (enabled && !(await chrome.permissions.request({ origins: CONFIG.origins }))) {
    throw new Error("Allow website access to enable Text workspace.");
  }
  await chrome.storage.local.set({ [CONFIG.enabledKey]: enabled });
  try {
    const result = await chrome.runtime.sendMessage({ type: "textWorkspaceSync" });
    if (result?.error) throw new Error(result.error);
  } catch (err) {
    if (enabled) await chrome.storage.local.set({ [CONFIG.enabledKey]: false });
    throw err;
  }
}
