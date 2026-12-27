/**
 * The shapes of the surah frame, as SVG path data. Same drawing as
 * `SurahFrame.kt` (Android) and `SurahFrame.swift` (iOS); keep the three in step.
 *
 * All lengths are pixels in a frame FRAME_HEIGHT tall. The frame's width is
 * only known in the browser, so nothing here depends on it: the vine is drawn
 * long enough for the widest reader column and clipped by the SVG.
 */
export const FRAME_HEIGHT = 56;
export const HAIR = 0.7;
export const GAP = 2.5;

const MIDDLE = FRAME_HEIGHT / 2;
const BAND_START = GAP * 2;
const BAND_HEIGHT = FRAME_HEIGHT - BAND_START * 2;
/** A quarter of the widest reader column (1052px), plus what the panel's point covers. */
const VINE_END = 280;

export const PANEL_TOP = FRAME_HEIGHT * 0.14;
/** The panel's second, inner line is the same shape, a little smaller. */
export const INNER_PANEL_SCALE = 0.84;
export const INNER_PANEL_INSET = 3;

export const ROSETTE_CENTRE = { x: BAND_START + BAND_HEIGHT / 2, y: MIDDLE };
export const ROSETTE_EYE_RADIUS = BAND_HEIGHT * 0.07;
export const ROSETTE_RING_RADIUS = BAND_HEIGHT * 0.17;

/** One decimal is below what a screen shows, and keeps the page HTML small. */
const point = (x: number, y: number) => `${Number(x.toFixed(1))} ${Number(y.toFixed(1))}`;

/** One and a half turns inwards. */
function curl(centreX: number, centreY: number, radius: number, side: number) {
  const steps = 22;
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const angle = side * (-Math.PI / 2 + t * 3 * Math.PI);
    const r = radius * (1 - 0.8 * t);
    return point(centreX + r * Math.cos(angle), centreY + r * Math.sin(angle));
  });
  return `M${points.join("L")}`;
}

/** A pointed leaf turned by `angle` radians. */
function leaf(centreX: number, centreY: number, length: number, angle: number) {
  const dx = (Math.cos(angle) * length) / 2;
  const dy = (Math.sin(angle) * length) / 2;
  const wide = 0.75;
  const start = point(centreX - dx, centreY - dy);
  const tip = point(centreX + dx, centreY + dy);
  return `M${start}Q${point(centreX - dy * wide, centreY + dx * wide)} ${tip}Q${point(centreX + dy * wide, centreY - dx * wide)} ${start}Z`;
}

/** Two winding stems that cross, with a curl inside each bend and three leaves outside it. */
function vine() {
  const height = BAND_HEIGHT;
  const step = height * 0.62;
  let stems = "";
  let leaves = "";

  for (const firstSide of [1, -1]) {
    let side = firstSide;
    for (let x = BAND_START; x < VINE_END; x += step) {
      const bend = MIDDLE - side * height * 0.52;
      const low = MIDDLE + side * height * 0.3;
      stems += `M${point(x, MIDDLE)}C${point(x + step * 0.3, bend)} ${point(x + step * 0.7, bend)} ${point(x + step, MIDDLE)}`;
      stems += curl(x + step / 2, MIDDLE - side * height * 0.17, height * 0.17, side);
      leaves += leaf(x + step * 0.12, low, height * 0.17, side * 0.9);
      leaves += leaf(x + step * 0.88, low, height * 0.17, Math.PI - side * 0.9);
      leaves += leaf(x + step * 0.5, MIDDLE + side * height * 0.44, height * 0.12, (side * Math.PI) / 2);
      side = -side;
    }
  }
  return { stems, leaves };
}

/** An eight-petalled flower. */
function rosette() {
  const petals = 8;
  const radius = BAND_HEIGHT * 0.4;
  const at = (turn: number, r: number) => {
    const angle = (turn * 2 * Math.PI) / petals;
    return point(ROSETTE_CENTRE.x + r * Math.cos(angle), ROSETTE_CENTRE.y + r * Math.sin(angle));
  };
  let path = `M${at(0, radius * 0.72)}`;
  for (let petal = 0; petal < petals; petal++) {
    path += `Q${at(petal + 0.5, radius * 1.28)} ${at(petal + 1, radius * 0.72)}`;
  }
  return `${path}Z`;
}

/**
 * The panel's left end, which comes to a point through two small lobes. x = 0
 * is the panel's edge; the path is open on the right, where the straight
 * lines at the top and bottom go on from x = PANEL_LOBE.
 */
export const PANEL_LOBE = FRAME_HEIGHT * 0.32;

function panelEnd() {
  const lobe = PANEL_LOBE;
  const bottom = FRAME_HEIGHT - PANEL_TOP;
  return [
    `M${point(lobe, PANEL_TOP)}`,
    `Q${point(lobe * 0.2, PANEL_TOP)} ${point(lobe * 0.2, MIDDLE - lobe * 0.45)}`,
    `Q${point(-lobe * 0.35, MIDDLE - lobe * 0.35)} ${point(-lobe * 0.55, MIDDLE)}`,
    `Q${point(-lobe * 0.35, MIDDLE + lobe * 0.35)} ${point(lobe * 0.2, MIDDLE + lobe * 0.45)}`,
    `Q${point(lobe * 0.2, bottom)} ${point(lobe, bottom)}`,
  ].join("");
}

export const { stems: VINE_STEMS, leaves: VINE_LEAVES } = vine();
export const ROSETTE = rosette();
export const PANEL_END = panelEnd();
