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
            'applySettings',
            'generateBtn',
            'copyBtn',
            'markdownOut',
            'importBtn',
            'teamsContainer',
            'scheduleContainer',
            'includeTeamNamesLabel',
            'config-title',
            'teams-title',
            'generate-title',
            'import-title',
            'markdownIn',
            'lang-btn-ar',
            'lang-btn-en',
            'themeToggle',
            'resetAll',
            'resetModal',
            'resetCancel',
            'resetCancelX',
            'resetConfirm',
            'helpButton',
            'helpOverlay',
            'helpClose',
            'helpPrev',
            'helpNext',
            'helpTitle',
            'helpBody',
            'savedSchedulesTitle',
            'savedSchedulesList',
            'refreshSaved',
            'calendar-label',
            'calendar-gregorian',
            'calendar-umalqura'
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

          const tabGenerate = document.getElementById('tab-generate');
          tabGenerate.className = 'zen-tab is-active';
          tabGenerate.setAttribute('data-tab-target', 'generate');
          const tabSettings = document.getElementById('tab-settings');
          tabSettings.className = 'zen-tab';
          tabSettings.setAttribute('data-tab-target', 'settings');
          const tabImport = document.getElementById('tab-import');
          tabImport.className = 'zen-tab';
          tabImport.setAttribute('data-tab-target', 'import');

          const schedulePanel = new ElementStub('div', document);
          schedulePanel.className = 'zen-tab-panel is-active';
          schedulePanel.setAttribute('data-tab-panel', 'generate');
          const settingsPanel = new ElementStub('div', document);
          settingsPanel.className = 'zen-tab-panel';
          settingsPanel.setAttribute('data-tab-panel', 'settings');
          const importPanel = new ElementStub('div', document);
          importPanel.className = 'zen-tab-panel';
          importPanel.setAttribute('data-tab-panel', 'import');

          document.setQuerySelector('.zen-tab', [tabGenerate, tabSettings, tabImport]);
          document.setQuerySelector('.zen-tab-panel', [schedulePanel, settingsPanel, importPanel]);

          const langAr = document.getElementById('lang-btn-ar');
          langAr.className = 'zen-pill is-active';
          langAr.setAttribute('data-lang', 'ar');
          langAr.setAttribute('data-lang-button', '');
          const langEn = document.getElementById('lang-btn-en');
          langEn.className = 'zen-pill';
          langEn.setAttribute('data-lang', 'en');
          langEn.setAttribute('data-lang-button', '');
          document.setQuerySelector('[data-lang-button]', [langAr, langEn]);

          const calGreg = document.getElementById('calendar-gregorian');
          calGreg.className = 'zen-pill is-active';
          calGreg.setAttribute('data-calendar', 'gregorian');
          calGreg.setAttribute('data-calendar-option', '');
          const calHijri = document.getElementById('calendar-umalqura');
          calHijri.className = 'zen-pill';
          calHijri.setAttribute('data-calendar', 'umalqura');
          calHijri.setAttribute('data-calendar-option', '');
          document.setQuerySelector('[data-calendar-option]', [calGreg, calHijri]);

          const themeToggle = document.getElementById('themeToggle');
          themeToggle.className = 'btn btn-ghost btn-icon';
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

    const langEn = document.getElementById('lang-btn-en');
    expect(langEn.eventListeners.click.length).toBe(1);

    const themeToggle = document.getElementById('themeToggle');
    expect(themeToggle.eventListeners.click.length).toBe(1);

    const applySettings = document.getElementById('applySettings');
    expect(applySettings.eventListeners.click.length).toBe(1);
    const resetSettings = document.getElementById('resetSettings');
    expect(resetSettings.eventListeners.click.length).toBe(1);
    const calendarGreg = document.getElementById('calendar-gregorian');
    expect(calendarGreg.eventListeners.click.length).toBe(1);
    const calendarHijri = document.getElementById('calendar-umalqura');
    expect(calendarHijri.eventListeners.click.length).toBe(1);
    const importMembersBtn = document.getElementById('importMembersBtn');
    expect(importMembersBtn.eventListeners.click.length).toBe(1);
    const renameSave = document.getElementById('renameSave');
    expect(renameSave.eventListeners.click.length).toBe(1);

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    const helpOverlay = document.getElementById('helpOverlay');
    expect(helpOverlay.hidden).toBe(true);
    const resetModal = document.getElementById('resetModal');
    expect(resetModal.hidden).toBe(true);

    const resetAll = document.getElementById('resetAll');
    expect(resetAll.eventListeners.click.length).toBe(1);
    resetAll.eventListeners.click[0]();
    expect(resetModal.hidden).toBe(false);
    const resetCancel = document.getElementById('resetCancel');
    expect(resetCancel.eventListeners.click.length).toBe(1);
    resetCancel.eventListeners.click[0]();
    expect(resetModal.hidden).toBe(true);

    const helpButton = document.getElementById('helpButton');
    expect(helpButton.eventListeners.click.length).toBe(1);
    helpButton.eventListeners.click[0]();
    expect(helpOverlay.hidden).toBe(false);
    const helpClose = document.getElementById('helpClose');
    expect(helpClose.eventListeners.click.length).toBe(1);
    helpClose.eventListeners.click[0]();
    expect(helpOverlay.hidden).toBe(true);
  });
});
