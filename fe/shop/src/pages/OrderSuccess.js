import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function OrderSuccess() {
  const navigate = useNavigate();
  const location = useLocation();
  const orderNumber = location.state?.orderNumber;

  return (
    <div className="container">
      <div className="success-page">
        <div className="success-card">
          <div className="success-icon">
            <span className="material-symbols-outlined">check_circle</span>
          </div>
          <h1 className="success-title">Đặt hàng thành công!</h1>
          {orderNumber && (
            <p className="success-order">Mã đơn hàng: {orderNumber}</p>
          )}
          <p className="success-message">
            Cảm ơn bạn đã đặt hàng. Chúng tôi sẽ liên hệ với bạn sớm nhất để xác nhận đơn hàng.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <button className="btn btn-outline" onClick={() => navigate('/')}>
              Về trang chủ
            </button>
            <button className="btn btn-primary" onClick={() => navigate('/products')}>
              Tiếp tục mua sắm
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
