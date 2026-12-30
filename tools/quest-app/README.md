# The headset app

Wraps `store/` in an app that opens straight into VR. The game itself is not inside the app file, so a new version of the game needs no new app file.

1. `npm i @meta-quest/bubblewrap-cli`, JDK 17 or later, and the Android tools (platform 34, build-tools 35).
2. Make the project from `twa-manifest.json`, set `compileSdkVersion` and `targetSdkVersion` to 34, and swap `jcenter()` for `mavenCentral()`.
3. Run `fix.py` in the project folder (what Meta's upload check asks for), and raise the version number each time.
4. `gradle assembleRelease`, then `zipalign` and `apksigner --min-sdk-version 24 --v2-signing-enabled true` with the signing key. The key is not kept here. It must be the same one every time.
5. `https://bentleybartlett9-droid.github.io/.well-known/assetlinks.json` must name the app and its key, or it will not open.
