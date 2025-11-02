/**
 * Attempt Model
 * 
 * Represents a student's attempt at a quiz.
 * 
 * Fields:
 * - quizId: Reference to Quiz
 * - userId: Reference to User (student)
 * - startedAt: When attempt started
 * - finishedAt: When attempt was submitted
 * - durationSeconds: Total duration in seconds
 * - answers: Array of answer objects
 * - totalScore: Calculated total score
 * - maxScore: Maximum possible score
 * - graded: Whether attempt has been graded
 * - grader: Admin who graded (if manual grading was needed)
 */

const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  questionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question',
    required: true
  },
  answer: {
    // Matches question type:
    // - 'single': string
    // - 'multi': array of strings
    // - 'short': string
    // - 'numeric': number
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  isCorrect: {
    type: Boolean,
    default: null // null means not graded yet
  },
  score: {
    type: Number,
    default: 0
  },
  gradedAt: {
    type: Date,
    default: null
  },
  gradedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  feedback: {
    type: String,
    default: ''
  },
  autosaved: {
    type: Boolean,
    default: false // Track if answer was autosaved
  }
}, { _id: false });

const attemptSchema = new mongoose.Schema({
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  startedAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  finishedAt: {
    type: Date,
    default: null // null means attempt is in progress
  },
  durationSeconds: {
    type: Number,
    default: 0
  },
  answers: {
    type: [answerSchema],
    default: []
  },
  totalScore: {
    type: Number,
    default: 0
  },
  maxScore: {
    type: Number,
    default: 0
  },
  graded: {
    type: Boolean,
    default: false
  },
  grader: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null // Admin who graded (for manual grading)
  }
}, {
  timestamps: true
});

// Compound index for faster queries
attemptSchema.index({ userId: 1, quizId: 1 });
attemptSchema.index({ quizId: 1, finishedAt: -1 });
attemptSchema.index({ userId: 1, finishedAt: -1 });

/**
 * Calculate duration in seconds
 */
attemptSchema.methods.calculateDuration = function() {
  if (!this.finishedAt) {
    // If not finished, calculate duration so far
    this.durationSeconds = Math.floor((new Date() - this.startedAt) / 1000);
  } else {
    this.durationSeconds = Math.floor((this.finishedAt - this.startedAt) / 1000);
  }
  return this.durationSeconds;
};

/**
 * Check if attempt is in progress
 */
attemptSchema.methods.isInProgress = function() {
  return !this.finishedAt;
};

module.exports = mongoose.model('Attempt', attemptSchema);

