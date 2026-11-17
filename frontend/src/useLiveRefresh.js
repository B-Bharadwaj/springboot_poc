import { useEffect, useRef, useState } from 'react';

export const REFRESH_SECONDS = 30;

// True when any order shown is still PLACED or SHIPPED.
export function hasInProgress(orders) {
  return Boolean(orders) && orders.some((o) => o.status === 'PLACED' || o.status === 'SHIPPED');
}

// Calls refresh() every 30 s, only while `active`, the tab is visible and not paused.
// `data` is the shown data; each new value counts as a successful load.
export default function useLiveRefresh(refresh, active, data) {
  const [paused, setPaused] = useState(false);
  // Always the latest refresh, without restarting the timer.
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  const busy = useRef(false);
  const resumed = useRef(false);
  const lastLoad = useRef(Date.now());

  useEffect(() => {
    if (data) lastLoad.current = Date.now();
  }, [data]);

  useEffect(() => {
    // Nothing in progress or paused: no timer and no listener at all.
    if (paused || !active) return undefined;
    let timer = null;

    async function tick() {
      // Skipped while the previous refresh is still running.
      if (busy.current) return;
      busy.current = true;
      try {
        await refreshRef.current();
      } catch {
        // Silent: a failed background refresh shows nothing.
      } finally {
        busy.current = false;
      }
    }

    function start() {
      if (timer === null) timer = setInterval(tick, REFRESH_SECONDS * 1000);
    }

    function stop() {
      clearInterval(timer);
      timer = null;
    }

    // Visible again: refresh only if the last load is older than 30 s.
    function onVisibility() {
      if (document.visibilityState === 'visible') {
        if (Date.now() - lastLoad.current > REFRESH_SECONDS * 1000) tick();
        start();
      } else {
        stop();
      }
    }

    // Resuming after a pause refreshes straight away.
    if (resumed.current) {
      resumed.current = false;
      tick();
    }
    if (document.visibilityState === 'visible') start();
    document.addEventListener('visibilitychange', onVisibility);
    // Unmount, pause or nothing in progress: nothing is left behind.
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [paused, active]);

  function toggle() {
    if (paused) resumed.current = true;
    setPaused(!paused);
  }

  return { paused, polling: active && !paused, toggle };
}
