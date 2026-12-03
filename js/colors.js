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
      'A wine-dark red with warm depth. Confident, refined and expressive.',
    swatch: '#5c1b28',
    accent: '#e58c9e',
    ink: '#fbeff1',
    wheel: ['#9a3a4c', '#3a0d17'],
    finish: { light: '#8c3446', base: '#5c1b28', dark: '#310a13' },
    frame: { light: '#a04f5f', base: '#6a2533', dark: '#34101a' },
  },
];
