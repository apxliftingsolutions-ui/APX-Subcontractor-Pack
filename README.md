# APX Subcontractor Pack

The worker edition of APX Job Pack for APX's self-employed site crew (Android).

Workers get:
- **Sign-offs:** job details, lift plan PDF (view and sign), Permit to Load, Permit to Lift, rescue plan, briefing register, toolbox talks
- **Checks:** LOLER weekly inspections, plant daily checks
- **Hours:** their own weekly timesheets (minimum 10 hrs Mon–Fri, 8 hrs Sat–Sun), pre-filled with their name and role
- **Me:** their details, cards and expiry dates, and the APX subcontractor agreement (they sign their part; APX countersigns)
- **Export:** any of the above as a PDF, shared by WhatsApp or email, plus backup and restore

Workers don't get quotes, invoices, Terms, expenses, referrals, TE certificates, plan reviews, audits, or APX's bank and VAT details.

## How it's built
`src/jobpack-index.html` is a copy of APX Job Pack's `www/index.html`. `scripts/make-worker.js` turns it into
`www/index.html` for workers. To bring in a newer APX Job Pack, copy its `www/index.html` over
`src/jobpack-index.html`, put the version up in `package.json` and push. If Job Pack's code has changed somewhere the
script relies on, the build stops and names the step to fix.

## Getting the APK
Push to GitHub. The Actions build puts `APX-Subcontractor-Pack-<version>.apk` on the Releases page.
Or, on a PC with Android Studio installed, double-click **BUILD-ANDROID.bat**.

Installing: send the APK to the worker's phone, tap it and allow "Install unknown apps". Each new version installs over the old one and keeps their data.

## Logo and store graphics
`store/logo-original.png` is the master logo. The app icon, splash screen and header mark in `assets/` are made from it,
and `store/` holds the Google Play icon (512×512) and feature graphic (1024×500).
