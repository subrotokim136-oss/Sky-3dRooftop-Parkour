export type SwipeAction = 'left' | 'right' | 'jump' | 'double_jump' | 'slide' | null;

export interface SwipeClassifierInput {
  dx: number;
  dy: number;
  thresholdPx?: number;
  isGroundedOrCoyote: boolean;
}

/**
 * Pure directional swipe classifier for ultra-responsive mobile controls.
 * Returns the action to trigger immediately once drag distance exceeds threshold.
 */
export function classifySwipeAction({
  dx,
  dy,
  thresholdPx = 18,
  isGroundedOrCoyote,
}: SwipeClassifierInput): SwipeAction {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (Math.max(absX, absY) < thresholdPx) return null;

  if (absX > absY * 0.92) {
    return dx < 0 ? 'left' : 'right';
  }
  if (dy < 0) {
    return isGroundedOrCoyote ? 'jump' : 'double_jump';
  }
  return 'slide';
}
