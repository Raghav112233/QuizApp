/**
 * Authentication Routes
 * 
 * POST /api/v1/auth/register - Register new student
 * POST /api/v1/auth/login - Login user
 * POST /api/v1/auth/refresh - Refresh access token
 * POST /api/v1/auth/logout - Logout user (requires authentication)
 */

const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

// Public routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/refresh', authController.refresh);

// Protected route (requires authentication)
router.post('/logout', authenticate, authController.logout);

module.exports = router;

