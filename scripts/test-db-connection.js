/**
 * Quick MongoDB Connection Test Script
 * 
 * This script tests if your MONGO_URI connection string works.
 * 
 * Usage:
 *   node scripts/test-db-connection.js
 */

require('dotenv').config();
const mongoose = require('mongoose');

async function testConnection() {
  try {
    console.log('\n🧪 Testing MongoDB Connection...\n');

    // Check if MONGO_URI is set
    if (!process.env.MONGO_URI) {
      console.error('❌ ERROR: MONGO_URI not found in environment variables');
      console.error('\n📋 ACTION REQUIRED:');
      console.error('   1. Make sure .env file exists');
      console.error('   2. Add MONGO_URI to .env file');
      console.error('   3. Example: MONGO_URI=mongodb://localhost:27017/quizapp\n');
      process.exit(1);
    }

    const mongoURI = process.env.MONGO_URI;
    
    // Show masked URI (hide credentials)
    const maskedURI = mongoURI.replace(/\/\/[^:]+:[^@]+@/, '//***:***@');
    console.log(`📦 Connection String: ${maskedURI}`);
    console.log('   Attempting to connect...\n');

    // Connect to MongoDB
    await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000 // 5 second timeout
    });

    console.log('✅ SUCCESS: Connected to MongoDB!\n');
    
    // Get database name
    const dbName = mongoose.connection.db.databaseName;
    console.log(`📊 Database Name: ${dbName}`);
    
    // List collections (if any exist)
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log(`📁 Collections: ${collections.length}`);
    if (collections.length > 0) {
      console.log('   Existing collections:');
      collections.forEach(col => {
        console.log(`     - ${col.name}`);
      });
    } else {
      console.log('   (No collections yet - this is normal for a new database)');
    }

    console.log('\n✅ Connection test PASSED!\n');
    console.log('🎉 Your MongoDB connection is working correctly.');
    console.log('   You can proceed to create the admin user.\n');

    // Close connection
    await mongoose.connection.close();
    console.log('📦 Connection closed.\n');

  } catch (error) {
    console.error('\n❌ CONNECTION FAILED!\n');
    console.error(`Error: ${error.message}\n`);

    // Provide helpful troubleshooting based on error type
    if (error.message.includes('authentication')) {
      console.error('🔍 TROUBLESHOOTING:');
      console.error('   - Check database username and password in MONGO_URI');
      console.error('   - Verify database user has read/write permissions\n');
    } else if (error.message.includes('timeout') || error.message.includes('ECONNREFUSED')) {
      console.error('🔍 TROUBLESHOOTING:');
      console.error('   - Is MongoDB running?');
      console.error('   - For local MongoDB:');
      console.error('     Windows: Check MongoDB service in Services panel');
      console.error('     macOS/Linux: Run "sudo systemctl start mongod" or "mongod"');
      console.error('   - For MongoDB Atlas:');
      console.error('     Check if cluster is active');
      console.error('     Verify IP address is whitelisted (0.0.0.0/0 for development)');
      console.error('     Check internet connection\n');
    } else if (error.message.includes('ENOTFOUND')) {
      console.error('🔍 TROUBLESHOOTING:');
      console.error('   - Check hostname in MONGO_URI');
      console.error('   - Verify network connectivity');
      console.error('   - For Atlas: Verify cluster connection string\n');
    } else {
      console.error('🔍 TROUBLESHOOTING:');
      console.error('   - Verify MONGO_URI format is correct');
      console.error('   - Local format: mongodb://localhost:27017/quizapp');
      console.error('   - Atlas format: mongodb+srv://username:password@cluster.mongodb.net/quizapp');
      console.error('   - Check MongoDB server is accessible\n');
    }

    process.exit(1);
  }
}

// Run the test
testConnection();

