/**
 * Attempt Routes
 * 
 * POST /api/v1/quizzes/:id/start - Start a new quiz attempt
 * POST /api/v1/attempts/:attemptId/answer - Save answer (autosave)
 * POST /api/v1/attempts/:attemptId/submit - Submit attempt
 * GET  /api/v1/attempts/:attemptId - Get attempt details
 * GET  /api/v1/users/:userId/attempts - Get user's attempts
 */

const express = require('express');
const router = express.Router();
const attemptController = require('../controllers/attemptController');
const { authenticate } = require('../middleware/auth');

// Start attempt route (on quizzes)
// This will be handled in quiz routes, but we'll export the controller

// Attempt routes
router.post('/:attemptId/answer', authenticate, attemptController.saveAnswer);
router.post('/:attemptId/submit', authenticate, attemptController.submitAttempt);
router.get('/:attemptId', authenticate, attemptController.getAttempt);
router.get('/users/:userId/attempts', authenticate, attemptController.getUserAttempts);

module.exports = router;

