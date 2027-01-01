/* ==========================================================================
   DayFlow — Autentikasi (Firebase Auth + Fallback Lokal)
   - Jika js/firebase-config.js sudah diisi -> memakai Firebase Auth (Email/Password)
     dengan sesi persisten LOCAL dan sinkronisasi Cloud Firestore.
   - Jika belum diisi -> otomatis memakai autentikasi lokal (SHA-256 + localStorage)
     agar aplikasi tetap berjalan tanpa error.
   ========================================================================== */

window.DayFlow = window.DayFlow || {};

DayFlow.auth = {
  isCloudMode() {
    return Boolean(DayFlow.firebase && DayFlow.firebase.isEnabled());
  },

  getUsers() {
    try {
      const raw = localStorage.getItem(DayFlow.CONFIG.AUTH_USERS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  },

  saveUsers(users) {
    try {
      localStorage.setItem(DayFlow.CONFIG.AUTH_USERS_KEY, JSON.stringify(users));
    } catch (error) {
      throw new Error('Tidak dapat menyimpan akun ke browser ini.');
    }
  },

  normalizeEmail(email = '') {
    return String(email).trim().toLowerCase();
  },

  createSalt() {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }
    return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
  },

  async hashPassword(password, salt) {
    const input = `${salt}:${password}`;

    if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(input);
      const digest = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    }

    let h1 = 0xdeadbeef ^ input.length;
    let h2 = 0x41c6ce57 ^ input.length;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  },

  mapFirebaseError(error) {
    const code = error && error.code ? error.code : '';
    const map = {
      'auth/email-already-in-use': 'Email ini sudah terdaftar. Silakan masuk.',
      'auth/invalid-email': 'Format email tidak valid.',
      'auth/weak-password': 'Password terlalu lemah (minimal 6 karakter).',
      'auth/user-not-found': 'Akun dengan email ini belum terdaftar.',
      'auth/wrong-password': 'Password salah. Silakan coba lagi.',
      'auth/invalid-credential': 'Email atau password salah. Silakan periksa kembali.',
      'auth/too-many-requests': 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
      'auth/network-request-failed': 'Koneksi internet bermasalah. Coba lagi.',
      'auth/operation-not-allowed': 'Login Email/Password belum diaktifkan di Firebase Console.',
      'auth/requires-recent-login': 'Demi keamanan, silakan keluar lalu masuk kembali sebelum menghapus akun.',
    };
    return map[code] || (error && error.message) || 'Terjadi kesalahan autentikasi.';
  },

  formatFirebaseUser(fbUser, fallbackName = '', photoData = '') {
    let name =
      (fbUser.displayName && fbUser.displayName.trim()) ||
      (fallbackName && fallbackName.trim()) ||
      (fbUser.email ? fbUser.email.split('@')[0] : 'Pengguna');

    if (name === '[object Object]') {
      name = fbUser.email ? fbUser.email.split('@')[0] : 'Pengguna';
    }

    return {
      userId: fbUser.uid,
      name,
      email: fbUser.email || '',
      photoData: photoData || '',
      mode: 'firebase',
      loggedInAt: new Date().toISOString(),
    };
  },

  saveSession(user) {
    const safeName =
      user.name && user.name !== '[object Object]'
        ? user.name
        : user.email
          ? user.email.split('@')[0]
          : 'Pengguna';

    const session = {
      userId: user.id,
      name: safeName,
      email: user.email,
      photoData: user.photoData || '',
      mode: 'local',
      loggedInAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(DayFlow.CONFIG.AUTH_SESSION_KEY, JSON.stringify(session));
    } catch (error) {
      // Abaikan error storage
    }
    return session;
  },

  getSession() {
    if (this.isCloudMode()) {
      const fbAuth = DayFlow.firebase.getAuth();
      if (fbAuth && fbAuth.currentUser) {
        return this.formatFirebaseUser(fbAuth.currentUser);
      }
      return null;
    }

    try {
      const raw = localStorage.getItem(DayFlow.CONFIG.AUTH_SESSION_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (!session || !session.userId) return null;

      const user = this.getUsers().find((u) => u.id === session.userId);
      if (!user) {
        this.logout();
        return null;
      }

      const safeName =
        user.name && user.name !== '[object Object]'
          ? user.name
          : user.email
            ? user.email.split('@')[0]
            : 'Pengguna';

      return {
        userId: user.id,
        name: safeName,
        email: user.email,
        photoData: user.photoData || '',
        mode: 'local',
        loggedInAt: session.loggedInAt,
      };
    } catch (error) {
      return null;
    }
  },

  /**
   * Mendengarkan status sesi saat halaman pertama kali dimuat atau berubah.
   */
  observeSession(callback) {
    if (this.isCloudMode()) {
      const fbAuth = DayFlow.firebase.getAuth();
      return fbAuth.onAuthStateChanged((fbUser) => {
        if (fbUser) {
          callback(this.formatFirebaseUser(fbUser));
        } else {
          callback(null);
        }
      });
    }

    callback(this.getSession());
    return () => {};
  },

  async logout() {
    if (this.isCloudMode()) {
      const fbAuth = DayFlow.firebase.getAuth();
      if (fbAuth) {
        await fbAuth.signOut();
      }
      return;
    }

    try {
      localStorage.removeItem(DayFlow.CONFIG.AUTH_SESSION_KEY);
    } catch (error) {
      // Abaikan error storage
    }
  },

  async register({ name, email, password }) {
    const cleanName = String(name || '').trim();
    const cleanEmail = this.normalizeEmail(email);
    const cleanPassword = String(password || '');

    if (cleanName.length < 2) {
      throw new Error('Nama minimal 2 karakter.');
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Masukkan alamat email yang valid.');
    }
    if (cleanPassword.length < 6) {
      throw new Error('Password minimal 6 karakter.');
    }

    // Mode Firebase Auth
    if (this.isCloudMode()) {
      try {
        const fbAuth = DayFlow.firebase.getAuth();
        const cred = await fbAuth.createUserWithEmailAndPassword(cleanEmail, cleanPassword);
        await cred.user.updateProfile({ displayName: cleanName.slice(0, 40) });

        // Simpan profil awal + data default ke Cloud Firestore
        const initialState = DayFlow.storage.createDefaultState();
        await DayFlow.storage.saveStateRemote(
          initialState,
          cred.user.uid,
          { name: cleanName.slice(0, 40), email: cleanEmail }
        );
        DayFlow.storage.saveStateLocal(initialState, cred.user.uid);

        return this.formatFirebaseUser(cred.user, cleanName.slice(0, 40));
      } catch (error) {
        throw new Error(this.mapFirebaseError(error));
      }
    }

    // Fallback Mode Lokal
    const users = this.getUsers();
    if (users.some((u) => u.email === cleanEmail)) {
      throw new Error('Email ini sudah terdaftar. Silakan masuk.');
    }

    const salt = this.createSalt();
    const passwordHash = await this.hashPassword(cleanPassword, salt);
    const isFirstUser = users.length === 0;

    const newUser = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName.slice(0, 40),
      email: cleanEmail,
      salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    this.saveUsers(users);

    if (isFirstUser) {
      DayFlow.storage.migrateLegacyDataToUser(newUser.id);
    }

    return this.saveSession(newUser);
  },

  async login({ email, password }) {
    const cleanEmail = this.normalizeEmail(email);
    const cleanPassword = String(password || '');

    if (!cleanEmail || !cleanPassword) {
      throw new Error('Email dan password wajib diisi.');
    }

    // Mode Firebase Auth
    if (this.isCloudMode()) {
      try {
        const fbAuth = DayFlow.firebase.getAuth();
        const cred = await fbAuth.signInWithEmailAndPassword(cleanEmail, cleanPassword);
        return this.formatFirebaseUser(cred.user);
      } catch (error) {
        throw new Error(this.mapFirebaseError(error));
      }
    }

    // Fallback Mode Lokal
    const users = this.getUsers();
    const user = users.find((u) => u.email === cleanEmail);
    if (!user) {
      throw new Error('Akun dengan email ini belum terdaftar.');
    }

    const candidateHash = await this.hashPassword(cleanPassword, user.salt);
    if (candidateHash !== user.passwordHash) {
      throw new Error('Password salah. Silakan coba lagi.');
    }

    return this.saveSession(user);
  },

  async loadFirebaseProfile(uid) {
    const db = DayFlow.firebase && DayFlow.firebase.getDb();
    if (!db || !uid) return null;
    try {
      const snap = await db.collection('users').doc(uid).get();
      if (!snap.exists) return null;
      const data = snap.data() || {};
      return data.profile || null;
    } catch (e) {
      return null;
    }
  },

  async updateProfile(payload) {
    const isObj = payload && typeof payload === 'object';
    const rawName = isObj ? payload.name : payload;
    let cleanName = String(rawName || '').trim().slice(0, 40);
    const hasPhotoField = isObj && Object.prototype.hasOwnProperty.call(payload, 'photoData');
    const cleanPhoto = hasPhotoField ? String(payload.photoData || '') : undefined;

    if (!cleanName || cleanName === '[object Object]' || cleanName.length < 2) {
      throw new Error('Nama minimal 2 karakter.');
    }

    // Mode Firebase Auth + Firestore
    if (this.isCloudMode()) {
      try {
        const fbAuth = DayFlow.firebase.getAuth();
        const user = fbAuth && fbAuth.currentUser;
        if (!user) throw new Error('Sesi tidak ditemukan. Silakan masuk kembali.');

        await user.updateProfile({ displayName: cleanName });

        const db = DayFlow.firebase.getDb();
        let nextPhoto = cleanPhoto !== undefined ? cleanPhoto : '';
        if (db) {
          const profileUpdate = {
            name: cleanName,
            email: user.email || '',
          };
          if (cleanPhoto !== undefined) {
            profileUpdate.photoData = cleanPhoto;
          } else {
            const existing = await this.loadFirebaseProfile(user.uid);
            if (existing && existing.photoData) nextPhoto = existing.photoData;
          }
          await db.collection('users').doc(user.uid).set(
            { profile: profileUpdate, updatedAt: new Date().toISOString() },
            { merge: true }
          );
        }

        return this.formatFirebaseUser(user, cleanName, nextPhoto);
      } catch (error) {
        throw new Error(this.mapFirebaseError(error));
      }
    }

    // Fallback Mode Lokal
    const session = this.getSession();
    if (!session) throw new Error('Sesi tidak ditemukan. Silakan masuk kembali.');

    const users = this.getUsers();
    const user = users.find((u) => u.id === session.userId);
    if (!user) throw new Error('Akun tidak ditemukan.');

    user.name = cleanName;
    if (cleanPhoto !== undefined) {
      user.photoData = cleanPhoto;
    }
    this.saveUsers(users);
    return this.saveSession(user);
  },

  async deleteAccount() {
    // Mode Firebase Auth + Firestore
    if (this.isCloudMode()) {
      try {
        const fbAuth = DayFlow.firebase.getAuth();
        const user = fbAuth && fbAuth.currentUser;
        if (!user) throw new Error('Sesi tidak ditemukan. Silakan masuk kembali.');

        const uid = user.uid;
        const db = DayFlow.firebase.getDb();
        if (db) {
          await db.collection('users').doc(uid).delete().catch(() => {});
        }

        await user.delete();
        try {
          localStorage.removeItem(DayFlow.storage.getStorageKey(uid));
        } catch (e) {
          // Abaikan
        }
        return;
      } catch (error) {
        throw new Error(this.mapFirebaseError(error));
      }
    }

    // Fallback Mode Lokal
    const session = this.getSession();
    if (!session) return;

    const users = this.getUsers().filter((u) => u.id !== session.userId);
    this.saveUsers(users);

    try {
      localStorage.removeItem(DayFlow.storage.getStorageKey(session.userId));
    } catch (error) {
      // Abaikan
    }
    this.logout();
  },

  getInitials(name = '') {
    const safe = name === '[object Object]' ? '' : String(name || '');
    const parts = safe.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'DF';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  },
};
