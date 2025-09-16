const { loadModules } = require('./helpers/loadModules');

suite('utils', () => {
  test('addDays returns new date offset by days', () => {
    const { context } = loadModules(['utils.js']);
    const start = new Date('2024-01-01T00:00:00Z');
    const result = context.addDays(start, 5);
    expect(result instanceof Date).toBeTruthy();
    expect(result.getUTCDate()).toBe(6);
    // original date unchanged
    expect(start.getUTCDate()).toBe(1);
  });

  test('pad2 zero pads single digits', () => {
    const { context } = loadModules(['utils.js']);
    expect(context.pad2(3)).toBe('03');
    expect(context.pad2(12)).toBe('12');
  });

  test('formatDate renders yyyy/mm/dd', () => {
    const { context } = loadModules(['utils.js']);
    const date = new Date(2024, 0, 9);
    expect(context.formatDate(date)).toBe('2024/01/09');
  });

  test('formatDateInput renders yyyy-mm-dd', () => {
    const { context } = loadModules(['utils.js']);
    const date = new Date(2024, 3, 5);
    expect(context.formatDateInput(date)).toBe('2024-04-05');
  });

  test('daysBetweenInclusive counts both endpoints', () => {
    const { context } = loadModules(['utils.js']);
    const start = new Date(2024, 0, 1);
    const end = new Date(2024, 0, 7);
    expect(context.daysBetweenInclusive(start, end)).toBe(7);
  });

  test('parseYMD parses yyyy/mm/dd strings', () => {
    const { context } = loadModules(['utils.js']);
    const date = context.parseYMD('2024/12/31');
    expect(date instanceof Date).toBeTruthy();
    expect(date.getFullYear()).toBe(2024);
    expect(date.getMonth()).toBe(11);
    expect(date.getDate()).toBe(31);
  });
});
