@echo off
cd /d "%~dp0"
title APX Subcontractor Pack - build Android APK
where node >nul 2>nul || (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org then run this again.
  start "" https://nodejs.org
  pause & exit /b 1
)
if not defined JAVA_HOME if exist "C:\Program Files\Android\Android Studio\jbr" set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
if not defined ANDROID_HOME if exist "%LOCALAPPDATA%\Android\Sdk" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_HOME (
  echo Android Studio was not found. Install it from https://developer.android.com/studio,
  echo open it once and let it finish downloading the SDK, then run this again.
  start "" https://developer.android.com/studio
  pause & exit /b 1
)
echo Installing build tools...
call npm install || goto fail
call npm run prepare-web || goto fail
if not exist android (
  echo Creating the Android project...
  call npx cap add android || goto fail
)
call npx capacitor-assets generate --android || echo Icon generation skipped, using default icon.
call npx cap sync android || goto fail
echo.
echo Building the APK (first run downloads Gradle and takes several minutes)...
pushd android
call gradlew.bat assembleDebug || (popd & goto fail)
popd
if not exist dist mkdir dist
copy /y "android\app\build\outputs\apk\debug\app-debug.apk" "dist\APX-Subcontractor-Pack.apk" >nul
echo.
echo Done. dist\APX-Subcontractor-Pack.apk is ready. Copy it to your phone and tap it to install.
start "" "%~dp0dist"
pause & exit /b 0
:fail
echo.
echo Build failed. Scroll up for the red error text, or send a screenshot to Claude.
pause & exit /b 1
