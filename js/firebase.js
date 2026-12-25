/* ==========================================================================
   DayFlow — Inisialisasi Firebase (Auth + Cloud Firestore)
   ========================================================================== */

window.DayFlow = window.DayFlow || {};

DayFlow.firebase = {
  app: null,
  auth: null,
  db: null,
  initialized: false,
  enabled: false,

  isConfigValid(cfg) {
    if (!cfg || typeof cfg !== 'object') return false;
    const apiKey = String(cfg.apiKey || '').trim();
    const projectId = String(cfg.projectId || '').trim();
    if (!apiKey || !projectId) return false;
    if (apiKey.includes('YOUR_') || projectId.includes('YOUR_')) return false;
    return true;
  },

  init() {
    if (this.initialized) return this.enabled;
    this.initialized = true;

    const cfg = DayFlow.FIREBASE_CONFIG;
    if (!window.firebase || !this.isConfigValid(cfg)) {
      this.enabled = false;
      return false;
    }

    try {
      this.app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg);
      this.auth = firebase.auth();
      this.db = firebase.firestore();

      // Pastikan sesi login Firebase bertahan walau browser di-refresh / ditutup
      this.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(() => {
        // Abaikan jika browser membatasi storage persistence
      });

      this.enabled = true;
      return true;
    } catch (error) {
      console.error('DayFlow: gagal inisialisasi Firebase:', error);
      this.enabled = false;
      return false;
    }
  },

  isEnabled() {
    if (!this.initialized) return this.init();
    return this.enabled;
  },

  getAuth() {
    return this.isEnabled() ? this.auth : null;
  },

  getDb() {
    return this.isEnabled() ? this.db : null;
  },
};
