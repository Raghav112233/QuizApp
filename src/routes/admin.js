/**
 * Admin Routes
 * 
 * GET /api/v1/admin/quizzes/:id/stats - Get quiz statistics (admin only)
 * GET /api/v1/admin/exports/quizzes/:id/csv - Export quiz attempts as CSV (admin only)
 * GET /api/v1/admin/students/:userId/reports - Get student reports (admin only)
 */

const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, requireAdmin } = require('../middleware/auth');

// All admin routes require authentication and admin role
router.get('/quizzes/:id/stats', authenticate, requireAdmin, adminController.getQuizStats);
router.get('/exports/quizzes/:id/csv', authenticate, requireAdmin, adminController.exportQuizCSV);
router.get('/students/:userId/reports', authenticate, requireAdmin, adminController.getStudentReports);

module.exports = router;

