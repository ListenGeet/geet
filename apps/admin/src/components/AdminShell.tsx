'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { SITE_URL } from '@/lib/site';

export type Tab =
  'overview' | 'reports' | 'tracks' | 'uploads' | 'artists' | 'promos' | 'emails' | 'usage';
const NAV: [string, [Tab, string][]][] = [
  [
    'Review',
    [
      ['overview', 'Overview'],
      ['reports', 'Reports'],
    ],
  ],
  [
    'Library',
    [
      ['tracks', 'Tracks'],
      ['uploads', 'Uploads'],
      ['artists', 'Artists'],
    ],
  ],
  [
    'Reach',
    [
      ['promos', 'Promos'],
      ['emails', 'Emails'],
    ],
  ],
  ['Insight', [['usage', 'Usage']]],
];

/** Sidebar, top bar, theme switch and Ctrl/Cmd+K palette around every admin screen. */
export function AdminShell({
  tab,
  onNavigate,
  openReports,
  children,
}: {
  tab: Tab;
  onNavigate: (tab: Tab) => void;
  openReports: number;
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [menu, setMenu] = useState(false);
  const [pal, setPal] = useState(false);
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);

  useEffect(() => {
    const saved = window.localStorage.getItem('admin-theme');
    if (saved === 'light' || saved === 'dark') setTheme(saved);
    else if (window.matchMedia('(prefers-color-scheme: light)').matches) setTheme('light');
  }, []);
  const flip = () =>
    setTheme((t) => {
      const n = t === 'dark' ? 'light' : 'dark';
      window.localStorage.setItem('admin-theme', n);
      return n;
    });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPal((p) => !p);
        setQ('');
        setI(0);
      } else if (e.key === 'Escape') setPal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const items = useMemo(() => {
    const all = [
      ...NAV.flatMap(([, l]) => l).map(([id, label]) => ({
        label: `Go to ${label}`,
        hint: 'Screen',
        run: () => onNavigate(id),
      })),
      { label: 'Toggle dark or light mode', hint: 'Theme', run: flip },
    ];
    return all.filter((x) => x.label.toLowerCase().includes(q.toLowerCase()));
  }, [q, onNavigate]);

  return (
    <div className="ad-app" data-theme={theme}>
      <nav className={menu ? 'ad-side is-open' : 'ad-side'} aria-label="Admin sections">
        <div className="ad-brand">
          <i aria-hidden="true" />
          Geet <span className="ad-mut">Admin</span>
        </div>
        {NAV.map(([group, links]) => (
          <div key={group}>
            <div className="ad-group">{group}</div>
            {links.map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="ad-nav"
                aria-current={tab === id ? 'page' : undefined}
                onClick={() => {
                  setMenu(false);
                  onNavigate(id);
                }}
              >
                {label}
                {id === 'reports' && openReports > 0 ? (
                  <span className="ad-badge" aria-label={`${openReports} open`}>
                    {openReports}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        ))}
        <a className="ad-back" href={SITE_URL}>
          Back to Geet
        </a>
      </nav>
      <div className="ad-main">
        <header className="ad-top">
          <button
            type="button"
            className="ad-btn ad-ham"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            Menu
          </button>
          <button
            type="button"
            className="ad-btn ad-search"
            aria-label="Search (Ctrl or Command K)"
            onClick={() => setPal(true)}
          >
            <span>Search</span>
            <kbd>Ctrl K</kbd>
          </button>
          <span className="ad-grow" />
          <button
            type="button"
            className="ad-btn"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            onClick={flip}
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </header>
        <main className="ad-page">{children}</main>
      </div>
      {pal ? (
        <div
          className="ad-scrim"
          onMouseDown={(e) => e.target === e.currentTarget && setPal(false)}
        >
          <div className="ad-dialog ad-pal" role="dialog" aria-modal="true" aria-label="Search">
            <input
              autoFocus
              aria-label="Search screens and actions"
              placeholder="Search screens and actions"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setI(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') setI(Math.min(i + 1, items.length - 1));
                else if (e.key === 'ArrowUp') setI(Math.max(i - 1, 0));
                else if (e.key === 'Enter' && items[i]) {
                  setPal(false);
                  items[i]!.run();
                }
              }}
            />
            <ul role="listbox">
              {items.map((x, j) => (
                <li key={x.label} role="option" aria-selected={j === i}>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      setPal(false);
                      x.run();
                    }}
                  >
                    <span>{x.label}</span>
                    <span className="ad-mut">{x.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}
