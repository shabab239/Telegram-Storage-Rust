#!/usr/bin/env bash
# Builds a signed universal release APK on Windows without Developer Mode.
#
# `tauri android build` stops on Windows when it cannot create symbolic links
# (Developer Mode off). This script lets Tauri compile each Rust library, copies
# the libraries into jniLibs itself, then runs Gradle with the Rust tasks skipped.
#
# Needs: Android SDK + NDK, JDK 17+, the Rust Android targets, and
# android-overrides/app/keystore.properties for signing.
# Run from app/:  bash scripts/build-android-local.sh
set -euo pipefail

: "${ANDROID_HOME:=$LOCALAPPDATA/Android/Sdk}"
: "${NDK_HOME:=$ANDROID_HOME/ndk/28.2.13676358}"
: "${JAVA_HOME:=C:/Program Files/Android/Android Studio/jbr}"
export ANDROID_HOME NDK_HOME JAVA_HOME ANDROID_SDK_ROOT="$ANDROID_HOME"

cd "$(dirname "$0")/.."

if [ ! -d src-tauri/gen/android ]; then
  npm run tauri -- android init --ci
fi
node scripts/apply-android-overrides.cjs

# rust-triple  tauri-target  android-abi
targets=(
  "aarch64-linux-android aarch64 arm64-v8a"
  "armv7-linux-androideabi armv7 armeabi-v7a"
  "x86_64-linux-android x86_64 x86_64"
)

jni=src-tauri/gen/android/app/src/main/jniLibs
# Cargo may be configured to build outside the project (CARGO_TARGET_DIR or
# build.target-dir), so ask it where the libraries end up.
target_dir=$(cd src-tauri && cargo metadata --format-version 1 --no-deps \
  | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).target_directory))")
for entry in "${targets[@]}"; do
  read -r triple target abi <<<"$entry"
  lib="$target_dir/$triple/release/libapp_lib.so"
  rm -f "$lib"
  # Compiles the library, then fails only at the symlink step; that is expected here.
  npm run tauri -- android build --apk --target "$target" || true
  [ -f "$lib" ] || { echo "Rust build failed for $target" >&2; exit 1; }
  mkdir -p "$jni/$abi"
  rm -f "$jni/$abi/libapp_lib.so"
  cp "$lib" "$jni/$abi/libapp_lib.so"
done

(
  cd src-tauri/gen/android
  ./gradlew.bat assembleUniversalRelease -x rustBuildUniversalRelease \
    -PabiList=arm64-v8a,armeabi-v7a,x86_64 -ParchList=arm64,arm,x86_64 \
    -PtargetList=aarch64,armv7,x86_64 --console=plain
)

version=$(node -p "require('./package.json').version")
out="src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk"
cp "$out" "Telegram.Storage_${version}_android.apk"
echo "Built app/Telegram.Storage_${version}_android.apk"
