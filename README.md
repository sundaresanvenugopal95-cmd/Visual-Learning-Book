# Visual Learning Book

Turn the images from your daily learning into a bound, page-turning textbook. One image becomes one page, each learning day becomes a chapter, and the table of contents, page numbers and reading position build themselves.

Everything runs on the device. There is no backend, account, cloud database, paid API or network request after the app has been installed.

## What it does

- **A private library** — create, edit and delete books, with covers, accents, descriptions and live stats.
- **Learning days as chapters** — add unlimited days, reorder chapters, and reorder or replace page images. Skip a day and come back later: choosing a position (or simply a lower day number) slots it back into the right place.
- **Drag-and-drop uploads** — PNG, JPG and WebP, with previews, size validation per-file progress, and inline editing of the destination learning day.
- **Automatic pagination and contents** — every book gets a generated Contents page directly after the cover. Topics are numbered Content 1, Content 2, and so on, with the pages each topic spans. Page numbers, chapters and the sidebar table of contents are derived from the ordered images.
- **A real reader** — page-curl animation, covers, shadows, single- and double-page modes, swipe and keyboard navigation, fullscreen, zoom, search, bookmarks and per-book progress.
- **Portable backups** — export one book or the whole library as a ZIP containing a readable manifest and the original images. Imports are fully validated first and always create new copies.
- **Background themes** — pick a background for the app and an independent base tone for reader covers, from a small set of themes (Paper, Navy) that persist locally.
- **Image-matched page ambience** — every reader page samples the colours of its own uploaded image and builds a soft multi-stop page gradient, while the reader’s outer glow shifts to match the page you are viewing (music-player style). Derived colours are cached in memory and never written to the library or backups.
- **Offline PWA** — installable in a desktop or mobile browser and usable without a connection after the first load.
- **Android app** — the same codebase runs in a Capacitor WebView with filesystem-backed images, native share, splash screen and back-button handling.

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS, React Router 7, Dexie (IndexedDB), react-pageflip, Framer Motion, JSZip, Zod and Capacitor (Android).

## Run it locally

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Open the URL Vite prints (normally `http://localhost:5173`).

### Production build

```bash
npm run build
npm run preview
```

The build output goes to `dist/`. `npm run build` also type-checks the project and generates the service worker.

## Deploy the web app

The app is deployed to GitHub Pages from `.github/workflows/deploy-pages.yml`. Every push to `main` builds with `GITHUB_PAGES=true` and publishes `dist/`:

**https://sundaresanvenugopal95-cmd.github.io/Visual-Learning-Book/**

The workflow passes `GITHUB_PAGES=true` so Vite uses the `/Visual-Learning-Book/` base path. Local development, `npm run preview` and the Capacitor build keep the root base path.

## Using the app

1. Create a book from the dashboard or library.
2. Add a learning day — this becomes a chapter.
3. Upload that day's images. Each image is one page, in upload order. A day can hold as many pages as its topic needs.
4. Open the reader. After the cover, the generated Contents page lists each topic with the pages it spans. Tap a topic to jump straight to it, or use the arrow buttons, swipe, or the keyboard arrows to turn pages.
5. The reader remembers the current page, image and bookmark positions for each book.

The table of contents panel also contains search and the bookmark list. Page layout can be switched between one and two pages from the reader header or the panel.

### Editing pages

On a book's detail page, open a chapter to:

- move pages left or right;
- replace an image (the new file becomes that page);
- delete an image (its bookmark is removed too);
- reorder chapters.

Use **Edit** on a learning day to change its day number, title or notes. The **Position in book** dropdown places that day anywhere in the sequence — for example, add Day 8 after finishing Day 13 and put it back after Day 7. When adding a day, the suggested position follows its day number automatically, so missing days do not appear at the end by accident.

Page numbers across the whole book are recalculated automatically after every change.

## Where your data lives

| Data | Web | Android |
| --- | --- | --- |
| Books, days, page metadata, bookmarks, progress | IndexedDB (Dexie database `visual-learning-book`) | IndexedDB inside the app WebView |
| Original/display/thumbnail image files | IndexedDB asset table (`assets`, keyed by path) | Files under `Directory.Data/vlb/assets` via Capacitor Filesystem |
| Settings such as reader mode | `localStorage` | `localStorage` inside the app WebView |

Images are never sent anywhere. Originals are kept untouched; a display copy (WebP, up to 2000px) and a thumbnail (WebP, up to 480px) are generated for fast reading. A replaced or deleted page's derived files are cleaned up with it.

Because browser storage belongs to the browser profile, clearing site data removes the library. Export a backup before clearing browser data or moving to another device. On Android the data lives in the app's private storage, so uninstalling the app also removes it.

### Moving books from the web app to the APK

The website and the Android APK are separate apps with separate storage. Installing the APK does **not** copy books that were uploaded in the browser. To move them:

1. On the web app, open **Backup** and export the book (or the whole library) as a ZIP.
2. Copy the ZIP to the phone (download, USB, cloud drive, or the share sheet).
3. Install and open the APK, then use **Backup → Import** and pick the ZIP.

After import, the books and images are stored in the app's private Android storage and remain available across launches and app updates. Uninstalling the app clears them, so keep a ZIP backup.

### Preloaded books in the APK

The APK release also ships with a copy of the current library, so a fresh install opens with the books already on the shelf. This uses a seed archive at `seed/library.zip`:

- It is a normal backup ZIP produced by **Backup → Export all**.
- `npm run android:seed` copies it to `dist/seed/library.zip` for the Capacitor build only; the public web build does not include it.
- On first launch, the app imports the archive only when its library is empty, then records a local flag so it never imports twice.
- Existing books are never replaced. If the app already has books, the seed is skipped.
- Updating the seed only affects fresh installs; an installed app keeps its own library.

Because the seed is committed to this public repository, its images are publicly downloadable from GitHub. Replacing `seed/library.zip` with a new export ships a different preloaded library in the next APK build.

## Backup format

A backup is a normal ZIP:

```
manifest.json
README.txt
images/<image-id>.<ext>       # original image bytes
covers/<book-id>.<ext>        # custom book cover, when set
```

`manifest.json` contains the app format/version, books, days, image metadata, bookmarks and reading progress. Display copies and thumbnails are not stored in the archive; they are rebuilt from the originals after import.

Import behaviour:

- the ZIP structure, manifest schema, duplicate IDs, paths, declared MIME types, sizes and file signatures are validated before any write;
- a failed import leaves the existing library untouched;
- imported books, days and images receive new IDs and are added as copies, never merged into existing books.

On the web, exports download through the browser. On Android, the app first tries `Documents/Visual Learning Book Exports`; if the platform does not allow that write, it keeps a private cache copy and opens the system share sheet so the file can be saved elsewhere.

## PWA / offline use

`vite-plugin-pwa` generates the manifest and a Workbox service worker. After one successful production load, the app shell, fonts, styles and scripts are precached. Library data is already local, so the app works offline. Use the browser's **Install app** action to add it to the home screen or desktop.

The generated service worker is only active in a production build (or a preview of one), not in the Vite dev server.

## Android app

The native project lives in `android/`. Capacitor configuration is in `capacitor.config.ts`.

Requirements for building:

- Node.js 24 or newer (the Capacitor 9 CLI requires it);
- Java 21 (or a JDK supported by the installed Android Gradle Plugin);
- Android Studio with the Android SDK and platform/build tools;
- `ANDROID_HOME` / `ANDROID_SDK_ROOT` set, or the SDK installed through Android Studio.

### Sync the web build and run on a device

```bash
npm run android:sync
npm run android:open
```

`android:sync` builds the web app, copies `seed/library.zip` into the build when present, copies `dist/` into `android/app/src/main/assets/public`, then updates native plugin wiring. In Android Studio choose a connected device or emulator and press Run.

### Build a debug APK from the command line

```bash
npm run android:sync
npm run android:apk
```

The APK is written to:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

Install it with `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`.

For a release build, create a signing key and configure `signingConfigs` in `android/app/build.gradle` (or use Android Studio's **Generate Signed Bundle / APK** flow), then run `./gradlew assembleRelease` or `bundleRelease`.

### Native behaviour

- The app ID is `com.visuallearningbook.app`; display name is **Visual Learning Book**.
- Icons and splash screens are generated into `android/app/src/main/res` from the same artwork as the PWA.
- The Android back gesture/button navigates back through the app history and exits from the root.
- Images are stored through the Capacitor Filesystem plugin under the app's private data directory, not in the WebView database.
- The status bar follows the warm paper theme; the WebView respects safe areas for notches and gesture bars.

### Download the APK

The latest debug APK is attached to the GitHub release:

**https://github.com/sundaresanvenugopal95-cmd/Visual-Learning-Book/releases/latest/download/app-debug.apk**

Download it on the phone, allow installation from unknown sources, and open it. The APK opens with the preloaded books already imported. Use **Backup → Import** to add a newer backup later; imports always create copies and never modify the existing shelf.

### Build the APK without a local Android SDK

`.github/workflows/android-apk.yml` builds a debug APK on GitHub's runners. Open **Actions → Build Android APK → Run workflow** on `main`, wait for the run, then download the `visual-learning-book-debug-apk` artifact. It contains `app-debug.apk`.

The workflow can also be triggered by pushing a tag that starts with `v` (for example `git tag v1.0.0 && git push origin v1.0.0`).

This local machine does not have a JDK or Android SDK installed, so the APK cannot be assembled here. The native project, icons, splash screens, Gradle wiring and configuration are in place. Use the local steps above on a machine with the Android toolchain, or use the GitHub Actions workflow.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check and build the production PWA into `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run lint` | Run oxlint. |
| `npm run icons` | Regenerate PWA/browser icons in `public/icons`. |
| `npm run android:assets` | Regenerate Android launcher icons and splash screens. |
| `npm run android:sync` | Build the web app and sync it into the Android project. |
| `npm run android:open` | Open the Android project in Android Studio. |
| `npm run android:apk` | Assemble a debug APK with Gradle. |

## Project layout

```
src/
  components/      layout, UI primitives, books, days and reader pages
  context/         toast and confirmation providers
  hooks/           live data, asset URLs, element size, fullscreen, back button
  lib/             ids, dates, formatting, image processing, download, platform
  models/          typed domain models, book document builder, Zod schemas
  pages/           dashboard, library, book detail, upload, backup, reader
  services/        Dexie schema, books/days/images/bookmarks/progress, backup, assets
  services/storage asset-store abstraction (web IndexedDB / native Filesystem)
scripts/           icon and Android asset generators
android/           Capacitor Android project
```

## Notes and limits

- Browser storage quotas vary. Very large libraries are better kept in the Android app, where images live in app storage rather than a browser profile.
- Backups store originals, so a library of many high-resolution screenshots can produce a large ZIP. The import path is chunk-aware and progress is reported.
- The reader uses `react-pageflip`; resizing the window recalculates the book size, and changing page layout recreates the flipbook to keep page indices correct.
