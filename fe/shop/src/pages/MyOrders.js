import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const API_URL = 'http://localhost:5000/api';

const statusLabels = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  processing: 'Đang xử lý',
  shipping: 'Đang giao',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy'
};

const statusColors = {
  pending: '#f59e0b',
  confirmed: '#3b82f6',
  processing: '#8b5cf6',
  shipping: '#06b6d4',
  delivered: '#22c55e',
  cancelled: '#ef4444'
};

export default function MyOrders() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchOrders();
  }, [user, navigate]);

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('shop_token');
      console.log('Fetching orders with token:', token ? 'exists' : 'missing');
      const res = await fetch(`${API_URL}/orders/my-orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      console.log('Orders response:', data);
      if (res.ok) {
        setOrders(data.orders || []);
      }
    } catch (err) {
      console.error('Fetch orders error:', err);
      toast.error('Không thể tải đơn hàng');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Bạn có chắc muốn hủy đơn hàng này?')) return;
    
    try {
      const token = localStorage.getItem('shop_token');
      const res = await fetch(`${API_URL}/orders/${orderId}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Đã hủy đơn hàng');
        fetchOrders();
      } else {
        const data = await res.json();
        toast.error(data.message || 'Không thể hủy đơn hàng');
      }
    } catch (err) {
      toast.error('Lỗi kết nối');
    }
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div className="container" style={{ padding: '2rem 1.5rem' }}>
      <h1 className="page-title">Đơn hàng của tôi</h1>

      {orders.length === 0 ? (
        <div className="empty-state">
          <span className="material-symbols-outlined" style={{ fontSize: '4rem' }}>receipt_long</span>
          <p>Bạn chưa có đơn hàng nào</p>
          <button className="btn btn-primary" onClick={() => navigate('/products')}>
            Mua sắm ngay
          </button>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map(order => (
            <div key={order._id} className="order-card">
              <div className="order-card-header">
                <div>
                  <span className="order-number">#{order.orderNumber}</span>
                  <span className="order-date">
                    {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                  </span>
                </div>
                <span 
                  className="order-status"
                  style={{ background: statusColors[order.status] + '20', color: statusColors[order.status] }}
                >
                  {statusLabels[order.status]}
                </span>
              </div>
              
              <div className="order-card-items">
                {order.items?.slice(0, 2).map((item, idx) => (
                  <div key={idx} className="order-card-item">
                    <span>{item.name}</span>
                    <span>x{item.quantity}</span>
                  </div>
                ))}
                {order.items?.length > 2 && (
                  <div className="order-card-item" style={{ color: '#64748b' }}>
                    +{order.items.length - 2} sản phẩm khác
                  </div>
                )}
              </div>

              <div className="order-card-footer">
                <span className="order-total">{order.total?.toLocaleString('vi-VN')}đ</span>
                <div className="order-actions">
                  <button 
                    className="btn btn-outline btn-sm"
                    onClick={() => setSelectedOrder(order)}
                  >
                    Chi tiết
                  </button>
                  {order.status === 'pending' && (
                    <button 
                      className="btn btn-danger btn-sm"
                      onClick={() => handleCancelOrder(order._id)}
                    >
                      Hủy
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Chi tiết đơn hàng #{selectedOrder.orderNumber}</h2>
              <button className="modal-close" onClick={() => setSelectedOrder(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="order-detail-status">
                <span 
                  className="order-status"
                  style={{ background: statusColors[selectedOrder.status] + '20', color: statusColors[selectedOrder.status] }}
                >
                  {statusLabels[selectedOrder.status]}
                </span>
                <span>{new Date(selectedOrder.createdAt).toLocaleString('vi-VN')}</span>
              </div>

              <h3>Thông tin giao hàng</h3>
              <div className="order-customer-info" style={{ 
                background: '#f8fafc', 
                padding: '1rem', 
                borderRadius: '8px', 
                marginBottom: '1rem',
                display: 'grid',
                gap: '0.5rem'
              }}>
                <div><strong>Người nhận:</strong> {selectedOrder.customer?.fullName}</div>
                <div><strong>SĐT:</strong> {selectedOrder.customer?.phone}</div>
                <div><strong>Email:</strong> {selectedOrder.customer?.email}</div>
                <div><strong>Địa chỉ:</strong> {selectedOrder.customer?.address}</div>
                {selectedOrder.note && <div><strong>Ghi chú:</strong> {selectedOrder.note}</div>}
              </div>

              <h3>Sản phẩm</h3>
              <div className="order-detail-items">
                {selectedOrder.items?.map((item, idx) => (
                  <div key={idx} className="order-detail-item">
                    <span>{item.name} x {item.quantity}</span>
                    <span>{(item.price * item.quantity).toLocaleString('vi-VN')}đ</span>
                  </div>
                ))}
              </div>

              <div className="order-detail-total">
                <span>Tổng cộng:</span>
                <span>{selectedOrder.total?.toLocaleString('vi-VN')}đ</span>
              </div>

              {selectedOrder.statusHistory?.length > 0 && (
                <>
                  <h3>Lịch sử</h3>
                  <div className="order-history">
                    {selectedOrder.statusHistory.map((h, idx) => (
                      <div key={idx} className="history-item">
                        <span>{statusLabels[h.status] || h.status}</span>
                        <span>{new Date(h.updatedAt).toLocaleString('vi-VN')}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
