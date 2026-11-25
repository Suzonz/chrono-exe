/**
 * @file src/lib/extensionBridge.ts
 * @description Lets an open dashboard ask the Chrome extension to press play
 * when the server is off. Only the extension can start the server (through
 * the native launcher), and it accepts these messages from local pages only
 * (`externally_connectable` in extension/manifest.json).
 */

/** Fixed by the public `key` in extension/manifest.json. */
export const EXTENSION_ID = "mhakfepffihbnhfkpaeanlicaljdffmc";

interface ChromeRuntime {
  sendMessage: (extensionId: string, message: unknown, callback: (reply: unknown) => void) => void;
  lastError?: { message?: string };
}

function runtime(): ChromeRuntime | null {
  const chrome = (globalThis as { chrome?: { runtime?: Partial<ChromeRuntime> } }).chrome;
  return typeof chrome?.runtime?.sendMessage === "function" ? (chrome.runtime as ChromeRuntime) : null;
}

/** True when Chrome exposes a way to reach an extension from this page. */
export function canReachExtension(): boolean {
  return runtime() !== null;
}

/** Asks the extension to start tracking, which boots the server first. */
export function startThroughExtension(): Promise<{ ok: true } | { ok: false; error: string }> {
  const chrome = runtime();
  if (!chrome) return Promise.resolve({ ok: false, error: "Press play in the Chrome extension." });
  return new Promise((resolve) => {
    chrome.sendMessage(EXTENSION_ID, { type: "chrono:control", action: "start" }, (reply) => {
      const answer = reply as { ok?: boolean; error?: string | null } | undefined;
      if (chrome.lastError || !answer) resolve({ ok: false, error: "Extension not found. Reload it in chrome://extensions." });
      else if (answer.ok) resolve({ ok: true });
      else resolve({ ok: false, error: answer.error ?? "The server did not start." });
    });
  });
}
