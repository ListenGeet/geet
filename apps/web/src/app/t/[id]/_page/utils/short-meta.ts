/* eslint-disable */
// @ts-nocheck
function shortMeta(value: string, max: number) {
  return value.length <= max ? value : `${value.slice(0, max - 1).trimEnd()}…`;
}
