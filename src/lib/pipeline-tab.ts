/**
 * Popup-safe external tab for Auth0 → Vercel.
 * Open a blank named window on the user click, then navigate it later
 * (browsers allow that without a second user gesture).
 */

const TAB_NAME = "ap_agent_pipeline";

type ApWindow = Window & {
  __apPipelineTab?: Window | null;
};

function root(): ApWindow {
  return window as ApWindow;
}

/** Call synchronously inside Add teammate / Remove click handlers. */
export function preparePipelineTab(): boolean {
  const w = window.open("about:blank", TAB_NAME);
  root().__apPipelineTab = w;
  if (!w) return false;
  try {
    w.document.open();
    w.document.write(
      `<!doctype html><html><head><title>Agent Passport</title></head>
<body style="margin:0;font-family:ui-sans-serif,system-ui;background:#0a0a0a;color:#fafafa;display:grid;place-items:center;min-height:100vh">
  <p style="opacity:.7;letter-spacing:.04em;font-size:14px">Agent Passport · connecting…</p>
</body></html>`
    );
    w.document.close();
  } catch {
    // cross-origin / restricted — still keep the Window handle
  }
  return true;
}

/** Navigate the prepared tab (or open named tab). Returns false only if blocked. */
export function navigatePipelineTab(url: string): boolean {
  const absolute = url.startsWith("http")
    ? url
    : new URL(url, window.location.origin).href;

  const existing = root().__apPipelineTab;
  if (existing && !existing.closed) {
    try {
      existing.location.href = absolute;
      return true;
    } catch {
      // fall through
    }
  }

  // Named target reuses the same tab without a fresh popup permission in most browsers
  const w = window.open(absolute, TAB_NAME);
  root().__apPipelineTab = w;
  return Boolean(w);
}

/** After Auth0 returns in the pipeline tab, go to Vercel in that same tab. */
export function continuePipelineTabTo(url: string) {
  window.location.assign(url);
}
