/* eslint-disable */
// @ts-nocheck
    <section
      className="promo-wrap"
      aria-label="Featured announcements"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
      onPointerDown={(event) => {
        if (event.pointerType === 'touch') {
          touchStart.current = event.clientX;
          setPaused(true);
        }
      }}
      onPointerUp={(event) => {
        if (event.pointerType !== 'touch' || touchStart.current === null) return;
        const distance = event.clientX - touchStart.current;
        if (Math.abs(distance) > 48 && promos.length > 1)
          setIndex((value) => (value + (distance < 0 ? 1 : promos.length - 1)) % promos.length);
        touchStart.current = null;
        window.setTimeout(() => setPaused(false), 1800);
      }}
    >
      <div className="promo-banner">
        {external ? (
          <a
            className="promo-link"
            href={current.link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${current.title} — ${current.buttonLabel || 'Listen'} (opens in a new tab)`}
          >
            {banner}
          </a>
        ) : (
          <Link className="promo-link" href={current.link}>
            {banner}
          </Link>
        )}
      </div>
      {promos.length > 1 ? (
        <div className="promo-indicators" aria-label="Choose announcement">
          {promos.map((promo, itemIndex) => (
            <button
              type="button"
              key={promo.id}
              aria-label={`Show announcement ${itemIndex + 1} of ${promos.length}`}
              aria-pressed={itemIndex === index}
              onClick={() => setIndex(itemIndex)}
            >
              <span className={itemIndex === index ? 'is-current' : ''} />
            </button>
          ))}
        </div>
      ) : null}
    </section>
