import { useState } from 'react';
import { useCart } from '../context/CartContext';

const PAYMENT_METHODS = [
  {
    id: 'Credit / Debit Card (Visa / Mastercard)',
    label: 'Credit / Debit Card (Visa, Mastercard, Amex)',
    desc: 'Encrypted international card processing'
  },
  {
    id: 'PayPal',
    label: 'PayPal Express',
    desc: 'Global checkout with PayPal Buyer Protection'
  },
  {
    id: 'Apple Pay / Google Pay',
    label: 'Apple Pay / Google Pay',
    desc: 'Instant contactless international mobile wallet'
  },
  {
    id: 'Cash on Delivery (COD)',
    label: 'Cash on Delivery (COD)',
    desc: 'Pay in cash upon courier delivery (eligible zones)'
  }
];

export default function CheckoutModal({ onClose, onOrderComplete }) {
  const cartCtx = useCart();
  const cartItems = cartCtx.items || cartCtx.cart || [];
  const subtotal =
    cartCtx.subtotal ??
    cartItems.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity || 1),
      0
    );

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(
    'Credit / Debit Card (Visa / Mastercard)'
  );
  const [promoCode, setPromoCode] = useState(cartCtx.promoCode || '');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cartItems.length === 0) {
      setError('Your build cart is empty.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            address: address.trim()
          },
          paymentMethod,
          promoCode: promoCode.trim(),
          items: cartItems.map((item) => ({
            productId: item.productId || item.id,
            id: item.productId || item.id,
            name: item.name,
            variant: item.variant || item.color || 'Retail Box',
            price: Number(item.price),
            quantity: Number(item.quantity || 1)
          }))
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not place order.');
      }

      const created = data.order || data;
      setConfirmedOrder(created);
      if (typeof cartCtx.clearCart === 'function') {
        cartCtx.clearCart();
      }
      if (onOrderComplete) {
        onOrderComplete(created);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="builder-top-bar">
          <div>
            <span className="eyebrow">
              {confirmedOrder ? 'ORDER CONFIRMED' : 'BENCHMARK GLOBAL CHECKOUT'}
            </span>
            <h2>
              {confirmedOrder
                ? `Receipt #${confirmedOrder.orderNumber}`
                : 'Shipping & International Payment'}
            </h2>
          </div>
          <button type="button" className="modal-close static" onClick={onClose}>
            ×
          </button>
        </div>

        {confirmedOrder ? (
          <div className="admin-form" style={{ marginTop: 12 }}>
            <div className="issue-banner warning">
              <strong>
                Thank you, {confirmedOrder.customer?.name}! Your hardware order has been
                confirmed.
              </strong>
            </div>

            <div className="spec-builder-box">
              <h4>Customer & Delivery Summary</h4>
              <div className="form-row">
                <div>
                  <span className="muted small">RECIPIENT NAME</span>
                  <div>
                    <strong>{confirmedOrder.customer?.name}</strong>
                  </div>
                </div>
                <div>
                  <span className="muted small">PHONE & EMAIL</span>
                  <div>
                    <strong>{confirmedOrder.customer?.phone || 'N/A'}</strong> ·{' '}
                    <span className="muted small">{confirmedOrder.customer?.email}</span>
                  </div>
                </div>
              </div>

              <div className="form-row" style={{ marginTop: 12 }}>
                <div>
                  <span className="muted small">SHIPPING ADDRESS</span>
                  <div>
                    <strong>{confirmedOrder.customer?.address}</strong>
                  </div>
                </div>
                <div>
                  <span className="muted small">PAYMENT METHOD</span>
                  <div>
                    <span className="spec-chip">
                      {confirmedOrder.paymentMethod || paymentMethod}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="spec-builder-box">
              <h4>Ordered Hardware ({confirmedOrder.items?.length || 0} item(s))</h4>
              {confirmedOrder.items?.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '6px 0',
                    borderBottom: '1px solid var(--border)'
                  }}
                >
                  <span>
                    {item.quantity} × <strong>{item.name}</strong>
                  </span>
                  <span>${(Number(item.price) * Number(item.quantity)).toFixed(2)}</span>
                </div>
              ))}

              {confirmedOrder.pricing && (
                <div style={{ marginTop: 10, display: 'grid', gap: 4 }}>
                  <div
                    className="muted small"
                    style={{ display: 'flex', justifyContent: 'space-between' }}
                  >
                    <span>Subtotal</span>
                    <span>${Number(confirmedOrder.pricing.subtotal).toFixed(2)}</span>
                  </div>
                  {Number(confirmedOrder.pricing.discount) > 0 && (
                    <div
                      className="text-success small"
                      style={{ display: 'flex', justifyContent: 'space-between' }}
                    >
                      <span>Promo Discount</span>
                      <span>-${Number(confirmedOrder.pricing.discount).toFixed(2)}</span>
                    </div>
                  )}
                  <div
                    className="muted small"
                    style={{ display: 'flex', justifyContent: 'space-between' }}
                  >
                    <span>Express Shipping</span>
                    <span>
                      {Number(confirmedOrder.pricing.shipping) === 0
                        ? 'FREE'
                        : `$${Number(confirmedOrder.pricing.shipping).toFixed(2)}`}
                    </span>
                  </div>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 12,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border)',
                  fontSize: '1.05rem'
                }}
              >
                <strong>Total ({confirmedOrder.paymentMethod || paymentMethod})</strong>
                <strong>
                  ${Number(confirmedOrder.pricing?.total ?? subtotal).toFixed(2)}
                </strong>
              </div>
            </div>

            <button type="button" className="btn-primary full-width" onClick={onClose}>
              Continue Shopping
            </button>
          </div>
        ) : (
          <form className="checkout-form" onSubmit={handleSubmit} style={{ marginTop: 12 }}>
            {error && <div className="form-error">{error}</div>}

            <div className="form-row">
              <div className="field">
                <label>Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Alex Mercer"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Phone Number (With Country Code) *</label>
                <input
                  type="tel"
                  placeholder="e.g. +1 (512) 555-0194"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label>Email Address *</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Promo Code (Optional)</label>
                <input
                  type="text"
                  placeholder="WELCOME10 / BENCHMARK15 / FREESHIP"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label>Full Shipping Address (Street, City, State/Region, Postal Code, Country) *</label>
              <textarea
                rows={2}
                placeholder="742 Evergreen Terrace, Suite 4B, Austin, TX 78701, USA"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>International Payment Method *</label>
              <div style={{ display: 'grid', gap: 8, marginTop: 4 }}>
                {PAYMENT_METHODS.map((pm) => {
                  const selected = paymentMethod === pm.id;
                  return (
                    <label
                      key={pm.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '11px 14px',
                        borderRadius: 10,
                        border: selected
                          ? '1.5px solid var(--accent)'
                          : '1px solid var(--border)',
                        background: selected ? 'var(--surface-alt)' : 'var(--bg)',
                        cursor: 'pointer'
                      }}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={pm.id}
                        checked={selected}
                        onChange={() => setPaymentMethod(pm.id)}
                      />
                      <div>
                        <strong style={{ display: 'block', color: 'var(--text)' }}>
                          {pm.label}
                        </strong>
                        <span className="muted small">{pm.desc}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 14px',
                background: 'var(--bg)',
                borderRadius: 10,
                border: '1px solid var(--border)'
              }}
            >
              <span className="muted">
                {cartItems.length} item(s) · <strong>{paymentMethod}</strong>
              </span>
              <strong style={{ fontSize: '1.1rem' }}>
                Subtotal: ${Number(subtotal).toFixed(2)}
              </strong>
            </div>

            <button
              type="submit"
              className="btn-primary full-width"
              disabled={submitting || cartItems.length === 0}
            >
              {submitting ? 'Processing Order...' : `Complete Order (${paymentMethod})`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}