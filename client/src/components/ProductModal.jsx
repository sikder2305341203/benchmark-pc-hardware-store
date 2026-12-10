import { useEffect, useState } from 'react';
import { submitProductReview } from '../api';

export default function ProductModal({
  product,
  initialColor,
  onClose,
  onAddToCart,
  onProductUpdated
}) {
  const [selectedColor, setSelectedColor] = useState(
    initialColor || product.colors?.[0]?.name || 'Standard'
  );
  const [quantity, setQuantity] = useState(1);

  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setSelectedColor(initialColor || product.colors?.[0]?.name || 'Standard');
    setQuantity(1);
  }, [product.id, initialColor]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const outOfStock = product.stock <= 0;

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewError('');
    setSubmittingReview(true);
    try {
      const data = await submitProductReview(product.id, {
        author: reviewAuthor,
        rating: reviewRating,
        comment: reviewComment
      });
      onProductUpdated(data.product);
      setReviewAuthor('');
      setReviewRating(5);
      setReviewComment('');
    } catch (err) {
      setReviewError(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-panel modal-wide" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close product details"
        >
          ×
        </button>

        <div className="product-detail-grid">
          <div className="detail-visual">
            {product.badge && <span className="product-badge">{product.badge}</span>}
            <img src={product.image} alt={product.name} />
          </div>

          <div className="detail-info">
            <div className="detail-top-meta">
              <span className="product-category">{product.category}</span>
              <span className="product-rating">
                ★ {product.rating.toFixed(1)} ({product.reviewCount}{' '}
                {product.reviewCount === 1 ? 'review' : 'reviews'})
              </span>
            </div>

            <h2>{product.name}</h2>

            <div className="detail-price-row">
              <span className="detail-price">${product.price}</span>
              {product.compareAtPrice && (
                <span className="price-old">${product.compareAtPrice}</span>
              )}
              <span className={`stock-badge ${outOfStock ? 'out' : 'in'}`}>
                {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
              </span>
            </div>

            <p className="detail-desc">{product.description}</p>

            {product.colors?.length > 0 && (
              <div className="detail-section">
                <span className="label-small">
                  Finish: <strong>{selectedColor}</strong>
                </span>
                <div className="product-swatches large">
                  {product.colors.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      className={`swatch ${selectedColor === c.name ? 'selected' : ''}`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                      aria-label={`Select finish ${c.name}`}
                      onClick={() => setSelectedColor(c.name)}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="detail-actions">
              <div className="qty-stepper">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={outOfStock}
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  disabled={outOfStock || quantity >= product.stock}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                className="btn-primary flex-1"
                disabled={outOfStock}
                onClick={() => {
                  onAddToCart(product, selectedColor, quantity);
                  onClose();
                }}
              >
                {outOfStock
                  ? 'Sold Out'
                  : `Add to Bag — $${(product.price * quantity).toFixed(2)}`}
              </button>
            </div>

            {product.specs?.length > 0 && (
              <div className="specs-box">
                <h4>Specifications</h4>
                <dl className="specs-list">
                  {product.specs.map((spec) => (
                    <div key={spec.label} className="spec-row">
                      <dt>{spec.label}</dt>
                      <dd>{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>

        <div className="reviews-section">
          <div className="reviews-list-col">
            <h4>Customer Reviews ({product.reviews?.length || 0})</h4>
            {!product.reviews || product.reviews.length === 0 ? (
              <p className="muted">No reviews yet. Be the first to review this piece.</p>
            ) : (
              <div className="reviews-list">
                {product.reviews.map((rev) => (
                  <div key={rev.id} className="review-card">
                    <div className="review-head">
                      <strong>{rev.author}</strong>
                      <span className="review-stars">
                        {'★'.repeat(rev.rating)}
                        {'☆'.repeat(5 - rev.rating)}
                      </span>
                    </div>
                    <p>{rev.comment}</p>
                    <span className="review-date">{rev.date}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form className="review-form" onSubmit={handleReviewSubmit}>
            <h4>Leave a Review</h4>
            {reviewError && <div className="form-error">{reviewError}</div>}
            <div className="field">
              <label htmlFor="rev-name">Your Name</label>
              <input
                id="rev-name"
                type="text"
                value={reviewAuthor}
                onChange={(e) => setReviewAuthor(e.target.value)}
                placeholder="Alex Morgan"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="rev-rating">Rating</label>
              <select
                id="rev-rating"
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
              >
                <option value={5}>5 — Exceptional</option>
                <option value={4}>4 — Very Good</option>
                <option value={3}>3 — Solid</option>
                <option value={2}>2 — Fair</option>
                <option value={1}>1 — Poor</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="rev-comment">Comment</label>
              <textarea
                id="rev-comment"
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share how this fits into your daily routine..."
                required
              />
            </div>

            <button
              type="submit"
              className="btn-secondary"
              disabled={submittingReview}
            >
              {submittingReview ? 'Posting...' : 'Post Review'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
