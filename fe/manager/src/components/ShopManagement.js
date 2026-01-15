import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

const API_URL = 'http://localhost:5000/api';

const categories = ['Rau lá', 'Củ quả', 'Củ', 'Gia vị', 'Trái cây', 'Khác'];
const units = ['kg', 'gram', 'bó', 'cái', 'túi'];

const orderStatuses = [
  { value: 'pending', label: 'Chờ xác nhận', color: '#f59e0b', bg: '#fef3c7' },
  { value: 'confirmed', label: 'Đã xác nhận', color: '#3b82f6', bg: '#dbeafe' },
  { value: 'processing', label: 'Đang xử lý', color: '#8b5cf6', bg: '#ede9fe' },
  { value: 'shipping', label: 'Đang giao', color: '#06b6d4', bg: '#cffafe' },
  { value: 'delivered', label: 'Đã giao', color: '#22c55e', bg: '#dcfce7' },
  { value: 'cancelled', label: 'Đã hủy', color: '#ef4444', bg: '#fee2e2' }
];

export default function ShopManagement() {
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderStats, setOrderStats] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [formData, setFormData] = useState({
    name: '', category: 'Rau lá', description: '', price: '', unit: 'kg',
    stock: '', image: '', isOrganic: false, location: '', contactPhone: '', harvestDate: ''
  });

  useEffect(() => {
    if (activeTab === 'products') {
      fetchProducts();
      fetchStats();
    } else {
      fetchOrders();
      fetchOrderStats();
    }
  }, [activeTab, statusFilter]);

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/shop-products/my-products`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setProducts(data.products || []);
    } catch (error) {
      toast.error('Không thể tải danh sách sản phẩm');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/shop-products/stats/summary`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Fetch stats error:', error);
    }
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const url = statusFilter 
        ? `${API_URL}/orders/manager?status=${statusFilter}`
        : `${API_URL}/orders/manager`;
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setOrders(data.orders || []);
    } catch (error) {
      toast.error('Không thể tải danh sách đơn hàng');
    } finally {
      setLoading(false);
    }
  };

  const fetchOrderStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/orders/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setOrderStats(data);
    } catch (error) {
      console.error('Fetch order stats error:', error);
    }
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (response.ok) {
        toast.success('Cập nhật trạng thái thành công');
        fetchOrders();
        fetchOrderStats();
        setSelectedOrder(null);
      } else {
        toast.error('Có lỗi xảy ra');
      }
    } catch (error) {
      toast.error('Có lỗi xảy ra');
    }
  };

  const handleOpenAddDialog = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name, category: product.category, description: product.description,
        price: product.price, unit: product.unit, stock: product.stock,
        image: product.image || '', isOrganic: product.isOrganic || false,
        location: product.location || '', contactPhone: product.contactPhone || '',
        harvestDate: product.harvestDate ? product.harvestDate.split('T')[0] : ''
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '', category: 'Rau lá', description: '', price: '', unit: 'kg',
        stock: '', image: '', isOrganic: false, location: '', contactPhone: '', harvestDate: ''
      });
    }
    setShowAddDialog(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingProduct ? `${API_URL}/shop-products/${editingProduct._id}` : `${API_URL}/shop-products`;
      const response = await fetch(url, {
        method: editingProduct ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(formData)
      });
      if (response.ok) {
        toast.success(editingProduct ? 'Cập nhật thành công' : 'Thêm sản phẩm thành công');
        setShowAddDialog(false);
        fetchProducts();
        fetchStats();
      } else {
        toast.error('Có lỗi xảy ra');
      }
    } catch (error) {
      toast.error('Có lỗi xảy ra');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa sản phẩm này?')) return;
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/shop-products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        toast.success('Xóa thành công');
        fetchProducts();
        fetchStats();
      } else {
        toast.error('Có lỗi xảy ra');
      }
    } catch (error) {
      toast.error('Có lỗi xảy ra');
    }
  };

  const getStatusInfo = (status) => orderStatuses.find(s => s.value === status) || orderStatuses[0];
  const getStatusColor = (status) => {
    const map = { active: '#22c55e', out_of_stock: '#ef4444', inactive: '#94a3b8' };
    return map[status] || '#94a3b8';
  };
  const getStatusText = (status) => {
    const map = { active: 'Đang bán', out_of_stock: 'Hết hàng', inactive: 'Ngừng bán' };
    return map[status] || status;
  };

  return (
    <div>
      {/* Header */}
      <div className="dashboard-header">
        <div className="header-text">
          <h2 className="dashboard-title">Quản lý Shop</h2>
          <p className="dashboard-subtitle">Quản lý sản phẩm và đơn hàng</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
        <button onClick={() => setActiveTab('products')} style={{
          padding: '0.75rem 1.5rem', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: '600',
          background: activeTab === 'products' ? '#4cbe00' : '#f1f5f9',
          color: activeTab === 'products' ? 'white' : '#64748b'
        }}>
          📦 Sản phẩm
        </button>
        <button onClick={() => setActiveTab('orders')} style={{
          padding: '0.75rem 1.5rem', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: '600',
          background: activeTab === 'orders' ? '#4cbe00' : '#f1f5f9',
          color: activeTab === 'orders' ? 'white' : '#64748b',
          display: 'flex', alignItems: 'center', gap: '0.5rem'
        }}>
          🛒 Đơn hàng
          {orderStats?.byStatus?.pending > 0 && (
            <span style={{ background: '#ef4444', color: 'white', padding: '0.125rem 0.5rem', borderRadius: '9999px', fontSize: '0.75rem' }}>
              {orderStats.byStatus.pending}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'products' ? (
        <>
          {/* Add Product Button */}
          <div style={{ marginBottom: '1.5rem' }}>
            <button onClick={() => handleOpenAddDialog()} style={{
              padding: '0.75rem 1.5rem', background: '#4cbe00', color: 'white', border: 'none',
              borderRadius: '0.5rem', cursor: 'pointer', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem'
            }}>
              + Thêm sản phẩm
            </button>
          </div>

          {/* Stats */}
          {stats && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
              <StatCard label="Tổng sản phẩm" value={stats.total} />
              <StatCard label="Đang bán" value={stats.active} color="#22c55e" />
              <StatCard label="Hết hàng" value={stats.outOfStock} color="#ef4444" />
              <StatCard label="Giá trị kho" value={`${stats.totalValue?.toLocaleString('vi-VN')}đ`} color="#3b82f6" />
            </div>
          )}

          {/* Products Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
            {products.map(product => (
              <ProductCard key={product._id} product={product} onEdit={handleOpenAddDialog} onDelete={handleDelete} getStatusColor={getStatusColor} getStatusText={getStatusText} />
            ))}
            {products.length === 0 && <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: '#64748b' }}>Chưa có sản phẩm nào</div>}
          </div>
        </>
      ) : (
        <>
          

          {/* Filter */}
          <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button onClick={() => setStatusFilter('')} style={{
              padding: '0.5rem 1rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem', cursor: 'pointer',
              background: statusFilter === '' ? '#0f172a' : 'white', color: statusFilter === '' ? 'white' : '#64748b'
            }}>Tất cả</button>
            {orderStatuses.map(s => (
              <button key={s.value} onClick={() => setStatusFilter(s.value)} style={{
                padding: '0.5rem 1rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem', cursor: 'pointer',
                background: statusFilter === s.value ? s.color : 'white', color: statusFilter === s.value ? 'white' : s.color
              }}>{s.label}</button>
            ))}
          </div>

          {/* Orders List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>Đang tải...</div>
            ) : orders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>Chưa có đơn hàng nào</div>
            ) : (
              orders.map(order => (
                <OrderCard key={order._id} order={order} getStatusInfo={getStatusInfo} onSelect={setSelectedOrder} />
              ))
            )}
          </div>
        </>
      )}

      {/* Add/Edit Product Modal */}
      {showAddDialog && (
        <ProductModal formData={formData} setFormData={setFormData} editingProduct={editingProduct}
          onClose={() => setShowAddDialog(false)} onSubmit={handleSubmit} categories={categories} units={units} />
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrder(null)}
          onUpdateStatus={updateOrderStatus} orderStatuses={orderStatuses} getStatusInfo={getStatusInfo} />
      )}
    </div>
  );
}


// Stat Card Component
function StatCard({ label, value, color = '#0f172a' }) {
  return (
    <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
      <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.5rem' }}>{label}</div>
      <div style={{ fontSize: '1.75rem', fontWeight: '700', color }}>{value}</div>
    </div>
  );
}

// Product Card Component
function ProductCard({ product, onEdit, onDelete, getStatusColor, getStatusText }) {
  return (
    <div style={{ background: 'white', borderRadius: '0.75rem', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
      <img src={product.image || 'https://via.placeholder.com/300x140?text=No+Image'} alt={product.name}
        style={{ width: '100%', height: '140px', objectFit: 'cover' }} />
      <div style={{ padding: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.5rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600' }}>{product.name}</h3>
          <span style={{
            padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: '600',
            background: getStatusColor(product.status) + '20', color: getStatusColor(product.status)
          }}>{getStatusText(product.status)}</span>
        </div>
        <p style={{ margin: '0 0 0.75rem', fontSize: '0.875rem', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {product.description}
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <span style={{ fontSize: '1.25rem', fontWeight: '700', color: '#3b82f6' }}>
            {product.price?.toLocaleString('vi-VN')}đ/{product.unit}
          </span>
        </div>
        <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.75rem' }}>📦 Kho: {product.stock} {product.unit}</div>
        {product.isOrganic && (
          <span style={{ display: 'inline-block', padding: '0.25rem 0.5rem', background: '#dcfce7', color: '#166534', borderRadius: '0.25rem', fontSize: '0.75rem', fontWeight: '600', marginBottom: '0.75rem' }}>
            🌿 Organic
          </span>
        )}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => onEdit(product)} style={{ flex: 1, padding: '0.5rem', background: '#f1f5f9', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: '600', color: '#3b82f6' }}>✏️ Sửa</button>
          <button onClick={() => onDelete(product._id)} style={{ flex: 1, padding: '0.5rem', background: '#fef2f2', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: '600', color: '#ef4444' }}>🗑️ Xóa</button>
        </div>
      </div>
    </div>
  );
}

// Order Card Component
function OrderCard({ order, getStatusInfo, onSelect }) {
  const statusInfo = getStatusInfo(order.status);
  return (
    <div onClick={() => onSelect(order)} style={{
      background: 'white', borderRadius: '0.75rem', border: '1px solid #e2e8f0', padding: '1.25rem', cursor: 'pointer',
      transition: 'all 0.2s', ':hover': { borderColor: '#4cbe00' }
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
        <div>
          <div style={{ fontWeight: '700', fontSize: '1.125rem', color: '#0f172a' }}>#{order.orderNumber}</div>
          <div style={{ fontSize: '0.875rem', color: '#64748b' }}>{new Date(order.createdAt).toLocaleString('vi-VN')}</div>
        </div>
        <span style={{ padding: '0.375rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: '600', background: statusInfo.bg, color: statusInfo.color }}>
          {statusInfo.label}
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
        <div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.25rem' }}>Khách hàng</div>
          <div style={{ fontWeight: '600' }}>{order.customer?.fullName}</div>
        </div>
        <div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.25rem' }}>SĐT</div>
          <div style={{ fontWeight: '600' }}>{order.customer?.phone}</div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
        <div style={{ fontSize: '0.875rem', color: '#64748b' }}>{order.items?.length} sản phẩm</div>
        <div style={{ fontWeight: '700', fontSize: '1.125rem', color: '#4cbe00' }}>{order.total?.toLocaleString('vi-VN')}đ</div>
      </div>
    </div>
  );
}

// Order Detail Modal
function OrderDetailModal({ order, onClose, onUpdateStatus, orderStatuses, getStatusInfo }) {
  const statusInfo = getStatusInfo(order.status);
  const currentIndex = orderStatuses.findIndex(s => s.value === order.status);

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: 'white', borderRadius: '0.75rem', padding: '2rem', maxWidth: '700px', width: '90%', maxHeight: '90vh', overflow: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1.5rem' }}>
          <div>
            <h3 style={{ margin: '0 0 0.25rem' }}>Đơn hàng #{order.orderNumber}</h3>
            <p style={{ margin: 0, color: '#64748b', fontSize: '0.875rem' }}>{new Date(order.createdAt).toLocaleString('vi-VN')}</p>
          </div>
          <span style={{ padding: '0.5rem 1rem', borderRadius: '9999px', fontWeight: '600', background: statusInfo.bg, color: statusInfo.color }}>
            {statusInfo.label}
          </span>
        </div>

        {/* Customer Info */}
        <div style={{ background: '#f8fafc', borderRadius: '0.5rem', padding: '1rem', marginBottom: '1.5rem' }}>
          <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.875rem', color: '#64748b' }}>THÔNG TIN KHÁCH HÀNG</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <div><strong>Họ tên:</strong> {order.customer?.fullName}</div>
            <div><strong>SĐT:</strong> {order.customer?.phone}</div>
            <div><strong>Email:</strong> {order.customer?.email || 'N/A'}</div>
            <div style={{ gridColumn: '1 / -1' }}><strong>Địa chỉ:</strong> {order.customer?.address}</div>
          </div>
        </div>

        {/* Order Items */}
        <div style={{ marginBottom: '1.5rem' }}>
          <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.875rem', color: '#64748b' }}>SẢN PHẨM</h4>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f1f5f9' }}>
                <th style={{ padding: '0.75rem', textAlign: 'left' }}>Sản phẩm</th>
                <th style={{ padding: '0.75rem', textAlign: 'center' }}>SL</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Đơn giá</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {order.items?.map((item, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '0.75rem' }}>{item.name}</td>
                  <td style={{ padding: '0.75rem', textAlign: 'center' }}>{item.quantity} {item.unit}</td>
                  <td style={{ padding: '0.75rem', textAlign: 'right' }}>{item.price?.toLocaleString('vi-VN')}đ</td>
                  <td style={{ padding: '0.75rem', textAlign: 'right', fontWeight: '600' }}>{(item.price * item.quantity)?.toLocaleString('vi-VN')}đ</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ background: '#f0fdf4' }}>
                <td colSpan="3" style={{ padding: '0.75rem', fontWeight: '700' }}>Tổng cộng</td>
                <td style={{ padding: '0.75rem', textAlign: 'right', fontWeight: '700', color: '#4cbe00', fontSize: '1.125rem' }}>{order.total?.toLocaleString('vi-VN')}đ</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Payment & Note */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
          <div><strong>Thanh toán:</strong> {order.paymentMethod === 'cod' ? 'COD' : 'Chuyển khoản'}</div>
          <div><strong>Trạng thái TT:</strong> {order.paymentStatus === 'paid' ? '✅ Đã thanh toán' : '⏳ Chưa thanh toán'}</div>
          {order.note && <div style={{ gridColumn: '1 / -1' }}><strong>Ghi chú:</strong> {order.note}</div>}
        </div>

        {/* Update Status */}
        {order.status !== 'delivered' && order.status !== 'cancelled' && (
          <div style={{ background: '#f8fafc', borderRadius: '0.5rem', padding: '1rem', marginBottom: '1.5rem' }}>
            <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.875rem', color: '#64748b' }}>CẬP NHẬT TRẠNG THÁI</h4>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {orderStatuses.slice(currentIndex + 1).filter(s => s.value !== 'cancelled').map(s => (
                <button key={s.value} onClick={() => onUpdateStatus(order._id, s.value)} style={{
                  padding: '0.5rem 1rem', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: '600',
                  background: s.bg, color: s.color
                }}>{s.label}</button>
              ))}
              <button onClick={() => onUpdateStatus(order._id, 'cancelled')} style={{
                padding: '0.5rem 1rem', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: '600',
                background: '#fee2e2', color: '#ef4444'
              }}>Hủy đơn</button>
            </div>
          </div>
        )}

        {/* Status History */}
        {order.statusHistory?.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.875rem', color: '#64748b' }}>LỊCH SỬ TRẠNG THÁI</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {order.statusHistory.map((h, i) => {
                const info = orderStatuses.find(s => s.value === h.status) || {};
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.5rem', background: '#f8fafc', borderRadius: '0.25rem' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: info.color || '#94a3b8' }}></span>
                    <span style={{ fontWeight: '600', color: info.color }}>{info.label || h.status}</span>
                    <span style={{ color: '#94a3b8', fontSize: '0.875rem' }}>{new Date(h.updatedAt).toLocaleString('vi-VN')}</span>
                    {h.note && <span style={{ color: '#64748b', fontSize: '0.875rem' }}>- {h.note}</span>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <button onClick={onClose} style={{ width: '100%', padding: '0.75rem', background: '#f1f5f9', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: '600' }}>
          Đóng
        </button>
      </div>
    </div>
  );
}

// Product Modal
function ProductModal({ formData, setFormData, editingProduct, onClose, onSubmit, categories, units }) {
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: 'white', borderRadius: '0.75rem', padding: '2rem', maxWidth: '600px', width: '90%', maxHeight: '90vh', overflow: 'auto' }}>
        <h3 style={{ marginTop: 0 }}>{editingProduct ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}</h3>
        <form onSubmit={onSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <FormInput label="Tên sản phẩm *" value={formData.name} onChange={(v) => setFormData({ ...formData, name: v })} required />
            <FormSelect label="Danh mục *" value={formData.category} onChange={(v) => setFormData({ ...formData, category: v })} options={categories} />
            <div style={{ gridColumn: '1 / -1' }}>
              <FormTextarea label="Mô tả *" value={formData.description} onChange={(v) => setFormData({ ...formData, description: v })} required />
            </div>
            <FormInput label="Giá (VNĐ) *" type="number" value={formData.price} onChange={(v) => setFormData({ ...formData, price: v })} required />
            <FormInput label="Số lượng *" type="number" value={formData.stock} onChange={(v) => setFormData({ ...formData, stock: v })} required />
            <FormSelect label="Đơn vị *" value={formData.unit} onChange={(v) => setFormData({ ...formData, unit: v })} options={units} />
            <FormInput label="Ngày thu hoạch" type="date" value={formData.harvestDate} onChange={(v) => setFormData({ ...formData, harvestDate: v })} />
            <div style={{ gridColumn: '1 / -1' }}>
              <FormInput label="URL hình ảnh" value={formData.image} onChange={(v) => setFormData({ ...formData, image: v })} placeholder="https://example.com/image.jpg" />
            </div>
            <FormInput label="Địa điểm" value={formData.location} onChange={(v) => setFormData({ ...formData, location: v })} />
            <FormInput label="SĐT liên hệ" value={formData.contactPhone} onChange={(v) => setFormData({ ...formData, contactPhone: v })} />
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={formData.isOrganic} onChange={(e) => setFormData({ ...formData, isOrganic: e.target.checked })} />
                <span style={{ fontWeight: '600' }}>🌿 Sản phẩm hữu cơ (Organic)</span>
              </label>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem' }}>
            <button type="button" onClick={onClose} style={{ flex: 1, padding: '0.75rem', background: '#f1f5f9', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: '600' }}>Hủy</button>
            <button type="submit" style={{ flex: 1, padding: '0.75rem', background: '#4cbe00', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: '600' }}>{editingProduct ? 'Cập nhật' : 'Thêm'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Form Components
function FormInput({ label, value, onChange, type = 'text', required, placeholder }) {
  return (
    <div>
      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>{label}</label>
      <input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem', boxSizing: 'border-box' }} />
    </div>
  );
}

function FormSelect({ label, value, onChange, options }) {
  return (
    <div>
      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem', boxSizing: 'border-box' }}>
        {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    </div>
  );
}

function FormTextarea({ label, value, onChange, required }) {
  return (
    <div>
      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>{label}</label>
      <textarea required={required} value={value} onChange={(e) => onChange(e.target.value)} rows={2}
        style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem', boxSizing: 'border-box' }} />
    </div>
  );
}
