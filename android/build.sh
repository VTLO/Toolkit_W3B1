#!/usr/bin/env bash
# Builds dist/VTLO-Toolkit-W3B1.apk without Gradle, from the plain Android SDK tools.
# Debian/Ubuntu: sudo apt-get install -y android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange openjdk-17-jdk
# Any SDK works too: ANDROID_JAR=/path/to/android.jar BUILD_TOOLS=/path/to/build-tools/34.0.0 ./android/build.sh
set -euo pipefail
cd "$(dirname "$0")"
ROOT=$(cd .. && pwd)
ANDROID_JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
BT=${BUILD_TOOLS:-}
tool() { if [ -n "$BT" ] && [ -x "$BT/$1" ]; then echo "$BT/$1"; elif [ -x "/usr/lib/android-sdk/build-tools/debian/$1" ]; then echo "/usr/lib/android-sdk/build-tools/debian/$1"; else command -v "$1"; fi; }
AAPT=$(tool aapt); ZIPALIGN=$(tool zipalign); APKSIGNER=$(tool apksigner); DX=$(tool dx || true); D8=$(tool d8 || true)
OUT=build
rm -rf "$OUT" && mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/assets"

echo "[1/6] assets"
cp -r "$ROOT/web" "$OUT/assets/www"
rm -f "$OUT/assets/www/sw.js"

echo "[2/6] resources"
"$AAPT" package -f -m -M AndroidManifest.xml -S res -A "$OUT/assets" -I "$ANDROID_JAR" -J "$OUT/gen" -F "$OUT/app.unsigned.apk"

echo "[3/6] javac"
javac -nowarn -Xlint:-options -source 8 -target 8 -encoding UTF-8 -bootclasspath "$ANDROID_JAR" -d "$OUT/classes" \
  $(find src "$OUT/gen" -name '*.java')

echo "[4/6] dex"
if [ -n "$D8" ]; then "$D8" --min-api 21 --lib "$ANDROID_JAR" --output "$OUT" $(find "$OUT/classes" -name '*.class');
else "$DX" --dex --min-sdk-version=21 --output="$OUT/classes.dex" "$OUT/classes"; fi

echo "[5/6] package + align"
(cd "$OUT" && "$AAPT" add -f app.unsigned.apk classes.dex >/dev/null)
"$ZIPALIGN" -f -p 4 "$OUT/app.unsigned.apk" "$OUT/app.aligned.apk"

echo "[6/6] sign"
KS=${KEYSTORE:-vtlo-debug.keystore}
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass android -keypass android -alias vtlo -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=VTLO,O=VTLO,C=FR" >/dev/null 2>&1
fi
mkdir -p "$ROOT/dist"
"$APKSIGNER" sign --ks "$KS" --ks-pass pass:${KS_PASS:-android} --key-pass pass:${KEY_PASS:-android} --ks-key-alias ${KS_ALIAS:-vtlo} \
  --min-sdk-version 21 --out "$ROOT/dist/VTLO-Toolkit-W3B1.apk" "$OUT/app.aligned.apk"
"$APKSIGNER" verify "$ROOT/dist/VTLO-Toolkit-W3B1.apk"
rm -f "$ROOT/dist/VTLO-Toolkit-W3B1.apk.idsig"
ls -la "$ROOT/dist/VTLO-Toolkit-W3B1.apk"
