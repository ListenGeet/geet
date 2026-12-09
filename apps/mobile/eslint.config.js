const expo = require('eslint-config-expo/flat');

module.exports = [
  ...expo,
  { ignores: ['android/**', 'node_modules/**', '.expo/**'] },
  {
    // These are React Compiler diagnostics. The app does not enable the compiler, and the rules
    // flag the standard `useRef(new Animated.Value())` and PanResponder patterns used here.
    rules: {
      'react-hooks/refs': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/set-state-in-effect': 'off',
    },
  },
];
