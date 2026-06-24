const express = require('express');
const { getDoctorQueueStatus, getDoctorsList } = require('../controllers/queueController');

const router = express.Router();

// Public route to view lists of available doctors
router.get('/doctors', getDoctorsList);

// Public route to view status of a clinic queue
router.get('/status/:doctorId', getDoctorQueueStatus);

module.exports = router;
