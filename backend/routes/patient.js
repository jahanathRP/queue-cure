const express = require('express');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  getAvailableDoctors,
  bookToken,
  getDashboardData,
  cancelToken
} = require('../controllers/patientController');

const router = express.Router();

// Apply auth protection and restrict to patient role
router.use(protect);
router.use(authorizeRoles('patient'));

router.get('/doctors', getAvailableDoctors);
router.post('/book', bookToken);
router.get('/dashboard', getDashboardData);
router.post('/cancel', cancelToken);

module.exports = router;
