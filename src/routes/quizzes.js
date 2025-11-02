/**
 * Quiz Routes
 * 
 * GET    /api/v1/quizzes - Get all quizzes
 * GET    /api/v1/quizzes/:id - Get quiz by ID
 * POST   /api/v1/quizzes - Create quiz (admin only)
 * PUT    /api/v1/quizzes/:id - Update quiz (admin only)
 * DELETE /api/v1/quizzes/:id - Delete quiz (admin only)
 * POST   /api/v1/quizzes/:id/publish - Publish/unpublish quiz (admin only)
 */

const express = require('express');
const router = express.Router();
const quizController = require('../controllers/quizController');
const attemptController = require('../controllers/attemptController');
const { authenticate, requireAdmin } = require('../middleware/auth');

// Public/authenticated routes
router.get('/', authenticate, quizController.getAllQuizzes);
router.get('/:id', authenticate, quizController.getQuizById);
router.post('/:id/start', authenticate, attemptController.startAttempt);

// Admin-only routes
router.post('/', authenticate, requireAdmin, quizController.createQuiz);
router.put('/:id', authenticate, requireAdmin, quizController.updateQuiz);
router.delete('/:id', authenticate, requireAdmin, quizController.deleteQuiz);
router.post('/:id/publish', authenticate, requireAdmin, quizController.publishQuiz);

module.exports = router;

