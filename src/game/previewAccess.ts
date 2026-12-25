/**
 * Detects whether the game is running in the owner's local or AI Studio preview environment.
 * GitHub Pages (`*.github.io`) and all other public player hosts ALWAYS return `false`,
 * so new players opening the GitHub link get normal coin-based unlocks and progression.
 */
export function isPreviewUnlockHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return false;
  if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') {
    return true;
  }
  if (
    host.endsWith('.run.app') &&
    (host.startsWith('ais-dev-') || host.startsWith('ais-pre-'))
  ) {
    return true;
  }
  return false;
}

export function isPreviewUnlockAllActive(): boolean {
  if (typeof window === 'undefined' || !window.location) return false;
  return isPreviewUnlockHost(window.location.hostname);
}

export const WORLD_TOUR_UNLOCK_COST = 5000;
export const CHAMPIONSHIP_UNLOCK_COST = 5000;

export type ModeUnlockResult =
  | { ok: true; cost: number; newWalletCoins: number }
  | { ok: false; reason: 'already_unlocked' | 'insufficient_coins'; cost: number; neededCoins: number };

export function tryUnlockModeWithCoins(
  walletCoins: number,
  alreadyUnlocked: boolean,
  cost: number,
): ModeUnlockResult {
  const safeCost = Math.max(0, Math.floor(cost));
  if (alreadyUnlocked) {
    return { ok: false, reason: 'already_unlocked', cost: safeCost, neededCoins: 0 };
  }
  if (walletCoins < safeCost) {
    return {
      ok: false,
      reason: 'insufficient_coins',
      cost: safeCost,
      neededCoins: safeCost - walletCoins,
    };
  }
  return {
    ok: true,
    cost: safeCost,
    newWalletCoins: walletCoins - safeCost,
  };
}

