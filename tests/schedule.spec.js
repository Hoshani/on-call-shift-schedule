const { loadModules } = require('./helpers/loadModules');

suite('schedule', () => {
  test('initTeams creates teams with default names', () => {
    const { context } = loadModules(['state.js', 'i18n.js', 'schedule.js']);
    context.state.currentLang = 'ar';
    context.initTeams(3);
    expect(context.state.teams.length).toBe(3);
    expect(context.state.teams[0].name).toBe('فريق 1');
  });

  test('initTeams respects language for default team names', () => {
    const { context } = loadModules(['state.js', 'i18n.js', 'schedule.js']);
    context.state.currentLang = 'en';
    context.initTeams(2);
    expect(context.state.teams[0].name).toBe('Team 1');
  });

  test('resizeTeams expands and shrinks team list', () => {
    const { context } = loadModules(['state.js', 'i18n.js', 'schedule.js']);
    context.state.currentLang = 'ar';
    context.initTeams(2);
    context.resizeTeams(4);
    expect(context.state.teams.length).toBe(4);
    context.resizeTeams(1);
    expect(context.state.teams.length).toBe(1);
  });

  test('generateSchedule builds periods with round-robin members', () => {
    const { context, document } = loadModules(['state.js', 'i18n.js', 'utils.js', 'schedule.js'], { withDom: true });
    // set inputs
    document.getElementById('periodCount').value = '3';
    document.getElementById('shiftDays').value = '2';
    document.getElementById('startDate').value = '2024-05-01';

    context.state.teams = [
      { name: 'Team A', members: ['Alice', 'Amy'] },
      { name: 'Team B', members: ['Bob'] }
    ];

    context.generateSchedule();
    expect(context.state.scheduleData.length).toBe(3);
    const first = context.state.scheduleData[0];
    expect(first.assignments['Team A']).toBe('Alice');
    expect(first.assignments['Team B']).toBe('Bob');
    const second = context.state.scheduleData[1];
    expect(second.assignments['Team A']).toBe('Amy');
    expect(second.assignments['Team B']).toBe('Bob');
  });
});
