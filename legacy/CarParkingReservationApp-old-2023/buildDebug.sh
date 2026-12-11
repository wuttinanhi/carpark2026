#!/bin/sh
mkdir -p android/app/src/main/assets
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res
cd android
./gradlew assembleDebug

# output debug apk
# android/app/build/outputs/apk/debug

rm -rf ./android-build-output/
cp -R ./android/app/build/outputs/ ./android-build-output/