/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#F5F7FA',
          100: '#E8EDF5',
          200: '#D1DAE9',
          300: '#A9BBD4',
          400: '#7E95B5',
          500: '#54719A',
          600: '#0A192F',
          700: '#081424',
          800: '#060E1B',
          900: '#03070F',
          950: '#020509',
        },
        accent: {
          DEFAULT: '#D97706',
          dark: '#A85A04',
        },
        ink: '#0A192F',
        mut: '#4B5568',
        line: '#DFE3EA',
        sunk: '#F3F5F8',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'Inter', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'],
      },
      typography: {
        DEFAULT: {
          css: {
            maxWidth: '65ch',
          },
        },
      },
    },
  },
  plugins: [],
};
