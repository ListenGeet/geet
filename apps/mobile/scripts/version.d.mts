export function readVersion(source: string): { version: string };
export function nextVersion(current: string, bump: string): string;
export function compare(a: string, b: string): number;
export function applyBump(source: string, bump: string): { source: string; version: string };
