import React, { useState } from 'react';

const API_URL = 'http://localhost:5000/api';

const statusSteps = ['pending', 'confirmed', 'processing', 'shipping', 'delivered'];
const statusLabels = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  processing: 'Đang xử lý',
  shipping: 'Đang giao',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy'
};

export default function TrackOrder() {
  const [orderNumber, setOrderNumber] = useState('');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async () => {
    if (!orderNumber.trim()) {
      setError('Vui lòng nhập mã đơn hàng');
      return;
    }

    setLoading(true);
    setError('');
    setOrder(null);

    try {
      const response = await fetch(`${API_URL}/orders/track/${orderNumber.trim()}`);
      const data = await response.json();
      
      if (response.ok) {
        setOrder(data);
      } else {
        setError(data.message || 'Không tìm thấy đơn hàng');
      }
    } catch (err) {
      setError('Không thể kết nối server');
    } finally {
      setLoading(false);
    }
  };

  const getActiveStep = (status) => {
    if (status === 'cancelled') return -1;
    return statusSteps.indexOf(status);
  };

  return (
    <div className="container" style={{ padding: '2rem 1.5rem' }}>
      <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span className="material-symbols-outlined">local_shipping</span>
        Tra cứu đơn hàng
      </h1>

      <div className="track-search">
        <div className="track-search-row">
          <input
            type="text"
            className="form-input"
            placeholder="Nhập mã đơn hàng (VD: ORD202601140001)"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            style={{ flex: 1 }}
          />
          <button
            className="btn btn-primary"
            onClick={handleSearch}
            disabled={loading}
          >
            {loading ? (
              <div className="spinner" style={{ width: '20px', height: '20px' }}></div>
            ) : (
              <>
                <span className="material-symbols-outlined">search</span>
                Tra cứu
              </>
            )}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {order && (
        <div className="track-result">
          <h2 style={{ marginBottom: '0.5rem' }}>Đơn hàng: {order.orderNumber}</h2>
          <p style={{ color: '#64748b', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
            Ngày đặt: {new Date(order.createdAt).toLocaleString('vi-VN')}
          </p>

          {order.status === 'cancelled' ? (
            <div className="alert alert-error">Đơn hàng đã bị hủy</div>
          ) : (
            <div className="stepper">
              {statusSteps.map((step, index) => {
                const activeStep = getActiveStep(order.status);
                const isCompleted = index < activeStep;
                const isActive = index === activeStep;
                
                return (
                  <div key={step} className={`step ${isCompleted ? 'completed' : ''} ${isActive ? 'active' : ''}`}>
                    <div className="step-circle">
                      {isCompleted ? (
                        <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>check</span>
                      ) : (
                        index + 1
                      )}
                    </div>
                    <div className="step-label">{statusLabels[step]}</div>
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem', marginTop: '1rem' }}>
            <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Sản phẩm:</h3>
            {order.items?.map((item, index) => (
              <div key={index} style={{ padding: '0.5rem 0', borderBottom: '1px solid #f1f5f9' }}>
                {item.name} x {item.quantity}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '2px solid #e2e8f0' }}>
            <span style={{ fontSize: '1.125rem', fontWeight: '600' }}>Tổng tiền:</span>
            <span style={{ fontSize: '1.125rem', fontWeight: '700', color: '#4cbe00' }}>
              {order.total?.toLocaleString('vi-VN')}đ
            </span>
          </div>

          {order.statusHistory?.length > 0 && (
            <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Lịch sử:</h3>
              {order.statusHistory.map((history, index) => (
                <div key={index} style={{ padding: '0.5rem 0', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{statusLabels[history.status] || history.status}</span>
                  <span style={{ color: '#64748b', fontSize: '0.875rem' }}>
                    {new Date(history.updatedAt).toLocaleString('vi-VN')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
