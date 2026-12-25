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
- **100% Lokal + Backup JSON**: Semua data tersimpan di `localStorage` browser (`dayflow_streak_tracker_v1`) dengan tombol **Ekspor / Impor JSON** di footer.
- **Reset Demo Aman**: Dilengkapi modal konfirmasi sebelum mereset data ke contoh awal.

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
    ├── storage.js      # Baca/simpan localStorage, data demo, ekspor/impor JSON
    ├── stats.js        # Perhitungan streak harian, rekor, dan konsistensi 30 hari
    ├── ui.js           # Rendering kartu, metrik, filter, picker, dan toast
    └── app.js          # State utama dan event listener aplikasi
```

## Cara Menjalankan

1. **Langsung di Browser**: Klik dua kali file `index.html` (tidak memerlukan server khusus karena script disusun agar kompatibel dengan protokol `file://`).
2. **Via Live Server (Opsional)**: Buka folder ini di VS Code lalu jalankan ekstensi Live Server pada `index.html`.
