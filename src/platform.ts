/** Narrow CrazyGames v3 adapter. Standalone preview never needs the SDK to boot. */
type Settings = { muteAudio?: boolean };
type SDK = {
  init: () => Promise<void>;
  environment: string;
  game: {
    loadingStart: () => void;
    loadingStop: () => void;
    gameplayStart: () => void;
    gameplayStop: () => void;
    happytime: () => void;
    settings: Settings;
    addSettingsChangeListener: (listener: (s: Settings) => void) => void;
    removeSettingsChangeListener: (listener: (s: Settings) => void) => void;
  };
  user: { systemInfo?: { locale?: string } };
  data: {
    getItem: (key: string) => string | null;
    setItem: (key: string, value: string) => void;
  };
};
declare global {
  interface Window {
    CrazyGames?: { SDK?: SDK };
  }
}
let sdk: SDK | null = null;
let active = false;
let loaded = false;
let ready: Promise<void> | null = null;
let settingsListener: ((s: Settings) => void) | null = null;
const portalHost = /(^|\.)(crazygames\.com|crazygamesfiles\.com)$/.test(
  location.hostname,
);
const sdkTimeout = portalHost ? 15000 : 3500;
const muteListeners = new Set<(mute: boolean) => void>();
let muted = new URLSearchParams(location.search).get("muteAudio") === "true";
const safe = (f: () => void) => {
  try {
    f();
  } catch {
    /* A disabled platform must not break the game. */
  }
};
export const platform = {
  get requiresSDK() {
    return portalHost && import.meta.env.VITE_PLATFORM !== "standalone";
  },
  get sdkReady() {
    return sdk !== null;
  },
  get hasLoaded(){return loaded;},
  get muted() {
    return muted;
  },
  get locale() {
    try {
      return sdk?.user?.systemInfo?.locale ?? navigator.language;
    } catch {
      return navigator.language;
    }
  },
  get environment() {
    return sdk?.environment ?? "standalone";
  },
  initialize(): Promise<void> {
    if (ready) return ready;
    ready = (async () => {
      if (import.meta.env.VITE_PLATFORM === "standalone") return;
      if (!window.CrazyGames?.SDK) {
        await new Promise<void>((resolve) => {
          const script = document.createElement("script");
          const timeout = window.setTimeout(resolve, sdkTimeout);
          const done = () => {
            window.clearTimeout(timeout);
            resolve();
          };
          script.src = "https://sdk.crazygames.com/crazygames-sdk-v3.js";
          script.async = true;
          script.onload = done;
          script.onerror = done;
          document.head.appendChild(script);
        });
      }
      try {
        const candidate = window.CrazyGames?.SDK;
        if (!candidate) return;
        let timeout: number | undefined;
        try {
          await Promise.race([
            candidate.init(),
            new Promise((_, reject) => {
              timeout = window.setTimeout(
                () => reject(new Error("SDK timeout")),
                sdkTimeout,
              );
            }),
          ]);
        } finally {
          window.clearTimeout(timeout);
        }
        if (candidate.environment === "disabled") return;
        sdk = candidate;
        safe(() => sdk!.game.loadingStart());
        settingsListener = (settings) => {
          muted =
            Boolean(settings.muteAudio) ||
            new URLSearchParams(location.search).get("muteAudio") === "true";
          muteListeners.forEach((listener) => listener(muted));
        };
        safe(() => settingsListener!(sdk!.game.settings));
        safe(() => sdk!.game.addSettingsChangeListener(settingsListener!));
      } catch {
        sdk = null;
      }
    })();
    return ready;
  },
  loaded() {
    if (!loaded) {
      loaded = true;
      safe(() => sdk?.game.loadingStop());
      platform.playing(true);
    }
  },
  playing(value: boolean) {
    if (active === value) return;
    active = value;
    safe(() => (value ? sdk?.game.gameplayStart() : sdk?.game.gameplayStop()));
  },
  happy() {
    safe(() => sdk?.game.happytime());
  },
  onMute(listener: (mute: boolean) => void) {
    muteListeners.add(listener);
    listener(muted);
    return () => {
      muteListeners.delete(listener);
    };
  },
  read<T>(key: string, fallback: T): T {
    try {
      if (portalHost && !sdk) return fallback;
      const raw =
        sdk?.environment === "crazygames"
          ? sdk.data.getItem(key)
          : localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  write(key: string, value: unknown): boolean {
    try {
      if (portalHost && !sdk) return false;
      const raw = JSON.stringify(value);
      if (sdk?.environment === "crazygames") sdk.data.setItem(key, raw);
      else localStorage.setItem(key, raw);
      return true;
    } catch {
      return false;
    }
  },
  dispose() {
    if (settingsListener)
      safe(() => sdk?.game.removeSettingsChangeListener(settingsListener!));
    settingsListener = null;
    muteListeners.clear();
  },
};
