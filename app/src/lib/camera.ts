// Framing for the 3D room's camera. The camera is fixed; a view is the rectangle of its view plane
// that the orthographic frustum shows, sized to hold the whole room. Pure math, no React and no three.js.

export interface Pt2 {
  x: number;
  y: number;
}

/** Centre and size of the visible rectangle, in camera view-space units. */
export interface View {
  cx: number;
  cy: number;
  w: number;
  h: number;
}

/** Margin around the content, as a fraction of its size. */
const PAD = 1.04;

/**
 * Smallest view with the aspect of a `wPx` by `hPx` canvas that holds every point, plus `headPx`
 * of room above the top point for labels that hang above their anchor.
 */
export function fitView(points: Pt2[], wPx: number, hPx: number, headPx: number): View {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const p of points) {
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    y0 = Math.min(y0, p.y);
    y1 = Math.max(y1, p.y);
  }
  const span = (y1 - y0) * PAD;
  const head = (span * headPx) / Math.max(1, hPx - headPx);
  let w = (x1 - x0) * PAD;
  let h = span + head;
  const aspect = wPx / hPx;
  if (w / h > aspect) h = w / aspect;
  else w = h * aspect;
  return { cx: (x0 + x1) / 2, cy: (y0 + y1 + head) / 2, w, h };
}
