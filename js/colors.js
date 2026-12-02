/**
 * Color options for the roulette.
 *
 * This is the single source of truth for every finish shown on the site:
 * the wheel segments, the manual picker, the result card and the phone
 * mockup are all generated from this list. Add, remove or edit entries here
 * and the rest of the UI adapts automatically (the wheel supports 2+ options).
 *
 * Note: these names and colors are illustrative design concepts. They are
 * NOT verified official Apple finishes for any specific iPhone model.
 *
 * Field reference
 * - id           unique, URL-safe key
 * - name         display name
 * - tagline      short two-to-three word mood line
 * - description  one or two sentences shown in the result card
 * - swatch       flat color used for small chips
 * - accent       a lighter tint that reads well on the dark background
 * - ink          label color used on top of the wheel segment
 * - wheel        [light, dark] gradient stops for the wheel segment
 * - finish       back-glass colors of the phone mockup
 * - frame        metal frame / button colors of the phone mockup
 */
export const COLOR_OPTIONS = [
  {
    id: 'black',
    name: 'Black',
    tagline: 'Timeless & discreet',
    description:
      'A deep, understated graphite-black. Quiet in any setting and easy to pair with every case, strap and desk setup.',
    swatch: '#232427',
    accent: '#a9afb9',
    ink: '#f5f5f7',
    wheel: ['#45474d', '#121316'],
    finish: { light: '#4b4d52', base: '#26272b', dark: '#111214' },
    frame: { light: '#76787e', base: '#3d3e42', dark: '#1b1c1f' },
  },
  {
    id: 'silver',
    name: 'Silver',
    tagline: 'Classic brilliance',
    description:
      'Bright, crisp and precise. A clean pale-metal look that catches the light and keeps the design feeling minimal.',
    swatch: '#e2e3e5',
    accent: '#e4e6ea',
    ink: '#1d1d1f',
    wheel: ['#f6f6f7', '#a9acb2'],
    finish: { light: '#f8f8f9', base: '#e0e1e3', dark: '#b9bbbf' },
    frame: { light: '#f5f5f6', base: '#c6c8cc', dark: '#878a90' },
  },
  {
    id: 'glacier',
    name: 'Glacier',
    tagline: 'Cool & serene',
    description:
      'An icy blue softened by frost. Fresh and calm, with a subtle tint that shifts gently as light moves across it.',
    swatch: '#c3d8e4',
    accent: '#b9dcee',
    ink: '#0f2738',
    wheel: ['#e6f2f8', '#7fa6bd'],
    finish: { light: '#eaf4f9', base: '#c2d8e4', dark: '#8fafc2' },
    frame: { light: '#e3eff5', base: '#a9c3d1', dark: '#6a8899' },
  },
  {
    id: 'burgundy',
    name: 'Burgundy',
    tagline: 'Rich & bold',
    description:
      'A wine-dark red with warm depth. Confident and refined, and easily the most expressive of the four.',
    swatch: '#5c1b28',
    accent: '#e58c9e',
    ink: '#fbeff1',
    wheel: ['#9a3a4c', '#3a0d17'],
    finish: { light: '#8c3446', base: '#5c1b28', dark: '#310a13' },
    frame: { light: '#a04f5f', base: '#6a2533', dark: '#34101a' },
  },
];
