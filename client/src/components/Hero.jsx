export default function Hero({
  featuredProduct,
  onShopCategory,
  onSelectProduct,
  onOpenBuilder
}) {
  return (
    <section className="hero">
      <div className="container">
        <div className="hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">ENTERPRISE HARDWARE & SYSTEM CONFIGURATOR</span>
            <h1>Precision components engineered for zero-bottleneck builds.</h1>
            <p>
              Source verified processors, motherboards, DDR5 memory, and ATX 3.0 power
              supplies from 23+ global manufacturers—validated in real time by our
              hardware compatibility & thermal wattage engine.
            </p>
            <div className="hero-cta">
              <button type="button" className="btn-primary" onClick={onOpenBuilder}>
                Launch Custom PC Builder
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onShopCategory('GPU')}
              >
                Explore Graphics Cards
              </button>
            </div>
          </div>

          {featuredProduct && (
            <div
              className="hero-feature"
              onClick={() => onSelectProduct(featuredProduct)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSelectProduct(featuredProduct);
              }}
            >
              <span className="hero-feature-tag">
                {featuredProduct.badge || 'Featured Hardware'}
              </span>
              <img
                src={featuredProduct.image}
                alt={featuredProduct.name}
                className="hero-feature-img"
              />
              <div className="hero-feature-meta">
                <div>
                  <span className="hw-brand-label">{featuredProduct.brand}</span>
                  <h3>{featuredProduct.name}</h3>
                  <span className="muted small">{featuredProduct.category}</span>
                </div>
                <div className="hero-feature-price">
                  <strong className="price-now">
                    ${Number(featuredProduct.price).toFixed(0)}
                  </strong>
                  {featuredProduct.originalPrice && (
                    <span className="price-old">
                      ${Number(featuredProduct.originalPrice).toFixed(0)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}