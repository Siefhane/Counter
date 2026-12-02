/**
 * Unbiased random helpers backed by the Web Crypto API.
 * Falls back to Math.random only in environments without crypto support.
 */

const UINT32_RANGE = 0x100000000;

function randomUint32() {
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    const buffer = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buffer);
    return buffer[0];
  }
  return Math.floor(Math.random() * UINT32_RANGE);
}

/**
 * Uniform integer in [0, max). Uses rejection sampling so every
 * outcome has exactly the same probability (no modulo bias).
 * @param {number} max
 */
export function randomInt(max) {
  if (!Number.isInteger(max) || max <= 0) throw new RangeError('max must be a positive integer');
  const limit = UINT32_RANGE - (UINT32_RANGE % max);
  let value;
  do {
    value = randomUint32();
  } while (value >= limit);
  return value % max;
}

/** Uniform float in [0, 1). */
export function randomFloat() {
  return randomUint32() / UINT32_RANGE;
}
