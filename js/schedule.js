function initTeams(n) {
  state.teams = [];
  for (let i = 0; i < n; i++) {
    state.teams.push({ name: 'فريق ' + (i + 1), members: [] });
  }
}
function resizeTeams(n) {
  if (n > state.teams.length) {
    for (let i = state.teams.length; i < n; i++) {
      state.teams.push({ name: 'فريق ' + (i + 1), members: [] });
    }
  } else if (n < state.teams.length) {
    state.teams.length = n;
  }
}
function generateSchedule() {
  const t = i18n[state.currentLang];
  const periodCount = parseInt(document.getElementById('periodCount').value, 10);
  const shiftDays = parseInt(document.getElementById('shiftDays').value, 10);
  const startDateStr = document.getElementById('startDate').value;

  if (!Number.isInteger(periodCount) || periodCount < 1) {
    alert(state.currentLang === "ar" ? "عدد الفترات غير صالح" : "Invalid period count"); return;
  }
  if (!Number.isInteger(shiftDays) || shiftDays < 1) {
    alert(state.currentLang === "ar" ? "مدة المناوبة غير صالحة" : "Invalid shift length"); return;
  }
  if (!startDateStr) {
    alert(state.currentLang === "ar" ? "اختر تاريخ البداية" : "Select a start date"); return;
  }
  if (state.teams.some(t => t.members.length === 0)) {
    alert(state.currentLang === "ar" ? "أضف أعضاء لكل فريق" : "Add members to each team first"); return;
  }

  state.scheduleData = [];
  const start = new Date(startDateStr + 'T00:00:00');
  for (let i = 0; i < periodCount; i++) {
    const s = addDays(start, i * shiftDays);
    const e = addDays(s, shiftDays - 1);
    const assignments = {};
    state.teams.forEach((team) => {
      const member = team.members[i % team.members.length] || '';
      assignments[team.name] = member;
    });
    state.scheduleData.push({ start: s, end: e, assignments });
  }
}
