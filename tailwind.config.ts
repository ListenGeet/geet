import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces: neutral near-black, stepping up in lightness
        ink: '#000000',
        plum: '#181818',
        plum2: '#242424',
        line: '#2A2A2A',
        // Text (dim is 8:1 on #121212)
        mist: '#FFFFFF',
        dim: '#B3B3B3',
        // Gold accent (play / primary / active); mint remains the positive-status color.
        accent: '#E8B04A',
        accent2: '#F3CB7B',
        gold: '#E8B04A',
        gold2: '#F3CB7B',
        mint: '#1ED760',
        warn: '#FF8A5C',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans: [
          'var(--font-body)',
          'var(--font-gurmukhi)',
          'var(--font-devanagari)',
          'system-ui',
          'sans-serif',
        ],
      },
      boxShadow: {
        lift: '0 1px 0 0 rgba(255,255,255,.05) inset, 0 8px 24px -8px rgba(0,0,0,.6)',
        glow: '0 8px 24px -12px rgba(232,176,74,.5)',
      },
      keyframes: {
        sheet: {
          from: { opacity: '0', transform: 'translateY(24px) scale(.985)' },
          to: { opacity: '1', transform: 'none' },
        },
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        drop: {
          from: { opacity: '0', transform: 'translateY(-8px)' },
          to: { opacity: '1', transform: 'none' },
        },
      },
      animation: {
        sheet: 'sheet .32s cubic-bezier(.2,.8,.2,1)',
        fade: 'fade .2s ease-out',
        drop: 'drop .2s ease-out',
      },
    },
  },
  plugins: [],
};
export default config;
