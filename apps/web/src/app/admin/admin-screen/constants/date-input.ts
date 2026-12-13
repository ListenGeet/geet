/* eslint-disable */
// @ts-nocheck
const dateInput = (value: string | null) =>
  value ? new Date(value).toISOString().slice(0, 16) : '';
