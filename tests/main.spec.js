const { loadModules } = require('./helpers/loadModules');
const { ElementStub } = require('./helpers/domStub');

suite('main bootstrap', () => {
  test('DOMContentLoaded handler initializes teams and bindings', () => {
    const { context, document, window } = loadModules(
      ['state.js', 'i18n.js', 'utils.js', 'schedule.js', 'dom.js', 'importer.js', 'main.js'],
      {
        withDom: true,
        beforeRun: ({ document }) => {
          const ids = [
            'teamCount',
            'periodCount',
            'shiftDays',
            'startDate',
            'applyTeamCount',
            'generateBtn',
            'copyBtn',
            'markdownOut',
            'langSelect',
            'importBtn',
            'teamsContainer',
            'scheduleContainer',
            'includeTeamNames',
            'includeTeamNamesLabel',
            'config-title',
            'teams-title',
            'generate-title',
            'import-title',
            'markdownIn'
          ];
          ids.forEach((id) => document.registerElement(id, new ElementStub('div', document)));
          // inputs need default types/values
          document.getElementById('teamCount').value = '2';
          document.getElementById('periodCount').value = '4';
          document.getElementById('shiftDays').value = '7';
          document.getElementById('startDate').value = '';
          const langLabelSelectors = [
            'label[for="teamCount"]',
            'label[for="periodCount"]',
            'label[for="shiftDays"]',
            'label[for="startDate"]',
            'label[for="markdownIn"]'
          ];
          langLabelSelectors.forEach((selector) => {
            document.setQuerySelector(selector, new ElementStub('label', document));
          });
        }
      }
    );

    const handlers = window._events.DOMContentLoaded;
    expect(Array.isArray(handlers)).toBeTruthy();
    assert(handlers.length === 1, 'Expected single DOMContentLoaded handler');

    // simulate DOMContentLoaded
    handlers[0]({ type: 'DOMContentLoaded' });

    expect(context.state.teams.length).toBe(2);
    const startValue = document.getElementById('startDate').value;
    expect(typeof startValue).toBe('string');
    expect(startValue.length).toBe(10);

    // ensure generate button wired
    const generateBtn = document.getElementById('generateBtn');
    expect(generateBtn.eventListeners.click.length).toBe(1);
  });
});
