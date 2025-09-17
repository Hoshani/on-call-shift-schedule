
window.addEventListener('DOMContentLoaded', () => {
  const prefs = loadPreferences();
  applyAccentColor(state.accentColor);
  if (prefs.accent) store.set({ accentColor: prefs.accent });
  if (prefs.theme) store.set({ theme: prefs.theme });
  if (prefs.lang) store.set({ currentLang: prefs.lang });
  if (prefs.calendar) store.set({ calendar: prefs.calendar });
  setTheme(state.theme || 'dark', { persist: false, translate: false });
  updateThemePreviewButtons(state.theme || 'dark');

  // تهيئة عدد الفرق
  const teamCountEl = document.getElementById('teamCount');
  const n = parseInt(teamCountEl && teamCountEl.value, 10) || 2;
  initTeams(n);
  renderTeamsForm();

  // التاريخ الافتراضي = الأحد من نفس أسبوع اليوم
  const startDateEl = document.getElementById('startDate');
  if (startDateEl && !startDateEl.value) {
    startDateEl.value = computeDefaultStartDate();
  }
  if (startDateEl) {
    const openStartDatePicker = () => {
      if (typeof startDateEl.showPicker === 'function') {
        try {
          startDateEl.showPicker();
          return;
        } catch (err) {
          // fall back to focus when showPicker isn't supported or throws
        }
      }
      startDateEl.focus();
    };
    startDateEl.addEventListener('click', openStartDatePicker);
    startDateEl.addEventListener('keydown', (event) => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        openStartDatePicker();
      }
    });
    startDateEl.addEventListener('input', () => {
      syncStartDateDisplay();
    });
    startDateEl.addEventListener('change', () => {
      syncStartDateDisplay();
    });
  }
  syncStartDateDisplay();

  const applySettingsBtn = document.getElementById('applySettings');
  if (applySettingsBtn) {
    applySettingsBtn.addEventListener('click', () => {
      const teamCountEl = document.getElementById('teamCount');
      const periodCountEl = document.getElementById('periodCount');
      const shiftDaysEl = document.getElementById('shiftDays');
      const startDateEl = document.getElementById('startDate');

      const teamCount = parseInt(teamCountEl && teamCountEl.value, 10);
      if (!Number.isInteger(teamCount) || teamCount < 1) {
        showToast(state.currentLang === 'ar' ? 'عدد الفرق غير صالح' : 'Invalid team count', 'error');
        return;
      }

      const periodCount = parseInt(periodCountEl && periodCountEl.value, 10);
      if (!Number.isInteger(periodCount) || periodCount < 1) {
        showToast(i18n[state.currentLang].applyPeriodError || (state.currentLang === 'ar' ? 'عدد الفترات غير صالح' : 'Invalid period count'), 'error');
        return;
      }

      const shiftDays = parseInt(shiftDaysEl && shiftDaysEl.value, 10);
      if (!Number.isInteger(shiftDays) || shiftDays < 1) {
        showToast(i18n[state.currentLang].applyShiftError || (state.currentLang === 'ar' ? 'مدة المناوبة غير صالحة' : 'Invalid shift length'), 'error');
        return;
      }

      if (startDateEl) {
        const raw = (startDateEl.value || '').trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
          showToast(state.currentLang === 'ar' ? 'صيغة تاريخ البداية غير صالحة' : 'Invalid start date format', 'error');
          return;
        }
        const parsed = new Date(raw + 'T00:00:00');
        if (Number.isNaN(parsed.getTime())) {
          showToast(state.currentLang === 'ar' ? 'تاريخ البداية غير صالح' : 'Invalid start date', 'error');
          return;
        }
        startDateEl.value = formatDateInput(parsed);
        syncStartDateDisplay();
      }

      resizeTeams(teamCount);
      renderTeamsForm();
      showToast(i18n[state.currentLang].settingsApplied, 'success');
    });
  }

  const tabButtons = Array.from(document.querySelectorAll('.zen-tab'));
  const tabPanels = Array.from(document.querySelectorAll('.zen-tab-panel'));

  const activateTab = (target, shouldFocus = false) => {
    const next = target || 'generate';
    store.set({ activeTab: next });
    tabButtons.forEach((btn) => {
      const isActive = btn.getAttribute('data-tab-target') === next;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      btn.setAttribute('tabindex', isActive ? '0' : '-1');
      if (isActive && shouldFocus && typeof btn.focus === 'function') {
        btn.focus();
      }
    });
    tabPanels.forEach((panel) => {
      const isActive = panel.getAttribute('data-tab-panel') === next;
      panel.classList.toggle('is-active', isActive);
      panel.setAttribute('aria-hidden', isActive ? 'false' : 'true');
    });
  };

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab-target');
      if (target) activateTab(target, true);
    });
    btn.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        const direction = event.key === 'ArrowRight' ? 1 : -1;
        const currentIndex = tabButtons.indexOf(btn);
        const nextIndex = (currentIndex + direction + tabButtons.length) % tabButtons.length;
        const nextBtn = tabButtons[nextIndex];
        if (nextBtn && typeof nextBtn.focus === 'function') {
          nextBtn.focus();
        }
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        const target = btn.getAttribute('data-tab-target');
        if (target) activateTab(target, true);
      }
    });
  });

  activateTab(state.activeTab || 'generate');

  setCalendarSelection(state.calendar || 'gregorian', { silent: true });

  const calendarButtons = Array.from(document.querySelectorAll('[data-calendar-option]'));
  calendarButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const calendar = btn.getAttribute('data-calendar');
      setCalendarSelection(calendar, { persist: true });
    });
  });

  const accentInput = document.getElementById('accentColor');
  if (accentInput) {
    accentInput.value = normalizeHex(state.accentColor) || '#2563eb';
    accentInput.addEventListener('input', (event) => {
      const normalized = normalizeHex(event.target.value);
      if (!normalized) return;
      store.set({ accentColor: normalized });
      savePreferences({ accent: normalized });
    });
  }

  const themePreviewButtons = Array.from(document.querySelectorAll('[data-theme-preview]'));
  themePreviewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const theme = btn.getAttribute('data-theme-preview');
      if (!theme) return;
      setTheme(theme);
    });
  });

  const langButtons = Array.from(document.querySelectorAll('[data-lang-button]'));
  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.getAttribute('data-lang');
      if (!lang || lang === state.currentLang) return;
      store.set({ currentLang: lang });
      if (typeof localizeDefaultTeamNames === 'function') {
        localizeDefaultTeamNames();
      }
      renderTeamsForm();
      if (state.scheduleData.length) rebuildScheduleTable();
      buildMarkdown();
      translateStatic();
      store.set({ helpStep: 0 });
      setHelpStep(0);
      renderSavedSchedules();
      savePreferences({ lang: state.currentLang });
    });
  });

  document.getElementById('generateBtn').addEventListener('click', () => {
    generateSchedule();
    rebuildScheduleTable();
    persistCurrentSchedule('generate');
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
    importBtn.addEventListener('click', () => {
      withImporter(() => {
        if (typeof importMarkdown === 'function') {
          importMarkdown();
        }
      });
    });
  }

  const importMembersBtn = document.getElementById('importMembersBtn');
  if (importMembersBtn) {
    importMembersBtn.addEventListener('click', () => {
      withImporter(() => {
        if (typeof importMembersOnly === 'function') {
          importMembersOnly();
        }
      });
    });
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

  const markdownCalendarsCheckbox = document.getElementById('markdownShowBothCalendars');
  if (markdownCalendarsCheckbox) {
    markdownCalendarsCheckbox.addEventListener('change', () => {
      buildMarkdown();
    });
  }

  const savedList = document.getElementById('savedSchedulesList');
  if (savedList) {
    savedList.addEventListener('click', (event) => {
      const target = event.target;
      if (!target || typeof target.getAttribute !== 'function') return;
      const action = target.getAttribute('data-action');
      if (!action) return;
      let card = target;
      while (card && typeof card.getAttribute === 'function' && !card.getAttribute('data-id')) {
        card = card.parentNode;
      }
      if (!card || typeof card.getAttribute !== 'function') return;
      const id = card.getAttribute('data-id');
      if (!id) return;
      if (action === 'load') {
        loadScheduleEntry(id);
      } else if (action === 'preview') {
        quickViewLastTrigger = target;
        openSavedPreview(id);
      } else if (action === 'rename') {
        savedRenameLastTrigger = target;
        openSavedRename(id);
      } else if (action === 'load-members') {
        loadScheduleEntry(id, { membersOnly: true });
      } else if (action === 'delete') {
        deleteScheduleEntry(id);
      }
    });
  }

  const refreshSavedBtn = document.getElementById('refreshSaved');
  if (refreshSavedBtn) {
    refreshSavedBtn.addEventListener('click', () => loadSavedSchedulesIntoState());
  }

  const renameSaveBtn = document.getElementById('renameSave');
  if (renameSaveBtn) renameSaveBtn.addEventListener('click', saveTeamRename);
  const renameCancelBtn = document.getElementById('renameCancel');
  if (renameCancelBtn) renameCancelBtn.addEventListener('click', closeTeamRename);
  const renameCancelX = document.getElementById('renameCancelX');
  if (renameCancelX) renameCancelX.addEventListener('click', closeTeamRename);
  const renameInput = document.getElementById('renameInput');
  if (renameInput) {
    renameInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        saveTeamRename();
      }
    });
  }

  const quickViewCloseBtn = document.getElementById('quickViewClose');
  if (quickViewCloseBtn) quickViewCloseBtn.addEventListener('click', closeSavedPreview);
  const quickViewCancelBtn = document.getElementById('quickViewCancel');
  if (quickViewCancelBtn) quickViewCancelBtn.addEventListener('click', closeSavedPreview);
  const quickViewModal = document.getElementById('quickViewModal');
  if (quickViewModal) {
    quickViewModal.addEventListener('click', (event) => {
      if (event.target === quickViewModal) closeSavedPreview();
    });
  }
  const quickViewLoadBtn = document.getElementById('quickViewLoad');
  if (quickViewLoadBtn) {
    quickViewLoadBtn.addEventListener('click', () => {
      if (quickViewTargetId) loadScheduleEntry(quickViewTargetId);
      closeSavedPreview();
    });
  }
  const quickViewLoadMembersBtn = document.getElementById('quickViewLoadMembers');
  if (quickViewLoadMembersBtn) {
    quickViewLoadMembersBtn.addEventListener('click', () => {
      if (quickViewTargetId) loadScheduleEntry(quickViewTargetId, { membersOnly: true });
      closeSavedPreview();
    });
  }

  const savedRenameSaveBtn = document.getElementById('savedRenameSave');
  if (savedRenameSaveBtn) savedRenameSaveBtn.addEventListener('click', saveSavedScheduleRename);
  const savedRenameCancelBtn = document.getElementById('savedRenameCancel');
  if (savedRenameCancelBtn) savedRenameCancelBtn.addEventListener('click', closeSavedRename);
  const savedRenameCancelX = document.getElementById('savedRenameCancelX');
  if (savedRenameCancelX) savedRenameCancelX.addEventListener('click', closeSavedRename);
  const savedRenameInput = document.getElementById('savedRenameInput');
  if (savedRenameInput) {
    savedRenameInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        saveSavedScheduleRename();
      }
    });
  }

  const resetSettingsBtn = document.getElementById('resetSettings');
  if (resetSettingsBtn) {
    resetSettingsBtn.addEventListener('click', () => {
      const teamCountEl = document.getElementById('teamCount');
      const periodCountEl = document.getElementById('periodCount');
      const shiftDaysEl = document.getElementById('shiftDays');
      const startDateEl = document.getElementById('startDate');
      if (teamCountEl) teamCountEl.value = '2';
      if (periodCountEl) periodCountEl.value = '4';
      if (shiftDaysEl) shiftDaysEl.value = '7';
      if (startDateEl) startDateEl.value = computeDefaultStartDate();
      resizeTeams(2);
      renderTeamsForm();
      setCalendarSelection('gregorian', { persist: false, silent: false });
      savePreferences({ calendar: 'gregorian' });
      showToast(i18n[state.currentLang].settingsReset, 'info');
    });
  }

  const helpButton = document.getElementById('helpButton');
  const helpClose = document.getElementById('helpClose');
  const helpPrev = document.getElementById('helpPrev');
  const helpNext = document.getElementById('helpNext');
  const helpOverlay = document.getElementById('helpOverlay');
  if (helpOverlay) helpOverlay.hidden = true;
  if (helpButton) helpButton.addEventListener('click', openHelp);
  if (helpClose) helpClose.addEventListener('click', closeHelp);
  if (helpOverlay) {
    helpOverlay.addEventListener('click', (event) => {
      if (event.target === helpOverlay) closeHelp();
    });
  }
  if (helpPrev) helpPrev.addEventListener('click', () => setHelpStep((state.helpStep || 0) - 1));
  if (helpNext) {
    helpNext.addEventListener('click', () => {
      const steps = i18n[state.currentLang].helpSteps || [];
      const max = Math.max(0, steps.length - 1);
      if ((state.helpStep || 0) >= max) {
        closeHelp();
      } else {
        setHelpStep((state.helpStep || 0) + 1);
      }
    });
  }

  const resetModal = document.getElementById('resetModal');
  const resetAll = document.getElementById('resetAll');
  const resetCancel = document.getElementById('resetCancel');
  const resetCancelX = document.getElementById('resetCancelX');
  const resetConfirm = document.getElementById('resetConfirm');
  if (resetModal) {
    resetModal.hidden = true;
  }
  const hideResetModal = () => { if (resetModal) resetModal.hidden = true; };
  if (resetAll && resetModal) {
    resetAll.addEventListener('click', () => {
      resetModal.hidden = false;
    });
  }
  [resetCancel, resetCancelX].forEach((btn) => {
    if (btn) btn.addEventListener('click', hideResetModal);
  });
  if (resetConfirm) {
    resetConfirm.addEventListener('click', () => {
      hideResetModal();
      clearAllData();
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeHelp();
      hideResetModal();
      closeTeamRename();
      closeSavedPreview();
      closeSavedRename();
    }
  });

  loadSavedSchedulesIntoState();
  window.handleSchedulePersist = (reason) => persistCurrentSchedule(reason);

  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
      setTheme(nextTheme);
    });
  }

  // ترجمة
  translateStatic();
  renderSavedSchedules();
  setHelpStep(state.helpStep || 0);
  if (typeof window !== 'undefined') {
    window.openTeamRename = openTeamRename;
  }
});
const STORAGE_KEYS = {
  prefs: 'oncall_prefs_v1',
  schedules: 'oncall_schedules_v1'
};

let renameTargetIndex = null;
let quickViewTargetId = null;
let importerModulePromise = null;
let quickViewLastTrigger = null;
let savedRenameTargetId = null;
let savedRenameLastTrigger = null;

function ensureImporterLoaded() {
  if (typeof window !== 'undefined' && typeof window.importMarkdown === 'function') {
    return Promise.resolve();
  }
  if (importerModulePromise) return importerModulePromise;
  importerModulePromise = new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Document unavailable'));
      return;
    }
    const script = document.createElement('script');
    script.src = './js/importer.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load importer'));
    const parent = document.head || document.body || document.documentElement;
    parent.appendChild(script);
  }).catch((error) => {
    importerModulePromise = null;
    throw error;
  });
  return importerModulePromise;
}

function withImporter(action) {
  return ensureImporterLoaded()
    .then(() => {
      if (typeof action === 'function') {
        return action();
      }
      return undefined;
    })
    .catch(() => {
      const t = i18n[state.currentLang] || {};
      showToast(t.importerLoadError || 'Failed to load importer module', 'error');
    });
}

function normalizeHex(hex) {
  if (!hex) return null;
  const match = String(hex).trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return null;
  let value = match[1];
  if (value.length === 3) {
    value = value.split('').map((ch) => ch + ch).join('');
  }
  return `#${value.toLowerCase()}`;
}

function hexToRgb(hex) {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  const int = parseInt(normalized.slice(1), 16);
  return {
    r: (int >> 16) & 255,
    g: (int >> 8) & 255,
    b: int & 255
  };
}

function hexToRgba(hex, alpha) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const a = Math.min(1, Math.max(0, Number(alpha)));
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${a})`;
}

function rgbToHsl({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h, s, l };
}

function hslToRgb(h, s, l) {
  let r;
  let g;
  let b;

  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255)
  };
}

function hslToHex(h, s, l) {
  const { r, g, b } = hslToRgb(h, s, l);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function adjustHexLightness(hex, delta) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const { h, s, l } = rgbToHsl(rgb);
  const nextL = Math.min(1, Math.max(0, l + delta));
  return hslToHex(h, s, nextL);
}

function applyAccentColor(hex) {
  const normalized = normalizeHex(hex);
  if (!normalized) return;
  const darker = adjustHexLightness(normalized, -0.12) || normalized;
  const root = document.documentElement;
  if (root && root.style && typeof root.style.setProperty === 'function') {
    root.style.setProperty('--zen-accent-base', normalized);
    root.style.setProperty('--zen-accent-strong', darker);
    const softBg = hexToRgba(normalized, 0.12) || 'rgba(13, 185, 197, 0.12)';
    const softBorder = hexToRgba(normalized, 0.45) || 'rgba(13, 185, 197, 0.45)';
    const gradientStart = hexToRgba(normalized, 0.22) || 'rgba(13, 185, 197, 0.22)';
    const gradientEnd = hexToRgba(normalized, 0.12) || 'rgba(13, 185, 197, 0.12)';
    const indicator = hexToRgba(normalized, 0.65) || 'rgba(13, 185, 197, 0.65)';
    const tableRow = hexToRgba(normalized, 0.08) || 'rgba(13, 185, 197, 0.08)';
    root.style.setProperty('--zen-accent-soft-bg', softBg);
    root.style.setProperty('--zen-accent-soft-border', softBorder);
    root.style.setProperty('--zen-accent-soft-gradient-start', gradientStart);
    root.style.setProperty('--zen-accent-soft-gradient-end', gradientEnd);
    root.style.setProperty('--zen-accent-indicator', indicator);
    root.style.setProperty('--zen-accent-table-row', tableRow);
  }
  const accentInput = document.getElementById('accentColor');
  if (accentInput && accentInput.value.toLowerCase() !== normalized.toLowerCase()) {
    accentInput.value = normalized;
  }
}

function updateThemePreviewButtons(activeTheme = state.theme) {
  const themeValue = activeTheme || 'dark';
  const buttons = document.querySelectorAll('[data-theme-preview]');
  buttons.forEach((btn) => {
    const isActive = btn.getAttribute('data-theme-preview') === themeValue;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
}

function setTheme(theme, options = {}) {
  const desired = theme === 'light' ? 'light' : 'dark';
  const persist = options.persist !== false;
  const translate = options.translate !== false;
  if (state.theme !== desired) {
    store.set({ theme: desired });
  }
  document.documentElement.setAttribute('data-theme', desired);
  updateThemePreviewButtons(desired);
  if (translate && typeof translateStatic === 'function') translateStatic();
  if (persist) savePreferences({ theme: desired });
}

if (typeof store !== 'undefined') {
  store.subscribe('accentColor', applyAccentColor);
  store.subscribe('theme', updateThemePreviewButtons);
}
function computeDefaultStartDate() {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const sunday = new Date(today);
  sunday.setHours(0, 0, 0, 0);
  sunday.setDate(today.getDate() - dayOfWeek);
  return formatDateInput(sunday);
}

function syncStartDateDisplay() {
  const startEl = document.getElementById('startDate');
  if (!startEl) return;
  const hintEl = document.getElementById('startDateDisplay');
  const calendar = state.calendar || 'gregorian';
  const langValue = calendar === 'umalqura'
    ? 'ar-SA-u-ca-islamic-umalqura'
    : (state.currentLang === 'ar' ? 'ar' : 'en');
  startEl.setAttribute('lang', langValue);
  if (startEl.classList && typeof startEl.classList.toggle === 'function') {
    startEl.classList.toggle('is-hijri', calendar === 'umalqura');
  }
  if (!hintEl) return;
  const iso = (startEl.value || '').trim();
  if (!iso) {
    hintEl.innerHTML = '';
    return;
  }
  const baseDate = new Date(iso + 'T00:00:00');
  if (Number.isNaN(baseDate.getTime())) {
    hintEl.innerHTML = '';
    return;
  }
  const hijri = formatDateHijri(baseDate);
  const gregorian = formatDate(baseDate);
  const t = i18n[state.currentLang] || {};
  const primaryLabel = calendar === 'umalqura' ? (t.startDateHijriLabel || '') : (t.startDateGregorianLabel || '');
  const primaryValue = calendar === 'umalqura' ? hijri : gregorian;
  const secondaryLabel = calendar === 'umalqura' ? (t.startDateGregorianLabel || '') : (t.startDateHijriLabel || '');
  const secondaryValue = calendar === 'umalqura' ? gregorian : hijri;

  hintEl.innerHTML = '';

  const appendHint = (label, value) => {
    if (!value) return;
    const row = document.createElement('div');
    row.className = 'calendar-hint__item';
    const labelSpan = document.createElement('span');
    labelSpan.className = 'calendar-hint__label';
    labelSpan.textContent = label;
    const valueSpan = document.createElement('span');
    valueSpan.className = 'calendar-hint__value';
    valueSpan.textContent = value;
    row.appendChild(labelSpan);
    row.appendChild(valueSpan);
    hintEl.appendChild(row);
  };

  appendHint(primaryLabel, primaryValue);
  appendHint(secondaryLabel, secondaryValue);
}

function setCalendarSelection(value, options = {}) {
  const calendar = value === 'umalqura' ? 'umalqura' : 'gregorian';
  store.set({ calendar });
  if (typeof document !== 'undefined') {
    const buttons = document.querySelectorAll('[data-calendar-option]');
    buttons.forEach((btn) => {
      const btnValue = btn.getAttribute('data-calendar');
      btn.classList.toggle('is-active', btnValue === calendar);
    });
  }
  if (options.persist) {
    savePreferences({ calendar });
  }
  if (!options.silent) {
    if (state.scheduleData.length) rebuildScheduleTable();
    buildMarkdown();
  }
  renderSavedSchedules();
  syncStartDateDisplay();
}

function openTeamRename(index) {
  const modal = document.getElementById('renameModal');
  const input = document.getElementById('renameInput');
  if (!modal || !input) return;
  renameTargetIndex = index;
  input.value = state.teams[index]?.name || '';
  modal.hidden = false;
  setTimeout(() => input.focus(), 0);
}

function closeTeamRename() {
  const modal = document.getElementById('renameModal');
  if (modal) modal.hidden = true;
  renameTargetIndex = null;
}

function saveTeamRename() {
  if (renameTargetIndex == null) return;
  const input = document.getElementById('renameInput');
  if (!input) return;
  const tIndex = renameTargetIndex;
  const oldName = state.teams[tIndex]?.name || '';
  const newName = (input.value || '').trim() || oldName;
  if (newName !== oldName) {
    state.teams[tIndex].name = newName;
    if (state.scheduleData.length) {
      state.scheduleData.forEach((row) => {
        if (row.assignments[oldName] !== undefined) {
          row.assignments[newName] = row.assignments[oldName];
          delete row.assignments[oldName];
        } else if (!(newName in row.assignments)) {
          row.assignments[newName] = '';
        }
      });
      rebuildScheduleTable();
    }
    renderTeamsForm();
    showToast(i18n[state.currentLang].renameSaved || (state.currentLang === 'ar' ? 'تم حفظ الاسم' : 'Name updated'), 'success');
  }
  closeTeamRename();
}

function readFromStorage(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
}

function writeToStorage(key, value) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    /* ignore */
  }
}

function loadPreferences() {
  return readFromStorage(STORAGE_KEYS.prefs, {});
}

function savePreferences(partial) {
  const current = loadPreferences();
  const next = { ...current, ...partial };
  writeToStorage(STORAGE_KEYS.prefs, next);
}

function loadSavedSchedules() {
  return readFromStorage(STORAGE_KEYS.schedules, []);
}

function saveSchedules(list) {
  writeToStorage(STORAGE_KEYS.schedules, list);
}

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function formatSavedLabel(startDate, calendarOverride) {
  const t = i18n[state.currentLang];
  const prefix = t?.savedScheduleLabelPrefix || 'Schedule';
  const dateValue = startDate ? new Date(startDate) : new Date();
  const base = formatDateForCalendar(dateValue, calendarOverride || state.calendar);
  return `${prefix} ${base}`;
}

function renderSavedSchedules() {
  const listEl = document.getElementById('savedSchedulesList');
  if (!listEl) return;
  listEl.innerHTML = '';
  const schedules = state.savedSchedules || [];
  const t = i18n[state.currentLang];
  if (!schedules.length) {
    const empty = document.createElement('div');
    empty.className = 'saved-schedules__empty';
    const title = document.createElement('p');
    title.className = 'saved-schedules__empty-title';
    title.textContent = t.savedSchedulesEmpty;
    empty.appendChild(title);
    if (t.savedSchedulesEmptyHint) {
      const hint = document.createElement('p');
      hint.className = 'saved-schedules__empty-hint';
      hint.textContent = t.savedSchedulesEmptyHint;
      empty.appendChild(hint);
    }
    listEl.appendChild(empty);
    return;
  }
  schedules.forEach((item) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'saved-schedule';
    wrapper.setAttribute('data-id', item.id);

    const info = document.createElement('div');
    info.className = 'saved-schedule__info';
    const title = document.createElement('p');
    title.className = 'saved-schedule__title';
    const computedLabel = formatSavedLabel(
      item.payload?.settings?.startDate || '',
      item.payload?.settings?.calendar || state.calendar
    );
    const displayLabel = (item.customLabel || item.label || '').trim() || computedLabel;
    title.textContent = displayLabel;
    const meta = document.createElement('span');
    meta.className = 'saved-schedule__meta';
    const created = formatDate(new Date(item.createdAt));
    meta.textContent = `${t.savedScheduleCreated}: ${created}`;
    info.appendChild(title);
    info.appendChild(meta);

    const actions = document.createElement('div');
    actions.className = 'saved-schedule__actions';
    const previewBtn = document.createElement('button');
    previewBtn.type = 'button';
    previewBtn.className = 'btn btn-ghost btn-sm';
    previewBtn.textContent = t.savedQuickView;
    previewBtn.setAttribute('data-action', 'preview');
    const renameBtn = document.createElement('button');
    renameBtn.type = 'button';
    renameBtn.className = 'btn btn-ghost btn-sm';
    renameBtn.textContent = t.savedRename;
    renameBtn.setAttribute('data-action', 'rename');
    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'btn btn-outline btn-sm';
    loadBtn.textContent = t.savedLoad;
    loadBtn.setAttribute('data-action', 'load');
    const loadMembersBtn = document.createElement('button');
    loadMembersBtn.type = 'button';
    loadMembersBtn.className = 'btn btn-ghost btn-sm';
    loadMembersBtn.textContent = t.savedLoadMembers;
    loadMembersBtn.setAttribute('data-action', 'load-members');
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-ghost btn-sm';
    deleteBtn.textContent = t.savedDelete;
    deleteBtn.setAttribute('data-action', 'delete');
    actions.appendChild(previewBtn);
    actions.appendChild(renameBtn);
    actions.appendChild(loadBtn);
    actions.appendChild(loadMembersBtn);
    actions.appendChild(deleteBtn);

    wrapper.appendChild(info);
    wrapper.appendChild(actions);
    listEl.appendChild(wrapper);
  });
}

function openSavedRename(id) {
  const modal = document.getElementById('savedRenameModal');
  const input = document.getElementById('savedRenameInput');
  if (!modal || !input) return;
  const entry = state.savedSchedules.find((item) => item.id === id);
  if (!entry) return;
  const t = i18n[state.currentLang];
  const computedLabel = formatSavedLabel(
    entry.payload?.settings?.startDate || '',
    entry.payload?.settings?.calendar || state.calendar
  );
  const currentLabel = (entry.customLabel || entry.label || '').trim() || computedLabel;
  savedRenameTargetId = id;
  input.value = currentLabel;
  modal.hidden = false;
  setTimeout(() => {
    if (typeof input.focus === 'function') input.focus();
  }, 0);
}

function closeSavedRename() {
  const modal = document.getElementById('savedRenameModal');
  if (modal) modal.hidden = true;
  const input = document.getElementById('savedRenameInput');
  if (input) input.value = '';
  if (savedRenameLastTrigger && typeof savedRenameLastTrigger.focus === 'function') {
    savedRenameLastTrigger.focus();
  }
  savedRenameTargetId = null;
  savedRenameLastTrigger = null;
}

function saveSavedScheduleRename() {
  if (!savedRenameTargetId) {
    closeSavedRename();
    return;
  }
  const input = document.getElementById('savedRenameInput');
  if (!input) return;
  const value = (input.value || '').trim();
  const t = i18n[state.currentLang];
  if (!value) {
    showToast(t.savedRenameInvalid || 'Name cannot be empty', 'warning');
    return;
  }
  const entry = state.savedSchedules.find((item) => item.id === savedRenameTargetId);
  if (!entry) {
    closeSavedRename();
    return;
  }
  entry.customLabel = value;
  entry.label = value;
  entry.updatedAt = new Date().toISOString();
  saveSchedules(state.savedSchedules);
  renderSavedSchedules();
  showToast(t.savedRenameSuccess || 'Saved entry renamed', 'success');
  closeSavedRename();
}

function openSavedPreview(id) {
  const modal = document.getElementById('quickViewModal');
  const textarea = document.getElementById('quickViewTextarea');
  const hintEl = document.getElementById('quickViewHint');
  if (!modal || !textarea) return;
  const entry = state.savedSchedules.find((item) => item.id === id);
  const t = i18n[state.currentLang];
  if (!entry) {
    textarea.value = '';
    if (hintEl) hintEl.textContent = t.quickViewEmpty || '';
    modal.setAttribute('data-preview-state', 'empty');
    modal.hidden = false;
    quickViewTargetId = null;
    return;
  }
  quickViewTargetId = id;
  const includeTeams = document.getElementById('includeTeamNames')?.checked ?? false;
  const showBoth = document.getElementById('markdownShowBothCalendars')?.checked ?? false;
  const calendar = entry.payload?.settings?.calendar || state.calendar;
  const teams = entry.payload?.teams || [];
  const scheduleData = (entry.payload?.scheduleData || []).map((row) => ({
    start: row?.start ? new Date(row.start) : row?.start,
    end: row?.end ? new Date(row.end) : row?.end,
    assignments: { ...(row?.assignments || {}) }
  }));
  const markdown = typeof createMarkdownText === 'function'
    ? createMarkdownText(scheduleData, teams, calendar, {
        includeTeams,
        showBoth,
        lang: state.currentLang
      })
    : '';
  textarea.value = markdown || (t.quickViewEmpty || '');
  if (hintEl) hintEl.textContent = t.quickViewHint || '';
  modal.setAttribute('data-preview-state', 'loaded');
  modal.hidden = false;
  const closeBtn = document.getElementById('quickViewClose');
  if (closeBtn && typeof closeBtn.focus === 'function') closeBtn.focus();
}

function closeSavedPreview() {
  const modal = document.getElementById('quickViewModal');
  if (modal) modal.hidden = true;
  if (modal) modal.setAttribute('data-preview-state', 'idle');
  const hintEl = document.getElementById('quickViewHint');
  if (hintEl) hintEl.textContent = '';
  const textarea = document.getElementById('quickViewTextarea');
  if (textarea) textarea.value = '';
  quickViewTargetId = null;
  if (quickViewLastTrigger && typeof quickViewLastTrigger.focus === 'function') {
    quickViewLastTrigger.focus();
  }
  quickViewLastTrigger = null;
}

function persistCurrentSchedule(trigger) {
  if (!state.scheduleData.length) return;
  const periodCount = document.getElementById('periodCount')?.value || '0';
  const shiftDays = document.getElementById('shiftDays')?.value || '0';
  const startDate = document.getElementById('startDate')?.value || '';
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: formatSavedLabel(startDate, state.calendar),
    createdAt: new Date().toISOString(),
    payload: {
      teams: deepClone(state.teams),
      scheduleData: state.scheduleData.map((row) => ({
        start: row.start instanceof Date ? row.start.toISOString() : row.start,
        end: row.end instanceof Date ? row.end.toISOString() : row.end,
        assignments: { ...row.assignments }
      })),
      settings: {
        periodCount,
        shiftDays,
        startDate,
        calendar: state.calendar
      }
    }
  };
  store.set({ savedSchedules: [entry, ...state.savedSchedules].slice(0, 50) });
  saveSchedules(state.savedSchedules);
  renderSavedSchedules();
  if (trigger === 'load' || trigger === 'delete' || trigger === 'reset') return;
  showToast(i18n[state.currentLang].savedSaved || '', 'success');
}

function loadSavedSchedulesIntoState() {
  store.set({ savedSchedules: loadSavedSchedules() });
  renderSavedSchedules();
}

function loadScheduleEntry(id, options = {}) {
  const { membersOnly = false } = options;
  const entry = state.savedSchedules.find((item) => item.id === id);
  if (!entry) return;
  const { teams, scheduleData, settings } = entry.payload;
  store.set({ teams: deepClone(teams || []) });
  const teamCountEl = document.getElementById('teamCount');
  if (teamCountEl) teamCountEl.value = String(state.teams.length || 0);

  if (membersOnly) {
    renderTeamsForm();
    rebuildScheduleTable();
    buildMarkdown();
    if (typeof syncStartDateDisplay === 'function') syncStartDateDisplay();
    showToast(i18n[state.currentLang].savedMembersLoaded, 'success');
    return;
  }

  store.set({
    scheduleData: (scheduleData || []).map((row) => ({
      start: row.start ? new Date(row.start) : new Date(),
      end: row.end ? new Date(row.end) : new Date(),
      assignments: { ...row.assignments }
    }))
  });
  if (settings) {
    const periodEl = document.getElementById('periodCount');
    if (periodEl) periodEl.value = settings.periodCount || '';
    const shiftEl = document.getElementById('shiftDays');
    if (shiftEl) shiftEl.value = settings.shiftDays || '';
    const startEl = document.getElementById('startDate');
    if (startEl) startEl.value = settings.startDate || '';
    if (settings.calendar) {
      setCalendarSelection(settings.calendar, { persist: false });
    }
  }
  renderTeamsForm();
  rebuildScheduleTable();
  buildMarkdown();
  if (typeof syncStartDateDisplay === 'function') syncStartDateDisplay();
  showToast(i18n[state.currentLang].savedLoaded, 'success');
}

function deleteScheduleEntry(id) {
  store.set({ savedSchedules: state.savedSchedules.filter((item) => item.id !== id) });
  saveSchedules(state.savedSchedules);
  renderSavedSchedules();
  showToast(i18n[state.currentLang].savedDeleted, 'info');
}

function clearAllData() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.prefs);
      localStorage.removeItem(STORAGE_KEYS.schedules);
    }
  } catch (err) {
    /* ignore */
  }
  showToast(i18n[state.currentLang].savedReset, 'warning');
  setTimeout(() => {
    window.location.reload();
  }, 500);
}

function setHelpStep(step) {
  const steps = i18n[state.currentLang].helpSteps || [];
  const max = Math.max(0, steps.length - 1);
  const nextStep = Math.min(Math.max(step, 0), max);
  store.set({ helpStep: nextStep });
  const helpPrev = document.getElementById('helpPrev');
  if (helpPrev) helpPrev.disabled = state.helpStep === 0;
  const helpNext = document.getElementById('helpNext');
  if (helpNext) {
    helpNext.textContent = state.helpStep === max ? i18n[state.currentLang].helpClose : i18n[state.currentLang].helpNext;
  }
  const helpBody = document.getElementById('helpBody');
  if (helpBody) helpBody.textContent = steps[state.helpStep] || '';
}

function openHelp() {
  const overlay = document.getElementById('helpOverlay');
  if (!overlay) return;
  setHelpStep(0);
  overlay.hidden = false;
}

function closeHelp() {
  const overlay = document.getElementById('helpOverlay');
  if (!overlay) return;
  overlay.hidden = true;
}
