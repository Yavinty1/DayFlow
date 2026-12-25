/* ==========================================================================
   DayFlow — Autentikasi Lokal & Sesi Persisten
   Menyimpan akun & sesi di localStorage agar tidak perlu login ulang saat refresh.
   Catatan: Password disimpan sebagai hash (SHA-256 + salt), bukan teks asli.
   ========================================================================== */

window.DayFlow = window.DayFlow || {};

DayFlow.auth = {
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

  /**
   * Hash password memakai Web Crypto API (SHA-256) dengan fallback ringan
   * jika dijalankan pada context non-secure yang tidak menyediakan crypto.subtle.
   */
  async hashPassword(password, salt) {
    const input = `${salt}:${password}`;

    if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(input);
      const digest = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    }

    // Fallback deterministik jika crypto.subtle tidak tersedia (misal file:// di beberapa browser lama)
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

  saveSession(user) {
    const session = {
      userId: user.id,
      name: user.name,
      email: user.email,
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
    try {
      const raw = localStorage.getItem(DayFlow.CONFIG.AUTH_SESSION_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (!session || !session.userId) return null;

      // Pastikan akun masih ada di daftar pengguna
      const user = this.getUsers().find((u) => u.id === session.userId);
      if (!user) {
        this.logout();
        return null;
      }

      return {
        userId: user.id,
        name: user.name,
        email: user.email,
        loggedInAt: session.loggedInAt,
      };
    } catch (error) {
      return null;
    }
  },

  logout() {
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

    // Jika ini akun pertama dan masih ada data lama sebelum fitur login, migrasikan otomatis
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

  getInitials(name = '') {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'DF';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  },
};
