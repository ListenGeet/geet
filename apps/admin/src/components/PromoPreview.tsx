export interface Promo {
  id: string;
  kicker: string;
  title: string;
  buttonLabel: string;
  imageUrl: string;
  link: string;
}

/** A still, non-clickable rendering of one home page banner. */
export function PromoPreview({ promo }: { promo: Promo }) {
  return (
    <div className="promo-wrap">
      <div className="promo-banner">
        <div className="promo-link">
          <img
            className="promo-image"
            src={promo.imageUrl}
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          />
          <span className="promo-scrim" aria-hidden="true" />
          <span className="promo-copy">
            <span className="promo-kicker">{promo.kicker}</span>
            <strong>{promo.title}</strong>
            {promo.buttonLabel ? <span className="promo-cta">{promo.buttonLabel}</span> : null}
          </span>
        </div>
      </div>
    </div>
  );
}
