const express = require('express');
const { check, validationResult } = require('express-validator');
const { registerDoctor, registerPatient, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Middleware to evaluate validation errors
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, error: errors.array()[0].msg });
  }
  next();
};

router.post(
  '/register/doctor',
  [
    check('name', 'Name is required').notEmpty().trim(),
    check('email', 'Please include a valid email address').isEmail().normalizeEmail(),
    check('password', 'Password must be at least 6 characters').isLength({ min: 6 }),
    check('specialization', 'Specialization is required').notEmpty().trim(),
    check('clinicName', 'Clinic Name is required').notEmpty().trim(),
    check('avgConsultationTime', 'Average consultation time must be a positive number').optional().isInt({ min: 1 })
  ],
  validateRequest,
  registerDoctor
);

router.post(
  '/register/patient',
  [
    check('name', 'Name is required').notEmpty().trim(),
    check('email', 'Please include a valid email address').isEmail().normalizeEmail(),
    check('password', 'Password must be at least 6 characters').isLength({ min: 6 }),
    check('phone', 'Phone number is required').notEmpty().trim()
  ],
  validateRequest,
  registerPatient
);

router.post(
  '/login',
  [
    check('email', 'Please include a valid email address').isEmail().normalizeEmail(),
    check('password', 'Password is required').exists()
  ],
  validateRequest,
  login
);

router.get('/me', protect, getMe);

module.exports = router;
