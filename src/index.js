/**
 * University Quiz Platform - Main Server Entry Point
 * 
 * This file starts the Express server and loads all configurations.
 * 
 * MANUAL SETUP REQUIRED:
 * 1. Copy .env.example to .env
 * 2. Fill in all required environment variables (see .env.example)
 * 3. Generate JWT secrets using the command shown in .env.example
 * 4. Set up MongoDB connection (local or Atlas)
 * 5. Run: npm install
 * 6. Run: npm run dev (for development) or npm start (for production)
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const connectDB = require('./db/connect');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const quizRoutes = require('./routes/quizzes');
const attemptRoutes = require('./routes/attempts');
const adminRoutes = require('./routes/admin');

// Initialize Express app
const app = express();

// Middleware
const PORT = process.env.PORT || 4000;
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || `http://localhost:${PORT}`,
  credentials: true // Allow cookies to be sent
}));
app.use(express.json()); // Parse JSON request bodies
app.use(cookieParser()); // Parse cookies
app.use(express.static('src/public')); // Serve static files from public folder

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/quizzes', quizRoutes);
app.use('/api/v1/attempts', attemptRoutes);
app.use('/api/v1/admin', adminRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server only after database connection

// MANUAL CHECKPOINT: Verify environment variables are loaded
const requiredEnvVars = ['MONGO_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.error('\n❌ MISSING REQUIRED ENVIRONMENT VARIABLES:');
  missingVars.forEach(varName => console.error(`   - ${varName}`));
  console.error('\n📋 ACTION REQUIRED:');
  console.error('   1. Copy .env.example to .env');
  console.error('   2. Fill in all required variables');
  console.error('   3. For JWT secrets, run: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
  console.error('   4. Restart the server\n');
  process.exit(1);
}

console.log('✅ Environment variables loaded');
console.log(`   PORT: ${PORT}`);
console.log(`   MONGO_URI: ${process.env.MONGO_URI ? '✅ Set' : '❌ Missing'}`);
console.log(`   JWT_ACCESS_SECRET: ${process.env.JWT_ACCESS_SECRET ? '✅ Set' : '❌ Missing'}`);
console.log(`   JWT_REFRESH_SECRET: ${process.env.JWT_REFRESH_SECRET ? '✅ Set' : '❌ Missing'}`);

// Connect to database and start server
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`\n🚀 Server running on http://localhost:${PORT}`);
      console.log(`📁 Static files served from: src/public`);
      console.log(`\n📝 NEXT STEPS:`);
      console.log(`   1. Open http://localhost:${PORT} in your browser`);
      console.log(`   2. Register a student account or create an admin (see README.md)`);
      console.log(`   3. Test the API endpoints (see tests/manual.md)\n`);
    });
  })
  .catch((error) => {
    console.error('\n❌ Failed to start server:', error.message);
    console.error('\n📋 TROUBLESHOOTING:');
    console.error('   - Check MongoDB is running (local) or Atlas connection string is correct');
    console.error('   - Verify MONGO_URI in .env file');
    console.error('   - See README.md for detailed setup instructions\n');
    process.exit(1);
  });

