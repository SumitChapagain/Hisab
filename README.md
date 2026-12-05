# Hisab

Hisab is an offline-first shared-expense manager for Android, built with Expo, React Native, Expo SQLite, and TypeScript.

## Run locally

```powershell
npm install
npm start
npm run android
```

## Build an installable APK

The production and preview EAS profiles are configured to produce APK files:

```powershell
npm install -g eas-cli
npm run eas:login
eas build -p android --profile preview
```

For Play Store distribution, use `buildType: app-bundle` instead in `eas.json`.

## Android configuration

- Application ID: `com.hisab.expensemanager`
- Application name: Hisab
- Main storage: Expo SQLite
- Primary cycle: Bikram Sambat
- Backup format: validated Hisab JSON

## Install the APK

1. Download the APK from the EAS build link.
2. On Android, allow installation from your browser or file manager.
3. Open `Hisab` and complete first-time setup.

Data is stored locally and remains after the app is closed or reopened.
