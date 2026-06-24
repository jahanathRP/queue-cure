const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Try connecting to the user's local/configured URI with a 2000ms timeout
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 2000
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.warn('\n⚠️ Local/Configured MongoDB connection failed. Initializing In-Memory MongoDB Fallback...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongoServer = await MongoMemoryServer.create();
      const mongoUri = mongoServer.getUri();
      
      const conn = await mongoose.connect(mongoUri);
      console.log(`=======================================================`);
      console.log(`✅ In-Memory MongoDB Server Started and Connected!`);
      console.log(`   URI: ${mongoUri}`);
      console.log(`   (Note: Data will persist only as long as the server is running)`);
      console.log(`=======================================================`);
      
      // Auto-seed the database so it's fully populated and functional immediately
      console.log('🌱 Auto-seeding database in progress...');
      const { seedData } = require('../seed');
      await seedData();
      console.log('✅ Auto-seeding completed successfully!');
    } catch (memError) {
      console.error('❌ Failed to initialize in-memory MongoDB fallback server:', memError.message);
      process.exit(1);
    }
  }
};

module.exports = connectDB;
