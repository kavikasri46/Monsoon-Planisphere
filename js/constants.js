(() => {
  const GAME_STATES = Object.freeze({
    INITIALIZING: 'INITIALIZING',
    MAIN_MENU: 'MAIN_MENU',
    TUTORIAL: 'TUTORIAL',
    LEVEL_SELECT: 'LEVEL_SELECT',
    SETTINGS: 'SETTINGS',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETED: 'LEVEL_COMPLETED',
    GAME_OVER: 'GAME_OVER',
    FINAL_VICTORY: 'FINAL_VICTORY',
  });

  const CONFIG = Object.freeze({
    GAME_ID: 'G1190',
    GAME_TITLE: 'Monsoon Planisphere',
    VIRTUAL_WIDTH: 1280,
    VIRTUAL_HEIGHT: 720,
    TOTAL_LEVELS: 5,
    WATER_CYCLE_SECONDS: 10,
    DEFAULT_WHEEL_STEPS: 8,
  });

  const PALETTE = Object.freeze({
    skyTop: '#060c1d',
    skyMid: '#0f2042',
    skyBottom: '#173c4d',
    emeraldDeep: '#123c28',
    emeraldMid: '#1f6f4a',
    emeraldBright: '#32a86d',
    stoneGrey: '#48545e',
    gold: '#f5c85c',
    goldGlow: '#ffe078',
    cyan: '#57e5f2',
    aqua: '#249eb0',
    violet: '#9d7bf0',
    dangerYellow: '#f7c948',
    dangerOrange: '#f2842f',
    dangerRed: '#e84848',
  });

  window.MonsoonApp = window.MonsoonApp || {};
  window.MonsoonApp.GAME_STATES = GAME_STATES;
  window.MonsoonApp.CONFIG = CONFIG;
  window.MonsoonApp.PALETTE = PALETTE;
})();
