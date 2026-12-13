/* eslint-disable */
// @ts-nocheck
function fillStyle(value: number, max: number) {
  const ratio = Math.max(0, Math.min((value / (max || 1)) * 100, 100));
  return { background: `linear-gradient(to right, #fff ${ratio}%, #4a4a4a ${ratio}%)` };
}
