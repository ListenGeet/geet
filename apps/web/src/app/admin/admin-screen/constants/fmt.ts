/* eslint-disable */
// @ts-nocheck
const fmt = (value: number) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(value);
