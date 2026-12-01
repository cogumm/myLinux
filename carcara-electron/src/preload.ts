import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";

export type HelperResult = {
  code: number | null;
  stdout: string;
  stderr: string;
};

export type HelperChunkPayload = {
  stream: "stdout" | "stderr";
  text: string;
};

export type HelperStatusPayload = {
  phase: "elevating";
};

export type RunHelperListeners = {
  onChunk?: (chunk: HelperChunkPayload) => void;
  onStatus?: (status: HelperStatusPayload) => void;
};

/** Single slots so remount (lang switch) does not stack IPC listeners. */
let navigateHandler: ((view: string) => void) | null = null;
let toggleConsoleHandler: (() => void) | null = null;
ipcRenderer.on("app:navigate", (_event, view: unknown) => {
  if (typeof view === "string") navigateHandler?.(view);
});
ipcRenderer.on("app:toggle-console", () => {
  toggleConsoleHandler?.();
});

contextBridge.exposeInMainWorld("carcara", {
  runHelper: (
    action: string,
    listeners?: RunHelperListeners,
  ): Promise<HelperResult> => {
    const onChunk = (
      _event: IpcRendererEvent,
      payload: HelperChunkPayload,
    ): void => {
      if (
        payload &&
        typeof payload.text === "string" &&
        (payload.stream === "stdout" || payload.stream === "stderr")
      ) {
        listeners?.onChunk?.(payload);
      }
    };
    const onStatus = (
      _event: IpcRendererEvent,
      payload: HelperStatusPayload,
    ): void => {
      if (payload?.phase === "elevating") {
        listeners?.onStatus?.(payload);
      }
    };

    ipcRenderer.on("helper:chunk", onChunk);
    ipcRenderer.on("helper:status", onStatus);

    return ipcRenderer
      .invoke("helper:run", action)
      .finally(() => {
        ipcRenderer.removeListener("helper:chunk", onChunk);
        ipcRenderer.removeListener("helper:status", onStatus);
      }) as Promise<HelperResult>;
  },
  openExternal: (
    url: string,
  ): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke("shell:openExternal", url),
  getLicenseText: (): Promise<string> =>
    ipcRenderer.invoke("license:get"),
  getLang: (): Promise<string> => ipcRenderer.invoke("app:lang"),
  getHostInfo: (): Promise<{
    distro: string;
    arch: string;
    flatpak: boolean;
    snap: boolean;
  }> => ipcRenderer.invoke("host:info"),
  quitApp: (): Promise<void> => ipcRenderer.invoke("app:quit"),
  onNavigate: (callback: (view: string) => void): void => {
    navigateHandler = callback;
  },
  onToggleConsole: (callback: () => void): void => {
    toggleConsoleHandler = callback;
  },
});
