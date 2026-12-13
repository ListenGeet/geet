/* eslint-disable */
// @ts-nocheck
export function localUsernameHint(name: string): string | null {
  if (name === '') return null;
  const problem = usernameProblem(name);
  return problem ? USERNAME_PROBLEM_TEXT[problem] : null;
}
