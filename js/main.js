
window.addEventListener('DOMContentLoaded', () => {
  // تهيئة عدد الفرق
  const teamCountEl = document.getElementById('teamCount');
  const n = parseInt(teamCountEl && teamCountEl.value, 10) || 2;
  initTeams(n);
  renderTeamsForm();

  if (!state.theme) state.theme = 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);

  // التاريخ الافتراضي = الأحد من نفس أسبوع اليوم
  const startDateEl = document.getElementById('startDate');
  if (startDateEl) {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = الأحد
    const sunday = new Date(today);
    sunday.setHours(0, 0, 0, 0);
    sunday.setDate(today.getDate() - dayOfWeek);
    startDateEl.value = formatDateInput(sunday);
  }

  // أحداث رئيسية
  document.getElementById('applyTeamCount').addEventListener('click', () => {
    const n2 = parseInt(document.getElementById('teamCount').value, 10);
    if (!Number.isInteger(n2) || n2 < 1) return;
    resizeTeams(n2);
    renderTeamsForm();
  });

  const tabButtons = Array.from(document.querySelectorAll('.zen-tab'));
  const tabPanels = Array.from(document.querySelectorAll('.zen-tab-panel'));

  const activateTab = (target) => {
    const next = target || 'schedule';
    state.activeTab = next;
    tabButtons.forEach((btn) => {
      const isActive = btn.getAttribute('data-tab-target') === next;
      btn.classList.toggle('is-active', isActive);
    });
    tabPanels.forEach((panel) => {
      const isActive = panel.getAttribute('data-tab-panel') === next;
      panel.classList.toggle('is-active', isActive);
    });
  };

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab-target');
      if (target) activateTab(target);
    });
  });

  activateTab(state.activeTab || 'schedule');

  const langButtons = Array.from(document.querySelectorAll('[data-lang-button]'));
  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.getAttribute('data-lang');
      if (!lang || lang === state.currentLang) return;
      state.currentLang = lang;
      renderTeamsForm();
      if (state.scheduleData.length) rebuildScheduleTable();
      buildMarkdown();
      translateStatic();
    });
  });

  document.getElementById('generateBtn').addEventListener('click', () => {
    generateSchedule();
    rebuildScheduleTable();
  });

  document.getElementById('copyBtn').addEventListener('click', () => {
    const txt = document.getElementById('markdownOut').value || '';
    if (!txt) {
      showToast(state.currentLang === 'ar' ? 'لا يوجد نص لنسخه' : 'No text to copy', 'warning');
      return;
    }
    navigator.clipboard.writeText(txt)
      .then(() => showToast(state.currentLang === 'ar' ? 'تم النسخ' : 'Copied', 'success'))
      .catch(() => showToast(state.currentLang === 'ar' ? 'تعذر النسخ' : 'Copy failed', 'error'));
  });

  // زر الاستيراد
  const importBtn = document.getElementById('importBtn');
  if (importBtn) {
    importBtn.addEventListener('click', importMarkdown);
  }

  const clearImportBtn = document.getElementById('clear-import');
  if (clearImportBtn) {
    clearImportBtn.addEventListener('click', () => {
      const importArea = document.getElementById('markdownIn');
      if (importArea) importArea.value = '';
    });
  }

  const includeTeamsCheckbox = document.getElementById('includeTeamNames');
  if (includeTeamsCheckbox) {
    includeTeamsCheckbox.addEventListener('change', () => {
      buildMarkdown();
    });
  }

  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', state.theme);
      translateStatic();
    });
  }

  // ترجمة
  translateStatic();
});
