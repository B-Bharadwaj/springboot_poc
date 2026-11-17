import { formatPrice, orderTotal } from '../format.js';

// Lines of one order with line totals and the order total.
export default function OrderItems({ items }) {
  return (
    <div className="scroll-x">
      <table className="table table-plain">
        <thead>
          <tr>
            <th>Product</th>
            <th className="num">Qty</th>
            <th className="num">Unit price</th>
            <th className="num">Line total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => (
            <tr key={i}>
              <td className="product-name">{item.productName}</td>
              <td className="num">{item.quantity}</td>
              <td className="num">{formatPrice(item.unitPrice)}</td>
              <td className="num">{formatPrice(item.quantity * item.unitPrice)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan="3" className="num">Total</th>
            <td className="num total">{formatPrice(orderTotal(items))}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
