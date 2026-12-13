/** Transport intents a jam can receive. Lives apart from engine.ts so pure modules can import it. */
export type JamIntent = 'play' | 'pause' | 'toggle' | 'next' | 'previous' | 'seek';
