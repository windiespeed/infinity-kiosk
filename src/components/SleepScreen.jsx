import { useEffect } from "react";
import { setScreenDim } from "../lib/sleep.js";

// Sleep mode's black screen. While it shows, the rest of the app isn't drawn (so the
// welcome video and animations stop) and the backlight is at its lowest.
// A touch anywhere, or a key press, calls onWake.
export default function SleepScreen({ onWake }) {
  useEffect(() => {
    setScreenDim(true);
    const key = () => onWake();
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      setScreenDim(false);
    };
  }, [onWake]);

  return (
    <div
      role="button"
      aria-label="Touch the screen to wake the kiosk"
      onClick={onWake}
      // Inline colors: the theme switches off Tailwind's own black and white.
      style={{ background: "#000" }}
      className="fixed inset-0 z-[100] flex cursor-none items-end justify-center pb-10"
    >
      {/* Barely visible, so anyone who touches the dark screen knows it's on purpose. */}
      <p className="text-lg" style={{ color: "rgba(255, 255, 255, 0.15)" }}>Touch the screen to wake</p>
    </div>
  );
}
