const Token = require('../models/Token');
const Consultation = require('../models/Consultation');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const User = require('../models/User');
const { getDynamicAverageTime } = require('../utils/waitTimeHelper');
const { sendNearingTurnNotification, sendEmergencyDelayNotification } = require('../services/notificationService');
const { emitQueueUpdate, emitEmergencyAlert } = require('../services/socketService');

// Rebuild positions and broadcast live queue state
const rebuildQueueAndBroadcast = async (doctorId) => {
  try {
    const doctor = await Doctor.findById(doctorId).populate('userId', 'name');
    if (!doctor) return;

    // Get all waiting tokens for this doctor
    const waitingTokens = await Token.find({
      doctorId,
      status: 'waiting'
    }).sort({ emergency: -1, tokenNumber: 1 });

    const avgTime = await getDynamicAverageTime(doctorId, doctor.avgConsultationTime);

    // Update positions and notify
    for (let i = 0; i < waitingTokens.length; i++) {
      const token = waitingTokens[i];
      const oldPosition = token.queuePosition;
      const newPosition = i + 1;

      token.queuePosition = newPosition;
      await token.save();

      // If position just became 2, send email alert
      if (newPosition === 2 && oldPosition !== 2) {
        const patient = await Patient.findById(token.patientId).populate('userId');
        if (patient && patient.userId && patient.userId.email) {
          const estWait = newPosition * avgTime;
          sendNearingTurnNotification(
            patient.userId.email,
            patient.userId.name,
            token.tokenNumber,
            estWait
          );
        }
      }
    }

    // Get current consulting token
    const currentToken = await Token.findOne({
      doctorId,
      status: 'in_consultation'
    }).populate({
      path: 'patientId',
      populate: { path: 'userId', select: 'name' }
    });

    // Populate waiting tokens list for broadcast
    const updatedWaitingList = await Token.find({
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

    const queueState = {
      doctorId,
      doctorName: doctor.userId.name,
      clinicName: doctor.clinicName,
      isPaused: doctor.isPaused,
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
    };

    emitQueueUpdate(doctorId, queueState);
    return queueState;
  } catch (error) {
    console.error('Error rebuilding queue:', error);
  }
};

exports.getDashboardData = async (req, res, next) => {
  try {
    const doctorId = req.doctor._id;
    const queueState = await rebuildQueueAndBroadcast(doctorId);
    res.status(200).json({ success: true, data: queueState });
  } catch (error) {
    next(error);
  }
};

exports.callNextPatient = async (req, res, next) => {
  try {
    const doctorId = req.doctor._id;

    // 1. Complete existing active consultation
    const activeToken = await Token.findOne({ doctorId, status: 'in_consultation' });
    if (activeToken) {
      activeToken.status = 'completed';
      await activeToken.save();

      // Update consultation end time and duration
      const consultation = await Consultation.findOne({ tokenId: activeToken._id, endTime: { $exists: false } });
      if (consultation) {
        consultation.endTime = new Date();
        consultation.duration = Math.max(1, Math.round((consultation.endTime - consultation.startTime) / (60 * 1000)));
        await consultation.save();
      }
    }

    // 2. Fetch the next waiting token (sorted by emergency first, then tokenNumber)
    const nextToken = await Token.findOne({ doctorId, status: 'waiting' })
      .sort({ emergency: -1, tokenNumber: 1 });

    if (nextToken) {
      nextToken.status = 'in_consultation';
      nextToken.queuePosition = 0; // Currently in consultation
      await nextToken.save();

      // Create new consultation log
      await Consultation.create({
        doctorId,
        tokenId: nextToken._id,
        startTime: new Date()
      });
    }

    const updatedQueue = await rebuildQueueAndBroadcast(doctorId);
    res.status(200).json({
      success: true,
      message: nextToken ? `Called token #${nextToken.tokenNumber}` : 'No waiting patients in queue',
      data: updatedQueue
    });
  } catch (error) {
    next(error);
  }
};

exports.addEmergencyPatient = async (req, res, next) => {
  try {
    const doctorId = req.doctor._id;
    const { name, email, phone, patientId } = req.body;

    let targetPatientId = patientId;

    // Auto-create user and patient if details are provided instead of patientId
    if (!targetPatientId) {
      if (!name || !email || !phone) {
        return res.status(400).json({ success: false, error: 'Please provide patient profile details or an existing patient ID' });
      }

      // Check if user exists
      let user = await User.findOne({ email });
      let patient;
      if (!user) {
        // Auto-create
        user = await User.create({
          role: 'patient',
          name,
          email,
          passwordHash: await require('bcryptjs').hash('Emergency123!', 10) // default temp password
        });
        patient = await Patient.create({
          userId: user._id,
          phone
        });
      } else {
        patient = await Patient.findOne({ userId: user._id });
        if (!patient) {
          patient = await Patient.create({ userId: user._id, phone });
        }
      }
      targetPatientId = patient._id;
    }

    // Find latest token number today to generate the next one
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const lastToken = await Token.findOne({
      doctorId,
      createdAt: { $gte: startOfDay }
    }).sort({ tokenNumber: -1 });

    const newTokenNumber = lastToken ? lastToken.tokenNumber + 1 : 1;

    // Create Emergency Token
    const emergencyToken = await Token.create({
      tokenNumber: newTokenNumber,
      doctorId,
      patientId: targetPatientId,
      status: 'waiting',
      emergency: true
    });

    // Notify other waiting patients about the delay
    const waitingTokens = await Token.find({ doctorId, status: 'waiting', _id: { $ne: emergencyToken._id } });
    const doctor = await Doctor.findById(doctorId);
    const avgTime = await getDynamicAverageTime(doctorId, doctor.avgConsultationTime);

    for (const t of waitingTokens) {
      const patient = await Patient.findById(t.patientId).populate('userId');
      if (patient && patient.userId && patient.userId.email) {
        const estWait = (t.queuePosition + 1) * avgTime; // Add 1 because emergency is ahead
        sendEmergencyDelayNotification(patient.userId.email, patient.userId.name, t.tokenNumber, estWait);
      }
    }

    // Emit Socket Alert for delay banner
    emitEmergencyAlert(doctorId, {
      message: 'Queue delayed due to emergency consultation.'
    });

    const updatedQueue = await rebuildQueueAndBroadcast(doctorId);

    res.status(201).json({
      success: true,
      message: `Emergency patient added with token #${newTokenNumber}`,
      data: updatedQueue
    });
  } catch (error) {
    next(error);
  }
};

exports.toggleQueueState = async (req, res, next) => {
  try {
    const doctorId = req.doctor._id;
    const { isPaused } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, error: 'Doctor profile not found' });
    }

    doctor.isPaused = isPaused;
    await doctor.save();

    const updatedQueue = await rebuildQueueAndBroadcast(doctorId);
    res.status(200).json({
      success: true,
      message: isPaused ? 'Queue has been paused' : 'Queue has been resumed',
      data: updatedQueue
    });
  } catch (error) {
    next(error);
  }
};

exports.getAnalytics = async (req, res, next) => {
  try {
    const doctorId = req.doctor._id;
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    // 1. Patients Seen Today
    const patientsSeenToday = await Token.countDocuments({
      doctorId,
      status: 'completed',
      createdAt: { $gte: startOfDay }
    });

    // 2. Average Consultation Time
    const doctor = await Doctor.findById(doctorId);
    const avgTime = await getDynamicAverageTime(doctorId, doctor.avgConsultationTime);

    // 3. Longest Consultation
    const longestConsult = await Consultation.findOne({ doctorId, duration: { $exists: true } })
      .sort({ duration: -1 });

    // 4. Peak Consultation Hour
    const consultations = await Consultation.find({ doctorId });
    const hoursCount = Array(24).fill(0);
    consultations.forEach(c => {
      const hour = new Date(c.startTime).getHours();
      hoursCount[hour]++;
    });
    const peakHour = hoursCount.indexOf(Math.max(...hoursCount));

    // 5. Total Emergency Cases Today
    const totalEmergencyToday = await Token.countDocuments({
      doctorId,
      emergency: true,
      createdAt: { $gte: startOfDay }
    });

    // 6. Total Waiting Patients
    const totalWaiting = await Token.countDocuments({
      doctorId,
      status: 'waiting'
    });

    // 7. Daily Statistics for Chart (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const dailyStats = await Token.aggregate([
      {
        $match: {
          doctorId,
          status: 'completed',
          createdAt: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        patientsSeenToday,
        avgConsultationTime: avgTime,
        longestConsultation: longestConsult ? longestConsult.duration : 0,
        peakConsultationHour: peakHour !== -1 ? `${peakHour}:00` : 'N/A',
        totalEmergencyCases: totalEmergencyToday,
        totalWaitingPatients: totalWaiting,
        dailyStats: dailyStats.map(s => ({ date: s._id, count: s.count }))
      }
    });
  } catch (error) {
    next(error);
  }
};
