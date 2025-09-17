function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function teamTemplateFor(lang) {
  const t = i18n[lang] || {};
  const template = t.teamDefault || 'Team {n}';
  return template.includes('{n}') ? template : `${template} {n}`;
}

function makeDefaultTeamName(index, lang = state.currentLang) {
  const template = teamTemplateFor(lang);
  return template.replace('{n}', index + 1);
}

function defaultNameRegexes() {
  return Object.keys(i18n).map((lang) => {
    const template = teamTemplateFor(lang);
    const pattern = escapeRegExp(template).replace('\\{n\\}', '(\\d+)');
    return new RegExp(`^${pattern}$`, 'i');
  });
}

function isDefaultTeamName(name) {
  if (!name) return false;
  return defaultNameRegexes().some((regex) => regex.test(name));
}

function localizeDefaultTeamNames() {
  const template = teamTemplateFor(state.currentLang);
  state.teams.forEach((team, index) => {
    if (isDefaultTeamName(team.name)) {
      team.name = template.replace('{n}', index + 1);
    }
  });
}

function initTeams(n) {
  store.set({ teams: [] });
  for (let i = 0; i < n; i++) {
    state.teams.push({ name: makeDefaultTeamName(i), members: [] });
  }
}
function resizeTeams(n) {
  if (n > state.teams.length) {
    for (let i = state.teams.length; i < n; i++) {
      state.teams.push({ name: makeDefaultTeamName(i), members: [] });
    }
  } else if (n < state.teams.length) {
    store.set({ teams: state.teams.slice(0, n) });
  }
}
function generateSchedule() {
  const t = i18n[state.currentLang];
  const periodCount = parseInt(document.getElementById('periodCount').value, 10);
  const shiftDays = parseInt(document.getElementById('shiftDays').value, 10);
  const startDateStr = document.getElementById('startDate').value;

  if (!Number.isInteger(periodCount) || periodCount < 1) {
    showToast(state.currentLang === 'ar' ? "عدد الفترات غير صالح" : 'Invalid period count', 'error');
    return;
  }
  if (!Number.isInteger(shiftDays) || shiftDays < 1) {
    showToast(state.currentLang === 'ar' ? "مدة المناوبة غير صالحة" : 'Invalid shift length', 'error');
    return;
  }
  if (!startDateStr) {
    showToast(state.currentLang === 'ar' ? "اختر تاريخ البداية" : 'Select a start date', 'error');
    return;
  }
  if (state.teams.some(t => t.members.length === 0)) {
    showToast(state.currentLang === 'ar' ? "أضف أعضاء لكل فريق" : 'Add members to each team first', 'warning');
    return;
  }

  const start = new Date(startDateStr + 'T00:00:00');
  const schedule = [];
  for (let i = 0; i < periodCount; i++) {
    const s = addDays(start, i * shiftDays);
    const e = addDays(s, shiftDays - 1);
    const assignments = {};
    state.teams.forEach((team) => {
      const member = team.members[i % team.members.length] || '';
      assignments[team.name] = member;
    });
    schedule.push({ start: s, end: e, assignments });
  }
  store.set({ scheduleData: schedule });
}
