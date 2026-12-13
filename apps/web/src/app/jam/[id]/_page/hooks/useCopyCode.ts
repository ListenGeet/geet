/* eslint-disable */
// @ts-nocheck
  const copyCode = () => {
    if (!jam?.code) return;
    void navigator.clipboard.writeText(jam.code);
    window.dispatchEvent(new CustomEvent('geet:toast', { detail: 'Code copied.' }));
  };
