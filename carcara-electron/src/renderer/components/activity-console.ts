import { highlightLogLine, type LogKind } from "../lib/log-highlight.js";
import { t } from "../lib/i18n.js";

const CONSOLE_H_KEY = "carcara.consoleHeightPx";
const CONSOLE_H_MIN = 120;
const CONSOLE_H_MAX_VH = 0.62;

export type ActivityConsoleHandle = {
  root: HTMLElement;
  append: (text: string, kind?: LogKind) => void;
  clear: () => void;
  setVisible: (visible: boolean) => void;
  isVisible: () => boolean;
};

function clampConsoleHeight(px: number): number {
  const max = Math.floor(window.innerHeight * CONSOLE_H_MAX_VH);
  return Math.max(CONSOLE_H_MIN, Math.min(max, Math.round(px)));
}

function readStoredHeight(): number | null {
  try {
    const raw = localStorage.getItem(CONSOLE_H_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? clampConsoleHeight(n) : null;
  } catch {
    return null;
  }
}

function persistHeight(px: number): void {
  try {
    localStorage.setItem(CONSOLE_H_KEY, String(px));
  } catch {
    /* ignore quota / private mode */
  }
}

function applyStageConsoleHeight(px: number): void {
  const stage = document.querySelector(".stage") as HTMLElement | null;
  if (stage) stage.style.setProperty("--console-h", `${px}px`);
}

/**
 * Live Activity console — Terminal Replay visual language (React Bits Pro),
 * adapted to vanilla TS + Dracula tokens (no React / shadcn).
 */
export function createActivityConsole(
  onClear?: () => void,
): ActivityConsoleHandle {
  const section = document.createElement("section");
  section.className = "console console--replay";
  section.setAttribute("aria-labelledby", "log-title");
  section.title = t("console.toggleHint");

  const resize = document.createElement("button");
  resize.type = "button";
  resize.className = "console__resize";
  resize.setAttribute("aria-label", t("console.resizeAria"));
  resize.title = t("console.resizeAria");

  const chrome = document.createElement("div");
  chrome.className = "console__chrome";

  const dots = document.createElement("div");
  dots.className = "console__dots";
  dots.setAttribute("aria-hidden", "true");
  for (const tone of ["close", "min", "max"] as const) {
    const dot = document.createElement("span");
    dot.className = `console__dot console__dot--${tone}`;
    dots.append(dot);
  }

  const heading = document.createElement("h2");
  heading.id = "log-title";
  heading.className = "console__title";
  heading.textContent = t("console.windowTitle");

  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "console__clear";
  clearBtn.id = "btn-clear-log";
  clearBtn.setAttribute("aria-label", t("console.clearAria"));
  clearBtn.textContent = t("console.clear");

  const frame = document.createElement("div");
  frame.className = "console__frame";

  const scroll = document.createElement("div");
  scroll.className = "console__scroll";
  scroll.id = "log";
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "log");
  scroll.setAttribute("aria-live", "polite");

  let lineNo = 0;
  let pending = "";

  function syncFade(): void {
    section.classList.toggle("is-scrolled", scroll.scrollTop > 4);
  }

  function addCopyButton(row: HTMLElement, text: string): void {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "console__copy";
    btn.setAttribute("aria-label", t("console.copyAria"));
    btn.title = t("console.copy");
    btn.textContent = t("console.copy");
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      void navigator.clipboard.writeText(text).then(
        () => {
          btn.textContent = t("console.copied");
          window.setTimeout(() => {
            btn.textContent = t("console.copy");
          }, 1200);
        },
        () => {
          btn.textContent = t("console.copyFail");
          window.setTimeout(() => {
            btn.textContent = t("console.copy");
          }, 1200);
        },
      );
    });
    row.append(btn);
  }

  function addLine(line: string, kind: LogKind): void {
    lineNo += 1;
    const row = document.createElement("div");
    row.className = "console__row";
    if (kind === "cmd" || /^\s*\$\s/.test(line)) {
      row.classList.add("console__row--cmd");
    }

    const ln = document.createElement("span");
    ln.className = "console__ln";
    ln.textContent = String(lineNo);
    ln.setAttribute("aria-hidden", "true");

    const code = document.createElement("span");
    code.className = "console__code";

    if (kind === "cmd" || /^\s*\$\s/.test(line)) {
      const prompt = document.createElement("span");
      prompt.className = "console__prompt";
      prompt.setAttribute("aria-hidden", "true");
      prompt.textContent = "❯";
      const body = document.createElement("span");
      body.className = "console__cmd-text";
      body.innerHTML = highlightLogLine(line.replace(/^\s*\$\s*/, ""), "cmd");
      code.append(prompt, body);
      addCopyButton(row, line.replace(/^\s*\$\s*/, "").trim() || line);
    } else {
      code.innerHTML = highlightLogLine(line, kind);
    }

    row.prepend(ln, code);
    scroll.append(row);
  }

  function append(text: string, kind: LogKind = "default"): void {
    const chunk = pending + text;
    const parts = chunk.split("\n");
    pending = parts.pop() ?? "";
    for (const line of parts) {
      addLine(line, kind);
    }
    scroll.scrollTop = scroll.scrollHeight;
    syncFade();
  }

  function clear(): void {
    scroll.replaceChildren();
    lineNo = 0;
    pending = "";
    syncFade();
  }

  clearBtn.addEventListener("click", () => {
    clear();
    onClear?.();
  });

  scroll.addEventListener("scroll", syncFade, { passive: true });

  // Drag resize (Terminal Replay height control → live console)
  let dragging = false;
  let startY = 0;
  let startH = 0;

  const onMove = (ev: PointerEvent): void => {
    if (!dragging) return;
    const next = clampConsoleHeight(startH + (startY - ev.clientY));
    applyStageConsoleHeight(next);
  };

  const onUp = (ev: PointerEvent): void => {
    if (!dragging) return;
    dragging = false;
    resize.releasePointerCapture(ev.pointerId);
    section.classList.remove("is-resizing");
    const stage = document.querySelector(".stage") as HTMLElement | null;
    const raw = stage?.style.getPropertyValue("--console-h") ?? "";
    const px = Number.parseInt(raw, 10);
    if (Number.isFinite(px)) persistHeight(px);
  };

  resize.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0) return;
    dragging = true;
    startY = ev.clientY;
    const stage = document.querySelector(".stage") as HTMLElement | null;
    const computed =
      stage != null
        ? Number.parseInt(getComputedStyle(stage).getPropertyValue("--console-h"), 10)
        : NaN;
    startH = Number.isFinite(computed) ? computed : section.getBoundingClientRect().height;
    section.classList.add("is-resizing");
    resize.setPointerCapture(ev.pointerId);
  });
  resize.addEventListener("pointermove", onMove);
  resize.addEventListener("pointerup", onUp);
  resize.addEventListener("pointercancel", onUp);

  chrome.append(dots, heading, clearBtn);
  frame.append(scroll);
  section.append(resize, chrome, frame);

  function ensureHeight(): void {
    const stage = section.closest(".stage") as HTMLElement | null;
    const raw = stage?.style.getPropertyValue("--console-h") ?? "";
    if (Number.parseInt(raw, 10)) return;
    const stored = readStoredHeight();
    applyStageConsoleHeight(
      stored ?? clampConsoleHeight(Math.floor(window.innerHeight * 0.28)),
    );
  }

  function setVisible(visible: boolean): void {
    section.hidden = !visible;
    const stage = section.closest(".stage") as HTMLElement | null;
    stage?.classList.toggle("stage--console-off", !visible);
    if (visible) {
      ensureHeight();
      queueMicrotask(() => {
        scroll.scrollTop = scroll.scrollHeight;
        syncFade();
      });
    }
  }

  function isVisible(): boolean {
    return !section.hidden;
  }

  const stored = readStoredHeight();
  if (stored != null) {
    // Defer until .stage exists in the DOM (parent appends after create).
    queueMicrotask(() => applyStageConsoleHeight(stored));
  } else {
    queueMicrotask(() => {
      const h = clampConsoleHeight(Math.floor(window.innerHeight * 0.28));
      applyStageConsoleHeight(h);
    });
  }

  return { root: section, append, clear, setVisible, isVisible };
}
