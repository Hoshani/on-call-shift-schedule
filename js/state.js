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

const state = {
  currentLang: detectInitialLanguage(),
  teams: [],        // [{ name, members: [] }]
  scheduleData: [], // [{ start, end, assignments: { [teamName]: member } }]
  activeTab: 'generate',
  theme: 'dark',
  savedSchedules: [],
  helpStep: 0,
  calendar: 'gregorian'
};
