# Vitro – downloads and app config

This public repo only holds the Vitro app's installers and small config files. The source code is private.

- **Download (latest):** [Android APK](https://raw.githubusercontent.com/mrcaeed/vitro-updates/files/Vitro.apk) · Windows installer: from the website (the in-app updater downloads it in parts from the `files` branch)
- `update.json`: written automatically by the build; the apps read it to offer in-app updates.
- `notices.json`: push notifications to all apps. Add an item with a new unique `id`.
- `partners.json`: the "خرید اکانت" page.
- `mirrors.json`: other places the apps look for these files if GitHub is blocked.

Edit the json files right here on github.com (pencil icon → Commit). Apps pick changes up within a few hours.
