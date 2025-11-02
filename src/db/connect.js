/**
 * MongoDB Connection Module
 * 
 * This file handles the connection to MongoDB database.
 * 
 * MANUAL SETUP REQUIRED:
 * 1. Choose MongoDB option:
 *    A) Local MongoDB:
 *       - Install MongoDB: https://www.mongodb.com/try/download/community
 *       - Start MongoDB service
 *       - Set MONGO_URI=mongodb://localhost:27017/quizapp in .env
 *    B) MongoDB Atlas (cloud):
 *       - Create account at https://www.mongodb.com/cloud/atlas
 *       - Create a cluster (free tier available)
 *       - Create database user and set password
 *       - Whitelist your IP address (0.0.0.0/0 for development)
 *       - Copy connection string to MONGO_URI in .env
 * 
 * 2. Test connection by running the server
 */

const mongoose = require('mongoose');

/**
 * Connect to MongoDB database
 * @returns {Promise<void>}
 */
const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI;

    if (!mongoURI) {
      throw new Error('MONGO_URI is not defined in environment variables');
    }

    console.log('\n📦 Attempting to connect to MongoDB...');
    console.log(`   URI: ${mongoURI.replace(/\/\/[^:]+:[^@]+@/, '//***:***@')}`); // Hide credentials in log

    // MongoDB connection options
    const options = {
      // Remove deprecated options - Mongoose 6+ handles these automatically
      useNewUrlParser: true,
      useUnifiedTopology: true,
    };

    // Connect to MongoDB
    await mongoose.connect(mongoURI, options);

    console.log('✅ MongoDB connected successfully');

    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('📦 MongoDB connection closed');
      process.exit(0);
    });

  } catch (error) {
    console.error('\n❌ MongoDB connection failed:', error.message);
    console.error('\n📋 TROUBLESHOOTING STEPS:');
    
    if (error.message.includes('authentication')) {
      console.error('   - Check database username and password in MONGO_URI');
      console.error('   - Verify database user has read/write permissions');
    } else if (error.message.includes('timeout')) {
      console.error('   - Check internet connection (for Atlas)');
      console.error('   - Verify IP address is whitelisted in Atlas');
      console.error('   - Check MongoDB service is running (for local)');
    } else if (error.message.includes('ENOTFOUND')) {
      console.error('   - Verify MongoDB hostname in MONGO_URI');
      console.error('   - Check network connectivity');
    } else {
      console.error('   - Verify MONGO_URI format is correct');
      console.error('   - Check MongoDB server is accessible');
    }
    
    console.error('   - Local MongoDB: mongodb://localhost:27017/quizapp');
    console.error('   - Atlas format: mongodb+srv://username:password@cluster.mongodb.net/quizapp\n');
    
    throw error;
  }
};

module.exports = connectDB;

