/* eslint-disable */
// @ts-nocheck
export function useMe(): MeState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useMe must be used inside MeProvider');
  return ctx;
}
