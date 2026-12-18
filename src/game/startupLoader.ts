export interface StartupLoadStep {
  id: string;
  label: string;
  /** Target completion percentage (0..100) reached once this real loading step finishes. */
  targetPercent: number;
  run: () => void | Promise<void>;
}

export interface StartupLoadSnapshot {
  status: 'loading' | 'ready' | 'error';
  percent: number;
  stageLabel: string;
  pleaseWait: boolean;
  errorMessage: string | null;
}

export interface StartupLoaderOptions {
  /** Milliseconds before showing the gentle "Please wait..." helper note. */
  pleaseWaitDelayMs?: number;
  /** Optional hook to yield a browser paint frame between real steps so progress updates visibly. */
  yieldFrame?: () => Promise<void>;
  /** Optional clock provider (for deterministic unit tests). */
  now?: () => number;
}

export const STARTUP_MILESTONES = [0, 10, 25, 50, 75, 90, 100] as const;

export function defaultYieldFrame(): Promise<void> {
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    return new Promise((resolve) => {
      window.requestAnimationFrame(() => {
        window.setTimeout(resolve, 16);
      });
    });
  }
  return Promise.resolve();
}

/**
 * Executes an ordered list of real game initialization steps, emitting monotonic
 * 0% -> 10% -> 25% -> 50% -> 75% -> 90% -> 100% progress updates only as each real
 * resource step actually completes. Supports cancellation (StrictMode safety),
 * slow-device "Please wait..." feedback, and error recovery without ever getting stuck at 99%.
 */
export async function runStartupLoadPipeline(
  steps: StartupLoadStep[],
  onUpdate: (snap: StartupLoadSnapshot) => void,
  signal: { cancelled: boolean },
  options?: StartupLoaderOptions,
): Promise<boolean> {
  const yieldFrame = options?.yieldFrame ?? defaultYieldFrame;
  const pleaseWaitDelayMs = options?.pleaseWaitDelayMs ?? 2400;
  const now = options?.now ?? (() => Date.now());
  const startedAt = now();

  let currentPercent = 0;
  let pleaseWait = false;
  let currentLabel = steps[0]?.label ?? 'Preparing rooftop world...';

  const emit = (status: StartupLoadSnapshot['status'], errorMessage: string | null = null) => {
    if (signal.cancelled) return;
    if (!pleaseWait && status === 'loading' && now() - startedAt >= pleaseWaitDelayMs) {
      pleaseWait = true;
    }
    onUpdate({
      status,
      percent: Math.max(0, Math.min(100, Math.round(currentPercent))),
      stageLabel: currentLabel,
      pleaseWait,
      errorMessage,
    });
  };

  let slowTimer: ReturnType<typeof setTimeout> | null = null;
  if (typeof setTimeout !== 'undefined' && pleaseWaitDelayMs > 0) {
    slowTimer = setTimeout(() => {
      if (!signal.cancelled && currentPercent < 100) {
        pleaseWait = true;
        emit('loading');
      }
    }, pleaseWaitDelayMs);
  }

  try {
    // Initial 0% paint before starting heavy resource work
    emit('loading');
    await yieldFrame();
    if (signal.cancelled) return false;

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      if (signal.cancelled) return false;

      currentLabel = step.label;
      await step.run();
      if (signal.cancelled) return false;

      currentPercent = Math.max(currentPercent, Math.min(100, step.targetPercent));
      emit('loading');
      await yieldFrame();
    }

    if (signal.cancelled) return false;

    // Guarantee exact 100% once all essential resources have genuinely completed (never stuck at 99%)
    currentPercent = 100;
    currentLabel = 'Ready!';
    pleaseWait = false;
    emit('ready');
    return true;
  } catch (err) {
    if (signal.cancelled) return false;
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'Unable to load 3D game resources. Please check graphics support and retry.';
    pleaseWait = false;
    emit('error', message);
    return false;
  } finally {
    if (slowTimer !== null) {
      clearTimeout(slowTimer);
    }
  }
}

/**
 * Preloads the startup loading screen image so it renders crisply without blank flashes.
 * Never rejects startup if the image takes too long — times out gracefully.
 */
export function preloadImageAsset(src: string, timeoutMs = 1500): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const img = new Image();
    img.onload = done;
    img.onerror = done;
    img.src = src;
    if (img.complete) {
      done();
      return;
    }
    setTimeout(done, timeoutMs);
  });
}
