# Build & Release Guide — Pour Craft: Water Sort

## 1. Triggering GitHub Actions
The Android build workflow (`.github/workflows/build-android.yml`) runs automatically on every `push` to `main` or manually via **Actions → Build Android APK & AAB → Run workflow** (`workflow_dispatch`).

## 2. Downloading `.apk` and `.aab` Artifacts
1. Open the completed workflow run in GitHub **Actions**.
2. Scroll to the **Artifacts** section at the bottom.
3. Download:
   - **`PourCraft-apk`**: Installable Android `.apk` for testing on devices.
   - **`PourCraft-aab`**: Android App Bundle `.aab` for Google Play Console upload.
   (Artifacts are retained for **30 days**.)

## 3. Configuring Play Store Signing Secrets
For production Play Store releases, add the following repository secrets in **Settings → Secrets and variables → Actions**:
- `ANDROID_KEYSTORE_BASE64`: Base64-encoded `.jks` keystore file
- `ANDROID_KEYSTORE_PASSWORD`: Keystore password
- `ANDROID_KEY_ALIAS`: Key alias
- `ANDROID_KEY_PASSWORD`: Key password
