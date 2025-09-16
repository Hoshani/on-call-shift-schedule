const { readFileSync } = require('fs');
const path = require('path');
const vm = require('vm');
const { DocumentStub } = require('./domStub');

function createBaseContext({ withDom = false, alertFn } = {}) {
  const document = withDom ? new DocumentStub() : null;
  const window = {
    _events: {},
    addEventListener(event, handler) {
      if (!this._events[event]) this._events[event] = [];
      this._events[event].push(handler);
    },
    dispatchEvent(event) {
      const handlers = this._events[event.type] || [];
      handlers.forEach((fn) => fn(event));
    }
  };

  const noop = alertFn || (() => {});

  const context = {
    console,
    Date,
    Math,
    setTimeout,
    clearTimeout,
    alert: noop,
    showToast: noop,
    navigator: {
      clipboard: {
        writeText: () => Promise.resolve()
      },
      language: 'en-US'
    },
    window
  };

  context.globalThis = context;

  const storage = new Map();
  const localStorage = {
    getItem(key) {
      return storage.has(key) ? storage.get(key) : null;
    },
    setItem(key, value) {
      storage.set(key, String(value));
    },
    removeItem(key) {
      storage.delete(key);
    },
    clear() {
      storage.clear();
    }
  };

  context.localStorage = localStorage;
  context.window.localStorage = localStorage;

  if (document) context.document = document;

  vm.createContext(context);
  return { context, document, window };
}

function loadModules(moduleNames, options = {}) {
  const { context, document, window } = createBaseContext(options);

  if (typeof options.beforeRun === 'function') {
    options.beforeRun({ context, document, window });
  }

  moduleNames.forEach((name) => {
    const code = readFileSync(path.join('js', name), 'utf8');
    vm.runInContext(code, context, { filename: name });
  });

  // expose selected globals for easier access in tests
  try {
    context.state = vm.runInContext('state', context);
  } catch (err) {
    // ignore if state not defined
  }

  try {
    context.i18n = vm.runInContext('i18n', context);
  } catch (err) {
    // ignore
  }

  try {
    context.parseMarkdownToSchedule = vm.runInContext('(() => { try { return parseMarkdownToSchedule; } catch (e) { try { return (typeof window !== "undefined" ? window.parseMarkdownToSchedule : undefined); } catch (e2) { try { return globalThis.parseMarkdownToSchedule; } catch (e3) { return undefined; } } } })()', context);
  } catch (err) {
    context.parseMarkdownToSchedule = context.parseMarkdownToSchedule || (context.window && context.window.parseMarkdownToSchedule);
  }

  try {
    context.importMembersOnly = vm.runInContext('(() => { try { return importMembersOnly; } catch (e) { try { return (typeof window !== "undefined" ? window.importMembersOnly : undefined); } catch (e2) { try { return globalThis.importMembersOnly; } catch (e3) { return undefined; } } } })()', context);
  } catch (err) {
    context.importMembersOnly = context.importMembersOnly || (context.window && context.window.importMembersOnly);
  }

  return { context, document, window };
}

module.exports = { loadModules };
