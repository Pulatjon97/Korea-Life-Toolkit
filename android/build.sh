#!/usr/bin/env bash
# Builds android/build/korea-life-toolkit.apk.
#
# Needs `npm install`, a JDK, and Android's command line tools. On Ubuntu:
#   sudo apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java
#
# The signing key lives in .data/, outside Git. Keep it: Android only installs an update over the
# app if both are signed with the same key.
set -euo pipefail
cd "$(dirname "$0")/.."

out=android/build
shell=android/shell
sdk=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
key=.data/android-key.p12
password=.data/android-key.password
rm -rf "$out" && mkdir -p "$out/classes" "$out/apk/assets"

npx vite build -c android/vite.config.mts
cp -r "$out/web" "$out/apk/assets/web"

aapt2 compile --dir "$shell/res" -o "$out/res.zip"
aapt2 link -o "$out/base.apk" -I "$sdk" --manifest "$shell/AndroidManifest.xml" "$out/res.zip"
javac --release 8 -Xlint:-options -encoding UTF-8 -classpath "$sdk" -d "$out/classes" \
  "$shell"/java/app/korealifetoolkit/*.java
dalvik-exchange --dex --min-sdk-version=26 --output="$out/apk/classes.dex" "$out/classes"
(cd "$out/apk" && zip -qr ../base.apk classes.dex assets)
zipalign -f -p 4 "$out/base.apk" "$out/aligned.apk"

if [ ! -f "$key" ]; then
  mkdir -p .data
  (umask 077 && openssl rand -hex 24 > "$password")
  keytool -genkeypair -keystore "$key" -storetype PKCS12 -storepass:file "$password" \
    -alias app -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Korea Life Toolkit"
  chmod 600 "$key"
fi
apksigner sign --ks "$key" --ks-pass "file:$password" --out "$out/korea-life-toolkit.apk" \
  "$out/aligned.apk"
echo "Done: $out/korea-life-toolkit.apk"
