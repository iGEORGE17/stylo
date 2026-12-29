// Design tokens from the "Stylo — Design System" in Google Stitch.
// Shared by tailwind.config.js (classes) and src/constants/theme.ts (raw values).

const colors = {
  primary: '#181818',
  'on-primary': '#FFFFFF',
  background: '#FAF9F6',
  'on-background': '#181818',
  surface: '#FFFFFF',
  'on-surface': '#181818',
  'surface-muted': '#F1F1EE',
  'on-surface-muted': '#5E5F5D',
  'olive-accent': '#8A9478',
  'olive-tint': '#EBF5D4',
  'on-olive-tint': '#2B331E',
  'secondary-text': '#727272',
  border: '#EAE8E2',
  success: '#687654',
  'on-success': '#FFFFFF',
  error: '#DC2626',
  'on-error': '#FFFFFF',
  'error-tint': '#FFEDEA',
  'on-error-tint': '#93000A',
  'pending-tint': '#FEF3C7',
  'on-pending-tint': '#92400E',
};

const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
  'page-x': 24,
};

const radius = {
  sm: 4,
  DEFAULT: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

// React Native needs one family per weight, so each weight is its own family.
const fontFamily = {
  'manrope-semibold': 'Manrope_600SemiBold',
  'manrope-bold': 'Manrope_700Bold',
  inter: 'Inter_400Regular',
  'inter-medium': 'Inter_500Medium',
  'inter-semibold': 'Inter_600SemiBold',
};

// [fontSize, lineHeight, letterSpacing] in px.
const fontSize = {
  'display-lg': [36, 42, -0.75],
  'display-lg-mobile': [30, 36, -0.5],
  'headline-lg': [24, 30, -0.4],
  'headline-md': [20, 26, -0.25],
  'title-lg': [17, 22, -0.15],
  'title-md': [15, 20, -0.1],
  'body-lg': [16, 24, 0],
  'body-md': [14, 20, 0],
  'body-sm': [13, 18, 0],
  'label-lg': [15, 20, 0],
  'label-md': [13, 18, 0],
  'label-sm': [12, 14, 0.4],
};

module.exports = { colors, spacing, radius, fontFamily, fontSize };
