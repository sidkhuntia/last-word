import { useEffect, useRef, useState } from 'react';

export const ROVO_POLL_MS = 5000;
// Talking it through in Rovo can take a while, so keep re-reading the draft this long after Rovo opens.
export const ROVO_WATCH_MS = 10 * 60 * 1000;

// Rovo saves answers to the same record through its own actions, so the page has to re-read it. Polls from the
// moment watch() is called until the time limit, and clears every timer on unmount.
export function useRovoWatch(poll: () => Promise<unknown> | unknown) {
  const [watching, setWatching] = useState(false);
  // Each watch() call restarts the ten minutes.
  const [round, setRound] = useState(0);
  const pollRef = useRef(poll);
  const inFlight = useRef(false);
  pollRef.current = poll;

  useEffect(() => {
    if (!watching) return undefined;
    const timer = setInterval(() => {
      // A slow read must not stack up requests.
      if (inFlight.current) return;
      inFlight.current = true;
      Promise.resolve(pollRef.current()).finally(() => {
        inFlight.current = false;
      });
    }, ROVO_POLL_MS);
    const stop = setTimeout(() => setWatching(false), ROVO_WATCH_MS);
    return () => {
      clearInterval(timer);
      clearTimeout(stop);
    };
  }, [watching, round]);

  return {
    watching,
    watch: () => {
      setWatching(true);
      setRound((value) => value + 1);
    },
    stop: () => setWatching(false),
  };
}
