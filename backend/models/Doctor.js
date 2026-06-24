const mongoose = require('mongoose');

const DoctorSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  specialization: {
    type: String,
    required: true,
    trim: true
  },
  clinicName: {
    type: String,
    required: true,
    trim: true
  },
  avgConsultationTime: {
    type: Number,
    required: true,
    default: 15 // average consultation time in minutes
  },
  isPaused: {
    type: Boolean,
    default: false
  }
});

module.exports = mongoose.model('Doctor', DoctorSchema);
