import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { useKiosk } from "../store/useKiosk.js";
import { useContent } from "../hooks/useContent.jsx";
import { useStartOver } from "../hooks/useStartOver.js";
import { parentOf, quizPathFor } from "../lib/navigation.js";
import { buttonClass } from "../lib/ui.js";
import StartOverDialog from "./StartOverDialog.jsx";

const LINKS = [
  { to: "/timeline", label: "Timeline" },
  { to: "/library", label: "Images" },
  { to: "/quiz", label: "Quiz" },
  { to: "/about", label: "About" },
];

// Layout: Back on the left, main sections in the middle, Start over and
// Accessibility on the right. Back stays in the same spot on every screen
// (hidden, not removed, on top-level screens) so nothing shifts around.
// On phones (under 640px) the bar stacks into even rows that fit the width:
// Back across the top, the four sections in one row, then Start over and
// Accessibility side by side. Phones held sideways keep it to one row.
export default function BottomNav() {
  const { pathname } = useLocation();
  const content = useContent();
  const a11yOpen = useKiosk((s) => s.a11yOpen);
  const largeText = useKiosk((s) => s.textSize === "large");
  const toggle = useKiosk((s) => s.toggle);
  const startOver = useStartOver();
  const [confirming, setConfirming] = useState(false);
  const parent = parentOf(pathname, content);
  const links = LINKS.map((link) =>
    link.to === "/quiz" ? { ...link, to: quizPathFor(pathname) } : link
  );

  return (
    <nav aria-label="Main" className="flex flex-wrap items-center justify-between gap-3 lg:flex-nowrap sm:phone:flex-nowrap sm:phone:py-2 border-t border-accent/40 bg-bg-glow/95 px-4 py-3">
      {/* On wide screens the bar stays one row: a long Back label like "Back to
          The International Space Station" wraps inside its button instead. */}
      <div className={`w-full sm:w-auto sm:min-w-[11rem] lg:min-w-0 sm:phone:min-w-0 ${parent ? "" : "hidden sm:block"}`}>
        {parent && (
          // With Larger text a long label like "Back to The Apollo Missions" would wrap
          // to four lines and make the bar taller, so it shows just "Back" (screen
          // readers still hear where it goes).
          <Link
            to={parent.to}
            aria-label={largeText ? parent.label : undefined}
            className={buttonClass("primary", "w-full leading-tight sm:w-auto sm:phone:px-3")}
          >
            <span aria-hidden="true">‹</span> {largeText ? "Back" : parent.label}
          </Link>
        )}
      </div>

      <ul className="grid w-full grid-cols-4 gap-2 sm:flex sm:w-auto sm:shrink-0 sm:flex-wrap sm:justify-center sm:gap-3">
        {links.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              className={({ isActive }) => buttonClass("secondary", `w-full px-2 sm:w-auto sm:px-6 lg:px-4 sm:phone:px-3 ${isActive ? "border-highlight" : ""}`)}
            >
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:shrink-0 sm:gap-3">
        <button onClick={() => setConfirming(true)} className={buttonClass("secondary", "sm:phone:px-3")}>
          Start over
        </button>
        <button onClick={() => toggle("a11yOpen")} aria-expanded={a11yOpen} className={buttonClass("primary", "sm:phone:px-3")}>
          Accessibility
        </button>
      </div>

      {confirming && (
        <StartOverDialog
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            startOver();
          }}
        />
      )}
    </nav>
  );
}
