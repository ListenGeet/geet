/* eslint-disable */
// @ts-nocheck
    <label className={`shell-search ${mobile ? 'shell-search-mobile' : ''}`}>
      <Icon icon={MagnifyingGlass} size={20} />
      <input
        ref={inputRef}
        value={value}
        onChange={(event) => submit(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') submit('');
          if (event.key === 'Enter') {
            if (value.trim()) {
              if (status === 'guest') {
                try {
                  const recent = JSON.parse(
                    localStorage.getItem('geet-searches') ?? '[]',
                  ) as string[];
                  localStorage.setItem(
                    'geet-searches',
                    JSON.stringify(
                      [value.trim(), ...recent.filter((item) => item !== value.trim())].slice(0, 8),
                    ),
                  );
                } catch {
                  /* storage can be unavailable */
                }
              } else {
                void api('/api/search/history', {
                  method: 'POST',
                  body: { query: value.trim() },
                }).catch(() => undefined);
              }
            }
            router.push(value.trim() ? `/search?q=${encodeURIComponent(value.trim())}` : '/search');
          }
        }}
        id="header-search"
        name="q"
        placeholder="Songs, artists"
        aria-label="Search songs and artists"
      />
      {value ? (
        <button type="button" aria-label="Clear search" onClick={() => submit('')}>
          ×
        </button>
      ) : mobile ? null : (
        <kbd>/</kbd>
      )}
    </label>
