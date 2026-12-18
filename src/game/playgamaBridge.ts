export interface PlaygamaBridgeApi {
  initialize: () => Promise<unknown>;
  platform?: {
    sendMessage?: (message: string) => unknown;
  };
  advertisement?: {
    showInterstitial?: () => Promise<unknown>;
  };
}

export interface PlaygamaBridgeClient {
  initialize: () => Promise<boolean>;
  notifyGameReady: () => Promise<boolean>;
  showRaceEndAd: () => Promise<boolean>;
  getStatus: () => {
    available: boolean;
    initialized: boolean;
    gameReadySent: boolean;
  };
}

function getGlobalBridge(): PlaygamaBridgeApi | undefined {
  const winBridge =
    typeof window !== 'undefined'
      ? (window as unknown as { bridge?: unknown }).bridge
      : undefined;
  const g = globalThis as unknown as { bridge?: unknown };
  const candidate = winBridge ?? g?.bridge;
  if (!candidate || typeof candidate !== 'object') return undefined;
  if (typeof (candidate as PlaygamaBridgeApi).initialize !== 'function') {
    return undefined;
  }
  return candidate as PlaygamaBridgeApi;
}

export interface PlaygamaBridgeOptions {
  /** Max time to wait on bridge.initialize() before resolving false without blocking. */
  initTimeoutMs?: number;
}

/**
 * Creates a safe, idempotent wrapper around Playgama Bridge SDK.
 * Calls window.bridge.initialize().then(() => bridge.platform.sendMessage('game_ready'))
 * immediately on startup inside try/catch, never blocking game rendering if it fails or stalls.
 */
export function createPlaygamaBridgeClient(
  resolveBridge: () => PlaygamaBridgeApi | undefined = getGlobalBridge,
  options?: PlaygamaBridgeOptions,
): PlaygamaBridgeClient {
  const initTimeoutMs = options?.initTimeoutMs ?? 8000;
  let initPromise: Promise<boolean> | null = null;
  let initialized = false;
  let gameReadySent = false;

  const sendGameReadyOnce = async (bridge: PlaygamaBridgeApi): Promise<boolean> => {
    if (gameReadySent) return true;
    if (!bridge.platform?.sendMessage) return false;
    try {
      await Promise.resolve(bridge.platform.sendMessage('game_ready'));
      gameReadySent = true;
      return true;
    } catch (error) {
      console.log('Bridge game_ready error:', error);
      return false;
    }
  };

  const initialize = (): Promise<boolean> => {
    if (initPromise) return initPromise;

    initPromise = (async () => {
      try {
        const bridge = resolveBridge();
        if (!bridge) return false;

        let timedOut = false;
        let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

        const initFlow = Promise.resolve()
          .then(() => bridge.initialize())
          .then(async () => {
            initialized = true;
            console.log('Playgama Bridge initialized');
            await sendGameReadyOnce(bridge);
            return true;
          });

        if (initTimeoutMs > 0) {
          const timeoutPromise = new Promise<boolean>((resolve) => {
            timeoutHandle = setTimeout(() => {
              timedOut = true;
              console.log('Bridge init timed out; continuing non-blocking');
              resolve(false);
            }, initTimeoutMs);
          });

          const ok = await Promise.race([initFlow, timeoutPromise]);
          if (timeoutHandle !== null) clearTimeout(timeoutHandle);
          if (timedOut) {
            // Suppress unhandled rejection if initFlow rejects after timeout
            void initFlow.catch((error) => {
              console.log('Bridge late init error:', error);
            });
          }
          return ok;
        }

        return await initFlow;
      } catch (error) {
        console.log('Bridge init error:', error);
        return false;
      }
    })();

    return initPromise;
  };

  const notifyGameReady = async (): Promise<boolean> => {
    if (gameReadySent) return true;
    try {
      const ready = await initialize();
      if (!ready) return false;
      if (gameReadySent) return true;

      const bridge = resolveBridge();
      if (!bridge) return false;
      return sendGameReadyOnce(bridge);
    } catch (error) {
      console.log('Bridge game_ready error:', error);
      return false;
    }
  };

  const showRaceEndAd = async (): Promise<boolean> => {
    const bridge = resolveBridge();
    if (!bridge?.advertisement?.showInterstitial) return false;

    try {
      await bridge.advertisement.showInterstitial();
      return true;
    } catch (error) {
      console.log('Ad error or skipped:', error);
      return false;
    }
  };

  return {
    initialize,
    notifyGameReady,
    showRaceEndAd,
    getStatus: () => ({
      available: Boolean(resolveBridge()),
      initialized,
      gameReadySent,
    }),
  };
}

export const playgamaBridge = createPlaygamaBridgeClient();

export function initializePlaygamaBridge(): Promise<boolean> {
  return playgamaBridge.initialize();
}

export function notifyPlaygamaGameReady(): Promise<boolean> {
  return playgamaBridge.notifyGameReady();
}

export function showRaceEndAd(): Promise<boolean> {
  return playgamaBridge.showRaceEndAd();
}
