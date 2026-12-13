/* eslint-disable */
// @ts-nocheck
  const token = useCallback(
    () => (isSignedIn ? getToken() : Promise.resolve(null)),
    [getToken, isSignedIn],
  );
