import { app, BrowserWindow, ipcMain, nativeImage } from "electron";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
import { installAppMenu, sendToggleConsole } from "./app-menu";
import { env } from "./env";
import { nativeT } from "./native-i18n";
import { openExternalUrl } from "./open-external";
import {
  getLicensePath,
  getRendererDir,
  getRepoRoot,
} from "./paths";
import { runHelperNode } from "./run-helper-node";

/** Display name in dock/task switcher (package.json name stays carcara-electron). */
const APP_DISPLAY_NAME = "Carcará";
app.setName(APP_DISPLAY_NAME);

/** Optional legacy gate. Default off — UI as desktop user; privilege via helper/pkexec. */
function requireRoot(): void {
  if (!env.CARCARA_REQUIRE_ROOT) return;
  const uid = typeof process.getuid === "function" ? process.getuid() : -1;
  if (uid === 0) return;
  console.error("");
  console.error(`[carcara] ${nativeT("main.requireRoot")}`);
  console.error(`[carcara] ${nativeT("main.exiting")}`);
  console.error(`[carcara] ${nativeT("main.useSudo")}`);
  console.error("");
  app.exit(1);
}

/**
 * Resolve window/dock icon. Ubuntu/GNOME often ignore huge PNGs — resize to 256².
 */
function resolveAppIcon(): Electron.NativeImage | undefined {
  const rendererDir = getRendererDir();
  const candidates = [
    path.join(rendererDir, "assets", "logo_moderno_final.png"),
    path.join(rendererDir, "assets", "logo.png"),
    path.join(getRepoRoot(), "assets", "img", "logo_moderno_final.png"),
  ];
  for (const file of candidates) {
    if (!existsSync(file)) continue;
    const raw = nativeImage.createFromPath(file);
    if (raw.isEmpty()) continue;
    const sized = raw.resize({ width: 256, height: 256, quality: "best" });
    return sized.isEmpty() ? raw : sized;
  }
  return undefined;
}

function createWindow(): void {
  const rendererDir = getRendererDir();
  const icon = resolveAppIcon();
  const win = new BrowserWindow({
    width: env.CARCARA_WINDOW_WIDTH,
    height: env.CARCARA_WINDOW_HEIGHT,
    minWidth: env.CARCARA_WINDOW_MIN_WIDTH,
    minHeight: env.CARCARA_WINDOW_MIN_HEIGHT,
    title: nativeT("window.title", { version: app.getVersion() }),
    ...(icon ? { icon } : {}),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (icon && process.platform === "linux") {
    win.setIcon(icon);
  }

  // Main-process shortcut — more reliable than renderer keydown under WSL/IBUS.
  win.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown" || input.isAutoRepeat) return;
    if (!input.control || input.alt || input.meta || input.shift) return;
    const { code, key } = input;
    // Quote/' (requested), Backquote/` (ABNT acute / common terminal key).
    const match =
      code === "Quote" ||
      code === "Backquote" ||
      key === "'" ||
      key === '"' ||
      key === "´" ||
      key === "`";
    if (!match) return;
    event.preventDefault();
    sendToggleConsole(win);
  });

  void win.loadFile(path.join(rendererDir, "index.html"));
}

const ALLOWED_EXTERNAL = new Set([
  "https://cogumm.net/",
  "https://ko-fi.com/cogumm",
  "https://t.me/CoGUMm",
  "https://cogumm.mit-license.org/",
  "https://github.com/cogumm/myLinux",
]);

app.whenReady().then(() => {
  requireRoot();
  installAppMenu();

  // Packaged helper resolves carcara/locales via resources/mylinux.
  process.env.CARCARA_REPO_ROOT = getRepoRoot();
  process.env.CARCARA_LANG = env.CARCARA_LANG;
  process.env.CARCARA_TEST_HOST = env.CARCARA_TEST_HOST;
  process.env.CARCARA_TEST_COUNT = String(env.CARCARA_TEST_COUNT);

  ipcMain.handle("helper:run", async (event, action: string) => {
    if (typeof action !== "string" || !/^[a-z][a-z0-9-]*$/.test(action)) {
      return { code: 2, stdout: "", stderr: "invalid action\n" };
    }
    const wc = event.sender;
    return runHelperNode(action, process.env, {
      onElevating: () => {
        if (!wc.isDestroyed()) {
          wc.send("helper:status", { phase: "elevating" });
        }
      },
      onChunk: (chunk) => {
        if (!wc.isDestroyed()) {
          wc.send("helper:chunk", chunk);
        }
      },
    });
  });

  ipcMain.handle("shell:openExternal", async (_event, url: string) => {
    if (typeof url !== "string" || !ALLOWED_EXTERNAL.has(url)) {
      return { ok: false as const, error: nativeT("main.urlDenied") };
    }
    try {
      await openExternalUrl(url);
      return { ok: true as const };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { ok: false as const, error: message };
    }
  });

  ipcMain.handle("license:get", async () => {
    return readFile(getLicensePath(), "utf8");
  });

  ipcMain.handle("app:lang", () => env.CARCARA_LANG);

  ipcMain.handle("host:info", async () => {
    let distro = "unknown";
    try {
      const raw = await readFile("/etc/os-release", "utf8");
      const pretty = raw.match(/^PRETTY_NAME=(.*)$/m)?.[1]?.replace(/^"|"$/g, "");
      const name = raw.match(/^NAME=(.*)$/m)?.[1]?.replace(/^"|"$/g, "");
      distro = pretty || name || distro;
    } catch {
      /* ignore */
    }
    const which = async (cmd: string): Promise<boolean> => {
      try {
        await execFileAsync("sh", ["-c", `command -v ${cmd}`]);
        return true;
      } catch {
        return false;
      }
    };
    return {
      distro,
      arch: os.arch(),
      flatpak: await which("flatpak"),
      snap: await which("snap"),
    };
  });

  ipcMain.handle("app:quit", () => {
    app.quit();
  });

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
