#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
root="$PWD"
build="${BUILD_DIR:-$PWD/build}"
bt="${BUILD_TOOLS:-${ANDROID_HOME:-$HOME/Android/Sdk}/build-tools/35.0.0}"
api="${ANDROID_JAR:-${ANDROID_HOME:-$HOME/Android/Sdk}/platforms/android-35/android.jar}"
mkdir -p "$build"
job=$(mktemp -d "$build/job.XXXXXX")
mkdir -p "$job/classes" "$job/dex"
"$bt/aapt" package -f -M android/AndroidManifest.xml -A web -S android/res -I "$api" -F "$job/base.apk"
if [[ -n "${ECJ_JAR:-}" ]]; then
 java -jar "$ECJ_JAR" -source 8 -target 8 -proc:none -encoding UTF-8 -bootclasspath "$api:$bt/core-lambda-stubs.jar" -d "$job/classes" android/MainActivity.java
else
 javac -source 8 -target 8 -encoding UTF-8 -bootclasspath "$api:$bt/core-lambda-stubs.jar" -d "$job/classes" android/MainActivity.java
fi
"$bt/d8" --min-api 26 --lib "$api" --output "$job/dex" "$job"/classes/vn/srimpviet/demo/*.class
(cd "$job/dex" && "$bt/aapt" add "$job/base.apk" classes.dex)
"$bt/zipalign" -p -f 4 "$job/base.apk" "$job/aligned.apk"
umask 077
if [[ ! -f "$build/demo.jks" ]]; then
 head -c 36 /dev/urandom | base64 > "$build/sign.password"
 keytool -genkeypair -keystore "$build/demo.jks" -storetype PKCS12 -alias demo -storepass:file "$build/sign.password" -dname "CN=SrimpViet Demo" -keyalg RSA -keysize 2048 -validity 10000
fi
out="${APK_OUT:-$root/SrimpViet.apk}"
"$bt/apksigner" sign --ks "$build/demo.jks" --ks-pass "file:$build/sign.password" --out "$out" "$job/aligned.apk"
"$bt/apksigner" verify --verbose --print-certs "$out"
"$bt/zipalign" -c 4 "$out"
"$bt/aapt" dump badging "$out" | head -30
