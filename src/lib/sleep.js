// Sleep mode: a black screen at the lowest backlight, so the kiosk looks off at night
// without being powered down. Android doesn't let an ordinary app turn the screen off,
// so the app dims its own window instead (KioskLockPlugin.setScreenDim). A touch wakes it.
//
// settings.sleep (optional): { enabled: true, sleepAt: "18:00", wakeAt: "08:00" }, in
// the kiosk's local time. sleepAt after wakeAt means overnight.
import { registerPlugin } from "@capacitor/core";
import { isDevice } from "./store/index.js";

const KioskLock = registerPlugin("KioskLock");

// Woken by a touch during sleep hours, the kiosk goes back to sleep after this long
// with no touch.
export const SLEEP_AGAIN_MINUTES = 5;

export const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const minutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

// True when `now` falls in the schedule's sleep hours.
export function inSleepHours(sleep, now = new Date()) {
  if (!sleep?.enabled || !TIME.test(sleep.sleepAt ?? "") || !TIME.test(sleep.wakeAt ?? "")) return false;
  const t = now.getHours() * 60 + now.getMinutes();
  const from = minutes(sleep.sleepAt);
  const to = minutes(sleep.wakeAt);
  return from < to ? t >= from && t < to : t >= from || t < to;
}

// "18:00" -> "6:00 PM", for the admin screens.
export function formatTime(hhmm) {
  const h = Number(hhmm.slice(0, 2));
  return `${h % 12 || 12}:${hhmm.slice(3)} ${h < 12 ? "AM" : "PM"}`;
}

// Dims the backlight to its lowest (on) or gives it back to Android (off). Does nothing in
// a browser, or in an app built before sleep mode existed (the screen is still black).
export async function setScreenDim(on) {
  if (!isDevice) return;
  try {
    await KioskLock.setScreenDim({ on });
  } catch {
    // Older app build: no native dimming.
  }
}
