const tokens = require('./src/constants/design-tokens');

const px = (value) => `${value}px`;
const mapValues = (object, fn) =>
  Object.fromEntries(Object.entries(object).map(([key, value]) => [key, fn(value)]));

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  // The design is light-only; "class" stops the web runtime from following the OS scheme.
  darkMode: 'class',
  theme: {
    extend: {
      colors: tokens.colors,
      spacing: mapValues(tokens.spacing, px),
      borderRadius: mapValues(tokens.radius, px),
      fontFamily: mapValues(tokens.fontFamily, (family) => [family]),
      fontSize: mapValues(tokens.fontSize, ([size, lineHeight, letterSpacing]) => [
        px(size),
        { lineHeight: px(lineHeight), letterSpacing: px(letterSpacing) },
      ]),
    },
  },
  plugins: [],
};
