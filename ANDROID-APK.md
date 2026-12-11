# Build Android APK for Lãi kép

The Android app uses a dedicated Vite client entry point. It bundles the savings interface, calculations, background video, logo and local assets into the APK. It does not load the Vercel/Nitro server at runtime.

## Build the offline client locally

Run `npm install`, then `npm run build:capacitor`. The output is written to `dist-capacitor/`; it is a local client bundle and does not need the Nitro/Vercel server at runtime. The Android wrapper is generated in CI so the repository does not need to commit generated Gradle files.

## Firebase Android setup (one time)

1. Open Firebase Console → Project settings → Your apps → Add app → Android.
2. Use package name: `vn.q89.laikep`.
3. Open the **Android APK** GitHub Actions run and copy the debug SHA-1 shown in its summary.
4. Add that SHA-1 to the Android app in Firebase.
5. Ensure Google is enabled under Authentication → Sign-in method.
6. Download the Android `google-services.json` file.
7. Base64-encode the file and save the result as a GitHub Actions repository secret named `GOOGLE_SERVICES_JSON_BASE64`.
   - Termux/Linux: `base64 -w 0 google-services.json`.
   - macOS: `base64 google-services.json | tr -d '\\n'`.
8. Run the **Android APK** workflow again. Download the `lai-kep-debug-apk` artifact.

The workflow keeps a stable debug signing key in GitHub Actions cache so its SHA-1 remains the same across workflow runs. This debug APK is for installation/testing, not Play Store release signing.

## Offline behavior

- Savings books, schedules, piggy-bank entries, calculations and PIN verifier stay in the app's local WebView storage.
- The Firebase JavaScript SDK restores the signed-in user locally. Internet is needed for a new Google sign-in or re-authentication when recovering a forgotten PIN.
- No savings records are uploaded to Firebase, Vercel, or another server.
- Uninstalling the app or clearing its app data deletes local records. Use the encrypted backup/export feature before changing devices.
