# Field Sales Android app: setup guide

You need about an hour, a Google account and a free GitHub account. Do steps 1 to 5 once.

## 1. Create the database (Firebase)

1. Open https://console.firebase.google.com and choose **Create a project**. Name it `Lee Cooper Field Sales`. Google Analytics is not needed.
2. Open **Authentication > Get started > Email/Password**. Switch on the first option and save.
3. Open **Firestore Database > Create database**. Choose the **Standard** edition, location **asia-south1 (Mumbai)**, and **production mode**. The location cannot be changed later.
4. Open the **Rules** tab. Delete what is there, paste everything from `firestore.rules`, and choose **Publish**.

## 2. Connect the app to it

1. In Firebase, open **Project settings** (the gear). Under **Your apps**, choose the web icon `</>`. Name it `Field Sales` and register it.
2. Firebase shows `apiKey`, `authDomain`, `projectId` and `appId`. Paste those four values into `firebase-config.json`, between the quote marks.

These four values are not secret. The rules from step 1 protect the data.

## 3. Put the project on GitHub

1. Create a **private** repository on GitHub called `field-sales`.
2. Upload every file and folder from this project, keeping the folders as they are. The `.github` folder is hidden on many computers. If it does not upload, choose **Add file > Create new file**, name it `.github/workflows/build-apk.yml`, and paste in that file's contents.
3. Open **Settings > Secrets and variables > Actions > New repository secret**. Add `KEYSTORE_PASSWORD` and `KEYSTORE_BASE64` from `signing-secrets.txt`.

Keep `signing-secrets.txt` private, and keep a backup. Never upload it to GitHub. Without it, you cannot update the app on phones that already have it.

## 4. Build the app

1. Open **Actions > Build Android app > Run workflow**.
2. **security-tests** must show a green tick before you enter real data. It proves the database rules keep each team's records apart.
3. When **apk** finishes, open the run and download **field-sales-apk**. Unzip it to get `field-sales.apk`.

If either job fails, copy the last 30 lines of its log to Claude or your developer.

## 5. Create the head office login

Do this straight after the first build, before you share the app. The first person to do it controls the app.

1. Send `field-sales.apk` to your phone, open it and allow the install.
2. Tap **Create head office login**. Use a real email, so you can reset the password.
3. In **Setup**, add products with prices, people, distributors, targets and promotions.
4. Tap **Login** next to each person to give them a user ID and password.

## 6. Give it to the team

Share the APK. Each person installs it, logs in once with internet, and allows location and camera. After that it opens and works offline.

**Google's new install rule:** from January 2027 Google is rolling out a rule worldwide that apps must come from a verified developer to install normally. Register your company, the app name `com.crestella.fieldsales` and your signed APK in Google's Android Developer Console: https://developer.android.com/developer-verification

## Good to know

- **Location:** each visit saves GPS and its accuracy. An outlet's position is set by its first accurate visit. Later visits over 200 m away are flagged. If GPS fails, the visit saves but shows "No location". The app does not detect fake-GPS apps.
- **Photos:** only the camera can be used, not the gallery. Outlet, date, time and location are printed on the photo.
- **Offline:** entries wait on the phone and send themselves. People should not log out, clear app data or uninstall until everything is sent. The app stops them logging out too early.
- **Free limits:** Firebase's free plan includes 1 GiB of storage, 50,000 reads and 20,000 writes a day. Photos use most of the space: 1 GiB holds roughly 8,000. Watch **Firestore > Usage**. If you reach a limit, move to the pay-as-you-go plan and set a budget alert.
- **Privacy:** tell staff that visits record their location and photos. Location is recorded only when they log a visit.
- **Backups:** the free plan has no automatic backup. Download visits and scores each month.
- **Optional:** a developer can run `npx firebase deploy --only firestore` to add the settings in `firestore.indexes.json`. They cut storage and should be in place before you go beyond the pilot.
