/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // ---- application backgrounds ----
        // canvas is the warm section tone so that primary cards (paper/surface)
        // always read slightly lighter than the page itself.
        canvas: '#FFF7F0',
        cream: '#FFF4EC',
        paper: '#FFF9F4',
        warm: '#FFF7F0',

        // ---- centralised surface system ----
        // Every card, panel, drawer and nested container should come from here
        // rather than a literal white. See index.css @layer components.
        surface: {
          DEFAULT: '#FFF9F4',
          primary: '#FFF9F4',
          secondary: '#FFF4EC',
          elevated: '#FFFEFC',
          blush: '#FCECEF',
          lavender: '#F2EDF9',
          peach: '#FFF0E5',
          sage: '#EFF5EC',
          warm: '#FFF7F0',
        },

        // ---- borders ----
        line: {
          DEFAULT: 'rgba(115, 91, 86, 0.12)',
          subtle: 'rgba(115, 91, 86, 0.07)',
        },

        // ---- typography ----
        ink: {
          DEFAULT: '#514343',
          soft: '#887A78',
          faint: '#7E706E',
          muted: '#A99A96',
          accent: '#80678E',
        },

        peach: '#FFF0E5',
        dusty: '#d99baf',
        lavender: { 50: '#f4eef8', 100: '#ebe1f2', 200: '#ddd5f0', 500: '#80678E', 600: '#765980', 700: '#665078' },
        rose: { 50: '#fcecef', 100: '#f2c6d2', 500: '#b5566a', 600: '#9f4658', 700: '#833a49' },
        sage: { 50: '#f1f6f2', 100: '#d6e5d5', 500: '#5f8a69', 600: '#4b7255', 700: '#3c5b45' },
      },
      borderColor: {
        DEFAULT: 'rgba(115, 91, 86, 0.12)',
      },
      fontFamily: {
        sans: ['DM Sans Variable', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
        display: ['"Lora Variable"', 'Georgia', 'serif'],
      },
      borderRadius: { xl: '0.875rem', '2xl': '1.125rem' },
      boxShadow: {
        surface: '0 6px 24px rgba(81, 67, 67, 0.05)',
        lift: '0 10px 30px rgba(81, 67, 67, 0.08)',
      },
    },
  },
  plugins: [],
};
