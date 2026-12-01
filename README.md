# Taniro — Crypto Trading Practice

## Files
- `index.html` — main interface
- `style.css` — styling
- `app.js` — simulator, chart, positions, trading and local state
- `admin.js` — local demo admin panel
- `backup.js` — download and restore Taniro browser data

## Backup and restore
Use **⬇ پشتیبان** in the header to download a JSON backup. It captures all localStorage entries whose names start with `taniro_`, including simulator state, trading history, local admin settings, and locally saved missions (if present).
Use **⬆ بازیابی** to choose a previously downloaded backup. Restore replaces current Taniro-prefixed browser data with the backup contents and reloads the site. It does not modify unrelated localStorage keys.

Keep backup files somewhere safe. This is client-side storage and local admin data is not secure. Never use this prototype for real funds or sensitive credentials.

## Publish with GitHub Pages
Upload these files to the repository root and enable Pages from `main` / root.
