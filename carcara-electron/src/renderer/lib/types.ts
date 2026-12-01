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

export type OpenExternalResult = { ok: boolean; error?: string };

export type CarcaraApi = {
  runHelper: (
    action: string,
    listeners?: RunHelperListeners,
  ) => Promise<HelperResult>;
  openExternal?: (url: string) => Promise<OpenExternalResult>;
  onNavigate?: (callback: (view: string) => void) => void;
  onToggleConsole?: (callback: () => void) => void;
  getLicenseText?: () => Promise<string>;
  getLang?: () => Promise<string>;
  getHostInfo?: () => Promise<{
    distro: string;
    arch: string;
    flatpak: boolean;
    snap: boolean;
  }>;
  quitApp?: () => Promise<void>;
};

export type StatusKind = "idle" | "busy" | "ok" | "err";

export type ViewId = "sistema" | "software" | "dotfiles" | "sobre";

export type ViewMeta = {
  eyebrow: string;
  title: string;
  lede: string;
};

export type AppContext = {
  runAction: (action: string, confirmMsg?: string) => Promise<void>;
  appendLog: (text: string, kind?: "default" | "info" | "error" | "cmd") => void;
  setStatus: (text: string, kind: StatusKind) => void;
  setBusy: (busy: boolean) => void;
  askConfirm: (message: string) => Promise<boolean>;
};
