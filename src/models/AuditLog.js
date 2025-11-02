/**
 * Audit Log Model
 * 
 * Records important system events for auditing purposes.
 * 
 * Fields:
 * - actorId: Reference to User who performed the action
 * - action: Type of action (e.g., 'quiz_attempt', 'quiz_graded', 'quiz_created')
 * - details: Additional information about the action (stored as object)
 * - at: Timestamp of the action
 */

const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  action: {
    type: String,
    required: true,
    index: true,
    // Common actions:
    // - 'quiz_attempt_started'
    // - 'quiz_attempt_submitted'
    // - 'quiz_graded'
    // - 'quiz_regraded'
    // - 'quiz_created'
    // - 'quiz_published'
    // - 'user_registered'
    // - 'user_login'
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
    // Flexible structure to store different types of action details
    // Examples:
    // - { quizId: ObjectId, attemptId: ObjectId }
    // - { quizId: ObjectId, status: 'published' }
    // - { userId: ObjectId }
  }
}, {
  timestamps: true,
  // Store 'at' as createdAt timestamp
});

// Indexes for faster queries
auditLogSchema.index({ actorId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ 'details.quizId': 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);

