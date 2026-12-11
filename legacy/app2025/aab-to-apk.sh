rm -rf ./app-release.apks
rm -rf ./app-release.aab

cp ./android/app/build/outputs/bundle/release/app-release.aab ./app-release.aab

# ---
# enter `android` when ask `Enter keystore password: `
# ---
java -jar ./bundletool-all-1.18.2.jar build-apks --bundle=./app-release.aab --output=./app-release.apks \
   --ks=./android/app/debug.keystore --ks-key-alias=androiddebugkey --ks-pass=pass:android

java -jar ./bundletool-all-1.18.2.jar install-apks --apks=./app-release.apks
