'use client';

import { useState, type ReactNode } from 'react';

export type Col<T> = {
  key: string;
  label: string;
  sort?: (row: T) => string | number;
  render: (row: T) => ReactNode;
  hideSmall?: boolean;
};
export type TableFilter<T> = {
  key: string;
  label: string;
  options: [string, string][];
  test: (row: T, value: string) => boolean;
};
export type BulkAction = { label: string; run: (ids: string[]) => void | Promise<void> };

const PAGE = 25;

/** Searchable, filterable, sortable, paged table with a sticky header and bulk actions. */
export function DataTable<T extends { id: string }>({
  rows,
  cols,
  filters = [],
  bulk = [],
  search,
  onOpen,
  openId,
  label,
  empty,
}: {
  rows: T[];
  cols: Col<T>[];
  filters?: TableFilter<T>[];
  bulk?: BulkAction[];
  search: (row: T) => string;
  onOpen?: (id: string) => void;
  openId?: string | null;
  label: string;
  empty: string;
}) {
  const [q, setQ] = useState('');
  const [f, setF] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<Set<string>>(new Set());

  let out = rows.filter(
    (r) =>
      (!q || search(r).toLowerCase().includes(q.toLowerCase())) &&
      filters.every((x) => !f[x.key] || x.test(r, f[x.key]!)),
  );
  const col = sort ? cols.find((c) => c.key === sort.key) : undefined;
  if (sort && col?.sort) {
    const by = col.sort;
    out = [...out].sort((a, b) => {
      const x = by(a);
      const y = by(b);
      return (x > y ? 1 : x < y ? -1 : 0) * sort.dir;
    });
  }
  const pages = Math.max(1, Math.ceil(out.length / PAGE));
  const p = Math.min(page, pages - 1);
  const visible = out.slice(p * PAGE, p * PAGE + PAGE);
  const allOn = visible.length > 0 && visible.every((r) => sel.has(r.id));
  const clear = () => setSel(new Set());

  return (
    <div>
      <div className="ad-tools" role="search">
        <input
          type="search"
          aria-label={`Search ${label}`}
          placeholder={`Search ${label}`}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
        />
        {filters.map((x) => (
          <select
            key={x.key}
            aria-label={x.label}
            value={f[x.key] ?? ''}
            onChange={(e) => {
              setF({ ...f, [x.key]: e.target.value });
              setPage(0);
            }}
          >
            <option value="">{x.label}: all</option>
            {x.options.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        ))}
        <span className="ad-mut" role="status">
          {out.length} {label}
        </span>
      </div>
      {sel.size > 0 ? (
        <div className="ad-bulk" role="region" aria-label="Bulk actions">
          <strong>{sel.size} selected</strong>
          {bulk.map((a) => (
            <button
              key={a.label}
              type="button"
              className="ad-btn ad-sm"
              onClick={async () => {
                await a.run([...sel]);
                clear();
              }}
            >
              {a.label}
            </button>
          ))}
          <button type="button" className="ad-btn ad-sm" onClick={clear}>
            Clear
          </button>
        </div>
      ) : null}
      <div className="ad-tablewrap" tabIndex={0} aria-label={`${label} table`}>
        {out.length ? (
          <table className="ad-table">
            <thead>
              <tr>
                {bulk.length ? (
                  <th className="ad-check">
                    <input
                      type="checkbox"
                      aria-label="Select all on this page"
                      checked={allOn}
                      onChange={() =>
                        setSel((s) => {
                          const n = new Set(s);
                          visible.forEach((r) => (allOn ? n.delete(r.id) : n.add(r.id)));
                          return n;
                        })
                      }
                    />
                  </th>
                ) : null}
                {cols.map((c) => (
                  <th
                    key={c.key}
                    className={c.hideSmall ? 'ad-hm' : undefined}
                    aria-sort={
                      sort?.key === c.key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'
                    }
                  >
                    {c.sort ? (
                      <button
                        type="button"
                        onClick={() =>
                          setSort(
                            sort?.key === c.key
                              ? { key: c.key, dir: sort.dir === 1 ? -1 : 1 }
                              : { key: c.key, dir: 1 },
                          )
                        }
                      >
                        {c.label}
                        {sort?.key === c.key ? (sort.dir > 0 ? ' ↑' : ' ↓') : ''}
                      </button>
                    ) : (
                      <span>{c.label}</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id} className={openId === r.id ? 'is-open' : undefined}>
                  {bulk.length ? (
                    <td className="ad-check">
                      <input
                        type="checkbox"
                        aria-label={`Select ${r.id}`}
                        checked={sel.has(r.id)}
                        onChange={() =>
                          setSel((s) => {
                            const n = new Set(s);
                            if (n.has(r.id)) n.delete(r.id);
                            else n.add(r.id);
                            return n;
                          })
                        }
                      />
                    </td>
                  ) : null}
                  {cols.map((c, i) => (
                    <td key={c.key} className={c.hideSmall ? 'ad-hm' : undefined}>
                      {i === 0 && onOpen ? (
                        <button type="button" className="ad-rowbtn" onClick={() => onOpen(r.id)}>
                          {c.render(r)}
                        </button>
                      ) : (
                        c.render(r)
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="ad-empty">
            {rows.length ? 'No match. Clear the search or filters.' : empty}
          </div>
        )}
      </div>
      <div className="ad-pager">
        <button
          type="button"
          className="ad-btn ad-sm"
          disabled={p === 0}
          onClick={() => setPage(p - 1)}
        >
          Previous
        </button>
        <span>
          Page {p + 1} of {pages}
        </span>
        <button
          type="button"
          className="ad-btn ad-sm"
          disabled={p >= pages - 1}
          onClick={() => setPage(p + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
