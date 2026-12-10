import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { validatePromoCode } from '../api';

export default function CartDrawer({ onCheckout }) {
  const {
    items,
    itemCount,
    subtotal,
    discount,
    shipping,
    tax,
    total,
    promo,
    setPromo,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeItem
  } = useCart();

  const [promoInput, setPromoInput] = useState('');
  const [promoMessage, setPromoMessage] = useState({ type: '', text: '' });
  const [checkingPromo, setCheckingPromo] = useState(false);

  if (!isCartOpen) return null;

  const freeShippingThreshold = 100;
  const remainingForFreeShip = Math.max(0, freeShippingThreshold - subtotal);
  const progressPct = Math.min(100, (subtotal / freeShippingThreshold) * 100);

  const handleApplyPromo = async (e) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    setCheckingPromo(true);
    setPromoMessage({ type: '', text: '' });
    try {
      const data = await validatePromoCode(promoInput, subtotal);
      setPromo(data.promo);
      setPromoMessage({ type: 'success', text: `Applied: ${data.promo.description}` });
      setPromoInput('');
    } catch (err) {
      setPromoMessage({ type: 'error', text: err.message });
    } finally {
      setCheckingPromo(false);
    }
  };

  return (
    <div
      className="drawer-backdrop"
      onClick={() => setIsCartOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h3>Your Bag ({itemCount})</h3>
          <button
            type="button"
            className="modal-close static"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close bag"
          >
            ×
          </button>
        </div>

        <div className="shipping-meter">
          {remainingForFreeShip === 0 || promo?.type === 'freeship' ? (
            <p className="meter-text">You unlocked <strong>free express shipping</strong>!</p>
          ) : (
            <p className="meter-text">
              Add <strong>${remainingForFreeShip.toFixed(2)}</strong> more for free shipping
            </p>
          )}
          <div className="meter-track">
            <div
              className="meter-fill"
              style={{ width: `${promo?.type === 'freeship' ? 100 : progressPct}%` }}
            />
          </div>
        </div>

        <div className="drawer-body">
          {items.length === 0 ? (
            <div className="empty-bag">
              <p>Your bag is currently empty.</p>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setIsCartOpen(false)}
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <ul className="cart-list">
              {items.map((item) => (
                <li key={`${item.productId}-${item.color}`} className="cart-item">
                  <img src={item.image} alt={item.name} className="cart-thumb" />
                  <div className="cart-item-info">
                    <div className="cart-item-top">
                      <h4>{item.name}</h4>
                      <button
                        type="button"
                        className="remove-link"
                        onClick={() => removeItem(item.productId, item.color)}
                        aria-label={`Remove ${item.name}`}
                      >
                        Remove
                      </button>
                    </div>
                    <span className="muted small">{item.color}</span>
                    <div className="cart-item-bottom">
                      <div className="qty-stepper compact">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, item.color, item.quantity - 1)
                          }
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, item.color, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.stock}
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>
                      <span className="cart-line-price">
                        ${(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="drawer-footer">
            <form className="promo-form" onSubmit={handleApplyPromo}>
              <input
                type="text"
                placeholder="Promo code (WELCOME10, KOVA20)"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                aria-label="Promo code"
              />
              <button type="submit" className="btn-secondary" disabled={checkingPromo}>
                {checkingPromo ? '...' : 'Apply'}
              </button>
            </form>

            {promo && (
              <div className="promo-chip">
                <span>
                  Code <strong>{promo.code}</strong> active
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPromo(null);
                    setPromoMessage({ type: '', text: '' });
                  }}
                >
                  Remove
                </button>
              </div>
            )}

            {promoMessage.text && (
              <p className={`promo-msg ${promoMessage.type}`}>{promoMessage.text}</p>
            )}

            <div className="totals-grid">
              <div>
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="discount-row">
                  <span>Discount</span>
                  <span>−${discount.toFixed(2)}</span>
                </div>
              )}
              <div>
                <span>Shipping</span>
                <span>{shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}</span>
              </div>
              <div>
                <span>Estimated Tax (8%)</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              <div className="total-final">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              className="btn-primary full-width"
              onClick={() => {
                setIsCartOpen(false);
                onCheckout();
              }}
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
