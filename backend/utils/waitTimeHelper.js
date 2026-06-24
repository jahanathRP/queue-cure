const Consultation = require('../models/Consultation');

/**
 * Calculates the dynamic average consultation time based on the last 10 completed consultations.
 * @param {string} doctorId - Doctor ID
 * @param {number} fallbackTime - Default average consultation time of the doctor
 * @returns {Promise<number>} Average time in minutes
 */
const getDynamicAverageTime = async (doctorId, fallbackTime) => {
  try {
    const consultations = await Consultation.find({
      doctorId,
      endTime: { $exists: true }
    })
      .sort({ endTime: -1 })
      .limit(10);

    if (consultations.length === 0) {
      return fallbackTime;
    }

    const sum = consultations.reduce((total, c) => {
      const dur = c.duration || (new Date(c.endTime) - new Date(c.startTime)) / (60 * 1000);
      return total + dur;
    }, 0);

    return Math.max(1, Math.round(sum / consultations.length));
  } catch (error) {
    console.error('Error calculating dynamic average time:', error);
    return fallbackTime;
  }
};

module.exports = { getDynamicAverageTime };
