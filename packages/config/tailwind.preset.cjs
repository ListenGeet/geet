module.exports = {
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        raised: 'var(--raised)',
        line: 'var(--line)',
        'line-strong': 'var(--line-strong)',
        text: 'var(--text)',
        'text-2': 'var(--text-2)',
        'text-3': 'var(--text-3)',
        accent: 'var(--accent)',
        'accent-press': 'var(--accent-press)',
        'accent-soft': 'var(--accent-soft)',
        'accent-tint': 'var(--accent-tint)',
        'on-accent': 'var(--on-accent)',
        midnight: 'var(--midnight)',
        plum: 'var(--plum)',
        'plum-deep': 'var(--plum-deep)',
        danger: 'var(--danger)',
      },
      fontFamily: {
        display: ['var(--font-display)'],
        body: ['var(--font-body)'],
      },
      borderRadius: {
        pill: 'var(--radius-pill)',
        cover: 'var(--radius-cover)',
        input: 'var(--radius-input)',
        sheet: 'var(--radius-sheet)',
        menu: 'var(--radius-menu)',
      },
      spacing: {
        gutter: 'var(--gutter)',
      },
      boxShadow: {
        popover: 'var(--shadow-popover)',
      },
      transitionDuration: {
        state: '120ms',
        press: '90ms',
        sheet: '240ms',
      },
    },
  },
};
