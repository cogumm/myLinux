import { BrowserWindow, Menu, type MenuItemConstructorOptions } from "electron";
import { nativeT } from "./native-i18n";

function focusedWindow(): BrowserWindow | null {
  return (
    BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null
  );
}

/** Notify renderer to toggle the Activity console (Ctrl+'). */
export function sendToggleConsole(win?: BrowserWindow | null): void {
  const target = win ?? focusedWindow();
  target?.webContents.send("app:toggle-console");
}

/**
 * Native menu — File + View + About.
 * View hosts the terminal toggle accelerator (reliable under WSL/Electron).
 */
export function installAppMenu(): void {
  const template: MenuItemConstructorOptions[] = [
    {
      label: nativeT("native.file"),
      submenu: [{ role: "quit", label: nativeT("native.quit") }],
    },
    {
      label: nativeT("native.view"),
      submenu: [
        {
          label: nativeT("native.toggleConsole"),
          accelerator: "CommandOrControl+'",
          click: () => sendToggleConsole(),
        },
        // Hidden fallback — ABNT/` key often reports as Backquote under WSL.
        {
          label: nativeT("native.toggleConsole"),
          accelerator: "CommandOrControl+`",
          visible: false,
          acceleratorWorksWhenHidden: true,
          click: () => sendToggleConsole(),
        },
      ],
    },
    {
      label: nativeT("native.about"),
      submenu: [
        {
          label: nativeT("native.aboutItem"),
          click: () => {
            focusedWindow()?.webContents.send("app:navigate", "sobre");
          },
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
