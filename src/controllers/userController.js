/**
 * User Controller
 * 
 * Handles user-related operations.
 */

const User = require('../models/User');

/**
 * Get current user profile
 */
const getCurrentUser = async (req, res) => {
  try {
    // User is already attached by authenticate middleware
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
};

module.exports = {
  getCurrentUser
};

