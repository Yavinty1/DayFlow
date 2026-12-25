/* ==========================================================================
   DayFlow — Controller Utama & Event Handling
   ========================================================================== */

(function () {
  const { CONFIG, utils, storage, stats, ui } = window.DayFlow;

  let state = storage.loadState();
  let activeFilter = 'all';
  let editingHabitId = null;
  let habitIdToDelete = null;
  let selectedEmoji = CONFIG.EMOJI_OPTIONS[0];
  let selectedAccent = CONFIG.ACCENT_OPTIONS[0].id;

  // =========================================================================
  // HELPER
  // =========================================================================
  function commitAndRender() {
    storage.saveState(state);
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
  // MODAL: RESET DEMO
  // =========================================================================
  function openResetModal() {
    const modal = document.getElementById('resetModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeResetModal() {
    const modal = document.getElementById('resetModal');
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

  // Reset demo
  document.getElementById('resetDemoBtn').addEventListener('click', openResetModal);
  document.getElementById('cancelResetBtn').addEventListener('click', closeResetModal);
  document.getElementById('confirmResetBtn').addEventListener('click', () => {
    state = storage.createDefaultState();
    activeFilter = 'all';
    closeResetModal();
    commitAndRender();
    ui.showToast('Data contoh DayFlow berhasil dipulihkan.', 'emerald');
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
  ['habitModal', 'deleteModal', 'resetModal'].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener('click', (e) => {
      if (e.target.id === id) {
        if (id === 'habitModal') closeHabitModal();
        if (id === 'deleteModal') closeDeleteModal();
        if (id === 'resetModal') closeResetModal();
      }
    });
  });

  // Tutup modal dengan tombol Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeHabitModal();
      closeDeleteModal();
      closeResetModal();
    }
  });

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  ui.renderAll(state, activeFilter);
})();
