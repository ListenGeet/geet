/* eslint-disable */
// @ts-nocheck
export function Section({
  title,
  children,
  more,
}: {
  title: string;
  children: React.ReactNode;
  more?: string;
}) {
  return (
    <section className="catalogue-section">
      <header>
        <h2>{title}</h2>
        {more ? (
          <Link href={more} style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>
            See all
          </Link>
        ) : null}
      </header>
      {children}
    </section>
  );
}
