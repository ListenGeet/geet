/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    setQuery(initialQuery);
    setBrowseFilter({ language: initialLanguage, genre: initialGenre });
  }, [initialQuery, initialLanguage, initialGenre]);
