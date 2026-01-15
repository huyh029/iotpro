import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';

export default function Cart() {
  const navigate = useNavigate();
  const { cart, removeFromCart, updateQuantity, getCartTotal, clearCart } = useCart();

  if (cart.length === 0) {
    return (
      <div className="container">
        <div className="cart-empty">
          <span className="material-symbols-outlined cart-empty-icon">shopping_cart</span>
          <h2>Giỏ hàng trống</h2>
          <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>
            Bạn chưa có sản phẩm nào trong giỏ hàng
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/products')}>
            Tiếp tục mua sắm
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '2rem 1.5rem' }}>
      <h1 className="page-title">Giỏ hàng</h1>

      <table className="cart-table">
        <thead>
          <tr>
            <th>Sản phẩm</th>
            <th style={{ textAlign: 'right' }}>Đơn giá</th>
            <th style={{ textAlign: 'center' }}>Số lượng</th>
            <th style={{ textAlign: 'right' }}>Thành tiền</th>
            <th style={{ textAlign: 'center' }}>Xóa</th>
          </tr>
        </thead>
        <tbody>
          {cart.map((item) => (
            <tr key={item.id}>
              <td>
                <div className="cart-item-info">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="cart-item-image"
                  />
                  <div>
                    <div className="cart-item-name">{item.name}</div>
                    <div className="cart-item-category">{item.category}</div>
                  </div>
                </div>
              </td>
              <td style={{ textAlign: 'right' }}>
                {item.price.toLocaleString('vi-VN')}đ/{item.unit}
              </td>
              <td>
                <div className="quantity-control">
                  <button
                    className="quantity-btn"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  >
                    <span className="material-symbols-outlined">remove</span>
                  </button>
                  <input
                    type="number"
                    className="quantity-input"
                    value={item.quantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      updateQuantity(item.id, Math.min(Math.max(val, 1), item.stock || 99));
                    }}
                  />
                  <button
                    className="quantity-btn"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    disabled={item.quantity >= (item.stock || 99)}
                  >
                    <span className="material-symbols-outlined">add</span>
                  </button>
                </div>
              </td>
              <td style={{ textAlign: 'right', fontWeight: '600' }}>
                {(item.price * item.quantity).toLocaleString('vi-VN')}đ
              </td>
              <td style={{ textAlign: 'center' }}>
                <button
                  className="delete-btn"
                  onClick={() => removeFromCart(item.id)}
                >
                  <span className="material-symbols-outlined">delete</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="cart-summary">
        <button className="btn btn-danger" onClick={clearCart}>
          <span className="material-symbols-outlined">delete_sweep</span>
          Xóa tất cả
        </button>
        <div style={{ textAlign: 'right' }}>
          <div className="cart-total" style={{ marginBottom: '1rem' }}>
            Tổng cộng: {getCartTotal().toLocaleString('vi-VN')}đ
          </div>
          <div className="cart-actions">
            <button className="btn btn-outline" onClick={() => navigate('/products')}>
              Tiếp tục mua
            </button>
            <button className="btn btn-primary" onClick={() => navigate('/checkout')}>
              <span className="material-symbols-outlined">shopping_cart_checkout</span>
              Thanh toán
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
