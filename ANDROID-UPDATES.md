# Android update process

The stable Android app uses application ID `com.sixtybest.tracker.stable` and stores progress in private app preferences. To preserve data on update, keep that ID, increment versionCode, and sign every release with the same owner-controlled private signing key. Never commit the private key or its password to GitHub.

Signing certificate SHA-256: `6c76d64841fdea8a9984a8062a332d25d84e0629f88f5d887bcd2dce8cd3b0a7`.

The workflow builds an unsigned APK. Sign it using the owner's private signing backup in a secure workspace, verify it with apksigner, then publish the signed APK and matching versionCode/versionName/SHA-256 in `downloads/60-for-the-best-stable.apk` and `downloads/update.json` in one commit. The app checks that manifest on request and opens the APK link for Android's installer. Do not clear preferences or change the package ID between stable releases.
