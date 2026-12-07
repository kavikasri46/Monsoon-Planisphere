(() => {
  const STORAGE_KEY = 'monsoon_planisphere_g1190_v1';

  const DEFAULT_DATA = {
    unlockedLevel: 1,
    tutorialCompleted: false,
    levels: {
      1: { completed: false, bestScore: 0, bestStars: 0, bestTime: null },
      2: { completed: false, bestScore: 0, bestStars: 0, bestTime: null },
    },
    settings: {
      muted: false,
      ambienceVolume: 0.65,
      sfxVolume: 0.8,
      highFx: true,
    },
  };

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      const base = cloneDefaults();
      return {
        unlockedLevel: Math.max(1, Math.min(2, Number(parsed.unlockedLevel) || 1)),
        tutorialCompleted: Boolean(parsed.tutorialCompleted),
        levels: {
          1: { ...base.levels[1], ...(parsed.levels && parsed.levels[1]) },
          2: { ...base.levels[2], ...(parsed.levels && parsed.levels[2]) },
        },
        settings: { ...base.settings, ...(parsed.settings || {}) },
      };
    } catch {
      return cloneDefaults();
    }
  }

  function save(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota/private-mode storage errors gracefully
    }
  }

  function reset() {
    const fresh = cloneDefaults();
    save(fresh);
    return fresh;
  }

  window.MonsoonApp = window.MonsoonApp || {};
  window.MonsoonApp.Storage = { load, save, reset, cloneDefaults };
})();
