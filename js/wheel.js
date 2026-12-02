/**
 * Builds the roulette wheel as an inline SVG from the color options.
 *
 * Geometry convention (used everywhere in the app):
 * - Angles are measured in degrees, clockwise, starting at 12 o'clock.
 * - Segment i covers [i * segmentAngle, (i + 1) * segmentAngle).
 * - The pointer sits at 12 o'clock and never moves.
 * - Rotating the wheel clockwise by R degrees places the wheel-local angle
 *   (-R mod 360) under the pointer.
 */

const NS = 'http://www.w3.org/2000/svg';
const SEGMENT_RADIUS = 88;
const PEG_RADIUS = 94.5;
export const PEGS_PER_SEGMENT = 4;

export const mod = (value, m) => ((value % m) + m) % m;

function el(name, attrs = {}, parent) {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  if (parent) parent.appendChild(node);
  return node;
}

function point(angleDeg, radius) {
  const rad = (angleDeg * Math.PI) / 180;
  return [radius * Math.sin(rad), -radius * Math.cos(rad)];
}

function segmentPath(startDeg, endDeg, radius) {
  const [x0, y0] = point(startDeg, radius);
  const [x1, y1] = point(endDeg, radius);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M0 0 L${x0.toFixed(3)} ${y0.toFixed(3)} A${radius} ${radius} 0 ${largeArc} 1 ${x1.toFixed(3)} ${y1.toFixed(3)} Z`;
}

/**
 * @param {SVGSVGElement} svg
 * @param {Array} options color options
 */
export function createWheel(svg, options) {
  const count = options.length;
  const segmentAngle = 360 / count;
  const pegAngle = segmentAngle / PEGS_PER_SEGMENT;

  svg.replaceChildren();
  svg.setAttribute('viewBox', '-100 -100 200 200');

  const defs = el('defs', {}, svg);

  // Brushed-metal rim.
  const rim = el('linearGradient', { id: 'wheel-rim', x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
  [
    ['0', '#f5f5f7'],
    ['0.22', '#8e8e93'],
    ['0.48', '#2c2c2e'],
    ['0.7', '#d1d1d6'],
    ['1', '#48484a'],
  ].forEach(([offset, color]) => el('stop', { offset, 'stop-color': color }, rim));

  const peg = el('radialGradient', { id: 'wheel-peg', cx: 0.35, cy: 0.3, r: 0.8 }, defs);
  el('stop', { offset: 0, 'stop-color': '#ffffff' }, peg);
  el('stop', { offset: 0.5, 'stop-color': '#a1a1a6' }, peg);
  el('stop', { offset: 1, 'stop-color': '#3a3a3c' }, peg);

  const vignette = el('radialGradient', { id: 'wheel-vignette', cx: 0, cy: 0, r: SEGMENT_RADIUS, gradientUnits: 'userSpaceOnUse' }, defs);
  el('stop', { offset: 0.55, 'stop-color': '#000', 'stop-opacity': 0 }, vignette);
  el('stop', { offset: 1, 'stop-color': '#000', 'stop-opacity': 0.38 }, vignette);

  options.forEach((option, i) => {
    const grad = el('radialGradient', {
      id: `wheel-seg-${i}`,
      cx: 0,
      cy: 0,
      r: SEGMENT_RADIUS,
      gradientUnits: 'userSpaceOnUse',
    }, defs);
    el('stop', { offset: 0.18, 'stop-color': option.wheel[1] }, grad);
    el('stop', { offset: 1, 'stop-color': option.wheel[0] }, grad);
  });

  // Rim + groove.
  el('circle', { r: 99.5, fill: 'url(#wheel-rim)' }, svg);
  el('circle', { r: 97.6, fill: '#0c0c0e' }, svg);
  el('circle', { r: 91.2, fill: 'none', stroke: 'rgba(255,255,255,0.08)', 'stroke-width': 0.6 }, svg);

  // Segments.
  const segGroup = el('g', { class: 'wheel-segments' }, svg);
  const highlights = [];
  options.forEach((option, i) => {
    const start = i * segmentAngle;
    const end = start + segmentAngle;
    el('path', { d: segmentPath(start, end, SEGMENT_RADIUS), fill: `url(#wheel-seg-${i})` }, segGroup);
    const hl = el('path', { d: segmentPath(start, end, SEGMENT_RADIUS), class: 'wheel-highlight' }, segGroup);
    highlights.push(hl);
  });
  el('circle', { r: SEGMENT_RADIUS, fill: 'url(#wheel-vignette)' }, svg);

  // Separators.
  for (let i = 0; i < count; i++) {
    const [x, y] = point(i * segmentAngle, SEGMENT_RADIUS);
    el('line', { x1: 0, y1: 0, x2: x.toFixed(3), y2: y.toFixed(3), stroke: 'rgba(255,255,255,0.42)', 'stroke-width': 0.7 }, svg);
  }
  el('circle', { r: SEGMENT_RADIUS, fill: 'none', stroke: 'rgba(255,255,255,0.28)', 'stroke-width': 0.8 }, svg);

  // Labels.
  options.forEach((option, i) => {
    const mid = (i + 0.5) * segmentAngle;
    const label = el('text', {
      x: 0,
      y: -60,
      transform: `rotate(${mid})`,
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
      fill: option.ink,
      class: 'wheel-label',
    }, svg);
    label.textContent = option.name.toUpperCase();
    el('circle', { cx: 0, cy: -46, r: 1.4, fill: option.ink, opacity: 0.55, transform: `rotate(${mid})` }, svg);
  });

  // Pegs (one per tick; bigger pegs mark segment boundaries).
  for (let i = 0; i < count * PEGS_PER_SEGMENT; i++) {
    const isBoundary = i % PEGS_PER_SEGMENT === 0;
    const [x, y] = point(i * pegAngle, PEG_RADIUS);
    el('circle', { cx: x.toFixed(3), cy: y.toFixed(3), r: isBoundary ? 2.1 : 1.25, fill: 'url(#wheel-peg)' }, svg);
  }

  return {
    count,
    segmentAngle,
    pegAngle,
    /** Index of the segment under the pointer for a given wheel rotation. */
    indexAt(rotation) {
      const local = mod(-rotation, 360);
      return Math.min(count - 1, Math.floor(local / segmentAngle));
    },
    /** Highlight one segment (or none with null). */
    setHighlight(index) {
      highlights.forEach((node, i) => node.classList.toggle('is-active', i === index));
    },
  };
}
