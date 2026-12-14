# Panduan Build Aplikasi Android (.APK) & PWA Web

Aplikasi **GURU ADMIN PRO** mendukung dua jalur pemasangan:

## 1. Instalasi Langsung (PWA Cross-Platform — Aktif Sekarang)
Tanpa kompilasi tambahan, aplikasi sudah dilengkapi Web App Manifest, Service Worker offline, dan ikon standar di `public/`:
- **Android**: Buka di Chrome -> klik **Install App** (atau menu Chrome -> *Tambahkan ke layar utama*).
- **Browser Desktop**: Buka di Chrome atau Edge -> klik tombol **Install App** di header aplikasi.

---

## 2. Build Binary Native Android (`.APK`)

Konfigurasi siap di `capacitor.config.json`:
```bash
npm install
npm run build
npm install --no-save @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npm run icons:android
cd android && ./gradlew assembleDebug
```
File APK tersedia di `android/app/build/outputs/apk/debug/app-debug.apk`.

Anda juga dapat menjalankan workflow otomatis Android APK melalui GitHub Actions pada `.github/workflows/build-native-apps.yml`.
