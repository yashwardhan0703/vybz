# VybZ Music — APK & Web Deploy Policy

1. **Silent Live Web Sync by Default (No Unnecessary APK Version Bump):**
   - For web UI, styling, playlist/catalog, or image updates where Android native Java/Kotlin code (`MainActivity.java`, `MediaNotificationService.java`, `VibeReminderReceiver.java`, `AndroidManifest.xml`, permissions, or `build.gradle.kts`) has **not** changed:
     - Keep `latestVersion` (currently `"3.5.2"`) and `versionCode` (currently `22`) **unchanged** across `worker.js`, `public/version.json`, `public/api/apk-version`, `UpdateNotification.tsx`, and `android-source/app/build.gradle.kts`.
     - Existing APK users automatically receive all web/asset updates live via `MainActivity.java` (`shouldInterceptRequest` Live Web Sync) without an intrusive "Download APK" popup.

2. **Always Refresh `public/VybZ.apk` on Deploy (Excluding `*.apk` Bloat):**
   - Clean `C:\Users\HP\Desktop\vybz web app\android-source\app\src\main\assets\` and copy fresh `dist/` contents **excluding all `*.apk` files** (so old APKs in `public/` are never bundled inside the APK).
   - Rebuild (`build_apk.bat` -> `assembleRelease`), sign with `vybz-release.jks` (`sign_apk.bat`), verify with `apksigner.bat verify --verbose`, and copy the signed APK to `public/VybZ.apk` before running the final `npm run build` and `npx wrangler deploy`.

3. **Version Bump Reminder Rule:**
   - If the user asks to bump `latestVersion` or `versionCode`, **remind them of this rule first** and confirm whether native Android changes actually require forcing an in-app APK download prompt for existing users.
