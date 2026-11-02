import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces: warm aubergine-black, stepping up in lightness
        ink: '#0C0910', plum: '#15101C', plum2: '#1F1829', line: '#2C2437',
        // Text
        mist: '#F2EDE6', dim: '#9D93A8',
        // Brass accent (active / playing / primary) and signal colors
        gold: '#E8B04A', gold2: '#F3CB7B', mint: '#6FE3B9', warn: '#FF8A5C',
      },
      fontFamily: { display: ['var(--font-display)', 'Georgia', 'serif'], sans: ['var(--font-body)', 'system-ui', 'sans-serif'] },
      boxShadow: {
        lift: '0 1px 0 0 rgba(255,255,255,.05) inset, 0 18px 40px -18px rgba(0,0,0,.75)',
        glow: '0 8px 24px -10px rgba(232,176,74,.55)',
      },
      keyframes: {
        sheet: { from: { opacity: '0', transform: 'translateY(24px) scale(.985)' }, to: { opacity: '1', transform: 'none' } },
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        drop: { from: { opacity: '0', transform: 'translateY(-8px)' }, to: { opacity: '1', transform: 'none' } },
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
