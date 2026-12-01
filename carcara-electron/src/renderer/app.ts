import { createActivityConsole } from "./components/activity-console.js";
import { createConfirmDialog } from "./components/confirm-dialog.js";
import { createPanel, showPanel } from "./components/panel.js";
import { createRail } from "./components/rail.js";
import { createStageHeader } from "./components/stage-header.js";
import { bindTiles, setTilesDisabled } from "./components/tile.js";
import { carcaraApi } from "./lib/api.js";
import {
  applyDocumentLang,
  persistLang,
  t,
  type Lang,
} from "./lib/i18n.js";
import type { AppContext, ViewId } from "./lib/types.js";
import { APP_VERSION } from "./lib/version.js";
import { getView, views } from "./views/index.js";

export type MountOptions = {
  /** Preserve active view when remounting after a language change. */
  view?: ViewId;
  /** Skip the welcome log line (used on lang remount). */
  quiet?: boolean;
};

/** Views that keep the Activity console open without an action. */
const CONSOLE_DEFAULT_ON = new Set<ViewId>(["sistema"]);

export function mountApp(root: HTMLElement, options: MountOptions = {}): void {
  applyDocumentLang();

  let currentView: ViewId = options.view ?? "sistema";
  let actionBusy = false;
  /** After a helper run, keep console open on the quiet view until the next navigate. */
  let consoleSticky = false;
  /** Manual Ctrl+' hide — wins over view defaults until toggle/navigate/action. */
  let consoleHidden = false;

  const skip = document.createElement("a");
  skip.className = "skip-link";
  skip.href = "#main";
  skip.textContent = t("skip.link");

  const shell = document.createElement("div");
  shell.className = "shell";

  const stage = document.createElement("div");
  stage.className = "stage";

  const header = createStageHeader();
  const main = document.createElement("main");
  main.id = "main";
  main.className = "stage__body";

  const panels = new Map<ViewId, HTMLElement>();
  for (const view of views) {
    const panel = createPanel(view.id, view.render(), view.id === currentView);
    panels.set(view.id, panel);
    main.append(panel);
  }

  const console = createActivityConsole(() => {
    header.setStatus(t("status.ready"), "idle");
  });
  const dialog = createConfirmDialog();

  function syncConsoleVisibility(): void {
    if (consoleHidden) {
      console.setVisible(false);
      return;
    }
    const show =
      CONSOLE_DEFAULT_ON.has(currentView) || actionBusy || consoleSticky;
    console.setVisible(show);
  }

  function toggleConsole(): void {
    if (console.isVisible()) {
      consoleHidden = true;
      consoleSticky = false;
    } else {
      consoleHidden = false;
      consoleSticky = true;
    }
    syncConsoleVisibility();
  }

  const ctx: AppContext = {
    appendLog: (text) => console.append(text),
    setStatus: (text, kind) => header.setStatus(text, kind),
    setBusy: (busy) => setTilesDisabled(main, busy),
    askConfirm: (message) => dialog.ask(message),
    async runAction(action, confirmMsg) {
      if (confirmMsg) {
        const ok = await dialog.ask(confirmMsg);
        if (!ok) {
          header.setStatus(t("status.cancelled"), "idle");
          return;
        }
      }

      actionBusy = true;
      consoleHidden = false;
      consoleSticky = true;
      syncConsoleVisibility();
      ctx.setBusy(true);
      header.setStatus(t("status.busy"), "busy");
      console.append(`$ carcara ${action}\n`, "cmd");

      try {
        let sawChunk = false;
        const result = await carcaraApi().runHelper(action, {
          onStatus: (status) => {
            if (status.phase === "elevating") {
              console.append(t("console.awaitingAuth"), "info");
            }
          },
          onChunk: (chunk) => {
            sawChunk = true;
            console.append(
              chunk.text,
              chunk.stream === "stderr" ? "error" : "default",
            );
          },
        });
        // Fallback if an older preload did not stream (or empty privileged fail).
        if (!sawChunk) {
          if (result.stdout) console.append(result.stdout);
          if (result.stderr) console.append(result.stderr, "error");
        }
        const code = result.code ?? 1;
        console.append(`[exit ${code}]\n`);
        if (code === 0) header.setStatus(t("status.ok"), "ok");
        else header.setStatus(`${t("status.err")} (${code})`, "err");
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.append(`[erro] ${msg}\n`, "error");
        header.setStatus(t("status.err"), "err");
      } finally {
        actionBusy = false;
        ctx.setBusy(false);
        syncConsoleVisibility();
      }
    },
  };

  bindTiles(main, (action, confirm) => {
    void ctx.runAction(action, confirm);
  });

  function navigate(id: ViewId): void {
    currentView = id;
    // Quiet views start without the console; Sistema always shows it.
    if (!actionBusy) {
      consoleSticky = false;
      consoleHidden = false;
    }
    const view = getView(id);
    header.setMeta(view.getMeta());
    showPanel(panels, id);
    rail.setActive(id);
    syncConsoleVisibility();
  }

  function onLangChange(lang: Lang): void {
    persistLang(lang);
    mountApp(root, { view: currentView, quiet: true });
  }

  const rail = createRail(navigate, { onLangChange });

  stage.append(header.root, main, console.root);
  shell.append(rail.root, stage);
  root.replaceChildren(skip, shell, dialog.root);

  header.setStatus(t("status.ready"), "idle");
  navigate(currentView);
  if (!options.quiet) {
    console.append(t("ready.log", { version: APP_VERSION }), "info");
  }

  const api = carcaraApi();
  api.onToggleConsole?.(() => {
    toggleConsole();
  });
  api.onNavigate?.((view) => {
    if (
      view === "sistema" ||
      view === "software" ||
      view === "dotfiles" ||
      view === "sobre"
    ) {
      navigate(view);
    }
  });
}
