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

export function getSwipeThresholdForPointer(pointerType: string, phase: 'move' | 'end'): number {
  if (pointerType === 'mouse') {
    return phase === 'move' ? 24 : 22;
  }
  return phase === 'move' ? 18 : 16;
}

export interface PointerSwipeTracker {
  start: (pointerId: number, pointerType: string, x: number, y: number, button?: number) => boolean;
  move: (pointerId: number, x: number, y: number, isGroundedOrCoyote: boolean) => SwipeAction;
  end: (pointerId: number, x: number, y: number, isGroundedOrCoyote: boolean) => SwipeAction;
  cancel: (pointerId?: number) => void;
  isActive: () => boolean;
  getActivePointerId: () => number | null;
}

/**
 * Stateful, multi-touch-safe pointer tracker shared by mobile touchscreens,
 * styluses, and desktop mouse drag gestures. Ignores non-primary mouse buttons
 * and only tracks the active pointerId so stray fingers never cancel swipes.
 */
export function createPointerSwipeTracker(): PointerSwipeTracker {
  let activePointerId: number | null = null;
  let activePointerType = 'touch';
  let startX = 0;
  let startY = 0;
  let fired = false;

  const reset = () => {
    activePointerId = null;
    activePointerType = 'touch';
    startX = 0;
    startY = 0;
    fired = false;
  };

  return {
    start(pointerId, pointerType, x, y, button = 0) {
      // Ignore secondary/right mouse buttons so only primary drag steers
      if (pointerType === 'mouse' && button !== 0) return false;
      // Ignore extra simultaneous fingers while a swipe is already tracked
      if (activePointerId !== null) return false;
      activePointerId = pointerId;
      activePointerType = pointerType || 'touch';
      startX = x;
      startY = y;
      fired = false;
      return true;
    },
    move(pointerId, x, y, isGroundedOrCoyote) {
      if (activePointerId !== pointerId) return null;
      const action = classifySwipeAction({
        dx: x - startX,
        dy: y - startY,
        thresholdPx: getSwipeThresholdForPointer(activePointerType, 'move'),
        isGroundedOrCoyote,
      });
      if (action) {
        // Re-anchor so quick chained gestures (e.g. jump -> double jump -> fast-fall) work without lifting
        startX = x;
        startY = y;
        fired = true;
      }
      return action;
    },
    end(pointerId, x, y, isGroundedOrCoyote) {
      if (activePointerId !== pointerId) return null;
      let action: SwipeAction = null;
      if (!fired) {
        action = classifySwipeAction({
          dx: x - startX,
          dy: y - startY,
          thresholdPx: getSwipeThresholdForPointer(activePointerType, 'end'),
          isGroundedOrCoyote,
        });
      }
      reset();
      return action;
    },
    cancel(pointerId) {
      if (pointerId === undefined || activePointerId === pointerId) {
        reset();
      }
    },
    isActive: () => activePointerId !== null,
    getActivePointerId: () => activePointerId,
  };
}

