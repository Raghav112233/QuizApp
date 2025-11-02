/**
 * Create Admin User Script
 * 
 * MANUAL SETUP REQUIRED:
 * This script prompts for admin credentials and creates an admin user.
 * 
 * Usage:
 *   node scripts/create-admin.js
 * 
 * The script will prompt you for:
 * - Email
 * - Password
 * - Confirm Password
 * 
 * IMPORTANT: Keep admin credentials secure!
 */

require('dotenv').config();
const readline = require('readline');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../src/models/User');

// Setup readline interface for user input
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Helper function to prompt for input
function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

// Helper function to hide password input (simple version)
function questionHidden(prompt) {
  return new Promise((resolve) => {
    process.stdout.write(prompt);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding('utf8');

    let input = '';
    process.stdin.on('data', (char) => {
      char = char.toString();

      switch (char) {
        case '\n':
        case '\r':
        case '\u0004':
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdout.write('\n');
          resolve(input);
          break;
        case '\u0003':
          process.exit();
          break;
        case '\u007f': // Backspace
          if (input.length > 0) {
            input = input.slice(0, -1);
            process.stdout.write('\b \b');
          }
          break;
        default:
          input += char;
          process.stdout.write('*');
          break;
      }
    });
  });
}

/**
 * Main function to create admin user
 */
async function createAdmin() {
  try {
    console.log('\n📝 CREATE ADMIN USER\n');
    console.log('⚠️  MANUAL CHECKPOINT: Admin User Creation\n');

    // Check if MONGO_URI is set
    if (!process.env.MONGO_URI) {
      console.error('❌ ERROR: MONGO_URI not found in environment variables');
      console.error('📋 ACTION REQUIRED:');
      console.error('   1. Copy .env.example to .env');
      console.error('   2. Set MONGO_URI in .env file');
      console.error('   3. Run this script again\n');
      process.exit(1);
    }

    console.log('✅ MONGO_URI found in environment');
    console.log(`   URI: ${process.env.MONGO_URI.replace(/\/\/[^:]+:[^@]+@/, '//***:***@')}\n`);

    // Connect to database
    console.log('📦 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Connected to MongoDB\n');

    // Get admin details from user
    console.log('Please provide admin user details:');
    const name = await question('Full Name: ');
    
    if (!name || name.trim().length < 2) {
      console.error('❌ Name must be at least 2 characters');
      process.exit(1);
    }

    const email = await question('Email: ');
    
    if (!email || !email.includes('@')) {
      console.error('❌ Invalid email address');
      process.exit(1);
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      console.error(`❌ User with email ${email} already exists`);
      console.error('   If you want to make this user an admin, update the database directly.');
      process.exit(1);
    }

    const password = await questionHidden('Password: ');
    
    if (!password || password.length < 6) {
      console.error('❌ Password must be at least 6 characters');
      process.exit(1);
    }

    const confirmPassword = await questionHidden('Confirm Password: ');

    if (password !== confirmPassword) {
      console.error('❌ Passwords do not match');
      process.exit(1);
    }

    // Hash password
    console.log('\n🔐 Hashing password...');
    const passwordHash = await bcrypt.hash(password, 10);

    // Create admin user
    console.log('👤 Creating admin user...');
    const admin = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: 'admin',
      isActive: true
    });

    console.log('\n✅ Admin user created successfully!');
    console.log('\n📋 Admin Details:');
    console.log(`   ID: ${admin._id}`);
    console.log(`   Name: ${admin.name}`);
    console.log(`   Email: ${admin.email}`);
    console.log(`   Role: ${admin.role}`);
    console.log('\n⚠️  IMPORTANT: Save these credentials securely!\n');

    // Close database connection
    await mongoose.connection.close();
    console.log('📦 Database connection closed\n');

  } catch (error) {
    console.error('\n❌ Error creating admin user:', error.message);
    if (error.code === 11000) {
      console.error('   Email already exists in database');
    }
    process.exit(1);
  } finally {
    rl.close();
  }
}

// Run the script
createAdmin();

