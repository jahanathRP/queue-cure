const Token = require('../models/Token');
const Doctor = require('../models/Doctor');
const { getDynamicAverageTime } = require('../utils/waitTimeHelper');

// Helper to anonymize patient names for public endpoints (HIPAA/privacy compliance)
const anonymizeName = (name) => {
  if (!name) return 'Patient';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0];
  }
  // Return "Firstname LastInitial." (e.g., "John Doe" -> "John D.")
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
};

// Fetch public doctors list
exports.getDoctorsList = async (req, res, next) => {
  try {
    const doctors = await Doctor.find().populate('userId', 'name email');
    res.status(200).json({ success: true, data: doctors });
  } catch (error) {
    next(error);
  }
};

exports.getDoctorQueueStatus = async (req, res, next) => {
  try {
    const { doctorId } = req.params;

    const doctor = await Doctor.findById(doctorId).populate('userId', 'name');
    if (!doctor) {
      return res.status(404).json({ success: false, error: 'Doctor not found' });
    }

    const avgTime = await getDynamicAverageTime(doctor._id, doctor.avgConsultationTime);

    // Get currently consulting token
    const currentToken = await Token.findOne({
      doctorId,
      status: 'in_consultation'
    }).populate({
      path: 'patientId',
      populate: { path: 'userId', select: 'name' }
    });

    // Get list of waiting tokens
    const waitingList = await Token.find({
      doctorId,
      status: 'waiting'
    })
      .sort({ queuePosition: 1 })
      .populate({
        path: 'patientId',
        populate: { path: 'userId', select: 'name' }
      });

    // Count today's total tokens
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const totalToday = await Token.countDocuments({
      doctorId,
      createdAt: { $gte: startOfDay }
    });

    res.status(200).json({
      success: true,
      data: {
        doctorId: doctor._id,
        doctorName: doctor.userId.name,
        clinicName: doctor.clinicName,
        isPaused: doctor.isPaused,
        avgConsultationTime: avgTime,
        totalPatientsToday: totalToday,
        currentToken: currentToken ? {
          id: currentToken._id,
          tokenNumber: currentToken.tokenNumber,
          patientName: anonymizeName(currentToken.patientId.userId.name),
          emergency: currentToken.emergency
        } : null,
        waitingPatientsCount: waitingList.length,
        waitingList: waitingList.map(t => ({
          id: t._id,
          tokenNumber: t.tokenNumber,
          patientName: anonymizeName(t.patientId.userId.name),
          queuePosition: t.queuePosition,
          emergency: t.emergency,
          estimatedWaitTime: t.queuePosition * avgTime
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};
