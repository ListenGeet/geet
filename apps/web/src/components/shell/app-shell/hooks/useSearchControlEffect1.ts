/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (pathname === '/search')
      setValue(new URLSearchParams(window.location.search).get('q') ?? '');
    const sync = (event: Event) => setValue((event as CustomEvent<string>).detail ?? '');
    window.addEventListener('geet:search-value', sync);
    return () => window.removeEventListener('geet:search-value', sync);
  }, [pathname]);
