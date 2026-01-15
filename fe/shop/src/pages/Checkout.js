import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import toast from 'react-hot-toast';

const API_URL = 'http://localhost:5000/api';

export default function Checkout() {
  const navigate = useNavigate();
  const { cart, getCartTotal, clearCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');

  // Fetch user info từ API
  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem('shop_token');
      if (!token) {
        toast.error('Vui lòng đăng nhập để đặt hàng');
        navigate('/login', { state: { from: '/checkout' } });
        return;
      }

      try {
        const res = await fetch(`${API_URL}/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUserInfo(data);
        } else {
          toast.error('Phiên đăng nhập hết hạn');
          navigate('/login');
        }
      } catch (err) {
        toast.error('Lỗi kết nối server');
      } finally {
        setLoadingUser(false);
      }
    };

    fetchUser();
  }, [navigate]);

  // Redirect nếu giỏ hàng trống
  useEffect(() => {
    if (cart.length === 0) {
      navigate('/cart');
    }
  }, [cart, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!userInfo.phone || !userInfo.address) {
      toast.error('Vui lòng cập nhật thông tin cá nhân trước khi đặt hàng');
      navigate('/profile');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('shop_token');
      const res = await fetch(`${API_URL}/orders/public`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          customer: {
            fullName: userInfo.fullName,
            phone: userInfo.phone,
            email: userInfo.email,
            address: userInfo.address
          },
          items: cart.map(item => ({
            productId: item.id,
            name: item.name,
            quantity: item.quantity
          })),
          paymentMethod,
          note,
          userId: userInfo._id
        })
      });

      const data = await res.json();
      if (res.ok) {
        clearCart();
        toast.success('Đặt hàng thành công!');
        navigate('/order-success', { state: { orderNumber: data.order.orderNumber } });
      } else {
        toast.error(data.message || 'Đặt hàng thất bại');
      }
    } catch (error) {
      toast.error('Đặt hàng thất bại');
    } finally {
      setLoading(false);
    }
  };

  if (loadingUser) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  if (!userInfo || cart.length === 0) {
    return null;
  }

  const missingInfo = !userInfo.phone || !userInfo.address;
  const total = getCartTotal();

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <h1 className="page-title">Thanh toán</h1>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '2rem' }}>
          {/* Thông tin giao hàng */}
          <div>
            <h2 style={{ marginBottom: '1rem' }}>Thông tin giao hàng</h2>
            
            <div style={{ 
              background: missingInfo ? '#fef2f2' : '#f0fdf4', 
              border: `1px solid ${missingInfo ? '#fecaca' : '#bbf7d0'}`, 
              borderRadius: '12px', 
              padding: '1.5rem'
            }}>
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                <p><strong>Họ tên:</strong> {userInfo.fullName}</p>
                <p><strong>Số điện thoại:</strong> {userInfo.phone || <span style={{ color: 'red' }}>Chưa cập nhật</span>}</p>
                <p><strong>Email:</strong> {userInfo.email}</p>
                <p><strong>Địa chỉ:</strong> {userInfo.address || <span style={{ color: 'red' }}>Chưa cập nhật</span>}</p>
              </div>

              <button type="button" onClick={() => navigate('/profile')} 
                style={{ marginTop: '1rem', padding: '0.5rem 1rem', background: '#16a34a', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                {missingInfo ? 'Cập nhật thông tin' : 'Thay đổi'}
              </button>
            </div>

            <div style={{ marginTop: '1.5rem' }}>
              <label><strong>Ghi chú</strong></label>
              <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Ghi chú đơn hàng..."
                style={{ width: '100%', padding: '0.75rem', border: '1px solid #ddd', borderRadius: '8px', marginTop: '0.5rem' }} rows={3} />
            </div>

            <div style={{ marginTop: '1.5rem' }}>
              <strong>Phương thức thanh toán</strong>
              <div style={{ marginTop: '0.5rem', display: 'grid', gap: '0.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '1rem', border: '1px solid #ddd', borderRadius: '8px', cursor: 'pointer' }}>
                  <input type="radio" value="cod" checked={paymentMethod === 'cod'} onChange={e => setPaymentMethod(e.target.value)} />
                  Thanh toán khi nhận hàng (COD)
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '1rem', border: '1px solid #ddd', borderRadius: '8px', cursor: 'pointer' }}>
                  <input type="radio" value="bank" checked={paymentMethod === 'bank'} onChange={e => setPaymentMethod(e.target.value)} />
                  Chuyển khoản ngân hàng
                </label>
              </div>
            </div>
          </div>

          {/* Đơn hàng */}
          <div style={{ background: '#f9fafb', padding: '1.5rem', borderRadius: '12px', height: 'fit-content' }}>
            <h2>Đơn hàng ({cart.length} sản phẩm)</h2>
            
            <div style={{ marginTop: '1rem' }}>
              {cart.map(item => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid #eee' }}>
                  <div>
                    <div>{item.name}</div>
                    <div style={{ color: '#666', fontSize: '0.875rem' }}>x{item.quantity}</div>
                  </div>
                  <div>{(item.price * item.quantity).toLocaleString('vi-VN')}đ</div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '2px solid #ddd' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Tạm tính:</span>
                <span>{total.toLocaleString('vi-VN')}đ</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                <span>Phí vận chuyển:</span>
                <span style={{ color: 'green' }}>Miễn phí</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', fontSize: '1.25rem', fontWeight: 'bold' }}>
                <span>Tổng cộng:</span>
                <span style={{ color: '#16a34a' }}>{total.toLocaleString('vi-VN')}đ</span>
              </div>
            </div>

            <button type="submit" disabled={loading || missingInfo}
              style={{ 
                width: '100%', marginTop: '1.5rem', padding: '1rem', 
                background: missingInfo ? '#ccc' : '#16a34a', 
                color: 'white', border: 'none', borderRadius: '8px', 
                fontSize: '1rem', fontWeight: 'bold', cursor: missingInfo ? 'not-allowed' : 'pointer' 
              }}>
              {loading ? 'Đang xử lý...' : (missingInfo ? 'Cập nhật thông tin để đặt hàng' : 'Đặt hàng')}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
