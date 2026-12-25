# DayFlow — Streak Harian & Habit Tracker Tanpa Rasa Bersalah

**DayFlow** adalah aplikasi web pelacak kebiasaan dan streak harian 30 hari yang dirancang hangat, tenang, dan bebas drama "reset nol". Dibangun dengan HTML, CSS, Tailwind CSS (CDN), Lucide Icons (CDN), dan JavaScript murni tanpa perlu build step.

## Fitur Utama

- **Streak Harian & Rekor 30 Hari**: Menghitung streak aktif saat ini dan rekor terbaik tiap kebiasaan secara otomatis.
- **Freeze Day (Anti-Rasa-Bersalah)**: Saat sakit, sibuk, atau butuh istirahat, aktifkan Freeze Day. Hari tersebut:
  - Tidak memutus rangkaian streak harian.
  - Tidak dihitung sebagai pembagi dalam persentase konsistensi 30 hari.
- **Grid 30 Hari Interaktif**: Klik kotak mana saja untuk berpindah status `Kosong → Selesai → Freeze`.
- **Filter Cepat Hari Ini**: Saring kebiasaan berdasarkan `Semua`, `Perlu Cek`, `Selesai`, atau `Freeze`.
- **Tambah, Edit & Hapus Kebiasaan**: Lengkap dengan pilihan 12 emoji dan 5 warna aksen lembut.
- **Sistem Login & Sinkronisasi Firebase**:
  - Mendukung **Daftar Akun**, **Masuk**, dan **Keluar** (menu profil di header).
  - Terintegrasi dengan **Firebase Authentication (Email/Password)** & **Cloud Firestore** (konfigurasi di `js/firebase-config.js`).
  - Sesi login tersimpan persisten (`LOCAL`), jadi saat halaman di-refresh tidak perlu login ulang.
  - Setiap akun memiliki dokumen tersendiri di Firestore (`users/{uid}`) yang dilindungi `firestore.rules`.
  - **Fallback otomatis ke Mode Lokal**: sebelum `js/firebase-config.js` diisi, DayFlow tetap berjalan mulus memakai `localStorage` + hash SHA-256.
- **Mulai Bersih + Panduan Awal**: Setiap akun/pengguna baru mulai dengan daftar kebiasaan kosong disertai tutorial 3 langkah cara menambahkan kebiasaan pertama.
- **Backup JSON**: Dilengkapi tombol **Ekspor / Impor JSON** di footer untuk mencadangkan data kapan saja.

## Setup Firebase (Gratis)

1. Buka [Firebase Console](https://console.firebase.google.com/) lalu buat proyek baru (misalnya `dayflow-app`).
2. Di halaman proyek, klik ikon **Web (`</>`)**, beri nama `DayFlow`, lalu salin objek `firebaseConfig`.
3. Tempel nilai tersebut ke file `js/firebase-config.js`.
4. Di menu kiri Firebase Console:
   - **Build → Authentication → Sign-in method** → aktifkan **Email/Password**.
   - **Build → Firestore Database → Create database** → pilih lokasi terdekat (misal `asia-southeast2` Jakarta).
   - Buka tab **Rules** di Firestore lalu tempel isi file `firestore.rules`, kemudian klik **Publish**.
5. Commit dan `git push` ke GitHub supaya Vercel otomatis memperbarui web online kamu.

## Struktur File

```text
Ritme/
├── index.html          # Kerangka utama halaman, header, metrik, filter, dan modal
├── README.md           # Dokumentasi proyek
├── assets/
│   └── favicon.svg     # Ikon logo DayFlow
├── css/
│   └── styles.css      # Styling kustom, grid 30 hari responsif, dan animasi
└── js/
    ├── config.js       # Konstanta, opsi emoji/warna, dan helper tanggal/teks
    ├── storage.js      # Baca/simpan localStorage per user, migrasi data lama, ekspor/impor JSON
    ├── auth.js         # Registrasi, login, logout, hash password, dan sesi persisten
    ├── stats.js        # Perhitungan streak harian, rekor, dan konsistensi 30 hari
    ├── ui.js           # Rendering kartu, metrik, filter, picker, dan toast
    └── app.js          # State utama, alur auth, dan event listener aplikasi
```

## Cara Menjalankan

1. **Langsung di Browser**: Klik dua kali file `index.html` (tidak memerlukan server khusus karena script disusun agar kompatibel dengan protokol `file://`).
2. **Via Live Server (Opsional)**: Buka folder ini di VS Code lalu jalankan ekstensi Live Server pada `index.html`.
