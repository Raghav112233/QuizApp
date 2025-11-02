/**
 * User Model
 * 
 * Represents both students and admins in the system.
 * 
 * Fields:
 * - name: User's full name
 * - email: Unique email address (used for login)
 * - passwordHash: Bcrypt hashed password
 * - role: 'student' or 'admin'
 * - isActive: Account status (for soft deletes)
 * - refreshTokenHash: Hashed refresh token for logout tracking (optional)
 */

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address']
  },
  passwordHash: {
    type: String,
    required: [true, 'Password hash is required'],
    select: false // Exclude from queries by default, use .select('+passwordHash') when needed
  },
  role: {
    type: String,
    enum: ['student', 'admin'],
    default: 'student',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  refreshTokenHash: {
    type: String,
    default: null
    // Store hashed refresh token for logout/invalidation tracking
  }
}, {
  timestamps: true // Automatically adds createdAt and updatedAt fields
});

// Index for faster email lookups
userSchema.index({ email: 1 });

// Index for faster queries by role
userSchema.index({ role: 1 });

/**
 * Method to compare password with hash
 * @param {string} password - Plain text password
 * @returns {Promise<boolean>} - True if password matches
 */
userSchema.methods.comparePassword = async function(password) {
  return bcrypt.compare(password, this.passwordHash);
};

/**
 * Method to hash and save refresh token
 * @param {string} token - Plain refresh token
 */
userSchema.methods.setRefreshToken = async function(token) {
  if (token) {
    this.refreshTokenHash = await bcrypt.hash(token, 10);
  } else {
    this.refreshTokenHash = null;
  }
  await this.save();
};

/**
 * Method to compare refresh token
 * @param {string} token - Plain refresh token
 * @returns {Promise<boolean>}
 */
userSchema.methods.compareRefreshToken = async function(token) {
  if (!this.refreshTokenHash || !token) return false;
  return bcrypt.compare(token, this.refreshTokenHash);
};

// Transform output - remove sensitive fields by default
userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.refreshTokenHash;
  return obj;
};

module.exports = mongoose.model('User', userSchema);

