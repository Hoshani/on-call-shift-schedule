const { loadModules } = require('./helpers/loadModules');
const { DocumentStub, ElementStub } = require('./helpers/domStub');

suite('dom helpers', () => {
  test('memberExistsInTeam detects duplicate names', () => {
    const { context } = loadModules(['state.js', 'dom.js']);
    context.state.teams = [{ name: 'Team', members: ['Alice', 'Bob'] }];
    expect(context.memberExistsInTeam(0, 'Alice')).toBeTruthy();
    expect(context.memberExistsInTeam(0, 'Charlie')).toBeFalsy();
  });

  test('renderTeamsForm builds a card per team', () => {
    const { context, document } = loadModules(
      ['state.js', 'i18n.js', 'utils.js', 'schedule.js', 'dom.js'],
      {
        withDom: true,
        beforeRun: ({ document }) => {
          document.registerElement('teamsContainer', new ElementStub('div', document));
        }
      }
    );

    context.state.currentLang = 'en';
    context.state.teams = [
      { name: 'Team A', members: ['Alice'] },
      { name: 'Team B', members: ['Bob'] }
    ];

    context.renderTeamsForm();
    const container = document.getElementById('teamsContainer');
    expect(container.children.length).toBe(2);
  });

  test('buildMarkdown respects includeTeamNames flag', () => {
    const { context, document } = loadModules(
      ['state.js', 'i18n.js', 'utils.js', 'schedule.js', 'dom.js'],
      {
        withDom: true,
        beforeRun: ({ document }) => {
          document.registerElement('markdownOut', new ElementStub('textarea', document));
          const checkbox = new ElementStub('input', document);
          checkbox.type = 'checkbox';
          document.registerElement('includeTeamNames', checkbox);
          const calendarsToggle = new ElementStub('input', document);
          calendarsToggle.type = 'checkbox';
          calendarsToggle.checked = true;
          document.registerElement('markdownShowBothCalendars', calendarsToggle);
        }
      }
    );

    context.state.currentLang = 'en';
    context.state.teams = [{ name: 'Team A', members: ['Alice'] }];
    const start = new Date(2024, 0, 1);
    const end = new Date(2024, 0, 7);
    context.state.scheduleData = [{ start, end, assignments: { 'Team A': 'Alice' } }];

    const checkbox = document.getElementById('includeTeamNames');
    checkbox.checked = false;
    context.buildMarkdown();
    const withoutNames = document.getElementById('markdownOut').value;
    checkbox.checked = true;
    context.buildMarkdown();
    const withNames = document.getElementById('markdownOut').value;

    expect(withoutNames.includes('(Team A)')).toBeFalsy();
    expect(withNames.includes('(Team A)')).toBeTruthy();
  });

  test('buildMarkdown toggles calendar visibility', () => {
    const { context, document } = loadModules(
      ['state.js', 'i18n.js', 'utils.js', 'schedule.js', 'dom.js'],
      {
        withDom: true,
        beforeRun: ({ document }) => {
          document.registerElement('markdownOut', new ElementStub('textarea', document));
          const includeCheckbox = new ElementStub('input', document);
          includeCheckbox.type = 'checkbox';
          document.registerElement('includeTeamNames', includeCheckbox);
          const calendarsToggle = new ElementStub('input', document);
          calendarsToggle.type = 'checkbox';
          calendarsToggle.checked = true;
          document.registerElement('markdownShowBothCalendars', calendarsToggle);
        }
      }
    );

    context.state.currentLang = 'en';
    context.state.calendar = 'umalqura';
    context.state.teams = [{ name: 'Team A', members: ['Alice'] }];
    const start = new Date(2024, 3, 10);
    const end = new Date(2024, 3, 16);
    context.state.scheduleData = [{ start, end, assignments: { 'Team A': 'Alice' } }];
    context.formatDateHijri = () => '1445/10/01';
    context.formatDateForCalendar = (date, cal) => {
      if (cal === 'umalqura') return '1445/10/01 (2024/04/10)';
      return context.formatDate(date);
    };

    const calendarsToggle = document.getElementById('markdownShowBothCalendars');
    calendarsToggle.checked = false;
    context.buildMarkdown();
    const hijriOnly = document.getElementById('markdownOut').value;
    expect(hijriOnly.includes('(')).toBeFalsy();

    calendarsToggle.checked = true;
    context.buildMarkdown();
    const bothCalendars = document.getElementById('markdownOut').value;
    expect(bothCalendars.includes('(')).toBeTruthy();
  });

  test('translateStatic updates language-sensitive text', () => {
    const { context, document } = loadModules(
      ['state.js', 'i18n.js', 'utils.js', 'schedule.js', 'dom.js'],
      {
        withDom: true,
        beforeRun: ({ document }) => {
          const ids = [
            'appTitle',
            'main-title',
            'topbar-eyebrow',
            'topbar-caption',
            'config-title',
            'teams-title',
            'generate-title',
            'generateBtn',
            'copyBtn',
            'applySettings',
            'includeTeamNamesLabel',
            'import-title',
            'markdown-heading',
            'footer-note',
            'clear-import',
            'tab-generate',
            'tab-settings',
            'tab-import',
            'calendar-label',
            'calendar-gregorian',
            'calendar-umalqura',
            'savedSchedulesTitle',
            'helpTitle',
            'helpBody',
            'resetTitle',
            'resetMessage',
            'renameTitle',
            'renameLabel',
            'markdownShowBothCalendarsLabel'
          ];
          ids.forEach((id) => document.registerElement(id, new ElementStub('div', document)));
          const labelTeam = new ElementStub('label', document);
          const labelPeriod = new ElementStub('label', document);
          const labelShift = new ElementStub('label', document);
          const labelStart = new ElementStub('label', document);
          const labelImport = new ElementStub('label', document);
          document.setQuerySelector('label[for="teamCount"]', labelTeam);
          document.setQuerySelector('label[for="periodCount"]', labelPeriod);
          document.setQuerySelector('label[for="shiftDays"]', labelShift);
          document.setQuerySelector('label[for="startDate"]', labelStart);
          document.setQuerySelector('label[for="markdownIn"]', labelImport);
          const langAr = new ElementStub('button', document);
          langAr.setAttribute('data-lang', 'ar');
          langAr.setAttribute('data-lang-button', '');
          document.registerElement('lang-btn-ar', langAr);
          const langEn = new ElementStub('button', document);
          langEn.setAttribute('data-lang', 'en');
          langEn.setAttribute('data-lang-button', '');
          document.registerElement('lang-btn-en', langEn);
          const themeToggle = new ElementStub('button', document);
          document.registerElement('themeToggle', themeToggle);
          document.setQuerySelector('[data-lang-button]', [langAr, langEn]);

          const calGreg = new ElementStub('button', document);
          calGreg.setAttribute('data-calendar', 'gregorian');
          calGreg.setAttribute('data-calendar-option', '');
          document.registerElement('calendar-gregorian', calGreg);
          const calHijri = new ElementStub('button', document);
          calHijri.setAttribute('data-calendar', 'umalqura');
          calHijri.setAttribute('data-calendar-option', '');
          document.registerElement('calendar-umalqura', calHijri);
          document.setQuerySelector('[data-calendar-option]', [calGreg, calHijri]);

          const importMembersBtn = new ElementStub('button', document);
          document.registerElement('importMembersBtn', importMembersBtn);

          const renameInput = new ElementStub('input', document);
          document.registerElement('renameInput', renameInput);
          const renameSave = new ElementStub('button', document);
          document.registerElement('renameSave', renameSave);
          const renameCancel = new ElementStub('button', document);
          document.registerElement('renameCancel', renameCancel);
          const renameCancelX = new ElementStub('button', document);
          document.registerElement('renameCancelX', renameCancelX);
        }
      }
    );

    context.state.currentLang = 'en';
    context.translateStatic();

    expect(document.documentElement.attributes.lang).toBe('en');
    expect(document.getElementById('appTitle').textContent).toBe('On-Call Shift Schedule Generator');
  });
});
