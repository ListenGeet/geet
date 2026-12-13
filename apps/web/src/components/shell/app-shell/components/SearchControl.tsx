/* eslint-disable */
// @ts-nocheck
function SearchControl({
  mobile = false,
  inputRef,
}: {
  mobile?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { api, status } = useMe();
  const params = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search);
  const [value, setValue] = useState(params?.get('q') ?? '');
  const timer = useRef<number | null>(null);
  useEffect(() => {
    if (pathname === '/search')
      setValue(new URLSearchParams(window.location.search).get('q') ?? '');
    const sync = (event: Event) => setValue((event as CustomEvent<string>).detail ?? '');
    window.addEventListener('geet:search-value', sync);
    return () => window.removeEventListener('geet:search-value', sync);
  }, [pathname]);
  const submit = (next: string) => {
    setValue(next);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const q = next.trim();
      router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
    }, 250);
  };
  return (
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
  );
}
