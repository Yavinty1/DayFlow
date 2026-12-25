/* ==========================================================================
   DayFlow — Perhitungan Streak Harian & Konsistensi 30 Hari
   ========================================================================== */

window.DayFlow = window.DayFlow || {};

DayFlow.stats = {
  /**
   * Menghitung statistik satu kebiasaan dalam rentang tanggal yang diberikan.
   *
   * Prinsip anti-rasa-bersalah:
   * 1. Freeze Day tidak dihitung sebagai pembagi konsistensi (tidak menurunkan %).
   * 2. Freeze Day menjembatani streak agar tidak reset ke 0 saat butuh istirahat.
   * 3. Jika hari ini masih kosong, current streak tetap dihitung dari kemarin
   *    supaya angka streak tidak terasa "hilang" sebelum pengguna sempat check-in.
   */
  calculateHabitStats(habit, dates) {
    const history = habit.history || {};
    let done = 0;
    let freeze = 0;
    let empty = 0;

    dates.forEach((dateKey) => {
      const status = history[dateKey];
      if (status === 'done') done++;
      else if (status === 'freeze') freeze++;
      else empty++;
    });

    // Streak saat ini (menghitung mundur dari hari ini)
    let currentStreak = 0;
    const lastIdx = dates.length - 1;
    const todayStatus = history[dates[lastIdx]];
    let startIdx = todayStatus === 'done' || todayStatus === 'freeze' ? lastIdx : lastIdx - 1;

    for (let i = startIdx; i >= 0; i--) {
      const status = history[dates[i]];
      if (status === 'done') {
        currentStreak++;
      } else if (status === 'freeze') {
        continue; // Jeda aman: tidak menambah, tapi juga tidak memutus streak
      } else {
        break;
      }
    }

    // Streak terbaik dalam 30 hari terakhir (Freeze Day tetap melindungi rangkaian)
    let bestStreak = 0;
    let running = 0;
    for (let i = 0; i < dates.length; i++) {
      const status = history[dates[i]];
      if (status === 'done') {
        running++;
        if (running > bestStreak) bestStreak = running;
      } else if (status === 'freeze') {
        continue;
      } else {
        running = 0;
      }
    }

    const effectiveDays = Math.max(1, dates.length - freeze);
    const pct = Math.min(100, Math.round((done / effectiveDays) * 100));

    return {
      done,
      freeze,
      empty,
      pct,
      currentStreak,
      bestStreak,
      todayStatus: todayStatus || 'empty',
    };
  },

  /**
   * Menghitung ringkasan metrik global untuk semua kebiasaan.
   */
  calculateSummary(habits, dates) {
    const quota = DayFlow.CONFIG.FREEZE_QUOTA_MONTHLY;
    let sumPct = 0;
    let totalDone = 0;
    let totalFreeze = 0;
    let doneToday = 0;
    let freezeToday = 0;
    let pendingToday = 0;
    let longestActiveStreak = 0;
    let longestBestStreak = 0;

    const habitStatsMap = new Map();

    habits.forEach((habit) => {
      const st = this.calculateHabitStats(habit, dates);
      habitStatsMap.set(habit.id, st);

      sumPct += st.pct;
      totalDone += st.done;
      totalFreeze += st.freeze;

      if (st.todayStatus === 'done') doneToday++;
      else if (st.todayStatus === 'freeze') freezeToday++;
      else pendingToday++;

      if (st.currentStreak > longestActiveStreak) longestActiveStreak = st.currentStreak;
      if (st.bestStreak > longestBestStreak) longestBestStreak = st.bestStreak;
    });

    const avgPct = habits.length ? Math.round(sumPct / habits.length) : 0;
    const freezeRemaining = Math.max(0, quota - totalFreeze);

    return {
      habitStatsMap,
      avgPct,
      totalDone,
      totalFreeze,
      freezeRemaining,
      freezeQuota: quota,
      doneToday,
      freezeToday,
      pendingToday,
      longestActiveStreak,
      longestBestStreak,
    };
  },

  /**
   * Pesan penyemangat lembut berdasarkan rata-rata konsistensi.
   */
  getEncouragementMessage(avgPct, totalHabits) {
    if (totalHabits === 0) return 'Tambahkan 1 kebiasaan kecil untuk mulai.';
    if (avgPct >= 85) return 'Alur harianmu sangat solid. Pertahankan santai!';
    if (avgPct >= 65) return 'Bagus banget! Stabil jauh lebih penting dari sempurna.';
    if (avgPct >= 35) return 'Progres tetap jalan. Tidak perlu terburu-buru.';
    return 'Mulai dari satu langkah kecil hari ini.';
  },
};
