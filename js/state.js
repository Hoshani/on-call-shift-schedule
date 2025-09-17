function detectInitialLanguage() {
  try {
    const nav = (typeof navigator !== 'undefined' && navigator) || (typeof window !== 'undefined' && window.navigator);
    if (nav && typeof nav.language === 'string') {
      const lang = nav.language.toLowerCase();
      if (lang.startsWith('ar')) return 'ar';
      if (lang.startsWith('en')) return 'en';
    }
  } catch (_) {
    /* ignore */
  }
  return 'en';
}

const stateTarget = {
  currentLang: detectInitialLanguage(),
  teams: [],
  scheduleData: [],
  activeTab: 'generate',
  theme: 'dark',
  savedSchedules: [],
  helpStep: 0,
  calendar: 'gregorian',
  accentColor: '#2563eb'
};

const stateListeners = new Map();

function notifyStateChange(key, value, previous) {
  const emit = (channel) => {
    const listeners = stateListeners.get(channel);
    if (!listeners) return;
    listeners.forEach((handler) => {
      try {
        handler(value, previous, key);
      } catch (err) {
        if (typeof console !== 'undefined' && console.error) {
          console.error(err);
        }
      }
    });
  };
  emit(key);
  emit('*');
}

const state = new Proxy(stateTarget, {
  set(target, prop, value) {
    const previous = target[prop];
    if (previous === value) return true;
    target[prop] = value;
    notifyStateChange(prop, value, previous);
    return true;
  }
});

function subscribeToState(key, handler) {
  const channel = key || '*';
  if (typeof handler !== 'function') return () => {};
  if (!stateListeners.has(channel)) {
    stateListeners.set(channel, new Set());
  }
  const bucket = stateListeners.get(channel);
  bucket.add(handler);
  return () => {
    bucket.delete(handler);
    if (bucket.size === 0) {
      stateListeners.delete(channel);
    }
  };
}

function setState(updates, value) {
  if (updates == null) return;
  if (typeof updates === 'string') {
    state[updates] = value;
    return;
  }
  if (typeof updates === 'object') {
    Object.keys(updates).forEach((key) => {
      state[key] = updates[key];
    });
  }
}

function updateState(key, updater) {
  if (typeof updater !== 'function') return;
  setState(key, updater(state[key]));
}

function getState(key) {
  if (typeof key === 'undefined') return state;
  return state[key];
}

const store = {
  get: getState,
  set: setState,
  update: updateState,
  subscribe: subscribeToState
};

if (typeof window !== 'undefined') {
  window.store = store;
  window.state = state;
}

if (typeof globalThis !== 'undefined') {
  globalThis.store = store;
  globalThis.state = state;
}
