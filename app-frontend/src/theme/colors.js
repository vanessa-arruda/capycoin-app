// Colours from the design canvas. Shared by tailwind.config.js and components
// that need a colour value (icons, SVG strokes).
const colors = {
  teal: { DEFAULT: '#0E7C6B', dark: '#0A5C50', light: '#D3EEE7', soft: '#E2F3EF', focus: '#9ED9CC' },
  ink: { DEFAULT: '#14202B', 2: '#3D4752' },
  muted: '#56606B',
  subtle: '#6B7580',
  border: '#C9D3DB',
  line: '#E3E7EC',
  segment: '#E3E8EC',
  kid: { bg: '#EEF6F3', tabs: '#DCEBE6', nav: '#DDE5E2' },
  parent: { bg: '#F4F6F8', soft: '#F8FAFB' },
  gold: { DEFAULT: '#F5B700', light: '#FFF4CC', text: '#5C4100', dark: '#7A5600' },
  warn: { DEFAULT: '#8A3B00', light: '#FFEBD6', text: '#9A4A00' },
  dot: '#E8590C',
  danger: { DEFAULT: '#B42318', dark: '#8F1D14', border: '#F2C4BF', light: '#F3D6D2' },
  info: { DEFAULT: '#1F4E8C', light: '#DCEAFF' },
  divider: '#EEF1F3',
  chevron: '#8A949E',
};

module.exports = { colors };
