/* ==========================================================================
   DayFlow — Manajemen Penyimpanan Lokal & Data Demo
   ========================================================================== */

window.DayFlow = window.DayFlow || {};

DayFlow.storage = {
  /**
   * Membuat data awal realistis dengan kombinasi Selesai, Freeze Day, dan Kosong.
   */
  buildDemoHabits() {
    const dates = DayFlow.utils.getLastDateKeys();

    const makeHistory = (doneIndices, freezeIndices) => {
      const history = {};
      dates.forEach((key, idx) => {
        if (doneIndices.includes(idx)) {
          history[key] = 'done';
        } else if (freezeIndices.includes(idx)) {
          history[key] = 'freeze';
        }
      });
      return history;
    };

    return [
      {
        id: 'df-1',
        name: 'Olahraga ringan 20 menit',
        note: '20 menit • Pagi',
        emoji: '🏃',
        accent: 'emerald',
        history: makeHistory(
          [0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 13, 14, 15, 17, 18, 19, 21, 22, 24, 25, 26, 27, 28],
          [7, 20]
        ),
      },
      {
        id: 'df-2',
        name: 'Baca buku 10 halaman',
        note: '10 halaman • Malam',
        emoji: '📚',
        accent: 'indigo',
        history: makeHistory(
          [0, 1, 3, 4, 5, 7, 8, 10, 11, 12, 14, 15, 16, 18, 19, 21, 22, 23, 25, 26, 27, 28, 29],
          [13, 24]
        ),
      },
      {
        id: 'df-3',
        name: 'Minum air 2L',
        note: '8 gelas • Sepanjang hari',
        emoji: '💧',
        accent: 'teal',
        history: makeHistory(
          [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25, 26, 27, 28, 29],
          [14]
        ),
      },
      {
        id: 'df-4',
        name: 'Jurnal sebelum tidur',
        note: '5 menit • Sebelum tidur',
        emoji: '✍️',
        accent: 'amber',
        history: makeHistory(
          [1, 2, 4, 5, 8, 9, 11, 12, 14, 16, 17, 19, 21, 22, 25, 26, 28],
          [10]
        ),
      },
    ];
  },

  createDefaultState() {
    return {
      bannerClosed: false,
      habits: this.buildDemoHabits(),
    };
  },

  getStorageKey(userId) {
    if (userId) {
      return `${DayFlow.CONFIG.USER_DATA_PREFIX}${userId}`;
    }
    return DayFlow.CONFIG.STORAGE_KEY;
  },

  /**
   * Memindahkan data lama (sebelum sistem login) ke akun pertama yang mendaftar.
   */
  migrateLegacyDataToUser(userId) {
    try {
      const targetKey = this.getStorageKey(userId);
      if (localStorage.getItem(targetKey)) return false;

      const legacyRaw = localStorage.getItem(DayFlow.CONFIG.STORAGE_KEY);
      if (!legacyRaw) return false;

      const parsed = JSON.parse(legacyRaw);
      if (!parsed || !Array.isArray(parsed.habits)) return false;

      localStorage.setItem(targetKey, legacyRaw);
      return true;
    } catch (error) {
      return false;
    }
  },

  loadState(userId = null) {
    try {
      const raw = localStorage.getItem(this.getStorageKey(userId));
      if (!raw) return this.createDefaultState();

      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.habits)) {
        return this.createDefaultState();
      }

      return {
        bannerClosed: Boolean(parsed.bannerClosed),
        habits: parsed.habits.filter((h) => h && typeof h.id === 'string' && typeof h.name === 'string'),
      };
    } catch (error) {
      return this.createDefaultState();
    }
  },

  saveState(state, userId = null) {
    try {
      localStorage.setItem(this.getStorageKey(userId), JSON.stringify(state));
    } catch (error) {
      // Abaikan jika penyimpanan browser penuh atau diblokir
    }
  },

  /**
   * Ekspor state ke file JSON agar pengguna bisa mencadangkan streak mereka.
   */
  exportBackup(state) {
    const payload = {
      app: 'DayFlow',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: state,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const today = DayFlow.utils.getLastDateKeys(1)[0];

    const link = document.createElement('a');
    link.href = url;
    link.download = `dayflow-backup-${today}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  /**
   * Validasi hasil parse file JSON backup sebelum diterapkan.
   */
  parseBackup(rawText) {
    const parsed = JSON.parse(rawText);
    const candidate = parsed && parsed.data ? parsed.data : parsed;

    if (!candidate || !Array.isArray(candidate.habits)) {
      throw new Error('Format file backup tidak valid.');
    }

    const sanitizedHabits = candidate.habits
      .filter((h) => h && typeof h.name === 'string' && h.name.trim())
      .map((h) => ({
        id: typeof h.id === 'string' ? h.id : DayFlow.utils.generateId(),
        name: h.name.trim().slice(0, 48),
        note: typeof h.note === 'string' && h.note.trim() ? h.note.trim().slice(0, 40) : 'Kebiasaan harian',
        emoji: DayFlow.CONFIG.EMOJI_OPTIONS.includes(h.emoji) ? h.emoji : DayFlow.CONFIG.EMOJI_OPTIONS[0],
        accent: DayFlow.CONFIG.ACCENT_OPTIONS.some((a) => a.id === h.accent)
          ? h.accent
          : DayFlow.CONFIG.ACCENT_OPTIONS[0].id,
        history: h.history && typeof h.history === 'object' ? h.history : {},
      }));

    return {
      bannerClosed: Boolean(candidate.bannerClosed),
      habits: sanitizedHabits,
    };
  },
};
