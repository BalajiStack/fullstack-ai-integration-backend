const express = require('express');
const router = express.Router();
const User = require('../models/User.model');
const { authMiddleware } = require('../middleware/auth');
const { validate, authSchemas, userSchemas } = require('../middleware/validation');
const { APIError } = require('../middleware/errorHandler');

/**
 * @route   GET /api/v1/users/profile
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/profile', authMiddleware, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      throw new APIError('User not found', 404);
    }
    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/v1/users/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile', authMiddleware, validate(authSchemas.updateProfile), async (req, res, next) => {
  try {
    const { name, avatar } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (avatar !== undefined) updates.avatar = avatar;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      throw new APIError('User not found', 404);
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/v1/users/account
 * @desc    Delete user account
 * @access  Private
 */
router.delete('/account', authMiddleware, async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.user.id);
    if (!user) {
      throw new APIError('User not found', 404);
    }
    res.status(200).json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/v1/users/usage
 * @desc    Get AI usage statistics for current user
 * @access  Private
 */
router.get('/usage', authMiddleware, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('aiUsage');
    if (!user) {
      throw new APIError('User not found', 404);
    }
    res.status(200).json({
      success: true,
      data: user.aiUsage
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;