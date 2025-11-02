/**
 * User Routes
 * 
 * GET /api/v1/users/me - Get current user profile (requires authentication)
 */

const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');

// Get current user profile
router.get('/me', authenticate, userController.getCurrentUser);

module.exports = router;

