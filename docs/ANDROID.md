# Building and installing the kiosk app (Android)

The kiosk runs the app as an Android app (APK) built with Capacitor. It works fully
offline: content, media and the admin PIN live on the kiosk itself.

Day-to-day development still happens in a normal browser with `npm run dev`.
You only build the APK to test on the kiosk or to install a new version.

## One-time setup (the computer that builds the APK)

1. Install **Android Studio** from developer.android.com/studio. It includes Java and
   the Android SDK. It's a large download.
2. Open Android Studio once and let it finish downloading its components.

> **Gradle must stay at 8.14.3.** Android Studio sometimes offers to upgrade Gradle or the
> Android Gradle Plugin (a popup or a "Project update recommended" banner). **Always say
> no.** Gradle 9 breaks the APK build (an error mentioning `InternalProblems`). This has
> happened twice already. Before every kiosk build, check that
> `android/gradle/wrapper/gradle-wrapper.properties` ends in `gradle-8.14.3-all.zip`.

## Build a test version

```bash
npm run android:sync     # builds the web app and copies it into the Android project
npm run android:open     # opens the Android project in Android Studio
```

In Android Studio, wait for "Gradle sync" to finish (bottom status bar), then use
the **Build** menu to build an APK. Menu wording changes between versions; look for
**Build APK(s)** or **Generate APKs**. The debug APK lands in
`android/app/build/outputs/apk/debug/`.

Run `npm run android:sync` again every time the web code changes, before building.

## Test on a tablet or emulator from the command line

Both commands need a device with USB debugging on, plugged in by USB, or an emulator
that is already open (start one in Android Studio's **Device Manager**). If more than
one is available, you are asked which to use.

```bash
npm run android:run      # full build: builds everything, installs it and opens the app
npm run android:dev      # live reload: saved changes appear on the device in seconds
```

- **`android:run`** does the web build, the sync and the APK build in one step, with no
  Android Studio clicks. The result is the real offline app, the same as on the kiosk.
- **`android:dev`** starts the dev server and installs a version of the app that loads
  its screens from your computer through the USB connection. Leave it running while
  you work and press Ctrl+C to stop.

The live reload version only works while `android:dev` is running; after you stop it,
the app shows "Webpage not available". Run `npm run android:run` to put the normal app
back. Never install a live reload build on the kiosk.

Run `android:dev` again (or `android:run`) after adding a Capacitor plugin or changing
anything in `android/`. Live reload only covers the web code.

## Build the real kiosk version (signed)

The kiosk must always get APKs signed with the **same key**, or Android refuses to
update the app, and uninstalling it erases all content. So:

1. In Android Studio: **Build → Generate Signed App Bundle or APK → APK**.
2. The first time, choose **Create new…** to make a keystore. Save the keystore file
   and both passwords in a password manager. **Never commit the keystore to GitHub**
   (`.gitignore` blocks `*.jks` and `*.keystore`, but don't rely on that alone).
3. Choose the **release** build. The APK lands in `android/app/release/`.

Use only release APKs on the kiosk. A debug APK is signed with a different key, so
switching between debug and release on the kiosk fails.

## Install on the kiosk, step by step

This is the whole path from the code on GitHub to a new version on the museum kiosk. The
kiosk's USB and Wi-Fi debugging connections don't work, and RustDesk's file transfer can
only reach RustDesk's own folder, so the APK goes through Google Drive and the kiosk's
web browser.

**On the computer: build the APK**

1. Open PowerShell in the project folder and run these one at a time:
   `git checkout main`, `git pull`, `npm install`, `npm run android:sync`.
2. Open the project in Android Studio (`npm run android:open`) and click
   **File → Sync Project with Gradle Files**. If it offers a Gradle or Android Gradle
   Plugin upgrade, close it and **don't accept** (see the Gradle warning above).
3. Click **Build → Generate Signed App Bundle or APK → APK → Next**. Choose the same
   keystore file as always (key alias `kiosk`), type both passwords, click **Next**, pick
   **release** and click **Create**.
4. When Android Studio says it's done, the file is `android\app\release\app-release.apk`.

**On the computer: share it**

5. Upload `app-release.apk` to Google Drive. Right-click it, choose **Share**, set
   **General access** to **Anyone with the link**, and click **Copy link**. A short link
   (for example from tinyurl.com) is easier to type on the kiosk.

**On the kiosk (through RustDesk or in person)**

6. If the kiosk's navigation bar is off (Android **Settings → Display → Navigation Bar**),
   turn it on first so Back and Home are there while you install; turn it off again at the
   end. Leave **Status Bar** (same page) off; it blocks the swipe-down quick settings. Without the bar, RustDesk's phone icon (toolbar) has Back, Home and Recents, and a
   right-click in RustDesk is Back.
   Then get to a web browser. Normally: **Admin → Settings → Kiosk lock → Open Android
   settings** (version 1.5 and later; if the kiosk lock is on, tap **Unlock for
   maintenance** first). If Infinity Kiosk is the Home app, switch it back to the original
   launcher under **Apps → Default apps → Home app**, so that Home shows Android's apps.
   Press Home and open the browser. Switch the Home app back to Infinity Kiosk when the
   update is done. On version 1.4 or older (1.4 has the button but its Settings screen fails to open), a USB keyboard
   plugged into the kiosk can open the browser with **Windows key + B**.
7. In the browser, open the Drive link and tap **Download** (and **Download anyway** if it
   warns that it can't scan the file).
8. Open the downloaded file. If Android asks, allow installing apps from this browser,
   then go back.
9. Tap **Update**, never Uninstall (uninstalling erases all content). Then open
   Infinity Kiosk. If it shows **This update isn't finished**, enter the staff PIN there.
10. In admin, check the version you expect is running, then tap through the screens.

Other ways, where they work: copy the APK to a USB drive and open it in the kiosk's
Files app, or with USB debugging, `adb install -r app-release.apk` (`-r` keeps the app's
data).

## First-time kiosk setup

1. Open **Infinity Kiosk**.
2. Set up the kiosk lock (**docs/KIOSK-LOCK.md**). It makes the app the Home app, opens it
   at startup and keeps visitors in it. Without the lock, at least make it the Home app:
   **Settings → Apps → Default apps → Home app → Infinity Kiosk** (wording varies by device).

   > **Before making it the Home app, check you can get back out.** The museum kiosk hides
   > Android's bars, so once the app is the Home app the only way back to Android is
   > **Admin → Settings → Kiosk lock → Open Android settings**, which needs version 1.5 or
   > later. Tap it once to check it works before you change the Home app. To undo, open
   > Android settings that way and pick the original launcher under **Apps → Default apps
   > → Home app**.
3. Tap the top-left corner 5 times quickly. The kiosk asks you to **create a staff PIN**
   (4–8 digits), then shows a one-time **recovery code**. Save both in a password manager.
   See **docs/ADMIN-PIN.md**.
4. In the admin dashboard, **Import backup…** and pick the content backup zip.
5. Tap through every screen, then **Export backup** and copy the file off the kiosk.

## Updating

- **Content:** prepare it on a laptop (browser admin), **Export backup**, copy the zip
  to the kiosk, **Import backup**. Or edit directly on the kiosk.
- **App:** build a new signed release APK with the same key and install it over the
  old one (**Update**, never Uninstall), as in **Install on the kiosk, step by step**
  above. Content and the PIN are kept. If the kiosk lock
  is on, first tap **Admin → Settings → Kiosk lock → Unlock for maintenance**. Bump
  `versionCode` and `versionName` in `android/app/build.gradle` for each kiosk build
  (now `versionCode 6`, `versionName "1.5"`).
- **New app, old content:** the kiosk keeps its own content when the app is updated, not
  the content in `data/content.json`. If a new version has stricter content rules (for
  example, at most 3 photos per event) and the kiosk's saved content breaks one, the app
  shows **This update isn't finished** instead of the timeline. Staff enter the PIN there
  to switch to the content built into the new version; the old content is kept as a saved
  version, and the PIN, recovery code and uploaded photos stay. To keep changes made on
  the kiosk, import a backup made with the new version afterwards.

## Older Android WebViews

The replacement kiosk (December 2026) has an older built-in web engine (Android System
WebView) than the laptop browsers we test in, and it shows the app at 1280x720 page pixels
rather than 1920x1080. Newer CSS that it doesn't understand is silently ignored: `100dvh`
was, which left an empty strip at the bottom of every screen until PR #134 added a
`100vh` fallback. When using newer CSS (`dvh`/`svh`, `cqh`, `:has()`, container queries),
add a fallback that older browsers understand. Capacitor's system-bar padding is also
turned off in `capacitor.config.json` (`SystemBars.insetsHandling: "disable"`, PR #132),
since the kiosk hides Android's bars.

## Where things live on the kiosk

| What | Where |
|---|---|
| Content, media, previous content versions | The app's private storage (erased only if the app is uninstalled or its data is cleared) |
| Exported backups | `Documents/InfinityKiosk/` (copy these off the kiosk by USB) |
| Admin PIN and recovery code | Stored as salted hashes in the app's settings |

## If the PIN is forgotten

Use the recovery code: on the sign-in keypad tap **Forgot the PIN?**, enter the code and
choose a new PIN. No content is lost. Full steps: **docs/ADMIN-PIN.md**.

If the recovery code is lost too, the only fix is **Settings → Apps → Infinity Kiosk →
Storage → Clear data**, which also erases all content. Then open the app, create a new
PIN, and import the latest backup. This is why regular backups matter. With the kiosk
lock on, Android blocks Clear data, so the only way back in is a factory reset
(docs/KIOSK-LOCK.md).

## Debugging on the kiosk

With a debug build and USB debugging on, open `chrome://inspect` in Chrome on your
computer to see the kiosk app's console and inspect its screens.

## App icon

The launcher icon is the gold infinity mark on slate navy (wall colors). The files are
`android/app/src/main/res/mipmap-*/ic_launcher*.png` (one folder per screen density),
and the navy background color is in `android/app/src/main/res/values/ic_launcher_background.xml`.
Android 8+ builds the icon from `ic_launcher_foreground.png` on that color and crops it to
the device's shape, so keep the artwork inside the middle 66 of 108 units. The icon only
changes on the kiosk after a new APK is built and installed.

## Kiosk lock

To keep visitors from leaving the app, set up the kiosk lock once: **docs/KIOSK-LOCK.md**.

## Not done yet

- Remote updates (only if the kiosk gets internet access)
