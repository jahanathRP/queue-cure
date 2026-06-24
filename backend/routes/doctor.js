const express = require('express');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  getDashboardData,
  callNextPatient,
  addEmergencyPatient,
  toggleQueueState,
  getAnalytics
} = require('../controllers/doctorController');

const router = express.Router();

// Apply auth protection and restrict to doctor role for all routes in this file
router.use(protect);
router.use(authorizeRoles('doctor'));

router.get('/dashboard', getDashboardData);
router.post('/call-next', callNextPatient);
router.post('/emergency', addEmergencyPatient);
router.post('/toggle-queue', toggleQueueState);
router.get('/analytics', getAnalytics);

module.exports = router;
