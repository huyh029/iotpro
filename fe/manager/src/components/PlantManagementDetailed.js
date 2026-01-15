import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

const API_URL = 'http://localhost:5000/api';

export default function PlantManagementDetailed() {
  const [plants, setPlants] = useState([]);
  const [houses, setHouses] = useState([]);
  const [selectedHouse, setSelectedHouse] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [selectedPlant, setSelectedPlant] = useState(null);
  const [showHarvestModal, setShowHarvestModal] = useState(false);
  const [showSellModal, setShowSellModal] = useState(false);
  const [harvestForm, setHarvestForm] = useState({
    quantity: '',
    unit: 'kg',
    quality: 'good',
    notes: ''
  });
  const [sellForm, setSellForm] = useState({
    price: '',
    description: '',
    image: '',
    category: 'Rau lá'
  });

  console.log('🌱 PlantManagementDetailed mounted');
  console.log('Selected house:', selectedHouse?.name);
  console.log('Active tab:', activeTab);
  console.log('Plants count:', plants.length);

  useEffect(() => {
    fetchHouses();
    fetchStats();
  }, []);

  useEffect(() => {
    if (selectedHouse) {
      fetchPlants();
    }
  }, [selectedHouse, activeTab]);

  const fetchHouses = async () => {
    try {
      const token = localStorage.getItem('token');
      console.log('Fetching houses with token:', token ? 'exists' : 'missing');
      
      const response = await fetch(`${API_URL}/houses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log('Houses API response status:', response.status);
      
      if (!response.ok) {
        console.error('Houses API error:', response.status, response.statusText);
        const errorText = await response.text();
        console.error('Error details:', errorText);
        setLoading(false);
        return;
      }
      
      const data = await response.json();
      console.log('Houses API data:', data);
      
      // data is array directly, not data.houses
      const housesArray = Array.isArray(data) ? data : (data.houses || []);
      console.log('Houses array length:', housesArray.length);
      
      setHouses(housesArray);
      if (housesArray.length > 0) {
        console.log('Setting first house:', housesArray[0].name, housesArray[0]._id);
        setSelectedHouse(housesArray[0]);
      } else {
        console.log('⚠️ No houses found for this user!');
      }
    } catch (error) {
      console.error('Fetch houses error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPlants = async () => {
    try {
      const token = localStorage.getItem('token');
      let url = `${API_URL}/plants/house/${selectedHouse._id}`;
      
      // For 'ready' tab, use special endpoint but it doesn't filter by house
      // So we'll fetch from house endpoint and filter client-side
      
      console.log('Fetching plants from:', url);
      console.log('Active tab:', activeTab);

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      
      console.log('API response:', data);
      
      let plantsData = data.plants || [];
      console.log('Plants before filter:', plantsData.length);
      
      // Filter by tab
      if (activeTab === 'harvested') {
        plantsData = plantsData.filter(p => p.harvestData?.isHarvested);
        console.log('Harvested plants after filter:', plantsData.length);
      } else if (activeTab === 'growing') {
        plantsData = plantsData.filter(p => !p.harvestData?.isHarvested && p.growthProgress < 90);
        console.log('Growing plants after filter:', plantsData.length);
      } else if (activeTab === 'ready') {
        plantsData = plantsData.filter(p => p.growthProgress >= 90 && !p.harvestData?.isHarvested);
        console.log('Ready plants after filter:', plantsData.length);
      }
      // 'all' tab shows everything - no filter
      
      console.log('Final plants to display:', plantsData.length);
      setPlants(plantsData);
    } catch (error) {
      console.error('Fetch plants error:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/plants/stats/harvest`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Fetch stats error:', error);
    }
  };

  const handleHarvest = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      console.log('Harvesting plant:', selectedPlant._id, harvestForm);
      
      const response = await fetch(`${API_URL}/plants/${selectedPlant._id}/harvest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(harvestForm)
      });

      const data = await response.json();
      console.log('Harvest response:', response.status, data);

      if (response.ok) {
        toast.success('Thu hoạch thành công!');
        setShowHarvestModal(false);
        fetchPlants();
        fetchStats();
        setHarvestForm({ quantity: '', unit: 'kg', quality: 'good', notes: '' });
      } else {
        toast.error(data.message || 'Có lỗi xảy ra');
      }
    } catch (error) {
      console.error('Harvest error:', error);
      toast.error('Có lỗi xảy ra');
    }
  };

  const handleSellToShop = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/plants/${selectedPlant._id}/sell`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(sellForm)
      });

      if (response.ok) {
        toast.success('Đã đăng bán lên shop!');
        setShowSellModal(false);
        fetchPlants();
        fetchStats();
        setSellForm({ price: '', description: '', image: '', category: 'Rau lá' });
      } else {
        const data = await response.json();
        toast.error(data.message || 'Có lỗi xảy ra');
      }
    } catch (error) {
      console.error('Sell error:', error);
      toast.error('Có lỗi xảy ra');
    }
  };

  const handleCancelHarvest = async (plantId) => {
    if (!window.confirm('Bạn có chắc muốn hủy thu hoạch cây này?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/plants/${plantId}/cancel-harvest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });

      if (response.ok) {
        toast.success('Đã hủy thu hoạch!');
        fetchPlants();
        fetchStats();
      } else {
        const data = await response.json();
        toast.error(data.message || 'Có lỗi xảy ra');
      }
    } catch (error) {
      console.error('Cancel harvest error:', error);
      toast.error('Có lỗi xảy ra');
    }
  };

  const getStageText = (stage) => {
    const stages = {
      seed: 'Hạt giống',
      germination: 'Nảy mầm',
      seedling: 'Cây con',
      vegetative: 'Sinh trưởng',
      flowering: 'Ra hoa',
      fruiting: 'Đậu quả',
      harvest: 'Sẵn sàng thu hoạch',
      harvested: 'Đã thu hoạch'
    };
    return stages[stage] || stage;
  };

  const getStageColor = (stage) => {
    const colors = {
      seed: '#94a3b8',
      germination: '#3b82f6',
      seedling: '#22c55e',
      vegetative: '#10b981',
      flowering: '#ec4899',
      fruiting: '#f59e0b',
      harvest: '#eab308',
      harvested: '#64748b'
    };
    return colors[stage] || '#94a3b8';
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem' }}>Đang tải...</div>;
  }

  return (
    <div>
      {/* Header */}
      <div className="dashboard-header">
        <div className="header-text">
          <h2 className="dashboard-title">Quản lý cây trồng chi tiết</h2>
          <p className="dashboard-subtitle">Theo dõi, thu hoạch và bán sản phẩm</p>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.5rem' }}>Tổng cây trồng</div>
            <div style={{ fontSize: '2rem', fontWeight: '700', color: '#0f172a' }}>{stats.totalPlants || 0}</div>
          </div>
          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.5rem' }}>Sẵn sàng thu hoạch</div>
            <div style={{ fontSize: '2rem', fontWeight: '700', color: '#eab308' }}>{stats.readyToHarvest || 0}</div>
          </div>
          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.5rem' }}>Đã thu hoạch</div>
            <div style={{ fontSize: '2rem', fontWeight: '700', color: '#22c55e' }}>{stats.harvested || 0}</div>
          </div>
          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.5rem' }}>Đã bán</div>
            <div style={{ fontSize: '2rem', fontWeight: '700', color: '#3b82f6' }}>{stats.sold || 0}</div>
          </div>
          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.5rem' }}>Tổng sản lượng</div>
            <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#10b981' }}>{stats.totalYield || 0} kg</div>
          </div>
        </div>
      )}

      {/* House Selector */}
      <div style={{ marginBottom: '1.5rem' }}>
        <select
          value={selectedHouse?._id || ''}
          onChange={(e) => {
            const house = houses.find(h => h._id === e.target.value);
            setSelectedHouse(house);
          }}
          style={{
            padding: '0.75rem',
            border: '1px solid #e2e8f0',
            borderRadius: '0.5rem',
            fontSize: '1rem',
            minWidth: '300px'
          }}
        >
          {houses.map(house => (
            <option key={house._id} value={house._id}>
              {house.name} {house.location?.address ? `- ${house.location.address}` : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Tabs */}
      <div style={{ borderBottom: '2px solid #e2e8f0', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '1rem' }}>
          {[
            { key: 'all', label: 'Tất cả' },
            { key: 'growing', label: 'Đang trồng' },
            { key: 'ready', label: 'Sẵn sàng thu hoạch' },
            { key: 'harvested', label: 'Đã thu hoạch' }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '0.75rem 1.5rem',
                background: 'none',
                border: 'none',
                borderBottom: activeTab === tab.key ? '2px solid #4cbe00' : '2px solid transparent',
                color: activeTab === tab.key ? '#4cbe00' : '#64748b',
                fontWeight: activeTab === tab.key ? '600' : '400',
                cursor: 'pointer',
                fontSize: '1rem'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Plants Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1rem' }}>
        {plants.map(plant => (
          <div key={plant._id} style={{ background: 'white', borderRadius: '0.75rem', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            {/* Plant Image */}
            {plant.images && plant.images.length > 0 && (
              <img
                src={plant.images[0].url}
                alt={plant.name}
                style={{ width: '100%', height: '200px', objectFit: 'cover' }}
              />
            )}
            
            <div style={{ padding: '1.5rem' }}>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '600', marginBottom: '0.25rem' }}>{plant.name}</h3>
                  <div style={{ fontSize: '0.875rem', color: '#64748b' }}>{plant.variety}</div>
                </div>
                <span style={{
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  background: getStageColor(plant.growthStage) + '20',
                  color: getStageColor(plant.growthStage)
                }}>
                  {getStageText(plant.growthStage)}
                </span>
              </div>

              {/* Progress Bar */}
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                  <span>Tiến độ</span>
                  <span style={{ fontWeight: '600' }}>{Math.round(plant.growthProgress || 0)}%</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: '#f1f5f9', borderRadius: '9999px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${plant.growthProgress || 0}%`,
                    height: '100%',
                    background: getStageColor(plant.growthStage),
                    transition: 'width 0.3s'
                  }} />
                </div>
              </div>

              {/* Info */}
              <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '1rem' }}>
                <div>Vùng: {plant.location?.zone || 'Chưa phân vùng'}</div>
                <div>Ngày trồng: {new Date(plant.plantedDate).toLocaleDateString('vi-VN')}</div>
                <div>Dự kiến thu hoạch: {new Date(plant.expectedHarvestDate).toLocaleDateString('vi-VN')}</div>
                {plant.cultivation?.isOrganic && (
                  <div style={{ color: '#22c55e', fontWeight: '600', marginTop: '0.5rem' }}>🌿 Organic</div>
                )}
              </div>

              {/* Harvest Info */}
              {plant.harvestData?.isHarvested && (
                <div style={{ background: '#f0fdf4', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1rem', border: '1px solid #bbf7d0' }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#166534', marginBottom: '0.5rem' }}>
                    ✓ Đã thu hoạch
                  </div>
                  <div style={{ fontSize: '0.875rem', color: '#15803d' }}>
                    <div>Số lượng: {plant.harvestData.quantity} {plant.harvestData.unit}</div>
                    <div>Chất lượng: {plant.harvestData.quality}</div>
                    <div>Ngày: {new Date(plant.harvestData.harvestDate).toLocaleDateString('vi-VN')}</div>
                    {plant.soldData?.isSold && (
                      <div style={{ marginTop: '0.5rem', color: '#3b82f6', fontWeight: '600' }}>
                        🛒 Đã đăng bán trên shop
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {plant.growthProgress >= 90 && !plant.harvestData?.isHarvested && (
                  <button
                    onClick={() => {
                      setSelectedPlant(plant);
                      setShowHarvestModal(true);
                    }}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      background: '#eab308',
                      color: 'white',
                      border: 'none',
                      borderRadius: '0.5rem',
                      cursor: 'pointer',
                      fontWeight: '600'
                    }}
                  >
                    Thu hoạch
                  </button>
                )}
                {plant.harvestData?.isHarvested && !plant.soldData?.isSold && (
                  <button
                    onClick={() => {
                      setSelectedPlant(plant);
                      setSellForm({
                        ...sellForm,
                        description: `${plant.variety} - Thu hoạch từ vườn ${selectedHouse?.name || ''}`
                      });
                      setShowSellModal(true);
                    }}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      background: '#3b82f6',
                      color: 'white',
                      border: 'none',
                      borderRadius: '0.5rem',
                      cursor: 'pointer',
                      fontWeight: '600'
                    }}
                  >
                    Đăng bán
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {plants.length === 0 && (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
          Không có cây trồng nào
        </div>
      )}

      {/* Harvest Modal */}
      {showHarvestModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '0.75rem',
            padding: '2rem',
            maxWidth: '500px',
            width: '90%'
          }}>
            <h3 style={{ marginTop: 0 }}>Thu hoạch: {selectedPlant?.name}</h3>
            <form onSubmit={handleHarvest}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Số lượng *</label>
                <input
                  type="number"
                  required
                  value={harvestForm.quantity}
                  onChange={(e) => setHarvestForm({ ...harvestForm, quantity: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Đơn vị</label>
                <select
                  value={harvestForm.unit}
                  onChange={(e) => setHarvestForm({ ...harvestForm, unit: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}
                >
                  <option value="kg">kg</option>
                  <option value="gram">gram</option>
                  <option value="bó">bó</option>
                  <option value="cái">cái</option>
                  <option value="túi">túi</option>
                </select>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Chất lượng</label>
                <select
                  value={harvestForm.quality}
                  onChange={(e) => setHarvestForm({ ...harvestForm, quality: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}
                >
                  <option value="excellent">Xuất sắc</option>
                  <option value="good">Tốt</option>
                  <option value="fair">Trung bình</option>
                  <option value="poor">Kém</option>
                </select>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Ghi chú</label>
                <textarea
                  value={harvestForm.notes}
                  onChange={(e) => setHarvestForm({ ...harvestForm, notes: e.target.value })}
                  rows={3}
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowHarvestModal(false)}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: '#f1f5f9',
                    border: 'none',
                    borderRadius: '0.5rem',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: '#eab308',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.5rem',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Thu hoạch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sell Modal */}
      {showSellModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '0.75rem',
            padding: '2rem',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            <h3 style={{ marginTop: 0 }}>Đăng bán: {selectedPlant?.name}</h3>
            <form onSubmit={handleSellToShop}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Giá bán (VNĐ) *</label>
                <input
                  type="number"
                  required
                  value={sellForm.price}
                  onChange={(e) => setSellForm({ ...sellForm, price: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}
                  placeholder="35000"
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Danh mục</label>
                <select
                  value={sellForm.category}
                  onChange={(e) => setSellForm({ ...sellForm, category: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}
                >
                  <option value="Rau lá">Rau lá</option>
                  <option value="Củ quả">Củ quả</option>
                  <option value="Củ">Củ</option>
                  <option value="Gia vị">Gia vị</option>
                  <option value="Trái cây">Trái cây</option>
                  <option value="Khác">Khác</option>
                </select>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Mô tả</label>
                <textarea
                  value={sellForm.description}
                  onChange={(e) => setSellForm({ ...sellForm, description: e.target.value })}
                  rows={3}
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>URL hình ảnh</label>
                <input
                  type="text"
                  value={sellForm.image}
                  onChange={(e) => setSellForm({ ...sellForm, image: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}
                  placeholder="https://example.com/image.jpg"
                />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowSellModal(false)}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: '#f1f5f9',
                    border: 'none',
                    borderRadius: '0.5rem',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.5rem',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Đăng bán
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
