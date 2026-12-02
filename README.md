# My Grocery Tracker — GitHub Pages + Google Drive

A mobile-first personal grocery ledger in INR. It includes:
- Purchase capture with automatic quantity × rate calculation
- Monthly totals and category-wise spending
- Online vs Store totals
- Purchase history and CSV export
- Add, rename and remove categories
- Google Drive JSON-file sync starter

## 1. Publish free with GitHub Pages

1. Sign in to GitHub and create a **new public repository** (for example, `my-grocery-tracker`).
2. Upload all files in this folder to the repository's root. Keep `.nojekyll` and `manifest.webmanifest` in the root.
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
5. Wait for GitHub Pages to publish. The site address will look like `https://YOUR-GITHUB-USERNAME.github.io/my-grocery-tracker/`.

GitHub Pages serves the app over HTTPS at no hosting charge for a public repository. Keep in mind that the source files in a public repository are publicly viewable. Do not put private purchase data, access tokens, or a Google client secret in the repository.

## 2. Configure Google Drive sync

1. In Google Cloud Console, create a project and enable the **Google Drive API**.
2. Configure the OAuth consent screen. While the app is in Testing, add your Google account as a test user.
3. Create an OAuth 2.0 Client ID with application type **Web application**.
4. Under **Authorized JavaScript origins**, add the origin only, for example `https://YOUR-GITHUB-USERNAME.github.io` (do not include `/my-grocery-tracker/`).
5. Copy `config.example.js` to a new file named `config.js` and replace the placeholder with your OAuth Web Client ID.
6. Upload `config.js` to the repository root and wait for GitHub Pages to redeploy.
7. Open the published app and select **Connect Drive**. Approve the requested access.

Do not create or add a Google client secret to this browser app. The app requests the `drive.file` scope and stores its JSON data file in your Google Drive.

## 3. Install on your phone

- **Android (Chrome):** open the published URL, open the browser menu, and choose **Install app** or **Add to Home screen**.
- **iPhone (Safari):** open the published URL, tap **Share**, then **Add to Home Screen**.

## Important limitations

- This is a starter implementation. Configure OAuth and test Drive sync on your own account and devices before relying on it for important records.
- Offline changes remain in the browser's local storage and are not automatically queued for upload when connectivity returns.
- Simultaneous edits from multiple devices can overwrite one another; conflict resolution is not implemented.
- Google access tokens are held in memory; you may need to reconnect Drive after reloading the app.
- GitHub Pages is static hosting; it does not provide a private server or database for this app.
- This is an installable PWA, not an App Store or Play Store published native app.
