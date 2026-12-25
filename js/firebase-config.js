/* ==========================================================================
   DayFlow — Konfigurasi Firebase
   ==========================================================================
   Cara mengisi:
   1. Buka https://console.firebase.google.com/ -> Buat / pilih proyek
   2. Klik ikon Web (</>) untuk mendaftarkan aplikasi web
   3. Salin nilai firebaseConfig dan tempel ke objek di bawah ini
   4. Aktifkan:
      - Authentication -> Sign-in method -> Email/Password
      - Firestore Database -> Create database
   5. Atur Rules Firestore menggunakan file firestore.rules di proyek ini

   Catatan: Selama apiKey/projectId masih kosong, DayFlow otomatis berjalan
   di Mode Lokal (localStorage) agar web tetap bisa dipakai tanpa error.
   ========================================================================== */

window.DayFlow = window.DayFlow || {};

DayFlow.FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};
