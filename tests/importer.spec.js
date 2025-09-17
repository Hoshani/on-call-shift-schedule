const { loadModules } = require('./helpers/loadModules');

suite('importer.parseMarkdownToSchedule', () => {
  test('imports team names when present', () => {
    const { context } = loadModules(['utils.js', 'importer.js']);
    const md = `Shift schedule update for the following period:\n\n*2024/05/05 - 2024/05/11*\n- Alice (Team Alpha)\n- Bob (Team Beta)\n\n*2024/05/12 - 2024/05/18*\n- Carol (Team Alpha)\n- Dave (Team Beta)\n\nIn case of vacation conflicts or emergencies, please coordinate with teammates and update the schedule.`;
    const parse = context.parseMarkdownToSchedule || (context.window && context.window.parseMarkdownToSchedule);
    expect(typeof parse).toBe('function');
    const parsed = parse(md);
    expect(parsed.teamOrder).toEqual(['Team Alpha', 'Team Beta']);
  });

  test('retains empty slots when teams are omitted', () => {
    const { context } = loadModules(['utils.js', 'importer.js']);
    const md = `Shift schedule update for the following period:\n\n*2024/05/05 - 2024/05/11*\n- Alice\n- \n\n*2024/05/12 - 2024/05/18*\n- \n- Bob\n\nIn case of vacation conflicts or emergencies, please coordinate with teammates and update the schedule.`;
    const parse = context.parseMarkdownToSchedule || (context.window && context.window.parseMarkdownToSchedule);
    expect(typeof parse).toBe('function');
    const parsed = parse(md);
    const summary = parsed.periods.map((period) => ({
      ordered: period.ordered,
      assignments: period.assignments,
      teamCount: Math.max(period.ordered.length, Object.keys(period.assignments).length)
    }));

    expect(summary).toEqual([
      { ordered: ['Alice', ''], assignments: {}, teamCount: 2 },
      { ordered: ['', 'Bob'], assignments: {}, teamCount: 2 }
    ]);
  });

  test('detects umalqura calendar from formatted dates', () => {
    const { context } = loadModules(['utils.js', 'importer.js']);
    const md = `Shift schedule update for the following period:\n\n*1445/10/01 (2024/04/10) - 1445/10/07 (2024/04/16)*\n- Alice (Team Alpha)\n- Bob (Team Beta)\n\nIn case of vacation conflicts or emergencies, please coordinate with teammates and update the schedule.`;
    const parse = context.parseMarkdownToSchedule || (context.window && context.window.parseMarkdownToSchedule);
    expect(typeof parse).toBe('function');
    const parsed = parse(md);
    expect(parsed.calendar).toBe('umalqura');
    expect(parsed.periods.length).toBe(1);
    expect(parsed.periods[0].start instanceof Date).toBeTruthy();
  });

  test('respects explicit calendar metadata when present', () => {
    const { context } = loadModules(['utils.js', 'importer.js']);
    const md = `Shift schedule update for the following period:\n\n[Calendar: umalqura]\n\n*1445/10/01 (2024/04/10) - 1445/10/07 (2024/04/16)*\n- Alice (Team Alpha)\n- Bob (Team Beta)\n\nIn case of vacation conflicts or emergencies, please coordinate with teammates and update the schedule.`;
    const parse = context.parseMarkdownToSchedule || (context.window && context.window.parseMarkdownToSchedule);
    expect(typeof parse).toBe('function');
    const parsed = parse(md);
    expect(parsed.calendar).toBe('umalqura');
  });
});
