/**
 * Audit Logger Utility
 * 
 * Helper functions to log important system events.
 */

const AuditLog = require('../models/AuditLog');

/**
 * Log an audit event
 * @param {string} actorId - User ID who performed the action
 * @param {string} action - Type of action
 * @param {object} details - Additional details about the action
 */
const logEvent = async (actorId, action, details = {}) => {
  try {
    await AuditLog.create({
      actorId,
      action,
      details
    });
  } catch (error) {
    // Don't throw error - audit logging should not break main functionality
    console.error('Failed to log audit event:', error);
  }
};

module.exports = {
  logEvent
};

