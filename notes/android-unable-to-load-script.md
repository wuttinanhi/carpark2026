# Fixing "Unable to load script" on Android (`app-debug.apk`)

## Cause

A debug APK (`app-debug.apk`) does not embed `index.android.bundle` inside the APK binary. At launch, React Native tries to fetch the JavaScript bundle from a running Metro dev server on `localhost:8081`.

If Metro is not running or port `8081` is not forwarded to the emulator, Android shows the red screen:

> `Unable to load script. Make sure you're running Metro or that your bundle 'index.android.bundle' is packaged correctly for release.`

---

## Option 1: Build a Standalone Release APK (Recommended)

Pass `--release` to bundle `index.android.bundle` directly inside the APK (signed with the debug keystore by default for testing, so no Metro server is needed):

```bash
./scripts/vps-build-android-apk.sh <user>@<build-vps-ip> \
   --private-key=./dev-vps-ssh-keys/id_ed25519 \
   --skip-setup \
   --release

./docker-android-test-2026/setup-vps.sh <user>@<emu-vps-ip> \
--private-key=./dev-vps-ssh-keys/id_ed25519 \
--skip-setup \
--apk=./output/app-release.apk

```

See [notes/vps-android-apk-build.md](./vps-android-apk-build.md) for full build flags.

---

## Option 2: Keep `app-debug.apk` and Connect to Local Metro

If you want live reload with `app-debug.apk`:

1. Keep the SSH tunnel open to the emulator VPS (forwarding noVNC `6080` and ADB `5555`):
   ```bash
   ssh -i ./dev-vps-ssh-keys/id_ed25519 -N -L 6080:127.0.0.1:6080 -L 5555:127.0.0.1:5555 <user>@<emu-vps-ip>
   ```

2. Start Metro locally in a separate terminal:
   ```bash
   pnpm --filter mobile-app start
   ```

3. Connect local `adb`, reverse port `8081` so the remote emulator can reach your local Metro server, and relaunch `com.carpark.carpark2026`:
   ```bash
   adb connect localhost:5555
   adb -s localhost:5555 reverse tcp:8081 tcp:8081
   adb -s localhost:5555 shell am force-stop com.carpark.carpark2026
   adb -s localhost:5555 shell am start -n com.carpark.carpark2026/.MainActivity
   ```
   Alternatively, tap **RELOAD** on the red error screen once Metro and `adb reverse` are active.
