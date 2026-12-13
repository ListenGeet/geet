/* eslint-disable */
// @ts-nocheck
  const api = useCallback<MeState['api']>(
    (path, options = {}) => callApi(path, { ...options, token: () => getToken() }),
    [getToken],
  );
