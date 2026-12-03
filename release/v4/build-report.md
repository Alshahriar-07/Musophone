# MusoPhone v4.0 — build report

**Status: SUCCESS — a real, signed production APK was built and verified.**

This release was produced from the existing v4.0 source without redesigning the UI or
rewriting application architecture. The work here was limited to restoring the Android
build environment.

## Environment (verified)

| Component | Value |
| :-- | :-- |
| OS | Windows (win32) |
| Java used for build | Temurin **21.0.13.1+2** (project `.jdk/jdk-21.0.13.1+2`) |
| System Java (not used) | Oracle/Microsoft JDK 25.0.5.1 — Gradle 8.11.1 does not support it |
| Gradle | **8.11.1** (unchanged) |
| Android Gradle Plugin | **8.10.1** (unchanged) |
| Kotlin | 2.3.20 |
| R8 | 8.13.23 (project override) |
| Android SDK | `C:\Users\alsha\AppData\Local\Temp\muso-tools\android-sdk` |
| Installed platforms | `android-36`, `android-37.0` |
| Build Tools | `35.0.0`, `37.0.0` (37 repaired — see below) |
| NDK | **27.0.12077973 (r27)** |
| CMake | **3.22.1** |
| compileSdk | **37.0** |
| targetSdk | **36** (unchanged) |
| minSdk | **26** (unchanged) |

## What was actually broken, and what was fixed

1. **JDK mismatch.** The machine default is Java 25, which Gradle 8.11.1 cannot run.
   The build uses the project's bundled JDK 21 (`JAVA_HOME=.jdk/jdk-21.0.13.1+2`).
   AGP and Gradle were not upgraded.

2. **Incomplete Build Tools 37.0.0.** The installed directory contained only two
   binaries (`aapt2.exe`, `zipalign.exe`) and no `package.xml`, `apksigner`, `d8`,
   `aidl` or linker tools. It was reinstalled from Google's repository with
   `sdkmanager`, yielding a complete 170-file package. Build Tools 35.0.0 was also
   reinstalled and is complete.

3. **NDK / CMake.** NDK r27 and CMake 3.22.1 were reinstalled from Google's
   repository and verified to contain the full toolchain:
   - LLVM/Clang for Windows (`clang.exe`, `clang++.exe`);
   - Android platform headers in
     `toolchains/llvm/prebuilt/windows-x86_64/sysroot/usr/include/android`;
   - ARM64 (`aarch64-linux-android26-clang`), ARMv7
     (`armv7a-linux-androideabi26-clang`) and x86_64
     (`x86_64-linux-android26-clang`) wrappers;
   - libc++ for all three ABIs;
   - CMake and Ninja from SDK CMake 3.22.1.

4. **compileSdk 37 / platform name.** `innertubex-android-v0.7.0.aar` declares, in
   `META-INF/com/android/build/gradle/aar-metadata.properties`:

   ```
   minCompileSdk=37
   minCompileMinorSdk=0
   ```

   So compileSdk cannot be lowered without overriding a dependency's own declared
   requirement. Google publishes this platform as `platforms;android-37.0`; AGP
   8.10.1 resolves it as compile SDK **37.0** when the real SDK package is installed.
   No platform directory was fabricated by hand. `targetSdk` (36) and `minSdk` (26)
   were not changed.

## Validation commands and results

```text
./gradlew --stop
  Daemon(s) stopped.

./gradlew clean
  BUILD SUCCESSFUL

./gradlew :app:testDevDebugUnitTest
  1,377 tests completed, 1 skipped, 0 failed, 0 errors
  BUILD SUCCESSFUL

./gradlew :app:assembleProdRelease -Pbitchord.bundleWear=false
  BUILD SUCCESSFUL in 9m 15s
  138 actionable tasks: 116 executed, 22 up-to-date
```

One unit test was stale relative to the existing v4.0 design: `MusoAccentThemeTest`
still asserted a v3.1 "not flat black" dark background, while v4.0 deliberately uses a
true-black ground. The assertion was updated to the v4.0 intent; no UI or runtime code
was changed to make the test pass.

## Native build

All CMake targets configured and compiled for **arm64-v8a**, **armeabi-v7a** and
**x86_64**. No native library was disabled. Each ABI packages 13 `.so` files, including
the project's own:

- `libbitchord_analysis.so` (tempo/key/mel/vocal analysis)
- `libbitchord_loopmix.so` (Signalsmith loop mix)
- `libbitchord_dsd.so`, `libbitchord_dst.so` (DSD/DST decoding)
- `libbitchord_exclusive.so` (Oboe exclusive output)
- `libbitchord_usb.so` (libusb direct USB output)
- `libffmpegJNI.so` (vendored media3 FFmpeg decoder)

plus `libonnxruntime.so`, `libonnxruntime4j_jni.so`, `libquickjs.so`,
`libconscrypt_jni.so`, `libspake2.so` and `libandroidx.graphics.path.so`.

## APK verification

Package and version, from `aapt dump badging`:

```text
package: name='com.musophone.player' versionCode='54' versionName='4.0'
compileSdkVersion='37' compileSdkVersionCodename='17'
sdkVersion:'26'
targetSdkVersion:'36'
```

Signing, from `apksigner verify --print-certs` (all four APKs):

```text
Verifies
Verified using v1 scheme (JAR signing): false   (expected: minSdk 26)
Verified using v2 scheme (APK Signature Scheme v2): true
Verified using v3 scheme (APK Signature Scheme v3): true
Signer #1 certificate DN: CN=MusoPhone, OU=Mobile, O=Al Shahriar Sowan, L=Dhaka, ST=Dhaka, C=BD
Signer #1 certificate SHA-256 digest: 9edcb3cbbad2b7f8c72677daf5d8f6e6a75a19bf7e9e96080746495130a4a847
```

The certificate SHA-256 matches `release/v3.2/build-info.txt`, so v4.0 installs over
previous releases as an update.

Zip alignment, from `zipalign -c -P 16 4` (all four APKs): **passes**.

| Artifact | Size (bytes) | SHA-256 |
| :-- | --: | :-- |
| `MusoPhone-4.0.apk` (universal) | 82,002,382 | `3c67870254c070fb3db2267c507b58b34309dd1130187298600f0e9ab66c30dc` |
| `MusoPhone-4.0-arm64-v8a.apk` | 44,572,343 | `7957deda5564e79293dd100b4a4544f068da60da85207d3f4bc87e09b083cb5a` |
| `MusoPhone-4.0-armeabi-v7a.apk` | 37,872,009 | `de36af93b4858960f3c7243fa51eec31b0cfb15c4c5942cf90ca829fda0a1c69` |
| `MusoPhone-4.0-x86_64.apk` | 47,053,224 | `22c145e859906fe2716dd8ede58a0ac4cf1e556eae1685df860a57bc1369b3b6` |

## Non-fatal warnings

- AGP 8.10.1 warns that it was tested only up to compile SDK 36. It resolves and builds
  against the installed 37.0 platform; this is the same toolchain that produced v3.2
  (`compileSdk=37`), and no upgrade was needed.
- R8 emits "error parsing kotlin metadata" warnings for Kotlin 2.3 classes. The build
  completes and the resulting APK is verified; the project already overrides R8 to
  8.13.23 for Kotlin 2.3 support.

## Testing scope

No device or emulator was attached. The APK was not installed or launched, so runtime
UI, playback, sign-in, downloads and updater behaviour were not exercised. Verification
here is build, unit-test, packaging, signature and alignment evidence. `release-notes.md`
remains a source-level description of the v4.0 redesign.
