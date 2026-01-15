const House = require('../models/House');

exports.getHouses = async (userId, role) => {
  let query = {};
  
  // Manager chỉ thấy houses do mình tạo
  if (role === 'manager') {
    query.managerId = userId;
  }
  // Superadmin thấy tất cả
  
  const houses = await House.find(query)
    .populate('managerId', 'username fullName email')
    .populate('deviceIds', 'deviceId name location status')
    .sort({ createdAt: -1 });
  return houses;
};

exports.createHouse = async (data) => {
  const house = new House(data);
  await house.save();
  return house;
};

exports.updateHouse = async (houseId, data) => {
  const house = await House.findByIdAndUpdate(houseId, data, { new: true });
  return house;
};

exports.addMember = async (houseId, data) => {
  const house = await House.findById(houseId);
  if (!house) throw new Error('House not found');
  
  house.members.push({
    userId: data.userId,
    role: data.role || 'viewer',
    addedAt: new Date()
  });
  await house.save();
  return house;
};

exports.deleteMember = async (houseId, userId) => {
  const house = await House.findById(houseId);
  if (!house) throw new Error('House not found');
  
  house.members = house.members.filter(m => m.userId.toString() !== userId);
  await house.save();
  return house;
};

exports.getEvents = async (houseId) => {
  // TODO: Implement events from database
  return [];
};
