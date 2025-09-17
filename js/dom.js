function memberExistsInTeam(teamIndex, name) {
  const n = (name || '').trim();
  if (!n) return false;
  return state.teams[teamIndex].members.some(m => m.trim() === n);
}

let renderTeamsScheduled = false;
let renderTeamsHandle = null;
let pendingTeamsFocusId = null;

function renderTeamsForm(focusId) {
  if (focusId) pendingTeamsFocusId = focusId;
  if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
    const targetFocus = pendingTeamsFocusId;
    pendingTeamsFocusId = null;
    renderTeamsScheduled = false;
    renderTeamsFormImmediate(targetFocus);
    return;
  }
  if (renderTeamsScheduled) return;
  renderTeamsScheduled = true;

  const flush = () => {
    renderTeamsScheduled = false;
    const targetFocus = pendingTeamsFocusId;
    pendingTeamsFocusId = null;
    renderTeamsFormImmediate(targetFocus);
  };

  renderTeamsHandle = window.requestAnimationFrame(() => {
    renderTeamsHandle = null;
    flush();
  });
}

function renderTeamsFormImmediate(focusId) {
  const t = i18n[state.currentLang];
  const container = document.getElementById('teamsContainer');
  container.innerHTML = '';

  state.teams.forEach((team, tIndex) => {
    const card = document.createElement('section');
    card.className = 'team-card';

    const headerRow = document.createElement('div');
    headerRow.className = 'team-card__header';
    const title = document.createElement('h3');
    title.className = 'team-card__title';
    title.textContent = team.name;
    const renameBtn = document.createElement('button');
    renameBtn.type = 'button';
    renameBtn.className = 'btn btn-ghost btn-sm team-rename-btn';
    renameBtn.setAttribute('data-team-index', String(tIndex));
    renameBtn.textContent = t.renameTeam;
    renameBtn.addEventListener('click', () => {
      if (typeof openTeamRename === 'function') openTeamRename(tIndex);
    });
    headerRow.appendChild(title);
    headerRow.appendChild(renameBtn);
    card.appendChild(headerRow);

    const addRow = document.createElement('div');
    addRow.className = 'team-card__row team-card__row--add';
    const addLabel = document.createElement('span');
    addLabel.className = 'team-card__label';
    addLabel.textContent = t.newMember;
    const addInput = document.createElement('input');
    addInput.id = 'memberInp_' + tIndex;
    addInput.placeholder = t.newMember;
    addInput.className = 'input';
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.textContent = t.add;
    addBtn.className = 'btn btn-outline btn-sm';
    addBtn.addEventListener('click', () => {
      const name = (addInput.value || '').trim();
      if (!name) return;
      if (memberExistsInTeam(tIndex, name)) {
        showToast(state.currentLang === 'ar' ? 'هذا العضو موجود بالفعل في نفس الفريق.' : 'Member already exists in this team.', 'warning');
        return;
      }
      state.teams[tIndex].members.push(name);
      addInput.value = '';
      renderTeamsForm(addInput.id);
    });
    addInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addBtn.click();
      }
    });
    addRow.appendChild(addLabel);
    addRow.appendChild(addInput);
    const addActions = document.createElement('div');
    addActions.className = 'team-card__actions';
    addActions.appendChild(addBtn);
    addRow.appendChild(addActions);
    card.appendChild(addRow);

    const membersHeader = document.createElement('div');
    membersHeader.className = 'team-card__section-title';
    membersHeader.textContent = t.members;
    card.appendChild(membersHeader);

    const membersList = document.createElement('div');
    membersList.className = 'team-members';
    team.members.forEach((member, memberIndex) => {
      const row = document.createElement('div');
      row.className = 'team-member-row';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'team-member-name';
      nameSpan.textContent = member;
      const actions = document.createElement('div');
      actions.className = 'team-member-actions';
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.textContent = t.delete;
      deleteBtn.className = 'btn btn-remove btn-sm';
      deleteBtn.addEventListener('click', () => {
        state.teams[tIndex].members.splice(memberIndex, 1);
        renderTeamsForm();
      });
      actions.appendChild(deleteBtn);
      row.appendChild(nameSpan);
      row.appendChild(actions);
      membersList.appendChild(row);
    });
    card.appendChild(membersList);

    container.appendChild(card);
  });

  if (focusId) {
    const el = document.getElementById(focusId);
    if (el) el.focus();
  }
}

function rebuildScheduleTable() {
  const t = i18n[state.currentLang];
  const container = document.getElementById('scheduleContainer');
  container.innerHTML = '';
  if (!state.scheduleData.length) return;

  const table = document.createElement('table');
  table.className = 'table';
  const thead = document.createElement('thead');
  const trHead = document.createElement('tr');

  const thDate = document.createElement('th');
  thDate.textContent = t.periodCol;
  trHead.appendChild(thDate);

  state.teams.forEach(team => {
    const th = document.createElement('th');
    th.textContent = team.name;
    trHead.appendChild(th);
  });

  thead.appendChild(trHead);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  state.scheduleData.forEach((row) => {
    const tr = document.createElement('tr');

    const tdDate = document.createElement('td');
    tdDate.textContent = formatDateForCalendar(row.start, state.calendar) + ' - ' + formatDateForCalendar(row.end, state.calendar);
    tr.appendChild(tdDate);

    state.teams.forEach((team) => {
      const td = document.createElement('td');
      const sel = document.createElement('select');
      sel.className = 'input w-full';

      const emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.textContent = t.selectMember;
      sel.appendChild(emptyOpt);

      team.members.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = m;
        sel.appendChild(opt);
      });

      sel.value = row.assignments[team.name] || '';

      sel.addEventListener('change', (e) => {
        row.assignments[team.name] = e.target.value;
        buildMarkdown();
      });

      td.appendChild(sel);
      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  container.appendChild(table);

  buildMarkdown();
}

function createMarkdownText(scheduleRows = [], teams = [], calendar = 'gregorian', options = {}) {
  const lang = options.lang || state.currentLang || 'en';
  const t = i18n[lang] || i18n[state.currentLang] || i18n.en;
  const includeTeams = Boolean(options.includeTeams);
  const showBothCalendars = Boolean(options.showBoth);

  const formatPeriodDate = (value) => {
    const date = value instanceof Date ? value : new Date(value);
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
    if (calendar === 'umalqura') {
      if (showBothCalendars) return formatDateForCalendar(date, 'umalqura');
      const hijri = formatDateHijri(date);
      return hijri || formatDate(date);
    }
    const gregorian = formatDate(date);
    if (!showBothCalendars) return gregorian;
    const hijri = formatDateHijri(date);
    if (hijri && hijri !== gregorian) {
      return `${gregorian} (${hijri})`;
    }
    return gregorian;
  };

  let md = (t.mdHeader || '') + "\n\n";

  (Array.isArray(scheduleRows) ? scheduleRows : []).forEach((row) => {
    const startText = formatPeriodDate(row?.start);
    const endText = formatPeriodDate(row?.end);
    if (!startText && !endText) return;
    md += `*${startText} - ${endText}*\n`;
    (Array.isArray(teams) ? teams : []).forEach((team) => {
      const teamName = team?.name || '';
      const assignments = row?.assignments || {};
      const val = assignments[teamName] || '';
      md += includeTeams ? `- ${val} (${teamName})\n` : `- ${val}\n`;
    });
    md += "\n";
  });

  md += "\n" + (t.mdFooter || '');
  return md.trim();
}

function buildMarkdown() {
  const includeTeams = document.getElementById('includeTeamNames').checked;
  const showBothToggle = document.getElementById('markdownShowBothCalendars');
  const showBothCalendars = showBothToggle ? showBothToggle.checked : true;
  const markdown = createMarkdownText(
    state.scheduleData,
    state.teams,
    state.calendar,
    {
      includeTeams,
      showBoth: showBothCalendars,
      lang: state.currentLang
    }
  );
  const markdownOut = document.getElementById('markdownOut');
  if (markdownOut) markdownOut.value = markdown;
}

function translateStatic() {
  const t = i18n[state.currentLang];
  document.documentElement.setAttribute('lang', state.currentLang);
  document.documentElement.setAttribute('dir', state.currentLang === 'ar' ? 'rtl' : 'ltr');
  if (typeof document !== 'undefined') {
    document.title = t.mainTitle;
  }

  const topbarEyebrow = document.getElementById('topbar-eyebrow');
  if (topbarEyebrow) topbarEyebrow.textContent = t.topbarEyebrow || '';
  const topbarCaption = document.getElementById('topbar-caption');
  if (topbarCaption) topbarCaption.textContent = t.topbarCaption || '';

  const titleEl = document.getElementById('appTitle');
  if (titleEl) titleEl.textContent = t.mainTitle;
  const mainTitleEl = document.getElementById('main-title');
  if (mainTitleEl) mainTitleEl.textContent = t.mainTitle;

  const includeLbl = document.getElementById('includeTeamNamesLabel');
  if (includeLbl) includeLbl.textContent = t.includeTeamNamesLabel;
  const bothCalendarsLbl = document.getElementById('markdownShowBothCalendarsLabel');
  if (bothCalendarsLbl) bothCalendarsLbl.textContent = t.markdownShowBothCalendars;

  const configTitleEl = document.getElementById('config-title');
  if (configTitleEl) configTitleEl.textContent = t.settings;
  const teamsTitleEl = document.getElementById('teams-title');
  if (teamsTitleEl) teamsTitleEl.textContent = t.teams;
  const generateTitleEl = document.getElementById('generate-title');
  if (generateTitleEl) generateTitleEl.textContent = t.generate;
  const markdownHeadingEl = document.getElementById('markdown-heading');
  if (markdownHeadingEl) markdownHeadingEl.textContent = t.markdownHeading;

  const tabGenerateEl = document.getElementById('tab-generate');
  if (tabGenerateEl) tabGenerateEl.textContent = t.tabGenerate;
  const tabSettingsEl = document.getElementById('tab-settings');
  if (tabSettingsEl) tabSettingsEl.textContent = t.tabSettings;
  const tabImportEl = document.getElementById('tab-import');
  if (tabImportEl) tabImportEl.textContent = t.tabImport;

  const savedTitleEl = document.getElementById('savedSchedulesTitle');
  if (savedTitleEl) savedTitleEl.textContent = t.savedSchedulesTitle;
  const refreshSavedEl = document.getElementById('refreshSaved');
  if (refreshSavedEl) {
    refreshSavedEl.textContent = '↻';
    refreshSavedEl.setAttribute('aria-label', t.refreshSaved);
    refreshSavedEl.setAttribute('title', t.refreshSaved);
  }

  const calendarLabel = document.getElementById('calendar-label');
  if (calendarLabel) calendarLabel.textContent = t.calendarLabel;
  document.querySelectorAll('[data-calendar-option]').forEach((btn) => {
    const value = btn.getAttribute('data-calendar');
    if (value === 'umalqura') {
      btn.textContent = t.calendarHijri;
    } else {
      btn.textContent = t.calendarGregorian;
    }
    btn.classList.toggle('is-active', value === state.calendar);
  });

  document.querySelectorAll('[data-lang-button]').forEach((btn) => {
    const lang = btn.getAttribute('data-lang');
    if (lang === 'ar') {
      if (t.langButtonAr) btn.textContent = t.langButtonAr;
      if (t.langButtonArLabel) {
        btn.setAttribute('aria-label', t.langButtonArLabel);
        btn.setAttribute('title', t.langButtonArLabel);
      }
    } else if (lang === 'en') {
      if (t.langButtonEn) btn.textContent = t.langButtonEn;
      if (t.langButtonEnLabel) {
        btn.setAttribute('aria-label', t.langButtonEnLabel);
        btn.setAttribute('title', t.langButtonEnLabel);
      }
    }
    btn.classList.toggle('is-active', lang === state.currentLang);
  });

  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    const nextLabel = state.theme === 'dark' ? t.themeToggleLight : t.themeToggleDark;
    themeToggle.textContent = state.theme === 'dark' ? '🌙' : '☀';
    themeToggle.setAttribute('aria-label', nextLabel);
    themeToggle.setAttribute('title', nextLabel);
    themeToggle.setAttribute('aria-pressed', state.theme === 'dark' ? 'true' : 'false');
  }

  const helpButton = document.getElementById('helpButton');
  if (helpButton) {
    helpButton.setAttribute('aria-label', t.helpButtonLabel);
    helpButton.setAttribute('title', t.helpButtonLabel);
  }
  const helpTitle = document.getElementById('helpTitle');
  if (helpTitle) helpTitle.textContent = t.helpTitle;
  const helpBody = document.getElementById('helpBody');
  if (helpBody) helpBody.textContent = t.helpSteps?.[state.helpStep ?? 0] || '';
  const helpPrev = document.getElementById('helpPrev');
  if (helpPrev) helpPrev.textContent = t.helpPrev;
  const helpNext = document.getElementById('helpNext');
  if (helpNext) helpNext.textContent = t.helpNext;
  const helpClose = document.getElementById('helpClose');
  if (helpClose) helpClose.setAttribute('aria-label', t.helpClose);
  const resetBtn = document.getElementById('resetAll');
  if (resetBtn) resetBtn.textContent = t.resetButton;
  const resetTitle = document.getElementById('resetTitle');
  if (resetTitle) resetTitle.textContent = t.resetTitle;
  const resetMessage = document.getElementById('resetMessage');
  if (resetMessage) resetMessage.textContent = t.resetMessage;
  const resetCancel = document.getElementById('resetCancel');
  if (resetCancel) resetCancel.textContent = t.resetCancel;
  const resetCancelX = document.getElementById('resetCancelX');
  if (resetCancelX) resetCancelX.setAttribute('aria-label', t.resetCancel);
  const resetConfirm = document.getElementById('resetConfirm');
  if (resetConfirm) resetConfirm.textContent = t.resetConfirm;
  const importMembersBtn = document.getElementById('importMembersBtn');
  if (importMembersBtn) importMembersBtn.textContent = t.importMembersBtn;
  const renameTitle = document.getElementById('renameTitle');
  if (renameTitle) renameTitle.textContent = t.renameTitle;
  const renameLabel = document.getElementById('renameLabel');
  if (renameLabel) renameLabel.textContent = t.renameLabel;
  const renameInput = document.getElementById('renameInput');
  if (renameInput) renameInput.setAttribute('placeholder', t.renameLabel);
  const renameSave = document.getElementById('renameSave');
  if (renameSave) renameSave.textContent = t.renameSave;
  const renameCancel = document.getElementById('renameCancel');
  if (renameCancel) renameCancel.textContent = t.renameCancel;
  const renameCancelX = document.getElementById('renameCancelX');
  if (renameCancelX) renameCancelX.setAttribute('aria-label', t.renameCancel);
  const savedRenameTitle = document.getElementById('savedRenameTitle');
  if (savedRenameTitle) savedRenameTitle.textContent = t.savedRenameTitle;
  const savedRenameLabel = document.getElementById('savedRenameLabel');
  if (savedRenameLabel) savedRenameLabel.textContent = t.savedRenameLabel;
  const savedRenameInput = document.getElementById('savedRenameInput');
  if (savedRenameInput) savedRenameInput.setAttribute('placeholder', t.savedRenameLabel);
  const savedRenameSave = document.getElementById('savedRenameSave');
  if (savedRenameSave) savedRenameSave.textContent = t.savedRenameSave;
  const savedRenameCancel = document.getElementById('savedRenameCancel');
  if (savedRenameCancel) savedRenameCancel.textContent = t.savedRenameCancel;
  const savedRenameCancelX = document.getElementById('savedRenameCancelX');
  if (savedRenameCancelX) savedRenameCancelX.setAttribute('aria-label', t.savedRenameCancel);

  const labelTeamCount = document.querySelector('label[for="teamCount"]');
  if (labelTeamCount) labelTeamCount.textContent = t.teamCount;
  const labelPeriodCount = document.querySelector('label[for="periodCount"]');
  if (labelPeriodCount) labelPeriodCount.textContent = t.periods;
  const labelShiftDays = document.querySelector('label[for="shiftDays"]');
  if (labelShiftDays) labelShiftDays.textContent = t.shiftDays;
  const labelStartDate = document.querySelector('label[for="startDate"]');
  if (labelStartDate) labelStartDate.textContent = t.startDate;
  const labelMarkdownIn = document.querySelector('label[for="markdownIn"]');
  if (labelMarkdownIn) labelMarkdownIn.textContent = t.importPasteLabel;
  const generateBtn = document.getElementById('generateBtn');
  if (generateBtn) generateBtn.textContent = t.generateBtn;
  const copyBtn = document.getElementById('copyBtn');
  if (copyBtn) copyBtn.textContent = t.copyBtn;
  const applyBtn = document.getElementById('applySettings');
  if (applyBtn) applyBtn.textContent = t.applyBtn;
  const resetSettingsBtn = document.getElementById('resetSettings');
  if (resetSettingsBtn) resetSettingsBtn.textContent = t.resetSettingsBtn;
  const resetDataTitle = document.getElementById('resetDataTitle');
  if (resetDataTitle) resetDataTitle.textContent = t.resetDataTitle;
  const resetDataDescription = document.getElementById('resetDataDescription');
  if (resetDataDescription) resetDataDescription.textContent = t.resetDataDescription;
  const importTitleEl = document.getElementById('import-title');
  if (importTitleEl) importTitleEl.textContent = t.importTitle;
  const importBtn = document.getElementById('importBtn');
  if (importBtn) importBtn.textContent = t.importBtn;
  const clearBtn = document.getElementById('clear-import');
  if (clearBtn) clearBtn.textContent = t.importClear;

  const quickViewTitle = document.getElementById('quickViewTitle');
  if (quickViewTitle) quickViewTitle.textContent = t.quickViewTitle;
  const quickViewCloseBtn = document.getElementById('quickViewClose');
  if (quickViewCloseBtn) quickViewCloseBtn.setAttribute('aria-label', t.quickViewClose);
  const quickViewCancelBtn = document.getElementById('quickViewCancel');
  if (quickViewCancelBtn) quickViewCancelBtn.textContent = t.quickViewClose;
  const quickViewLoadBtn = document.getElementById('quickViewLoad');
  if (quickViewLoadBtn) quickViewLoadBtn.textContent = t.savedLoad;
  const quickViewLoadMembersBtn = document.getElementById('quickViewLoadMembers');
  if (quickViewLoadMembersBtn) quickViewLoadMembersBtn.textContent = t.savedLoadMembers;
  const quickViewHint = document.getElementById('quickViewHint');
  const quickViewModal = document.getElementById('quickViewModal');
  if (quickViewHint && quickViewModal) {
    const previewState = quickViewModal.getAttribute('data-preview-state');
    if (previewState === 'loaded') {
      quickViewHint.textContent = t.quickViewHint || '';
    } else if (previewState === 'empty') {
      quickViewHint.textContent = t.quickViewEmpty || '';
    } else {
      quickViewHint.textContent = '';
    }
  }
  const accentColorLabel = document.getElementById('accentColorLabel');
  if (accentColorLabel) accentColorLabel.textContent = t.accentColorLabel;
  const accentColorHint = document.getElementById('accentColorHint');
  if (accentColorHint) accentColorHint.textContent = t.accentColorHint;
  const themePreviewTitle = document.getElementById('themePreviewTitle');
  if (themePreviewTitle) themePreviewTitle.textContent = t.themePreviewTitle;
  const themePreviewDarkLabel = document.getElementById('themePreviewDarkLabel');
  if (themePreviewDarkLabel) themePreviewDarkLabel.textContent = t.themePreviewDark;
  const themePreviewLightLabel = document.getElementById('themePreviewLightLabel');
  if (themePreviewLightLabel) themePreviewLightLabel.textContent = t.themePreviewLight;
  const teamSettingsTitle = document.getElementById('team-settings-title');
  if (teamSettingsTitle) teamSettingsTitle.textContent = t.teamSettingsTitle;
  const siteSettingsTitle = document.getElementById('site-settings-title');
  if (siteSettingsTitle) siteSettingsTitle.textContent = t.siteSettingsTitle;

  const markdownOutEl = document.getElementById('markdownOut');
  if (markdownOutEl) markdownOutEl.setAttribute('placeholder', t.markdownPlaceholder);
  const markdownInEl = document.getElementById('markdownIn');
  if (markdownInEl) markdownInEl.setAttribute('placeholder', t.importPlaceholder);

  const footerEl = document.getElementById('footer-note');
  if (footerEl) footerEl.textContent = t.footerNote;

  if (typeof syncStartDateDisplay === 'function') {
    syncStartDateDisplay();
  }
}
