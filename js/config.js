/* ==========================================================================
   DayFlow — Konfigurasi & Helper Umum
   ========================================================================== */

window.DayFlow = window.DayFlow || {};

DayFlow.CONFIG = {
  STORAGE_KEY: 'dayflow_streak_tracker_v1', // Legacy key (dimigrasi otomatis ke akun pertama)
  AUTH_USERS_KEY: 'dayflow_auth_users_v1',
  AUTH_SESSION_KEY: 'dayflow_auth_session_v1',
  USER_DATA_PREFIX: 'dayflow_user_data_v1_',
  THEME_KEY: 'dayflow_theme_v1',
  FREEZE_QUOTA_MONTHLY: 8,
  TOTAL_DAYS: 30,

  EMOJI_OPTIONS: ['🏃', '📚', '💧', '✍️', '🧘', '🥗', '🎧', '💻', '🌿', '😴', '🎨', '🚶'],

  ACCENT_OPTIONS: [
    {
      id: 'emerald',
      label: 'Emerald',
      bgSoft: 'bg-emerald-50',
      text: 'text-emerald-700',
      bar: 'bg-emerald-500',
      swatch: '#10B981',
    },
    {
      id: 'indigo',
      label: 'Indigo',
      bgSoft: 'bg-indigo-50',
      text: 'text-indigo-700',
      bar: 'bg-indigo-500',
      swatch: '#6366F1',
    },
    {
      id: 'amber',
      label: 'Amber',
      bgSoft: 'bg-amber-50',
      text: 'text-amber-700',
      bar: 'bg-amber-500',
      swatch: '#F59E0B',
    },
    {
      id: 'rose',
      label: 'Rose',
      bgSoft: 'bg-rose-50',
      text: 'text-rose-700',
      bar: 'bg-rose-500',
      swatch: '#F43F5E',
    },
    {
      id: 'teal',
      label: 'Teal',
      bgSoft: 'bg-teal-50',
      text: 'text-teal-700',
      bar: 'bg-teal-500',
      swatch: '#14B8A6',
    },
  ],
};

DayFlow.utils = {
  /**
   * Menghasilkan array N tanggal terakhir (indeks 0 = paling lama, indeks terakhir = hari ini)
   * format YYYY-MM-DD (zona waktu lokal).
   */
  getLastDateKeys(totalDays = DayFlow.CONFIG.TOTAL_DAYS) {
    const keys = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      keys.push(`${y}-${m}-${day}`);
    }
    return keys;
  },

  /**
   * Format YYYY-MM-DD menjadi teks tanggal singkat Bahasa Indonesia.
   */
  formatDisplayDate(dateKey) {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('id-ID', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  },

  /**
   * Format tanggal hari ini lengkap untuk badge header/ringkasan.
   */
  formatTodayLong() {
    return new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  },

  /**
   * Mengambil konfigurasi warna aksen berdasarkan ID.
   */
  getAccentObj(id) {
    return (
      DayFlow.CONFIG.ACCENT_OPTIONS.find((a) => a.id === id) ||
      DayFlow.CONFIG.ACCENT_OPTIONS[0]
    );
  },

  /**
   * Melindungi string dari XSS saat di-render via innerHTML.
   */
  escapeHtml(str = '') {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  /**
   * Membuat ID unik sederhana untuk kebiasaan baru.
   */
  generateId() {
    return `df-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  },
};
