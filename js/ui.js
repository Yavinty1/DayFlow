/* ==========================================================================
   DayFlow — Rendering Antarmuka (DOM & Toast)
   ========================================================================== */

window.DayFlow = window.DayFlow || {};

DayFlow.ui = {
  toastTimer: null,

  showToast(message, tone = 'emerald') {
    const toast = document.getElementById('toast');
    const dot = document.getElementById('toastDot');
    const msg = document.getElementById('toastMessage');
    if (!toast || !dot || !msg) return;

    msg.textContent = message;
    const dotColor =
      tone === 'sky'
        ? 'bg-sky-400'
        : tone === 'amber'
          ? 'bg-amber-400'
          : tone === 'stone'
            ? 'bg-stone-400'
            : 'bg-emerald-400';
    dot.className = `w-2 h-2 rounded-full ${dotColor}`;

    toast.classList.remove('opacity-0', 'translate-y-2');
    if (this.toastTimer) clearTimeout(this.toastTimer);

    this.toastTimer = setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-y-2');
    }, 2500);
  },

  refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  },

  renderAll(state, activeFilter) {
    const dates = DayFlow.utils.getLastDateKeys();
    const summary = DayFlow.stats.calculateSummary(state.habits, dates);

    // Tanggal hari ini di subheader
    const todayLabel = document.getElementById('todayDateLabel');
    if (todayLabel) {
      todayLabel.textContent = DayFlow.utils.formatTodayLong();
    }

    // Banner prinsip
    const banner = document.getElementById('principleBanner');
    if (banner) {
      banner.classList.toggle('hidden', Boolean(state.bannerClosed));
    }

    // Ringkasan 4 kartu metrik
    this.renderMetrics(summary, state.habits.length);

    // Tombol filter & counter
    this.renderFilterTabs(activeFilter, summary, state.habits.length);

    // Daftar kebiasaan
    this.renderHabitsList(state.habits, dates, summary.habitStatsMap, activeFilter);

    this.refreshIcons();
  },

  renderMetrics(summary, totalHabits) {
    document.getElementById('metricTopStreak').textContent = summary.longestActiveStreak;
    document.getElementById('metricBestStreak').textContent =
      `Rekor 30 hari: ${summary.longestBestStreak} hari`;

    document.getElementById('metricAvgConsistency').textContent = `${summary.avgPct}%`;
    document.getElementById('metricAvgBar').style.width = `${summary.avgPct}%`;
    document.getElementById('metricAvgMessage').textContent =
      DayFlow.stats.getEncouragementMessage(summary.avgPct, totalHabits);

    document.getElementById('metricTotalDone').textContent = summary.totalDone;
    document.getElementById('metricTodayProgress').textContent =
      totalHabits > 0
        ? `${summary.doneToday}/${totalHabits} kebiasaan selesai hari ini.`
        : 'Belum ada kebiasaan aktif.';

    document.getElementById('metricFreezeRemaining').textContent = summary.freezeRemaining;
    document.getElementById('metricFreezeTotal').textContent =
      `tersisa dari ${summary.freezeQuota}`;
    document.getElementById('metricFreezeUsed').textContent = summary.totalFreeze;
  },

  renderFilterTabs(activeFilter, summary, totalHabits) {
    const counts = {
      all: totalHabits,
      pending: summary.pendingToday,
      done: summary.doneToday,
      freeze: summary.freezeToday,
    };

    document.getElementById('habitsCountBadge').textContent = totalHabits;

    document.querySelectorAll('[data-filter]').forEach((btn) => {
      const key = btn.getAttribute('data-filter');
      const isActive = key === activeFilter;
      const countEl = btn.querySelector('[data-filter-count]');
      if (countEl && typeof counts[key] === 'number') {
        countEl.textContent = counts[key];
      }

      btn.setAttribute('aria-pressed', String(isActive));
      if (isActive) {
        btn.className =
          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-stone-900 text-white shadow-sm transition shrink-0';
      } else {
        btn.className =
          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white hover:bg-stone-100 text-warm-muted hover:text-warm-text border border-warm-border transition shrink-0';
      }
    });
  },

  renderHabitsList(habits, dates, statsMap, activeFilter) {
    const container = document.getElementById('habitsContainer');

    if (habits.length === 0) {
      container.innerHTML = `
        <div class="bg-white rounded-3xl border border-dashed border-warm-border p-6 sm:p-8 flex flex-col items-center gap-6 fade-up">
          <div class="flex flex-col items-center text-center gap-2 max-w-md">
            <div class="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <i data-lucide="sparkles" class="w-6 h-6"></i>
            </div>
            <h3 class="text-base sm:text-lg font-extrabold text-warm-text mt-1">Selamat datang di DayFlow!</h3>
            <p class="text-xs sm:text-sm text-warm-muted leading-relaxed">
              Belum ada kebiasaan yang tercatat. Ikuti panduan singkat di bawah untuk mulai membangun streak pertamamu.
            </p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-2xl text-left">
            <div class="rounded-2xl bg-[#FAF9F6] border border-warm-border p-4 flex flex-col gap-2">
              <span class="w-7 h-7 rounded-lg bg-stone-900 text-white text-xs font-extrabold flex items-center justify-center">1</span>
              <p class="text-xs font-bold text-warm-text">Klik "+ Kebiasaan Baru"</p>
              <p class="text-[11px] text-warm-muted leading-relaxed">
                Tekan tombol <strong>Kebiasaan Baru</strong> di pojok kanan atas atau tombol di bawah.
              </p>
            </div>

            <div class="rounded-2xl bg-[#FAF9F6] border border-warm-border p-4 flex flex-col gap-2">
              <span class="w-7 h-7 rounded-lg bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center">2</span>
              <p class="text-xs font-bold text-warm-text">Isi detail &amp; pilih ikon</p>
              <p class="text-[11px] text-warm-muted leading-relaxed">
                Tulis nama kebiasaan (misal: <em>Minum air 2L</em>), jadwal singkat, emoji, dan warna favoritmu.
              </p>
            </div>

            <div class="rounded-2xl bg-[#FAF9F6] border border-warm-border p-4 flex flex-col gap-2">
              <span class="w-7 h-7 rounded-lg bg-sky-500 text-white text-xs font-extrabold flex items-center justify-center">3</span>
              <p class="text-xs font-bold text-warm-text">Mulai check-in harian</p>
              <p class="text-[11px] text-warm-muted leading-relaxed">
                Klik <strong>Selesai</strong> untuk menambah streak, atau <strong>Freeze</strong> saat butuh istirahat tanpa memutus streak.
              </p>
            </div>
          </div>

          <button
            type="button"
            data-action="open-new-modal"
            class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-stone-900 hover:bg-stone-800 text-white shadow-sm transition active:scale-95"
          >
            <i data-lucide="plus" class="w-4 h-4"></i>
            <span>Tambah Kebiasaan Pertama</span>
          </button>
        </div>
      `;
      return;
    }

    const filtered = habits.filter((habit) => {
      const st = statsMap.get(habit.id);
      if (!st) return true;
      if (activeFilter === 'pending') return st.todayStatus === 'empty';
      if (activeFilter === 'done') return st.todayStatus === 'done';
      if (activeFilter === 'freeze') return st.todayStatus === 'freeze';
      return true;
    });

    if (filtered.length === 0) {
      const emptyLabels = {
        pending: {
          title: 'Semua kebiasaan hari ini sudah beres!',
          desc: 'Mantap! Tidak ada kebiasaan yang menunggu check-in hari ini.',
        },
        done: {
          title: 'Belum ada yang dicentang hari ini',
          desc: 'Mulai pelan-pelan dari kebiasaan yang paling ringan dulu.',
        },
        freeze: {
          title: 'Tidak ada Freeze Day hari ini',
          desc: 'Kalau lagi lelah atau butuh jeda, kamu selalu bisa aktifkan Freeze.',
        },
      };
      const copy = emptyLabels[activeFilter] || emptyLabels.pending;

      container.innerHTML = `
        <div class="bg-white rounded-3xl border border-warm-border p-8 text-center flex flex-col items-center gap-2 fade-up">
          <div class="w-10 h-10 rounded-2xl bg-stone-100 text-stone-500 flex items-center justify-center">
            <i data-lucide="coffee" class="w-5 h-5"></i>
          </div>
          <p class="text-sm font-bold text-warm-text">${copy.title}</p>
          <p class="text-xs text-warm-muted max-w-sm">${copy.desc}</p>
          <button
            type="button"
            data-action="clear-filter"
            class="mt-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 transition"
          >
            Tampilkan semua kebiasaan
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered
      .map((habit) => this.renderHabitCard(habit, dates, statsMap.get(habit.id)))
      .join('');
  },

  renderHabitCard(habit, dates, st) {
    const accent = DayFlow.utils.getAccentObj(habit.accent);
    const { escapeHtml, formatDisplayDate } = DayFlow.utils;
    const todayStatus = st.todayStatus;

    const streakBadgeClass =
      st.currentStreak > 0
        ? 'bg-amber-50 text-amber-700 border-amber-200/80'
        : 'bg-stone-100 text-stone-500 border-stone-200/80';

    const gridCells = dates
      .map((dKey, idx) => {
        const status = (habit.history && habit.history[dKey]) || 'empty';
        const isToday = idx === dates.length - 1;
        const statusLabel =
          status === 'done' ? 'Selesai' : status === 'freeze' ? 'Freeze Day' : 'Kosong';
        const tooltip = `${formatDisplayDate(dKey)}${isToday ? ' (Hari ini)' : ''} — ${statusLabel}`;

        let cellClasses = 'bg-warm-empty hover:bg-warm-emptyHover';
        if (status === 'done') cellClasses = 'bg-emerald-500 hover:bg-emerald-600';
        else if (status === 'freeze') cellClasses = 'bg-sky-400 hover:bg-sky-500';

        return `
          <button
            type="button"
            data-action="cycle-day"
            data-habit-id="${escapeHtml(habit.id)}"
            data-date-key="${dKey}"
            title="${escapeHtml(tooltip)}"
            aria-label="${escapeHtml(tooltip)}"
            class="day-cell relative h-6 sm:h-7 w-full rounded-md ${cellClasses} ${
              isToday ? 'ring-2 ring-offset-1 ring-stone-500' : ''
            }"
          ></button>
        `;
      })
      .join('');

    return `
      <article class="habit-card fade-up bg-white rounded-3xl border border-warm-border p-4 sm:p-5 shadow-sm flex flex-col gap-4">
        <!-- Baris Atas: Info Kebiasaan + Streak Badge + Aksi -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div class="flex items-start gap-3 min-w-0">
            <div class="w-11 h-11 rounded-2xl ${accent.bgSoft} ${accent.text} flex items-center justify-center text-xl shrink-0">
              ${escapeHtml(habit.emoji)}
            </div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-sm sm:text-base font-bold text-warm-text truncate">${escapeHtml(habit.name)}</h3>
                <span
                  title="Streak aktif saat ini (Rekor 30 hari: ${st.bestStreak} hari)"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border tabular-nums ${streakBadgeClass}"
                >
                  <i data-lucide="flame" class="w-3 h-3"></i>
                  ${st.currentStreak} hari
                </span>
              </div>
              <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-warm-muted mt-0.5">
                <span>${escapeHtml(habit.note || 'Kebiasaan harian')}</span>
                <span class="text-stone-300">&bull;</span>
                <span class="text-emerald-700 font-semibold">${st.done} selesai</span>
                <span class="text-stone-300">&bull;</span>
                <span class="text-sky-600 font-semibold">${st.freeze} freeze</span>
                <span class="text-stone-300 hidden sm:inline">&bull;</span>
                <span class="hidden sm:inline">rekor ${st.bestStreak} hari</span>
              </div>
            </div>
          </div>

          <!-- Persentase & Aksi Hari Ini -->
          <div class="flex items-center justify-between md:justify-end gap-2 shrink-0">
            <div class="text-left md:text-right mr-1">
              <p class="text-lg font-extrabold text-warm-text tabular-nums leading-none">${st.pct}%</p>
              <p class="text-[10px] font-medium text-warm-muted mt-0.5">konsistensi</p>
            </div>

            <div class="flex items-center gap-1.5">
              <button
                type="button"
                data-action="toggle-today"
                data-habit-id="${escapeHtml(habit.id)}"
                data-status="done"
                aria-pressed="${todayStatus === 'done'}"
                class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition active:scale-95 ${
                  todayStatus === 'done'
                    ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                    : 'bg-white hover:bg-emerald-50 text-stone-700 hover:text-emerald-700 border-warm-border hover:border-emerald-200'
                }"
              >
                <i data-lucide="check" class="w-3.5 h-3.5"></i>
                <span>Selesai</span>
              </button>

              <button
                type="button"
                data-action="toggle-today"
                data-habit-id="${escapeHtml(habit.id)}"
                data-status="freeze"
                aria-pressed="${todayStatus === 'freeze'}"
                title="Aktifkan Freeze Day untuk hari ini"
                class="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold border transition active:scale-95 ${
                  todayStatus === 'freeze'
                    ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                    : 'bg-white hover:bg-sky-50 text-sky-600 border-warm-border hover:border-sky-200'
                }"
              >
                <i data-lucide="snowflake" class="w-3.5 h-3.5"></i>
                <span class="hidden sm:inline">Freeze</span>
              </button>

              <button
                type="button"
                data-action="edit-habit"
                data-habit-id="${escapeHtml(habit.id)}"
                title="Edit kebiasaan"
                aria-label="Edit kebiasaan"
                class="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
              >
                <i data-lucide="pencil" class="w-4 h-4"></i>
              </button>

              <button
                type="button"
                data-action="delete-habit"
                data-habit-id="${escapeHtml(habit.id)}"
                title="Hapus kebiasaan"
                aria-label="Hapus kebiasaan"
                class="p-2 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition"
              >
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          </div>
        </div>

        <!-- Progress Bar Tipis -->
        <div class="w-full h-1.5 rounded-full bg-warm-empty overflow-hidden -mt-1">
          <div class="h-full ${accent.bar} rounded-full transition-all duration-500" style="width: ${st.pct}%"></div>
        </div>

        <!-- Grid 30 Hari Interaktif -->
        <div class="flex flex-col gap-1.5">
          <div class="day-grid">
            ${gridCells}
          </div>
          <div class="flex items-center justify-between text-[10px] text-warm-muted px-0.5 gap-2">
            <span>30 hari lalu (${formatDisplayDate(dates[0])})</span>
            <span class="hidden sm:inline">Klik kotak: Kosong &rarr; Selesai &rarr; Freeze</span>
            <span class="font-semibold text-warm-text">Hari ini</span>
          </div>
        </div>
      </article>
    `;
  },

  renderPickers(selectedEmoji, selectedAccent) {
    const emojiPicker = document.getElementById('emojiPicker');
    emojiPicker.innerHTML = DayFlow.CONFIG.EMOJI_OPTIONS.map((em) => {
      const isSelected = em === selectedEmoji;
      return `
        <button
          type="button"
          data-action="select-emoji"
          data-emoji="${em}"
          aria-pressed="${isSelected}"
          class="h-10 rounded-xl text-lg flex items-center justify-center border transition ${
            isSelected
              ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-200 scale-105'
              : 'bg-[#FAF9F6] border-warm-border hover:bg-stone-100'
          }"
        >${em}</button>
      `;
    }).join('');

    const accentPicker = document.getElementById('accentPicker');
    accentPicker.innerHTML = DayFlow.CONFIG.ACCENT_OPTIONS.map((ac) => {
      const isSelected = ac.id === selectedAccent;
      return `
        <button
          type="button"
          data-action="select-accent"
          data-accent="${ac.id}"
          title="${ac.label}"
          aria-label="Warna ${ac.label}"
          aria-pressed="${isSelected}"
          class="w-8 h-8 rounded-full transition flex items-center justify-center ${
            isSelected ? 'ring-2 ring-offset-2 ring-stone-700 scale-110' : 'hover:scale-105'
          }"
          style="background-color: ${ac.swatch}"
        >
          ${isSelected ? '<span class="w-2 h-2 rounded-full bg-white"></span>' : ''}
        </button>
      `;
    }).join('');
  },
};
