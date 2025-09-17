
function importMarkdown() {
  const t = i18n[state.currentLang];
  const md = (document.getElementById('markdownIn').value || '').trim();
  if (!md) {
    showToast(state.currentLang === 'ar' ? "الرجاء لصق الماركداون أولاً" : 'Please paste Markdown first', 'warning');
    return;
  }

  const parsed = parseMarkdownToSchedule(md);
  if (!parsed || !parsed.periods || parsed.periods.length === 0) {
    showToast(t.parseError, 'error');
    return;
  }

  if (!applyParsedSchedule(parsed, { membersOnly: false })) {
    return;
  }
}

function importMembersOnly() {
  const t = i18n[state.currentLang];
  const md = (document.getElementById('markdownIn').value || '').trim();
  if (!md) {
    showToast(state.currentLang === 'ar' ? "الرجاء لصق الماركداون أولاً" : 'Please paste Markdown first', 'warning');
    return;
  }

  const parsed = parseMarkdownToSchedule(md);
  if (!parsed || !parsed.periods || parsed.periods.length === 0) {
    showToast(t.parseError, 'error');
    return;
  }

  if (applyParsedSchedule(parsed, { membersOnly: true })) {
    showToast(t.importMembersSuccess, 'success');
  } else {
    showToast(t.importMembersError, 'error');
  }
}

function applyParsedSchedule(parsed, options = {}) {
  const { membersOnly = false } = options;
  const { periods, teamOrder, teamMembersMap, calendar } = parsed;

  let desiredTeamCount = 0;
  if (teamOrder.length > 0) {
    desiredTeamCount = teamOrder.length;
  } else {
    desiredTeamCount = Math.max(0, ...periods.map(p => (p.ordered?.length || 0)));
  }
  if (desiredTeamCount > 0 && desiredTeamCount !== state.teams.length) {
    const teamCountEl = document.getElementById('teamCount');
    if (teamCountEl) teamCountEl.value = String(desiredTeamCount);
    resizeTeams(desiredTeamCount);
  }

  if (teamOrder.length > 0) {
    teamOrder.forEach((name, i) => {
      state.teams[i].name = name;
      const uniq = Array.from(teamMembersMap.get(name) || []);
      state.teams[i].members = uniq;
    });
  } else {
    if (state.teams.length === 0) {
      showToast(state.currentLang === 'ar' ? "الرجاء ضبط عدد الفرق قبل الاستيراد" : 'Please set team count before import', 'warning');
      return false;
    }
    const colMembers = Array.from({ length: state.teams.length }, () => new Set());
    periods.forEach(p => {
      for (let i = 0; i < state.teams.length; i++) {
        const teamName = state.teams[i].name;
        const member = (p.ordered?.[i] || '').trim();
        if (member) colMembers[i].add(member);
      }
    });
    state.teams.forEach((t, i) => { t.members = Array.from(colMembers[i]); });
  }

  if (!membersOnly) {
    store.set({
      scheduleData: periods.map(p => ({
        start: new Date(p.start),
        end: new Date(p.end),
        assignments: teamOrder.length > 0
          ? teamOrder.reduce((acc, tn, idx) => {
              const teamName = state.teams[idx].name;
              acc[teamName] = p.assignments[tn] || '';
              return acc;
            }, {})
          : state.teams.reduce((acc, team, idx) => {
              const member = (p.ordered?.[idx] || '').trim();
              acc[team.name] = member;
              return acc;
            }, {})
      }))
    });

    if (periods && periods.length > 0) {
      const firstStart = new Date(periods[0].start);
      const startDateEl = document.getElementById('startDate');
      if (startDateEl) startDateEl.value = formatDateInput(firstStart);

      const periodCountEl = document.getElementById('periodCount');
      if (periodCountEl) periodCountEl.value = String(periods.length);

      const firstLen = daysBetweenInclusive(new Date(periods[0].start), new Date(periods[0].end));
      let allSame = true;
      for (let i = 1; i < periods.length; i++) {
        const len = daysBetweenInclusive(new Date(periods[i].start), new Date(periods[i].end));
        if (len !== firstLen) { allSame = false; break; }
      }
      const shiftDaysEl = document.getElementById('shiftDays');
      if (shiftDaysEl) shiftDaysEl.value = String(firstLen);
      if (!allSame) showToast(i18n[state.currentLang].importShiftInconsistent, 'warning');
      showToast(i18n[state.currentLang].importSetInputs, 'success');
    }

    if (calendar) {
      setCalendarSelection(calendar, { persist: true, silent: true });
    }

    if (typeof syncStartDateDisplay === 'function') syncStartDateDisplay();

    rebuildScheduleTable();
    buildMarkdown();
    renderTeamsForm();

    if (typeof window !== 'undefined' && typeof window.handleSchedulePersist === 'function') {
      window.handleSchedulePersist('import');
    }
  } else {
    renderTeamsForm();
    rebuildScheduleTable();
    buildMarkdown();
    if (typeof syncStartDateDisplay === 'function') syncStartDateDisplay();
  }

  return true;
}

function parseYMD(s) {
  // محلي للمستورد (لتقليل التبعيات). إن أردت استخدم utils.parseYMD وامسح هذا.
  const [y, m, d] = s.split('/').map(n => parseInt(n, 10));
  return new Date(y, m - 1, d);
}

function detectCalendarFromToken(token) {
  if (!token) return null;
  if (token.includes('(')) return 'umalqura';
  const yearMatch = token.match(/(\d{4})/);
  if (!yearMatch) return null;
  const year = parseInt(yearMatch[1], 10);
  if (!Number.isFinite(year)) return null;
  return year >= 1900 ? 'gregorian' : 'umalqura';
}

function parseCalendarToken(token) {
  if (!token) return null;
  const parenthesized = token.match(/\((\d{4}\/\d{2}\/\d{2})\)/);
  if (parenthesized) return parseYMD(parenthesized[1]);
  const direct = token.match(/(\d{4}\/\d{2}\/\d{2})/);
  if (direct) return parseYMD(direct[1]);
  return null;
}

function parseMarkdownToSchedule(md) {
  const lines = md.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const periodHeaderRE = /^\*(.+?)\s*-\s*(.+?)\*$/;
  const assignmentRE = /^-\s*(.*?)(?:\s*\((.+)\))?$/;
  const calendarRE = /^\[calendar:\s*(.+)\]$/i;

  const periods = [];
  let current = null;
  const teamOrderSet = new Set();
  const teamMembersMap = new Map();
  let collectingOrdered = false;
  let calendar = null;
  let calendarExplicit = false;
  const detectedCalendars = new Set();

  for (const line of lines) {
    const mCalendar = line.match(calendarRE);
    if (mCalendar) {
      calendar = mCalendar[1].trim().toLowerCase();
      calendarExplicit = true;
      continue;
    }

    const mPeriod = line.match(periodHeaderRE);
    if (mPeriod) {
      if (current) periods.push(current);
      const startToken = mPeriod[1];
      const endToken = mPeriod[2];
      const detected = detectCalendarFromToken(startToken) || detectCalendarFromToken(endToken);
      if (detected) {
        detectedCalendars.add(detected);
        if (!calendarExplicit && !calendar) calendar = detected;
      }
      const start = parseCalendarToken(startToken);
      const end = parseCalendarToken(endToken);
      current = { start, end, assignments: {}, ordered: [] };
      collectingOrdered = true;
      continue;
    }

    const mAssign = line.match(assignmentRE);
    if (mAssign && current) {
      const member = (mAssign[1] || '').trim();
      const teamName = (mAssign[2] || '').trim();

      if (teamName) {
        current.assignments[teamName] = member;
        teamOrderSet.add(teamName);
        if (!teamMembersMap.has(teamName)) teamMembersMap.set(teamName, new Set());
        if (member) teamMembersMap.get(teamName).add(member);
        collectingOrdered = false;
      } else if (collectingOrdered) {
        current.ordered.push(member);
      }
    }
  }
  if (current) periods.push(current);

  const teamOrder = Array.from(teamOrderSet);
  const resolvedCalendar = calendar || (detectedCalendars.has('umalqura') ? 'umalqura' : 'gregorian');
  return { periods, teamOrder, teamMembersMap, calendar: resolvedCalendar };
}

if (typeof window !== 'undefined') {
  window.importMembersOnly = importMembersOnly;
  window.importMarkdown = importMarkdown;
  window.applyParsedSchedule = applyParsedSchedule;
  window.parseMarkdownToSchedule = parseMarkdownToSchedule;
}

if (typeof globalThis !== 'undefined') {
  globalThis.importMembersOnly = importMembersOnly;
  globalThis.importMarkdown = importMarkdown;
  globalThis.applyParsedSchedule = applyParsedSchedule;
  globalThis.parseMarkdownToSchedule = parseMarkdownToSchedule;
}
