import { onMounted, onUnmounted, ref } from 'vue';

export const IDLE_RESET_MS = 15 * 60 * 1000;

export function useKioskMode({ isActivelyPlaying, onIdleReset } = {}) {
  const wakeLockActive = ref(false);
  let wakeLock = null;
  let idleTimer = null;

  async function requestWakeLock() {
    if (typeof navigator === 'undefined' || !navigator.wakeLock?.request) {
      wakeLockActive.value = false;
      return false;
    }
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLockActive.value = true;
      wakeLock.addEventListener?.('release', () => {
        wakeLockActive.value = false;
      });
      return true;
    } catch {
      wakeLockActive.value = false;
      return false;
    }
  }

  function clearIdleTimer() {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  }

  function scheduleIdleReset() {
    clearIdleTimer();
    idleTimer = setTimeout(() => {
      const playing = typeof isActivelyPlaying === 'function' ? isActivelyPlaying() : Boolean(isActivelyPlaying?.value);
      if (!playing) {
        onIdleReset?.();
      }
      scheduleIdleReset();
    }, IDLE_RESET_MS);
  }

  function noteActivity() {
    scheduleIdleReset();
  }

  function preventDefault(event) {
    event.preventDefault();
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'visible') {
      requestWakeLock();
    }
  }

  onMounted(() => {
    document.documentElement.classList.add('kiosk-mode');
    document.addEventListener('contextmenu', preventDefault);
    document.addEventListener('gesturestart', preventDefault);
    document.addEventListener('dblclick', preventDefault);
    document.addEventListener('pointerdown', noteActivity, { passive: true });
    document.addEventListener('keydown', noteActivity);
    document.addEventListener('visibilitychange', onVisibilityChange);
    requestWakeLock();
    scheduleIdleReset();
  });

  onUnmounted(() => {
    document.documentElement.classList.remove('kiosk-mode');
    document.removeEventListener('contextmenu', preventDefault);
    document.removeEventListener('gesturestart', preventDefault);
    document.removeEventListener('dblclick', preventDefault);
    document.removeEventListener('pointerdown', noteActivity);
    document.removeEventListener('keydown', noteActivity);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    clearIdleTimer();
    wakeLock?.release?.();
    wakeLock = null;
  });

  return {
    wakeLockActive,
    noteActivity,
  };
}
