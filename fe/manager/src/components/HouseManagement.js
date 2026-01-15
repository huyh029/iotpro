import React, { useState, useEffect } from 'react';

const API_BASE_URL = 'http://localhost:5000';
const apiFetch = (path, options = {}) => fetch(`${API_BASE_URL}${path}`, options);

function HouseManagement() {
  const [houses, setHouses] = useState([]);
  const [devices, setDevices] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedHouse, setSelectedHouse] = useState(null);
  const [showDeviceModal, setShowDeviceModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  
  const [newHouse, setNewHouse] = useState({
    name: '',
    description: '',
    location: { address: '' },
    deviceIds: [],
    settings: {
      timezone: 'Asia/Ho_Chi_Minh',
      autoWatering: false,
      notifications: true
    }
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const [housesRes, devicesRes, usersRes] = await Promise.all([
        apiFetch('/api/houses', { headers }),
        apiFetch('/api/devices', { headers }),
        apiFetch('/api/users/my-users', { headers })
      ]);

      if (housesRes.ok) {
        const housesData = await housesRes.json();
        setHouses(housesData);
      }

      if (devicesRes.ok) {
        const devicesData = await devicesRes.json();
        setDevices(devicesData.devices || []);
      }

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData.users || []);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateHouse = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await apiFetch('/api/houses', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newHouse)
      });

      if (response.ok) {
        await fetchData();
        setShowCreateModal(false);
        setNewHouse({
          name: '',
          description: '',
          location: { address: '' },
          deviceIds: [],
          settings: {
            timezone: 'Asia/Ho_Chi_Minh',
            autoWatering: false,
            notifications: true
          }
        });
      }
    } catch (error) {
      console.error('Failed to create house:', error);
    }
  };

  const handleDeleteHouse = async (houseId) => {
    if (!window.confirm('Bạn có chắc muốn xóa vườn này?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await apiFetch(`/api/houses/${houseId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        await fetchData();
      }
    } catch (error) {
      console.error('Failed to delete house:', error);
    }
  };

  const handleAddDevice = async (deviceId) => {
    if (!selectedHouse) return;

    try {
      const token = localStorage.getItem('token');
      const response = await apiFetch(`/api/houses/${selectedHouse._id}/devices`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ deviceId })
      });

      if (response.ok) {
        await fetchData();
        setShowDeviceModal(false);
      }
    } catch (error) {
      console.error('Failed to add device:', error);
    }
  };

  const handleRemoveDevice = async (houseId, deviceId) => {
    if (!window.confirm('Bạn có chắc muốn xóa thiết bị khỏi vườn này?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await apiFetch(`/api/houses/${houseId}/devices/${deviceId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        await fetchData();
      }
    } catch (error) {
      console.error('Failed to remove device:', error);
    }
  };

  const handleAddMember = async (userId, role = 'viewer') => {
    if (!selectedHouse) return;

    try {
      const token = localStorage.getItem('token');
      const response = await apiFetch(`/api/houses/${selectedHouse._id}/members`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ userId, role })
      });

      if (response.ok) {
        await fetchData();
        setShowMemberModal(false);
      }
    } catch (error) {
      console.error('Failed to add member:', error);
    }
  };

  const handleRemoveMember = async (houseId, userId) => {
    if (!window.confirm('Bạn có chắc muốn xóa thành viên khỏi vườn này?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await apiFetch(`/api/houses/${houseId}/members/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        await fetchData();
      }
    } catch (error) {
      console.error('Failed to remove member:', error);
    }
  };

  const getAvailableDevices = () => {
    if (!selectedHouse) return devices;
    const houseDeviceIds = selectedHouse.deviceIds?.map(d => d._id || d) || [];
    return devices.filter(d => !houseDeviceIds.includes(d._id));
  };

  const getAvailableUsers = () => {
    if (!selectedHouse) return users;
    const houseMemberIds = selectedHouse.members?.map(m => m.userId._id || m.userId) || [];
    return users.filter(u => !houseMemberIds.includes(u._id));
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="dashboard-header" style={{ marginBottom: '2rem' }}>
        <div className="header-text">
          <h2 className="dashboard-title">Quản lý vườn</h2>
          <p className="dashboard-subtitle">Quản lý nhiều vườn và phân quyền truy cập</p>
        </div>
        <button 
          className="submit-button"
          onClick={() => setShowCreateModal(true)}
          style={{ padding: '0.75rem 1.5rem' }}
        >
          <span className="material-symbols-outlined" style={{ marginRight: '0.5rem' }}>add</span>
          Tạo vườn mới
        </button>
      </div>

      {/* Houses Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
        {houses.map(house => (
          <div key={house._id} style={{
            background: 'white',
            borderRadius: '0.75rem',
            padding: '1.5rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
          }}>
            {/* House Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', fontWeight: '700', color: '#0f172a' }}>
                  {house.name}
                </h3>
                <p style={{ margin: 0, fontSize: '0.875rem', color: '#64748b' }}>
                  {house.description || 'Không có mô tả'}
                </p>
              </div>
              <button
                onClick={() => handleDeleteHouse(house._id)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.5rem',
                  color: '#ef4444'
                }}
              >
                <span className="material-symbols-outlined">delete</span>
              </button>
            </div>

            {/* Location */}
            {house.location?.address && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: '#64748b', fontSize: '0.875rem' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>location_on</span>
                <span>{house.location.address}</span>
              </div>
            )}

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '0.5rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Thiết bị</div>
                <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a' }}>
                  {house.deviceIds?.length || 0}
                </div>
              </div>
              <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '0.5rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Thành viên</div>
                <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a' }}>
                  {house.members?.length || 0}
                </div>
              </div>
            </div>

            {/* Devices List */}
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>Thiết bị</h4>
                <button
                  onClick={() => {
                    setSelectedHouse(house);
                    setShowDeviceModal(true);
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '0.25rem',
                    color: '#3b82f6'
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>add_circle</span>
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {house.deviceIds?.slice(0, 3).map(device => (
                  <div key={device._id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.5rem',
                    background: '#f8fafc',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem'
                  }}>
                    <span>{device.name}</span>
                    <button
                      onClick={() => handleRemoveDevice(house._id, device._id)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '0.25rem',
                        color: '#ef4444'
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>close</span>
                    </button>
                  </div>
                ))}
                {(house.deviceIds?.length || 0) > 3 && (
                  <div style={{ fontSize: '0.75rem', color: '#64748b', textAlign: 'center' }}>
                    +{house.deviceIds.length - 3} thiết bị khác
                  </div>
                )}
                {(!house.deviceIds || house.deviceIds.length === 0) && (
                  <div style={{ fontSize: '0.875rem', color: '#94a3b8', textAlign: 'center', padding: '1rem' }}>
                    Chưa có thiết bị
                  </div>
                )}
              </div>
            </div>

            {/* Members List */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>Thành viên</h4>
                <button
                  onClick={() => {
                    setSelectedHouse(house);
                    setShowMemberModal(true);
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '0.25rem',
                    color: '#3b82f6'
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>person_add</span>
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {house.members?.slice(0, 3).map(member => (
                  <div key={member.userId._id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.5rem',
                    background: '#f8fafc',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem'
                  }}>
                    <div>
                      <div>{member.userId.fullName}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{member.role}</div>
                    </div>
                    <button
                      onClick={() => handleRemoveMember(house._id, member.userId._id)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '0.25rem',
                        color: '#ef4444'
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>close</span>
                    </button>
                  </div>
                ))}
                {(house.members?.length || 0) > 3 && (
                  <div style={{ fontSize: '0.75rem', color: '#64748b', textAlign: 'center' }}>
                    +{house.members.length - 3} thành viên khác
                  </div>
                )}
                {(!house.members || house.members.length === 0) && (
                  <div style={{ fontSize: '0.875rem', color: '#94a3b8', textAlign: 'center', padding: '1rem' }}>
                    Chưa có thành viên
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {houses.length === 0 && (
          <div style={{
            gridColumn: '1 / -1',
            textAlign: 'center',
            padding: '3rem',
            background: 'white',
            borderRadius: '0.75rem',
            border: '2px dashed #e2e8f0'
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: '4rem', color: '#cbd5e1', marginBottom: '1rem' }}>
              park
            </span>
            <h3 style={{ margin: '0 0 0.5rem 0', color: '#64748b' }}>Chưa có vườn nào</h3>
            <p style={{ margin: '0 0 1rem 0', color: '#94a3b8' }}>Tạo vườn đầu tiên để bắt đầu quản lý</p>
            <button 
              className="submit-button"
              onClick={() => setShowCreateModal(true)}
            >
              Tạo vườn mới
            </button>
          </div>
        )}
      </div>

      {/* Create House Modal */}
      {showCreateModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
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
            <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.5rem', fontWeight: '700' }}>Tạo vườn mới</h3>
            
            <form onSubmit={handleCreateHouse}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', fontSize: '0.875rem' }}>
                  Tên vườn *
                </label>
                <input
                  type="text"
                  required
                  value={newHouse.name}
                  onChange={(e) => setNewHouse({ ...newHouse, name: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.375rem',
                    fontSize: '1rem'
                  }}
                  placeholder="Vườn rau sạch"
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', fontSize: '0.875rem' }}>
                  Mô tả
                </label>
                <textarea
                  value={newHouse.description}
                  onChange={(e) => setNewHouse({ ...newHouse, description: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.375rem',
                    fontSize: '1rem',
                    minHeight: '80px'
                  }}
                  placeholder="Mô tả về vườn..."
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', fontSize: '0.875rem' }}>
                  Địa chỉ
                </label>
                <input
                  type="text"
                  value={newHouse.location.address}
                  onChange={(e) => setNewHouse({ 
                    ...newHouse, 
                    location: { ...newHouse.location, address: e.target.value }
                  })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.375rem',
                    fontSize: '1rem'
                  }}
                  placeholder="123 Đường ABC, TP.HCM"
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.375rem',
                    background: 'white',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="submit-button"
                  style={{ flex: 1, padding: '0.75rem' }}
                >
                  Tạo vườn
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Device Modal */}
      {showDeviceModal && selectedHouse && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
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
            <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.5rem', fontWeight: '700' }}>
              Thêm thiết bị vào {selectedHouse.name}
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {getAvailableDevices().map(device => (
                <div
                  key={device._id}
                  onClick={() => handleAddDevice(device._id)}
                  style={{
                    padding: '1rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.5rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.borderColor = '#3b82f6'}
                  onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e2e8f0'}
                >
                  <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>{device.name}</div>
                  <div style={{ fontSize: '0.875rem', color: '#64748b' }}>{device.deviceId}</div>
                </div>
              ))}
              {getAvailableDevices().length === 0 && (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                  Không có thiết bị khả dụng
                </div>
              )}
            </div>

            <button
              onClick={() => setShowDeviceModal(false)}
              style={{
                width: '100%',
                marginTop: '1.5rem',
                padding: '0.75rem',
                border: '1px solid #e2e8f0',
                borderRadius: '0.375rem',
                background: 'white',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showMemberModal && selectedHouse && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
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
            <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.5rem', fontWeight: '700' }}>
              Thêm thành viên vào {selectedHouse.name}
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {getAvailableUsers().map(user => (
                <div
                  key={user._id}
                  onClick={() => handleAddMember(user._id, 'viewer')}
                  style={{
                    padding: '1rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.5rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.borderColor = '#3b82f6'}
                  onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e2e8f0'}
                >
                  <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>{user.fullName}</div>
                  <div style={{ fontSize: '0.875rem', color: '#64748b' }}>{user.username}</div>
                </div>
              ))}
              {getAvailableUsers().length === 0 && (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                  Không có người dùng khả dụng
                </div>
              )}
            </div>

            <button
              onClick={() => setShowMemberModal(false)}
              style={{
                width: '100%',
                marginTop: '1.5rem',
                padding: '0.75rem',
                border: '1px solid #e2e8f0',
                borderRadius: '0.375rem',
                background: 'white',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default HouseManagement;
