(() => {
  /**
   * Star coordinates are defined in polar space relative to the wheel center:
   * - r: normalized radius (0.18 .. 0.86) of the wheel radius
   * - angle: angle in degrees at step 0 (0 deg = top / 12 o'clock, clockwise positive)
   * Edges connect star indices to draw recognizable constellation geometry.
   */
  const LEVELS = {
    1: {
      id: 1,
      name: 'The Calm Terraces',
      subtitle: 'Guided Introduction — Single Planisphere',
      difficulty: 'Easy',
      description:
        'Gentle monsoon rains fill the upper emerald paddies. Rotate the central star-wheel to align Rohini\'s Monsoon Arc and awaken the celestial sky portal.',
      rainIntensity: 0.38,
      rainCount: 110,
      waterInterval: 10,
      maxWaterStages: 6,
      // Y positions in 1280x720 virtual coordinates (720 = bottom)
      waterHeights: [692, 648, 602, 556, 510, 464, 412],
      waterRiseSpeed: 42,
      portals: [
        {
          id: 'portal-1',
          x: 640,
          y: 166,
          radius: 56,
          wheelIds: ['main-wheel'],
          name: 'Rohini Gate',
        },
      ],
      constellations: [
        {
          id: 'rohini',
          name: "Rohini's Monsoon Arc",
          plaqueX: 390,
          plaqueY: 422,
          steps: 8,
          targetStep: 3, // 135 deg clockwise
          stars: [
            { r: 0.68, angle: 0 },
            { r: 0.42, angle: 48 },
            { r: 0.24, angle: 135 },
            { r: 0.58, angle: 205 },
            { r: 0.74, angle: 285 },
          ],
          edges: [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 4],
            [1, 4],
          ],
        },
      ],
      mechanisms: [
        {
          id: 'main-wheel',
          kind: 'wheel',
          label: 'Upper Planisphere',
          shortLabel: 'Main Wheel',
          constellationId: 'rohini',
          portalId: 'portal-1',
          x: 640,
          y: 434,
          radius: 122,
          ringRole: 'full',
          steps: 8,
          initialStep: 0,
          targetStep: 3,
          lever: {
            x: 854,
            y: 434,
            submergeStage: 6,
            tierLabel: 'Upper Terrace',
          },
          guidedHint: true,
        },
      ],
      drainLevers: [],
    },

    2: {
      id: 2,
      name: 'The Flooded Split Lanes',
      subtitle: 'Dual-Lane Challenge — Submerging Levers',
      difficulty: 'Moderate',
      description:
        'Stormwater surges down twin stone irrigation lanes. Prioritize the lowest sluice levers before the 10-second flood cycles submerge them!',
      rainIntensity: 0.85,
      rainCount: 230,
      waterInterval: 10,
      maxWaterStages: 5,
      // Stage 1 (10s) -> 578 covers drain lever (598)
      // Stage 2 (20s) -> 496 covers west-wheel lever (522)
      // Stage 3 (30s) -> 422 covers east-outer lever (452)
      // Stage 4 (40s) -> 368 high danger warning
      // Stage 5 (50s) -> 312 overflow Game Over
      waterHeights: [692, 578, 496, 422, 368, 312],
      waterRiseSpeed: 68,
      portals: [
        {
          id: 'portal-west',
          x: 360,
          y: 166,
          radius: 54,
          wheelIds: ['west-wheel'],
          name: 'Varuna Gate',
        },
        {
          id: 'portal-east',
          x: 920,
          y: 166,
          radius: 54,
          wheelIds: ['east-outer', 'east-inner'],
          name: 'Saptarishi Gate',
        },
      ],
      constellations: [
        {
          id: 'kumbha',
          name: "Kumbha's Sluice",
          plaqueX: 162,
          plaqueY: 326,
          steps: 8,
          targetStep: 5,
          stars: [
            { r: 0.70, angle: 15 },
            { r: 0.44, angle: 95 },
            { r: 0.66, angle: 165 },
            { r: 0.34, angle: 235 },
            { r: 0.72, angle: 300 },
          ],
          edges: [
            [0, 1],
            [1, 2],
            [1, 3],
            [3, 4],
            [4, 0],
          ],
        },
        {
          id: 'saptarishi',
          name: "Saptarishi's Crown",
          plaqueX: 1114,
          plaqueY: 278,
          steps: 8,
          // Combined blueprint preview renders outer + inner target alignment
          stars: [
            { r: 0.78, angle: 0 },
            { r: 0.76, angle: 125 },
            { r: 0.75, angle: 245 },
            { r: 0.40, angle: 35 },
            { r: 0.32, angle: 165 },
            { r: 0.44, angle: 280 },
          ],
          edges: [
            [0, 3],
            [3, 4],
            [4, 1],
            [4, 5],
            [5, 2],
            [5, 3],
          ],
        },
      ],
      mechanisms: [
        {
          id: 'west-wheel',
          kind: 'wheel',
          label: 'West Lower Planisphere',
          shortLabel: 'West Wheel',
          constellationId: 'kumbha',
          portalId: 'portal-west',
          x: 360,
          y: 466,
          radius: 104,
          ringRole: 'full',
          steps: 8,
          initialStep: 2,
          targetStep: 5,
          lever: {
            x: 186,
            y: 526,
            submergeStage: 2,
            tierLabel: 'Low Tier (20s)',
          },
          guidedHint: false,
        },
        {
          id: 'east-outer',
          kind: 'ring',
          label: 'East Outer Mask Ring',
          shortLabel: 'East Outer',
          constellationId: 'saptarishi',
          portalId: 'portal-east',
          x: 920,
          y: 408,
          radius: 114,
          ringRole: 'outer',
          starIndices: [0, 1, 2],
          steps: 8,
          initialStep: 5,
          targetStep: 2,
          lever: {
            x: 724,
            y: 468,
            submergeStage: 3,
            tierLabel: 'Mid Tier (30s)',
          },
          guidedHint: false,
        },
        {
          id: 'east-inner',
          kind: 'ring',
          label: 'East Inner Star Ring',
          shortLabel: 'East Inner',
          constellationId: 'saptarishi',
          portalId: 'portal-east',
          x: 920,
          y: 408,
          radius: 70,
          ringRole: 'inner',
          starIndices: [3, 4, 5],
          steps: 8,
          initialStep: 4,
          targetStep: 7,
          lever: {
            x: 1110,
            y: 406,
            submergeStage: 5,
            tierLabel: 'Upper Tier',
          },
          guidedHint: false,
        },
      ],
      drainLevers: [
        {
          id: 'west-spillway',
          label: 'Spillway Relief Valve',
          shortLabel: 'Drain Valve',
          x: 120,
          y: 602,
          submergeStage: 1,
          bonusSeconds: 5,
          tierLabel: 'Floor (10s)',
        },
      ],
    },
  };

  window.MonsoonApp = window.MonsoonApp || {};
  window.MonsoonApp.Levels = LEVELS;
})();
