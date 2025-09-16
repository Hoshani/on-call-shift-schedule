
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

  const { periods, teamOrder, teamMembersMap, calendar } = parsed;

  if (calendar) {
    state.calendar = calendar;
    if (typeof setCalendarSelection === 'function') {
      setCalendarSelection(calendar, { persist: true, silent: false });
    }
  }

  // 1) عدد الفرق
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

  // 2) أسماء الفرق/الأعضاء + scheduleData
  if (teamOrder.length > 0) {
    teamOrder.forEach((name, i) => {
      state.teams[i].name = name;
      const uniq = Array.from(teamMembersMap.get(name) || []);
      state.teams[i].members = uniq;
    });

    state.scheduleData = periods.map(p => ({
      start: p.start,
      end: p.end,
      assignments: teamOrder.reduce((acc, tn, idx) => {
        const teamName = state.teams[idx].name;
        acc[teamName] = p.assignments[tn] || '';
        return acc;
      }, {})
    }));
  } else {
    if (state.teams.length === 0) {
      showToast(state.currentLang === 'ar' ? "الرجاء ضبط عدد الفرق قبل الاستيراد" : 'Please set team count before import', 'warning');
      return;
    }
    const colMembers = Array.from({ length: state.teams.length }, () => new Set());
    state.scheduleData = periods.map(p => {
      const assignments = {};
      for (let i = 0; i < state.teams.length; i++) {
        const teamName = state.teams[i].name;
        const member = (p.ordered?.[i] || '').trim();
        assignments[teamName] = member;
        if (member) colMembers[i].add(member);
      }
      return { start: p.start, end: p.end, assignments };
    });
    state.teams.forEach((t, i) => { t.members = Array.from(colMembers[i]); });
  }

  // 3) تعبئة الحقول من Markdown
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

  // 4) إعادة الرسم
  renderTeamsForm();
  rebuildScheduleTable();
  buildMarkdown();
  if (typeof window !== 'undefined' && typeof window.handleSchedulePersist === 'function') {
    window.handleSchedulePersist('import');
  }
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
  let calendar = 'gregorian';

  for (const line of lines) {
    const mCalendar = line.match(calendarRE);
    if (mCalendar) {
      calendar = mCalendar[1].trim().toLowerCase();
      continue;
    }

    const mPeriod = line.match(periodHeaderRE);
    if (mPeriod) {
      if (current) periods.push(current);
      const start = parseCalendarToken(mPeriod[1], calendar);
      const end = parseCalendarToken(mPeriod[2], calendar);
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
      continue;
    }
  }
  if (current) periods.push(current);

  const teamOrder = Array.from(teamOrderSet);
  return { periods, teamOrder, teamMembersMap, calendar };
}

function parseYMD(s) {
  // محلي للمستورد (لتقليل التبعيات). إن أردت استخدم utils.parseYMD وامسح هذا.
  const [y, m, d] = s.split('/').map(n => parseInt(n, 10));
  return new Date(y, m - 1, d);
}

function parseCalendarToken(token, calendar) {
  const match = token.match(/\((\d{4}\/\d{2}\/\d{2})\)/);
  const base = match ? match[1] : token.trim();
  return parseYMD(base);
}
