/* eslint-disable */
// @ts-nocheck
  const remember = (value: string) => {
    if (!value.trim()) return;
    const cleaned = value.trim();
    const next = [cleaned, ...recent.filter((item) => item !== cleaned)].slice(0, 8);
    setRecent(next);
    if (status === 'guest') {
      try {
        localStorage.setItem('geet-searches', JSON.stringify(next));
      } catch {
        /* storage can be unavailable */
      }
    } else {
      void api('/api/search/history', { method: 'POST', body: { query: cleaned } }).catch(
        () => undefined,
      );
    }
  };
