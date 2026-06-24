const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');

// Helper to sign JWT
const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });
};

// Register Doctor
exports.registerDoctor = async (req, res, next) => {
  try {
    const { name, email, password, specialization, clinicName, avgConsultationTime } = req.body;

    // Check duplicate
    const emailExists = await User.findOne({ email });
    if (emailExists) {
      return res.status(400).json({ success: false, error: 'Email already registered' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create User record
    const user = await User.create({
      role: 'doctor',
      name,
      email,
      passwordHash
    });

    // Create Doctor Profile
    const doctor = await Doctor.create({
      userId: user._id,
      specialization,
      clinicName,
      avgConsultationTime: avgConsultationTime || 15
    });

    const token = signToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        role: user.role,
        name: user.name,
        email: user.email
      },
      doctorProfile: doctor
    });
  } catch (error) {
    next(error);
  }
};

// Register Patient
exports.registerPatient = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    // Check duplicate
    const emailExists = await User.findOne({ email });
    if (emailExists) {
      return res.status(400).json({ success: false, error: 'Email already registered' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create User record
    const user = await User.create({
      role: 'patient',
      name,
      email,
      passwordHash
    });

    // Create Patient Profile
    const patient = await Patient.create({
      userId: user._id,
      phone
    });

    const token = signToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        role: user.role,
        name: user.name,
        email: user.email
      },
      patientProfile: patient
    });
  } catch (error) {
    next(error);
  }
};

// Login User
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Please provide email and password' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    let profile = null;
    if (user.role === 'doctor') {
      profile = await Doctor.findOne({ userId: user._id });
    } else if (user.role === 'patient') {
      profile = await Patient.findOne({ userId: user._id });
    }

    const token = signToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        role: user.role,
        name: user.name,
        email: user.email
      },
      profile
    });
  } catch (error) {
    next(error);
  }
};

// Get Current Logged-in User Info
exports.getMe = async (req, res, next) => {
  try {
    const user = req.user;
    const profile = req.doctor || req.patient;

    res.status(200).json({
      success: true,
      user,
      profile
    });
  } catch (error) {
    next(error);
  }
};
