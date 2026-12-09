/** Font files live in assets/fonts (static .ttf instanced from the web app's variable fonts). */
export const fontFiles = {
  'Outfit-700': require('../../assets/fonts/Outfit-700.ttf'),
  'Outfit-800': require('../../assets/fonts/Outfit-800.ttf'),
  'Inter-400': require('../../assets/fonts/Inter-400.ttf'),
  'Inter-500': require('../../assets/fonts/Inter-500.ttf'),
  'Inter-600': require('../../assets/fonts/Inter-600.ttf'),
  'NotoSansGurmukhi-400': require('../../assets/fonts/NotoSansGurmukhi-400.ttf'),
  'NotoSansGurmukhi-600': require('../../assets/fonts/NotoSansGurmukhi-600.ttf'),
  'NotoSansDevanagari-400': require('../../assets/fonts/NotoSansDevanagari-400.ttf'),
  'NotoSansDevanagari-600': require('../../assets/fonts/NotoSansDevanagari-600.ttf'),
} as const;

export * from './typography.logic';
