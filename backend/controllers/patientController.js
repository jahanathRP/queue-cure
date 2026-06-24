const Token = require('../models/Token');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const { getDynamicAverageTime } = require('../utils/waitTimeHelper');
const { emitQueueUpdate } = require('../services/socketService');

// Helper to rebuild queue for a doctor and return the updated wait statistics
const rebuildQueue = async (doctorId) => {
  try {
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) return 15;

    const waitingTokens = await Token.find({
      doctorId,
      status: 'waiting'
    }).sort({ emergency: -1, tokenNumber: 1 });

    const avgTime = await getDynamicAverageTime(doctorId, doctor.avgConsultationTime);

    for (let i = 0; i < waitingTokens.length; i++) {
      waitingTokens[i].queuePosition = i + 1;
      await waitingTokens[i].save();
    }

    return avgTime;
  } catch (error) {
    console.error('Error rebuilding queue in patient service:', error);
    return 15;
  }
};

exports.getAvailableDoctors = async (req, res, next) => {
  try {
    const doctors = await Doctor.find().populate('userId', 'name email');
    res.status(200).json({ success: true, data: doctors });
  } catch (error) {
    next(error);
  }
};

exports.bookToken = async (req, res, next) => {
  try {
    const patientId = req.patient._id;
    const { doctorId } = req.body;

    if (!doctorId) {
      return res.status(400).json({ success: false, error: 'Please provide a doctor ID' });
    }

    // 1. Prevent duplicate active bookings
    const activeBooking = await Token.findOne({
      patientId,
      status: { $in: ['waiting', 'in_consultation'] }
    });

    if (activeBooking) {
      return res.status(400).json({
        success: false,
        error: 'You already have an active appointment token. Please complete or cancel it before booking a new one.'
      });
    }

    // 2. Determine next token number today for this doctor
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const lastToken = await Token.findOne({
      doctorId,
      createdAt: { $gte: startOfDay }
    }).sort({ tokenNumber: -1 });

    const tokenNumber = lastToken ? lastToken.tokenNumber + 1 : 1;

    // 3. Count waiting tokens to set queue position
    const waitingCount = await Token.countDocuments({
      doctorId,
      status: 'waiting'
    });

    // 4. Create new token
    const token = await Token.create({
      tokenNumber,
      doctorId,
      patientId,
      status: 'waiting',
      queuePosition: waitingCount + 1
    });

    // Rebuild/refresh queue positions & socket emit
    const avgTime = await rebuildQueue(doctorId);

    // Trigger update broadcast via sockets
    const currentToken = await Token.findOne({ doctorId, status: 'in_consultation' }).populate({
      path: 'patientId',
      populate: { path: 'userId', select: 'name' }
    });

    const updatedWaitingList = await Token.find({ doctorId, status: 'waiting' })
      .sort({ queuePosition: 1 })
      .populate({
        path: 'patientId',
        populate: { path: 'userId', select: 'name' }
      });

    const doctorProfile = await Doctor.findById(doctorId).populate('userId', 'name');

    // Count today's total tokens
    const totalToday = await Token.countDocuments({
      doctorId,
      createdAt: { $gte: startOfDay }
    });

    emitQueueUpdate(doctorId, {
      doctorId,
      doctorName: doctorProfile.userId.name,
      clinicName: doctorProfile.clinicName,
      isPaused: doctorProfile.isPaused,
      avgConsultationTime: avgTime,
      totalPatientsToday: totalToday,
      currentToken: currentToken ? {
        id: currentToken._id,
        tokenNumber: currentToken.tokenNumber,
        patientName: currentToken.patientId.userId.name,
        emergency: currentToken.emergency
      } : null,
      waitingPatientsCount: updatedWaitingList.length,
      waitingList: updatedWaitingList.map(t => ({
        id: t._id,
        tokenNumber: t.tokenNumber,
        patientName: t.patientId.userId.name,
        queuePosition: t.queuePosition,
        emergency: t.emergency,
        estimatedWaitTime: t.queuePosition * avgTime
      }))
    });

    res.status(201).json({
      success: true,
      message: 'Token booked successfully',
      data: {
        id: token._id,
        tokenNumber: token.tokenNumber,
        queuePosition: token.queuePosition,
        status: token.status,
        estimatedWaitTime: token.queuePosition * avgTime
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getDashboardData = async (req, res, next) => {
  try {
    const patientId = req.patient._id;

    // Find active token (either waiting or in consultation)
    const activeToken = await Token.findOne({
      patientId,
      status: { $in: ['waiting', 'in_consultation'] }
    }).populate({
      path: 'doctorId',
      populate: { path: 'userId', select: 'name' }
    });

    if (!activeToken) {
      return res.status(200).json({
        success: true,
        hasActiveToken: false,
        message: 'No active bookings found'
      });
    }

    const doctor = activeToken.doctorId;
    const avgTime = await getDynamicAverageTime(doctor._id, doctor.avgConsultationTime);

    // Get current consulting token
    const currentToken = await Token.findOne({
      doctorId: doctor._id,
      status: 'in_consultation'
    });

    // Get all waiting tokens ahead of patient
    let tokensAhead = 0;
    if (activeToken.status === 'waiting') {
      tokensAhead = await Token.countDocuments({
        doctorId: doctor._id,
        status: 'waiting',
        queuePosition: { $lt: activeToken.queuePosition }
      });
    }

    res.status(200).json({
      success: true,
      hasActiveToken: true,
      data: {
        tokenNumber: activeToken.tokenNumber,
        status: activeToken.status,
        queuePosition: activeToken.status === 'in_consultation' ? 0 : activeToken.queuePosition,
        emergency: activeToken.emergency,
        tokensAhead,
        estimatedWaitTime: activeToken.status === 'in_consultation' ? 0 : activeToken.queuePosition * avgTime,
        doctor: {
          id: doctor._id,
          name: doctor.userId.name,
          specialization: doctor.specialization,
          clinicName: doctor.clinicName,
          isPaused: doctor.isPaused
        },
        currentConsultingToken: currentToken ? currentToken.tokenNumber : null
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.cancelToken = async (req, res, next) => {
  try {
    const patientId = req.patient._id;

    // Find the active waiting token for this patient
    const token = await Token.findOne({
      patientId,
      status: 'waiting'
    });

    if (!token) {
      return res.status(404).json({
        success: false,
        error: 'No active waiting appointment found to cancel.'
      });
    }

    const doctorId = token.doctorId;

    // Update status and position
    token.status = 'cancelled';
    token.queuePosition = 0;
    await token.save();

    // Rebuild the queue for the doctor to adjust other waiting patients' positions
    const avgTime = await rebuildQueue(doctorId);

    // Broadcast the updated queue state via Socket.io
    const currentToken = await Token.findOne({ doctorId, status: 'in_consultation' }).populate({
      path: 'patientId',
      populate: { path: 'userId', select: 'name' }
    });

    const updatedWaitingList = await Token.find({ doctorId, status: 'waiting' })
      .sort({ queuePosition: 1 })
      .populate({
        path: 'patientId',
        populate: { path: 'userId', select: 'name' }
      });

    const doctorProfile = await Doctor.findById(doctorId).populate('userId', 'name');

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const totalToday = await Token.countDocuments({
      doctorId,
      createdAt: { $gte: startOfDay }
    });

    emitQueueUpdate(doctorId, {
      doctorId,
      doctorName: doctorProfile.userId.name,
      clinicName: doctorProfile.clinicName,
      isPaused: doctorProfile.isPaused,
      avgConsultationTime: avgTime,
      totalPatientsToday: totalToday,
      currentToken: currentToken ? {
        id: currentToken._id,
        tokenNumber: currentToken.tokenNumber,
        patientName: currentToken.patientId.userId.name,
        emergency: currentToken.emergency
      } : null,
      waitingPatientsCount: updatedWaitingList.length,
      waitingList: updatedWaitingList.map(t => ({
        id: t._id,
        tokenNumber: t.tokenNumber,
        patientName: t.patientId.userId.name,
        queuePosition: t.queuePosition,
        emergency: t.emergency,
        estimatedWaitTime: t.queuePosition * avgTime
      }))
    });

    res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.'
    });
  } catch (error) {
    next(error);
  }
};

