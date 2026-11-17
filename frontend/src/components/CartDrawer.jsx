import { useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { getSession } from '../auth.js';
import { cart, cartTotal, cartUnits, useCart } from '../cart.js';
import { formatPrice } from '../format.js';
import Button from './Button.jsx';
import EmptyState from './EmptyState.jsx';
import Modal from './Modal.jsx';
import ProductTile from './ProductTile.jsx';

// The shared cart; Checkout signs a guest in first.
export default function CartDrawer({ colours, onClose }) {
  const navigate = useNavigate();
  const lines = useCart();
  const units = cartUnits(lines);

  function checkout() {
    if (getSession()) navigate('/order');
    else navigate('/login?returnTo=%2Forder', { state: { notice: 'Sign in to place your order' } });
  }

  const footer = lines.length > 0 && (
    <div className="drawer-footer">
      <div className="cart-total">
        <span>Total</span>
        <strong className="num">{formatPrice(cartTotal(lines))}</strong>
      </div>
      <Button block onClick={checkout}>Checkout</Button>
    </div>
  );

  return (
    <Modal drawer title={`Cart (${units} ${units === 1 ? 'item' : 'items'})`} onClose={onClose} footer={footer}>
      {lines.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="Your cart is empty">Add products from the shop.</EmptyState>
      ) : (
        <ul className="cart-lines">
          {lines.map((line) => (
            <li className="cart-line" key={line.productId}>
              <ProductTile colour={colours?.get(line.productId) ?? line.productId} name={line.name} size={36} />
              <div className="cart-line-main">
                <div className="product-name">{line.name}</div>
                <div className="pick-meta"><span className="num">{formatPrice(line.price)} each</span></div>
              </div>
              <div className="stepper">
                {/* Minus at 1 removes the line. */}
                <button type="button" aria-label={`Decrease quantity of ${line.name}`}
                  onClick={() => (line.quantity > 1 ? cart.setQuantity(line.productId, line.quantity - 1) : cart.remove(line.productId))}>
                  <Minus size={14} aria-hidden="true" />
                </button>
                <output aria-label={`Quantity of ${line.name}`}>{line.quantity}</output>
                <button type="button" aria-label={`Increase quantity of ${line.name}`}
                  onClick={() => cart.setQuantity(line.productId, line.quantity + 1)}>
                  <Plus size={14} aria-hidden="true" />
                </button>
              </div>
              <span className="cart-line-total num">{formatPrice(line.price * line.quantity)}</span>
              <button type="button" className="btn btn-ghost btn-icon btn-sm btn-ghost-danger"
                aria-label={`Remove ${line.name}`} onClick={() => cart.remove(line.productId)}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
