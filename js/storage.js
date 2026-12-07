(() => {
  const STORAGE_KEY = 'monsoon_planisphere_g1190_v1';

  const TOTAL_LEVELS = 5;

  const DEFAULT_DATA = {
    unlockedLevel: 1,
    tutorialCompleted: false,
    levels: {
      1: { completed: false, bestScore: 0, bestStars: 0, bestTime: null },
      2: { completed: false, bestScore: 0, bestStars: 0, bestTime: null },
      3: { completed: false, bestScore: 0, bestStars: 0, bestTime: null },
      4: { completed: false, bestScore: 0, bestStars: 0, bestTime: null },
      5: { completed: false, bestScore: 0, bestStars: 0, bestTime: null },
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
      const levels = {};
      for (let i = 1; i <= TOTAL_LEVELS; i++) {
        levels[i] = { ...base.levels[i], ...(parsed.levels && parsed.levels[i]) };
      }
      let unlocked = Math.max(1, Math.min(TOTAL_LEVELS, Number(parsed.unlockedLevel) || 1));
      if (levels[2].completed && unlocked < 3) {
        unlocked = 3;
      }
      return {
        unlockedLevel: unlocked,
        tutorialCompleted: Boolean(parsed.tutorialCompleted),
        levels,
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
