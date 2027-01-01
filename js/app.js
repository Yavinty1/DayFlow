/* ==========================================================================
   DayFlow — Controller Utama & Event Handling
   ========================================================================== */

(function () {
  const { CONFIG, utils, storage, auth, stats, ui } = window.DayFlow;

  let currentUser = null;
  let state = storage.createDefaultState();
  let authMode = 'login';
  let activeFilter = 'all';
  let editingHabitId = null;
  let habitIdToDelete = null;
  let selectedEmoji = CONFIG.EMOJI_OPTIONS[0];
  let selectedAccent = CONFIG.ACCENT_OPTIONS[0].id;

  // =========================================================================
  // TEMA (DARK MODE / LIGHT MODE)
  // =========================================================================
  function isDarkMode() {
    return document.documentElement.classList.contains('dark');
  }

  function syncThemeUI() {
    const dark = isDarkMode();

    document.querySelectorAll('.theme-icon-moon').forEach((el) => {
      el.classList.toggle('hidden', dark);
    });
    document.querySelectorAll('.theme-icon-sun').forEach((el) => {
      el.classList.toggle('hidden', !dark);
    });

    const sw = document.getElementById('settingsThemeSwitch');
    const knob = document.getElementById('settingsThemeKnob');
    if (sw && knob) {
      sw.setAttribute('aria-checked', String(dark));
      sw.className = `relative w-11 h-6 rounded-full transition-colors shrink-0 ${
        dark ? 'bg-emerald-500' : 'bg-stone-300'
      }`;
      knob.style.transform = dark ? 'translateX(20px)' : 'translateX(0)';
    }
  }

  function setTheme(dark) {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem(CONFIG.THEME_KEY, dark ? 'dark' : 'light');
    } catch (e) {
      // Abaikan error storage
    }
    syncThemeUI();
  }

  function toggleTheme() {
    const nextDark = !isDarkMode();
    setTheme(nextDark);
    ui.showToast(nextDark ? 'Mode gelap aktif.' : 'Mode terang aktif.', 'stone');
  }

  // =========================================================================
  // PENGATURAN, EDIT PROFIL & HAPUS AKUN
  // =========================================================================
  function syncAvatarElements(initialsEl, imgEl, name, photoData) {
    if (!initialsEl || !imgEl) return;
    if (photoData && typeof photoData === 'string' && photoData.startsWith('data:image/')) {
      imgEl.onerror = () => {
        imgEl.classList.add('hidden');
        initialsEl.textContent = auth.getInitials(name);
        initialsEl.classList.remove('hidden');
      };
      imgEl.src = photoData;
      imgEl.classList.remove('hidden');
      initialsEl.classList.add('hidden');
    } else {
      imgEl.removeAttribute('src');
      imgEl.classList.add('hidden');
      initialsEl.textContent = auth.getInitials(name);
      initialsEl.classList.remove('hidden');
    }
  }

  function resizeImageToDataUrl(file, maxSize = 160) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = maxSize;
          canvas.height = maxSize;
          const ctx = canvas.getContext('2d');

          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, maxSize, maxSize);

          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  function syncUserProfileUI(session) {
    const cleanName =
      session.name && session.name !== '[object Object]'
        ? session.name
        : session.email
          ? session.email.split('@')[0]
          : 'Pengguna';
    session.name = cleanName;

    syncAvatarElements(
      document.getElementById('userAvatarInitials'),
      document.getElementById('userAvatarImg'),
      cleanName,
      session.photoData
    );
    document.getElementById('userHeaderName').textContent = cleanName;
    document.getElementById('userMenuName').textContent = cleanName;
    document.getElementById('userMenuEmail').textContent = session.email;
  }

  function openSettingsModal() {
    if (!currentUser) return;
    closeUserMenu();
    syncThemeUI();
    document.getElementById('profileNameInput').value = currentUser.name;
    document.getElementById('profileEmailReadonly').value = currentUser.email;

    syncAvatarElements(
      document.getElementById('profileAvatarInitials'),
      document.getElementById('profileAvatarImg'),
      currentUser.name,
      currentUser.photoData
    );
    document.getElementById('removeProfilePhotoBtn').classList.toggle('hidden', !currentUser.photoData);

    const modal = document.getElementById('settingsModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    ui.refreshIcons();
  }

  function closeSettingsModal() {
    const modal = document.getElementById('settingsModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function openDeleteAccountModal() {
    const modal = document.getElementById('deleteAccountModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    ui.refreshIcons();
  }

  function closeDeleteAccountModal() {
    const modal = document.getElementById('deleteAccountModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  // =========================================================================
  // AUTENTIKASI & SESI PERSISTEN
  // =========================================================================
  function setAuthMode(mode) {
    authMode = mode;
    const isRegister = mode === 'register';

    const tabLogin = document.getElementById('authTabLogin');
    const tabRegister = document.getElementById('authTabRegister');
    const nameGroup = document.getElementById('authNameGroup');
    const nameInput = document.getElementById('authNameInput');
    const passwordInput = document.getElementById('authPasswordInput');
    const submitBtn = document.getElementById('authSubmitBtn');

    hideAuthError();

    tabLogin.setAttribute('aria-pressed', String(!isRegister));
    tabRegister.setAttribute('aria-pressed', String(isRegister));

    if (isRegister) {
      tabRegister.className = 'py-2 rounded-xl text-xs font-bold bg-white text-warm-text shadow-sm transition';
      tabLogin.className = 'py-2 rounded-xl text-xs font-semibold text-warm-muted hover:text-warm-text transition';
      nameGroup.classList.remove('hidden');
      nameInput.required = true;
      passwordInput.setAttribute('autocomplete', 'new-password');
      submitBtn.textContent = 'Buat Akun & Mulai';
    } else {
      tabLogin.className = 'py-2 rounded-xl text-xs font-bold bg-white text-warm-text shadow-sm transition';
      tabRegister.className = 'py-2 rounded-xl text-xs font-semibold text-warm-muted hover:text-warm-text transition';
      nameGroup.classList.add('hidden');
      nameInput.required = false;
      passwordInput.setAttribute('autocomplete', 'current-password');
      submitBtn.textContent = 'Masuk ke DayFlow';
    }
  }

  function showAuthError(message) {
    const box = document.getElementById('authErrorBox');
    const text = document.getElementById('authErrorText');
    text.textContent = message;
    box.classList.remove('hidden');
    box.classList.add('flex');
    ui.refreshIcons();
  }

  function hideAuthError() {
    const box = document.getElementById('authErrorBox');
    box.classList.add('hidden');
    box.classList.remove('flex');
  }

  function showAuthScreen() {
    currentUser = null;
    closeUserMenu();
    closeHabitModal();
    closeDeleteModal();
    closeSettingsModal();
    closeDeleteAccountModal();

    document.getElementById('appShell').classList.add('hidden');
    document.getElementById('appShell').classList.remove('flex');

    const authScreen = document.getElementById('authScreen');
    authScreen.classList.remove('hidden');
    authScreen.classList.add('flex');

    document.getElementById('authForm').reset();
    setAuthMode('login');
    ui.refreshIcons();
  }

  function updateSyncStatus(status) {
    const dot = document.getElementById('syncStatusDot');
    const text = document.getElementById('syncStatusText');
    const badge = document.getElementById('syncStatusBadge');
    if (!dot || !text || !badge) return;

    if (!auth.isCloudMode()) {
      dot.className = 'w-1.5 h-1.5 rounded-full bg-stone-400';
      text.textContent = 'Mode Lokal';
      badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-stone-100 text-stone-600';
      return;
    }

    if (status === 'saving') {
      dot.className = 'w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse';
      text.textContent = 'Menyimpan...';
      badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700';
    } else if (status === 'error') {
      dot.className = 'w-1.5 h-1.5 rounded-full bg-rose-500';
      text.textContent = 'Offline (Cache)';
      badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-rose-50 text-rose-700';
    } else {
      dot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-500';
      text.textContent = 'Firebase Sync';
      badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700';
    }
  }

  function updateAuthStorageNote() {
    const note = document.getElementById('authStorageNote');
    if (!note) return;
    note.textContent = auth.isCloudMode()
      ? 'Terhubung ke Firebase. Akun & streak tersinkron antar perangkat dan tetap login saat refresh.'
      : 'Mode lokal aktif (firebase-config.js belum diisi). Sesi tetap tersimpan di browser ini saat refresh.';
  }

  async function showAppForSession(session) {
    currentUser = session;
    activeFilter = 'all';

    syncUserProfileUI(session);

    document.getElementById('authScreen').classList.add('hidden');
    document.getElementById('authScreen').classList.remove('flex');

    const appShell = document.getElementById('appShell');
    appShell.classList.remove('hidden');
    appShell.classList.add('flex');

    // Tampilkan data cache lokal dulu supaya instan, lalu sinkron dari Firestore
    state = storage.loadStateLocal(session.userId);
    updateSyncStatus(auth.isCloudMode() ? 'saving' : 'local');
    ui.renderAll(state, activeFilter);

    if (auth.isCloudMode()) {
      const remoteState = await storage.loadState(session.userId);
      if (currentUser && currentUser.userId === session.userId) {
        state = remoteState;
        updateSyncStatus('synced');
        ui.renderAll(state, activeFilter);
      }
    }
  }

  function toggleUserMenu() {
    const dropdown = document.getElementById('userMenuDropdown');
    const btn = document.getElementById('userMenuBtn');
    const isHidden = dropdown.classList.contains('hidden');
    dropdown.classList.toggle('hidden', !isHidden);
    btn.setAttribute('aria-expanded', String(isHidden));
  }

  function closeUserMenu() {
    const dropdown = document.getElementById('userMenuDropdown');
    const btn = document.getElementById('userMenuBtn');
    if (dropdown) dropdown.classList.add('hidden');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  // =========================================================================
  // HELPER
  // =========================================================================
  function commitAndRender() {
    storage.saveState(state, currentUser ? currentUser.userId : null, updateSyncStatus);
    ui.renderAll(state, activeFilter);
  }

  function getTotalFreezeCount() {
    const dates = utils.getLastDateKeys();
    return stats.calculateSummary(state.habits, dates).totalFreeze;
  }

  // =========================================================================
  // AKSI KEBIASAAN (TOGGLE, SIKLIS, HAPUS)
  // =========================================================================
  function toggleTodayStatus(habitId, targetStatus) {
    const habit = state.habits.find((h) => h.id === habitId);
    if (!habit) return;

    const dates = utils.getLastDateKeys();
    const todayKey = dates[dates.length - 1];
    if (!habit.history) habit.history = {};

    if (habit.history[todayKey] === targetStatus) {
      delete habit.history[todayKey];
      ui.showToast('Status hari ini dikosongkan.', 'stone');
    } else {
      habit.history[todayKey] = targetStatus;
      if (targetStatus === 'done') {
        const nextStats = stats.calculateHabitStats(habit, dates);
        ui.showToast(
          nextStats.currentStreak > 1
            ? `Mantap! Streak jadi ${nextStats.currentStreak} hari berturut-turut.`
            : 'Mantap! Streak hari ini dimulai.',
          'emerald'
        );
      } else {
        const used = getTotalFreezeCount();
        if (used > CONFIG.FREEZE_QUOTA_MONTHLY) {
          ui.showToast('Freeze Day aktif. Kuota bulan ini sudah lewat, tetap jaga ritme ya.', 'amber');
        } else {
          ui.showToast('Freeze Day aktif. Streak aman, istirahat dulu ya.', 'sky');
        }
      }
    }

    commitAndRender();
  }

  function cycleDayStatus(habitId, dateKey) {
    const habit = state.habits.find((h) => h.id === habitId);
    if (!habit) return;
    if (!habit.history) habit.history = {};

    const current = habit.history[dateKey] || 'empty';
    if (current === 'empty') {
      habit.history[dateKey] = 'done';
      ui.showToast('Mantap! Ditandai selesai.', 'emerald');
    } else if (current === 'done') {
      habit.history[dateKey] = 'freeze';
      const used = getTotalFreezeCount();
      if (used > CONFIG.FREEZE_QUOTA_MONTHLY) {
        ui.showToast('Freeze Day aktif. Kuota bulan ini sudah lewat.', 'amber');
      } else {
        ui.showToast('Freeze Day aktif. Skor & streak tetap aman.', 'sky');
      }
    } else {
      delete habit.history[dateKey];
      ui.showToast('Status hari dikosongkan.', 'stone');
    }

    commitAndRender();
  }

  // =========================================================================
  // MODAL: TAMBAH / EDIT KEBIASAAN
  // =========================================================================
  function openHabitModal(habitId = null) {
    const modal = document.getElementById('habitModal');
    const form = document.getElementById('habitForm');
    const titleEl = document.getElementById('habitModalTitle');
    const subtitleEl = document.getElementById('habitModalSubtitle');
    const submitBtn = document.getElementById('habitSubmitBtn');
    const nameInput = document.getElementById('habitNameInput');
    const noteInput = document.getElementById('habitNoteInput');

    form.reset();
    editingHabitId = habitId;

    if (habitId) {
      const habit = state.habits.find((h) => h.id === habitId);
      if (!habit) return;
      titleEl.textContent = 'Edit Kebiasaan';
      subtitleEl.textContent = 'Sesuaikan target agar tetap realistis untukmu.';
      submitBtn.textContent = 'Simpan Perubahan';
      nameInput.value = habit.name;
      noteInput.value = habit.note || '';
      selectedEmoji = habit.emoji || CONFIG.EMOJI_OPTIONS[0];
      selectedAccent = habit.accent || CONFIG.ACCENT_OPTIONS[0].id;
    } else {
      titleEl.textContent = 'Kebiasaan Baru';
      subtitleEl.textContent = 'Mulai dari target kecil yang mudah dijalani.';
      submitBtn.textContent = 'Simpan Kebiasaan';
      selectedEmoji = CONFIG.EMOJI_OPTIONS[0];
      selectedAccent = CONFIG.ACCENT_OPTIONS[0].id;
    }

    ui.renderPickers(selectedEmoji, selectedAccent);
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    setTimeout(() => nameInput.focus(), 50);
  }

  function closeHabitModal() {
    const modal = document.getElementById('habitModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    editingHabitId = null;
  }

  // =========================================================================
  // MODAL: KONFIRMASI HAPUS
  // =========================================================================
  function openDeleteModal(habitId) {
    const habit = state.habits.find((h) => h.id === habitId);
    if (!habit) return;

    habitIdToDelete = habitId;
    document.getElementById('deleteHabitName').textContent =
      `Riwayat "${habit.name}" akan dihapus dari browser ini.`;

    const modal = document.getElementById('deleteModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeDeleteModal() {
    habitIdToDelete = null;
    const modal = document.getElementById('deleteModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  // =========================================================================
  // EVENT LISTENERS
  // =========================================================================
  document.getElementById('closeBannerBtn').addEventListener('click', () => {
    state.bannerClosed = true;
    commitAndRender();
  });

  document.getElementById('openNewHabitModalBtn').addEventListener('click', () => {
    openHabitModal(null);
  });

  document.getElementById('closeHabitModalBtn').addEventListener('click', closeHabitModal);
  document.getElementById('cancelHabitBtn').addEventListener('click', closeHabitModal);

  document.getElementById('habitForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('habitNameInput').value.trim();
    const note = document.getElementById('habitNoteInput').value.trim() || 'Kebiasaan harian';
    if (!name) return;

    if (editingHabitId) {
      const habit = state.habits.find((h) => h.id === editingHabitId);
      if (habit) {
        habit.name = name;
        habit.note = note;
        habit.emoji = selectedEmoji;
        habit.accent = selectedAccent;
      }
      closeHabitModal();
      commitAndRender();
      ui.showToast('Perubahan kebiasaan disimpan.', 'emerald');
    } else {
      state.habits.unshift({
        id: utils.generateId(),
        name,
        note,
        emoji: selectedEmoji,
        accent: selectedAccent,
        history: {},
      });
      activeFilter = 'all';
      closeHabitModal();
      commitAndRender();
      ui.showToast('Kebiasaan baru ditambahkan ke DayFlow!', 'emerald');
    }
  });

  // Picker delegasi klik
  document.getElementById('emojiPicker').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="select-emoji"]');
    if (!btn) return;
    selectedEmoji = btn.getAttribute('data-emoji');
    ui.renderPickers(selectedEmoji, selectedAccent);
  });

  document.getElementById('accentPicker').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="select-accent"]');
    if (!btn) return;
    selectedAccent = btn.getAttribute('data-accent');
    ui.renderPickers(selectedEmoji, selectedAccent);
  });

  // Filter tabs
  document.getElementById('filterBar').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    activeFilter = btn.getAttribute('data-filter');
    ui.renderAll(state, activeFilter);
  });

  // Delegasi event pada daftar kebiasaan (dinamis)
  document.getElementById('habitsContainer').addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;

    const action = target.getAttribute('data-action');
    const habitId = target.getAttribute('data-habit-id');

    if (action === 'toggle-today') {
      toggleTodayStatus(habitId, target.getAttribute('data-status'));
    } else if (action === 'cycle-day') {
      cycleDayStatus(habitId, target.getAttribute('data-date-key'));
    } else if (action === 'edit-habit') {
      openHabitModal(habitId);
    } else if (action === 'delete-habit') {
      openDeleteModal(habitId);
    } else if (action === 'open-new-modal') {
      openHabitModal(null);
    } else if (action === 'clear-filter') {
      activeFilter = 'all';
      ui.renderAll(state, activeFilter);
    }
  });

  // Hapus
  document.getElementById('cancelDeleteBtn').addEventListener('click', closeDeleteModal);
  document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
    if (habitIdToDelete) {
      state.habits = state.habits.filter((h) => h.id !== habitIdToDelete);
      closeDeleteModal();
      commitAndRender();
      ui.showToast('Kebiasaan dihapus.', 'stone');
    }
  });

  // Backup Ekspor / Impor JSON
  document.getElementById('exportBackupBtn').addEventListener('click', () => {
    storage.exportBackup(state);
    ui.showToast('Backup JSON berhasil diunduh.', 'emerald');
  });

  document.getElementById('importBackupInput').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        state = storage.parseBackup(String(reader.result));
        activeFilter = 'all';
        commitAndRender();
        ui.showToast('Data backup berhasil dimuat!', 'emerald');
      } catch (err) {
        ui.showToast('File backup tidak valid.', 'amber');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  });

  // Tutup modal saat klik backdrop
  ['habitModal', 'deleteModal', 'settingsModal', 'deleteAccountModal'].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener('click', (e) => {
      if (e.target.id === id) {
        if (id === 'habitModal') closeHabitModal();
        if (id === 'deleteModal') closeDeleteModal();
        if (id === 'settingsModal') closeSettingsModal();
        if (id === 'deleteAccountModal') closeDeleteAccountModal();
      }
    });
  });

  // Tutup modal dengan tombol Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeHabitModal();
      closeDeleteModal();
      closeSettingsModal();
      closeDeleteAccountModal();
      closeUserMenu();
    }
  });

  // Dark Mode toggle
  document.getElementById('headerThemeToggleBtn').addEventListener('click', toggleTheme);
  document.getElementById('settingsThemeSwitch').addEventListener('click', toggleTheme);

  // Settings modal events
  document.getElementById('openSettingsBtn').addEventListener('click', openSettingsModal);
  document.getElementById('closeSettingsModalBtn').addEventListener('click', closeSettingsModal);

  // Pilih foto profil langsung dari galeri & simpan otomatis
  document.getElementById('profilePhotoInput').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !currentUser) return;

    try {
      const dataUrl = await resizeImageToDataUrl(file, 160);
      const updated = await auth.updateProfile({
        name: document.getElementById('profileNameInput').value || currentUser.name,
        photoData: dataUrl,
      });
      currentUser = updated;
      syncUserProfileUI(updated);
      syncAvatarElements(
        document.getElementById('profileAvatarInitials'),
        document.getElementById('profileAvatarImg'),
        updated.name,
        updated.photoData
      );
      document.getElementById('removeProfilePhotoBtn').classList.remove('hidden');
      ui.showToast('Foto profil berhasil diperbarui!', 'emerald');
    } catch (err) {
      ui.showToast(err.message || 'Gagal memuat foto dari galeri.', 'amber');
    } finally {
      e.target.value = '';
    }
  });

  document.getElementById('removeProfilePhotoBtn').addEventListener('click', async () => {
    if (!currentUser) return;
    try {
      const updated = await auth.updateProfile({
        name: document.getElementById('profileNameInput').value || currentUser.name,
        photoData: '',
      });
      currentUser = updated;
      syncUserProfileUI(updated);
      syncAvatarElements(
        document.getElementById('profileAvatarInitials'),
        document.getElementById('profileAvatarImg'),
        updated.name,
        ''
      );
      document.getElementById('removeProfilePhotoBtn').classList.add('hidden');
      ui.showToast('Foto profil dihapus.', 'stone');
    } catch (err) {
      ui.showToast(err.message || 'Gagal menghapus foto.', 'amber');
    }
  });

  document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('profileNameInput');
    const saveBtn = document.getElementById('saveProfileBtn');
    const prevText = saveBtn.textContent;

    saveBtn.disabled = true;
    saveBtn.textContent = 'Menyimpan...';

    try {
      const updated = await auth.updateProfile({ name: input.value });
      currentUser = updated;
      syncUserProfileUI(updated);
      ui.showToast('Profil berhasil diperbarui!', 'emerald');
    } catch (error) {
      ui.showToast(error.message || 'Gagal memperbarui profil.', 'amber');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = prevText;
    }
  });

  // Hapus akun events
  document.getElementById('openDeleteAccountModalBtn').addEventListener('click', openDeleteAccountModal);
  document.getElementById('cancelDeleteAccountBtn').addEventListener('click', closeDeleteAccountModal);
  document.getElementById('confirmDeleteAccountBtn').addEventListener('click', async () => {
    const confirmBtn = document.getElementById('confirmDeleteAccountBtn');
    const prevText = confirmBtn.textContent;
    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Menghapus...';

    try {
      await auth.deleteAccount();
      showAuthScreen();
      ui.showToast('Akun kamu berhasil dihapus.', 'stone');
    } catch (error) {
      closeDeleteAccountModal();
      ui.showToast(error.message || 'Gagal menghapus akun.', 'amber');
    } finally {
      confirmBtn.disabled = false;
      confirmBtn.textContent = prevText;
    }
  });

  // Tutup dropdown akun saat klik di luar
  document.addEventListener('click', (e) => {
    const btn = document.getElementById('userMenuBtn');
    const dropdown = document.getElementById('userMenuDropdown');
    if (!btn || !dropdown || dropdown.classList.contains('hidden')) return;
    if (!btn.contains(e.target) && !dropdown.contains(e.target)) {
      closeUserMenu();
    }
  });

  // Auth event listeners
  document.getElementById('authTabLogin').addEventListener('click', () => setAuthMode('login'));
  document.getElementById('authTabRegister').addEventListener('click', () => setAuthMode('register'));

  document.getElementById('togglePasswordBtn').addEventListener('click', () => {
    const input = document.getElementById('authPasswordInput');
    const icon = document.getElementById('togglePasswordIcon');
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    icon.setAttribute('data-lucide', isPassword ? 'eye-off' : 'eye');
    ui.refreshIcons();
  });

  document.getElementById('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAuthError();

    const submitBtn = document.getElementById('authSubmitBtn');
    const name = document.getElementById('authNameInput').value;
    const email = document.getElementById('authEmailInput').value;
    const password = document.getElementById('authPasswordInput').value;

    const prevText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Memproses...';
    authBusy = true;

    try {
      const session =
        authMode === 'register'
          ? await auth.register({ name, email, password })
          : await auth.login({ email, password });

      await showAppForSession(session);
      ui.showToast(
        authMode === 'register'
          ? `Selamat datang di DayFlow, ${session.name}!`
          : `Halo lagi, ${session.name}!`,
        'emerald'
      );
    } catch (error) {
      showAuthError(error.message || 'Gagal memproses akun. Silakan coba lagi.');
    } finally {
      authBusy = false;
      submitBtn.disabled = false;
      submitBtn.textContent = prevText;
    }
  });

  document.getElementById('userMenuBtn').addEventListener('click', toggleUserMenu);
  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await auth.logout();
    showAuthScreen();
    ui.showToast('Kamu sudah keluar. Data tetap aman tersimpan.', 'stone');
  });

  // =========================================================================
  // BOOTSTRAP (Pantau sesi Firebase / lokal agar tidak perlu login ulang)
  // =========================================================================
  syncThemeUI();
  updateAuthStorageNote();
  updateSyncStatus(auth.isCloudMode() ? 'synced' : 'local');

  let authBusy = false;
  auth.observeSession((session) => {
    if (authBusy) return;
    if (session) {
      if (!currentUser || currentUser.userId !== session.userId) {
        showAppForSession(session);
      }
    } else {
      showAuthScreen();
    }
  });
})();
