import { useRef, useState } from "react";
import { Link } from "react-router";
import { useKiosk } from "../../store/useKiosk.js";
import { useStartOver } from "../../hooks/useStartOver.js";
import { formatTime } from "../../lib/sleep.js";
import { useContent } from "../../hooks/useContent.jsx";
import { exportBackup, importBackup } from "../../lib/backup.js";
import { buttonClass } from "../../lib/ui.js";
import { MIN_QUESTIONS_PER_EVENT, needsReview } from "../../lib/content.js";

// Eras where no published event has a quiz question (the timeline challenge skips them).
const erasWithoutQuestions = (content) =>
  content.eras.filter(
    (era) =>
      !content.questions.some((q) => {
        const ev = content.events.find((e) => e.id === q.eventId);
        return ev?.published !== false && ev?.eraIds.includes(era.id);
      })
  );

// Published events with fewer quiz questions than MIN_QUESTIONS_PER_EVENT.
const eventsShortOfQuestions = (content) =>
  content.events.filter(
    (ev) =>
      ev.published !== false &&
      content.questions.filter((q) => q.eventId === ev.id).length < MIN_QUESTIONS_PER_EVENT
  );

// Dashboard: what's in the kiosk, and backups.
// AdminLayout checks the sign-in and provides the menu and Exit admin.
export default function Dashboard() {
  const token = useKiosk((s) => s.adminToken);
  const addBusy = useKiosk((s) => s.addBusy);
  const removeBusy = useKiosk((s) => s.removeBusy);
  const { content, reload, store } = useContent();
  const [backupStatus, setBackupStatus] = useState("");
  const [pendingImport, setPendingImport] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef(null);
  const startOver = useStartOver();
  const update = useKiosk((s) => s.update);
  const schedule = content.settings.sleep;

  // Signs staff out and goes to the welcome screen first, so a touch wakes it there.
  const sleepNow = () => {
    startOver();
    update({ sleeping: true });
  };

  // While a backup runs, mark the kiosk busy so the idle timer can't reset to the
  // welcome screen (and sign staff out) partway through a long export or import.
  const startBackupWork = () => {
    setBusy(true);
    addBusy();
  };
  const endBackupWork = () => {
    setBusy(false);
    removeBusy();
  };

  const doExport = async () => {
    startBackupWork();
    setBackupStatus("Creating backup… this can take a minute with videos.");
    try {
      const { where, skipped } = await exportBackup(store, content);
      setBackupStatus(
        `${where}.${skipped.length ? ` ${skipped.length} media file(s) could not be read: ${skipped.join(", ")}` : ""}`
      );
    } catch (err) {
      setBackupStatus(`Backup failed: ${err.message}`);
    } finally {
      endBackupWork();
    }
  };

  const doImport = async () => {
    const file = pendingImport;
    setPendingImport(null);
    startBackupWork();
    setBackupStatus("Importing… 0%");
    try {
      const result = await importBackup(store, file, token, (p) =>
        setBackupStatus(`Importing… ${Math.round(p * 100)}%`)
      );
      // saveContent keeps the previous version automatically before replacing it.
      await store.saveContent(result.content, token);
      await reload();
      setBackupStatus(
        `Imported ${result.content.events.length} events and ${result.mediaCount} media files.` +
          (result.missing.length
            ? ` ${result.missing.length} media file(s) weren't in the backup and will only show if already on this kiosk.`
            : "")
      );
    } catch (err) {
      setBackupStatus(`Import failed, nothing was changed: ${err.message}`);
    } finally {
      endBackupWork();
    }
  };

  return (
    <div className="mx-auto max-w-4xl p-10">
      <h1 className="text-5xl">Admin dashboard</h1>

      <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {["eras", "events", "media", "questions"].map((key) => (
          <div key={key} className="panel rounded-xl p-4">
            <dt className="capitalize text-text-muted">{key}</dt>
            <dd className="text-4xl font-bold">{content[key].length}</dd>
          </div>
        ))}
      </dl>

      {erasWithoutQuestions(content).length > 0 && (
        <p className="mt-6 rounded-xl border border-highlight p-4">
          These eras have no quiz questions, so the timeline challenge skips them:{" "}
          {erasWithoutQuestions(content).map((era) => era.title).join(", ")}. Add questions to their events in{" "}
          <Link to="/admin/events" className="text-highlight underline">Events</Link>.
        </p>
      )}

      {eventsShortOfQuestions(content).length > 0 && (
        <p className="mt-6 rounded-xl border border-highlight p-4">
          {eventsShortOfQuestions(content).length} published events have fewer than {MIN_QUESTIONS_PER_EVENT} quiz
          questions.{" "}
          <Link to="/admin/events" className="text-highlight underline">See which in Events</Link>
        </p>
      )}

      {content.events.some((ev) => needsReview(ev)) && (
        <p className="mt-6 rounded-xl border border-highlight p-4">
          {content.events.filter((ev) => needsReview(ev)).length} planned or ongoing events haven't been checked in 90
          days.{" "}
          <Link to="/admin/events" className="text-highlight underline">Review them in Events</Link>
        </p>
      )}

      <section className="mt-10 panel rounded-xl p-6" aria-labelledby="sleep-title">
        <h2 id="sleep-title" className="text-3xl">Sleep mode</h2>
        <p className="mt-2 text-text-muted">
          Turns the screen black at its lowest brightness without powering the kiosk down. A touch anywhere wakes it
          to the welcome screen. You'll be signed out.{" "}
          {schedule?.enabled
            ? `It also sleeps on its own from ${formatTime(schedule.sleepAt)} to ${formatTime(schedule.wakeAt)} every day.`
            : "To have it sleep on its own every night, set a sleep schedule in "}
          {!schedule?.enabled && <Link to="/admin/settings" className="text-highlight underline">Settings</Link>}
          {!schedule?.enabled && "."}
        </p>
        <button onClick={sleepNow} disabled={busy} className={buttonClass("primary", "mt-4")}>
          Put the kiosk to sleep now
        </button>
      </section>

      <section className="mt-10 panel rounded-xl p-6">
        <h2 className="text-3xl">Backups</h2>
        <p className="mt-2 text-text-muted">
          A backup is one .zip file with all content and media. Export one after every round of changes and keep a
          copy off the kiosk. Importing a backup replaces all content; the current version is kept first.
        </p>
        <div className="mt-4 flex flex-wrap gap-4">
          <button onClick={doExport} disabled={busy} className={buttonClass("primary")}>Export backup</button>
          <button onClick={() => fileInput.current?.click()} disabled={busy} className={buttonClass("secondary")}>
            Import backup…
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".zip,application/zip"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) setPendingImport(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </div>

        {pendingImport && (
          <div role="alertdialog" aria-labelledby="import-confirm" className="mt-4 rounded-xl border-2 border-highlight p-4">
            <p id="import-confirm">
              Replace all content with <strong>{pendingImport.name}</strong>?
            </p>
            <div className="mt-3 flex gap-4">
              <button onClick={() => setPendingImport(null)} className={buttonClass("secondary")}>Cancel</button>
              <button onClick={doImport} className={buttonClass("primary")}>Replace content</button>
            </div>
          </div>
        )}

        <p aria-live="polite" className="mt-4 text-text-muted">{backupStatus}</p>
      </section>
    </div>
  );
}
