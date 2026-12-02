import { useCallback, useEffect, useRef } from "react";
import { useKiosk } from "../store/useKiosk.js";
import { useStartOver } from "./useStartOver.js";
import { inSleepHours, SLEEP_AGAIN_MINUTES } from "../lib/sleep.js";

// Runs sleep mode. Staff start it from the admin dashboard; with a schedule set in
// Admin → Settings, the kiosk also sleeps on its own at the sleep time and wakes at the
// wake time. A visitor's touch wakes it any time; during sleep hours it goes back to sleep
// after SLEEP_AGAIN_MINUTES with no touch. It never sleeps on admin screens.
// Returns wake(), for the sleep screen.
export function useSleep({ schedule, enabled }) {
  const sleeping = useKiosk((s) => s.sleeping);
  const update = useKiosk((s) => s.update);
  // startOver changes every render; a ref keeps the timer below from restarting.
  const startOverNow = useStartOver();
  const startOver = useRef(startOverNow);
  startOver.current = startOverNow;
  const lastTouch = useRef(Date.now());
  const wasInHours = useRef(inSleepHours(schedule));

  useEffect(() => {
    const touched = () => (lastTouch.current = Date.now());
    window.addEventListener("pointerdown", touched, true);
    window.addEventListener("keydown", touched, true);
    return () => {
      window.removeEventListener("pointerdown", touched, true);
      window.removeEventListener("keydown", touched, true);
    };
  }, []);

  useEffect(() => {
    const check = () => {
      const inHours = inSleepHours(schedule);
      const startedHours = inHours && !wasInHours.current;
      const endedHours = !inHours && wasInHours.current;
      wasInHours.current = inHours;

      if (sleeping) {
        // Wake time: back to the welcome screen, ready for visitors.
        if (endedHours) update({ sleeping: false });
        return;
      }
      if (!enabled || !inHours) return;
      const quietFor = (Date.now() - lastTouch.current) / 60000;
      // Sleep time arrived (unless someone is using the kiosk right now), or the kiosk
      // was woken during sleep hours and has sat untouched since.
      if ((startedHours && quietFor >= 1) || quietFor >= SLEEP_AGAIN_MINUTES) {
        startOver.current();
        update({ sleeping: true });
      }
    };
    check();
    const timer = setInterval(check, 30000);
    return () => clearInterval(timer);
  }, [schedule, enabled, sleeping, update]);

  return useCallback(() => {
    lastTouch.current = Date.now();
    startOver.current();
    update({ sleeping: false });
  }, [update]);
}
