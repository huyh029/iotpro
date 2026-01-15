/**
 * Script migrate dữ liệu từ harvest sang harvestData
 */

require('dotenv').config();
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/smart_garden';

async function migrateHarvestData() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;
    const plantsCollection = db.collection('plants');

    // 1. Migrate từ harvest sang harvestData
    const plantsWithOldHarvest = await plantsCollection.find({
      'harvest.isHarvested': true
    }).toArray();

    console.log(`Found ${plantsWithOldHarvest.length} plants with old harvest data`);

    for (const plant of plantsWithOldHarvest) {
      await plantsCollection.updateOne(
        { _id: plant._id },
        {
          $set: {
            'harvestData.isHarvested': plant.harvest.isHarvested || false,
            'harvestData.harvestDate': plant.harvest.harvestDate || null,
            'harvestData.quantity': plant.harvest.quantity || 0,
            'harvestData.unit': plant.harvest.unit || 'kg',
            'harvestData.quality': plant.harvest.quality || 'good',
            'harvestData.notes': plant.harvest.notes || '',
            'soldData.isSold': plant.harvest.soldToShop || false,
            'soldData.soldDate': plant.harvest.soldToShop ? new Date() : null
          }
        }
      );
      console.log(`Migrated: ${plant.name}`);
    }

    // 2. Hiển thị kết quả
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

    console.log('\n=== Plants Statistics After Migration ===');
    if (stats.length > 0) {
      console.log(`Total plants: ${stats[0].total}`);
      console.log(`Active plants: ${stats[0].active}`);
      console.log(`Harvested plants: ${stats[0].harvested}`);
      console.log(`Sold plants: ${stats[0].sold}`);
    }

    console.log('\n✅ Migration completed!');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

migrateHarvestData();
