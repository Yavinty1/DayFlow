/* ==========================================================================
   DayFlow — Manajemen Penyimpanan (Cloud Firestore + Cache localStorage)
   ========================================================================== */

window.DayFlow = window.DayFlow || {};

DayFlow.storage = {
  syncTimer: null,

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

  sanitizeState(parsed) {
    if (!parsed || !Array.isArray(parsed.habits)) {
      return this.createDefaultState();
    }
    return {
      bannerClosed: Boolean(parsed.bannerClosed),
      habits: parsed.habits.filter((h) => h && typeof h.id === 'string' && typeof h.name === 'string'),
    };
  },

  loadStateLocal(userId = null) {
    try {
      const raw = localStorage.getItem(this.getStorageKey(userId));
      if (!raw) return this.createDefaultState();
      return this.sanitizeState(JSON.parse(raw));
    } catch (error) {
      return this.createDefaultState();
    }
  },

  saveStateLocal(state, userId = null) {
    try {
      localStorage.setItem(this.getStorageKey(userId), JSON.stringify(state));
    } catch (error) {
      // Abaikan jika penyimpanan browser penuh atau diblokir
    }
  },

  /**
   * Memuat data dari Cloud Firestore jika Firebase aktif.
   * Jika dokumen belum ada, buat dengan data awal default.
   */
  async loadState(userId = null) {
    const db = DayFlow.firebase && DayFlow.firebase.getDb();
    if (!db || !userId) {
      return this.loadStateLocal(userId);
    }

    try {
      const docRef = db.collection('users').doc(userId);
      const snap = await docRef.get();

      if (snap.exists) {
        const remoteState = this.sanitizeState(snap.data());
        this.saveStateLocal(remoteState, userId);
        return remoteState;
      }

      // Pengguna baru di Firestore: gunakan cache lokal jika ada atau data demo
      const initial = this.loadStateLocal(userId);
      await this.saveStateRemote(initial, userId);
      return initial;
    } catch (error) {
      console.warn('DayFlow: gagal memuat dari Firestore, memakai cache lokal.', error);
      return this.loadStateLocal(userId);
    }
  },

  async saveStateRemote(state, userId, profile = null) {
    const db = DayFlow.firebase && DayFlow.firebase.getDb();
    if (!db || !userId) return;

    const payload = {
      bannerClosed: Boolean(state.bannerClosed),
      habits: state.habits,
      updatedAt: new Date().toISOString(),
    };
    if (profile) {
      payload.profile = profile;
    }

    await db.collection('users').doc(userId).set(payload, { merge: true });
  },

  /**
   * Menyimpan ke localStorage secara instan, lalu sinkron ke Firestore (debounce 350ms).
   */
  saveState(state, userId = null, onSyncStatus = null) {
    this.saveStateLocal(state, userId);

    const db = DayFlow.firebase && DayFlow.firebase.getDb();
    if (!db || !userId) return;

    if (typeof onSyncStatus === 'function') onSyncStatus('saving');

    if (this.syncTimer) clearTimeout(this.syncTimer);
    this.syncTimer = setTimeout(async () => {
      try {
        await this.saveStateRemote(state, userId);
        if (typeof onSyncStatus === 'function') onSyncStatus('synced');
      } catch (error) {
        console.warn('DayFlow: gagal sinkron ke Firestore.', error);
        if (typeof onSyncStatus === 'function') onSyncStatus('error');
      }
    }, 350);
  },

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
