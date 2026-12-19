import "../config.js";

export const CONFIG = globalThis.__ollamaTranslator.textWorkspaceConfig;

export async function isWorkspaceEnabled() {
  const stored = await chrome.storage.local.get(CONFIG.enabledKey);
  return stored[CONFIG.enabledKey] === true;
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
