/**
 * Script cập nhật schema plants trong MongoDB
 * Thêm harvestData và soldData cho các plants hiện có
 */

require('dotenv').config();
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/smart_garden';

async function updatePlantsSchema() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;
    const plantsCollection = db.collection('plants');

    // 1. Thêm harvestData mặc định cho plants chưa có
    const result1 = await plantsCollection.updateMany(
      { harvestData: { $exists: false } },
      {
        $set: {
          harvestData: {
            isHarvested: false,
            harvestDate: null,
            quantity: 0,
            unit: 'kg',
            quality: 'good',
            notes: ''
          }
        }
      }
    );
    console.log(`Updated ${result1.modifiedCount} plants with harvestData`);

    // 2. Thêm soldData mặc định cho plants chưa có
    const result2 = await plantsCollection.updateMany(
      { soldData: { $exists: false } },
      {
        $set: {
          soldData: {
            isSold: false,
            soldDate: null,
            soldQuantity: 0,
            pricePerUnit: 0,
            totalRevenue: 0,
            shopProductId: null
          }
        }
      }
    );
    console.log(`Updated ${result2.modifiedCount} plants with soldData`);

    // 3. Đảm bảo isActive = true cho tất cả plants
    const result3 = await plantsCollection.updateMany(
      { isActive: { $exists: false } },
      { $set: { isActive: true } }
    );
    console.log(`Updated ${result3.modifiedCount} plants with isActive`);

    // 4. Cập nhật plants có growthProgress >= 90 nhưng chưa harvest
    const result4 = await plantsCollection.updateMany(
      { 
        growthProgress: { $gte: 90 },
        'harvestData.isHarvested': false,
        growthStage: { $ne: 'harvest' }
      },
      { $set: { growthStage: 'harvest' } }
    );
    console.log(`Updated ${result4.modifiedCount} plants to harvest stage`);

    // 5. Hiển thị tổng quan
    const stats = await plantsCollection.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: { $sum: { $cond: ['$isActive', 1, 0] } },
          harvested: { $sum: { $cond: ['$harvestData.isHarvested', 1, 0] } },
          sold: { $sum: { $cond: ['$soldData.isSold', 1, 0] } }
        }
      }
    ]).toArray();

    console.log('\n=== Plants Statistics ===');
    if (stats.length > 0) {
      console.log(`Total plants: ${stats[0].total}`);
      console.log(`Active plants: ${stats[0].active}`);
      console.log(`Harvested plants: ${stats[0].harvested}`);
      console.log(`Sold plants: ${stats[0].sold}`);
    }

    // 6. Hiển thị sample plant
    const samplePlant = await plantsCollection.findOne({});
    if (samplePlant) {
      console.log('\n=== Sample Plant ===');
      console.log(JSON.stringify(samplePlant, null, 2));
    }

    console.log('\n✅ Schema update completed!');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

updatePlantsSchema();
