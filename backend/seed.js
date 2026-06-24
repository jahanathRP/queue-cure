const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config();

const User = require('./models/User');
const Doctor = require('./models/Doctor');
const Patient = require('./models/Patient');
const Token = require('./models/Token');
const Consultation = require('./models/Consultation');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB for seeding.');
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
    process.exit(1);
  }
};

const seedData = async () => {
  try {
    // 1. Clear Database
    await User.deleteMany({});
    await Doctor.deleteMany({});
    await Patient.deleteMany({});
    await Token.deleteMany({});
    await Consultation.deleteMany({});
    console.log('Database cleared.');

    // 2. Generate Hashed Password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('Password123!', salt);

    // 3. Create Doctors (Users + Doctors)
    const dr1User = await User.create({
      role: 'doctor',
      name: 'Dr. Alice Smith',
      email: 'alice@heartcare.com',
      passwordHash
    });
    const doctor1 = await Doctor.create({
      userId: dr1User._id,
      specialization: 'Cardiologist',
      clinicName: 'HeartCare Center',
      avgConsultationTime: 12
    });

    const dr2User = await User.create({
      role: 'doctor',
      name: 'Dr. Bob Jones',
      email: 'bob@kidsfirst.com',
      passwordHash
    });
    const doctor2 = await Doctor.create({
      userId: dr2User._id,
      specialization: 'Pediatrician',
      clinicName: 'Kids First Pediatrics',
      avgConsultationTime: 15
    });

    console.log('Doctors seeded.');

    // 4. Create Patients (Users + Patients)
    const p1User = await User.create({
      role: 'patient',
      name: 'John Doe',
      email: 'john@gmail.com',
      passwordHash
    });
    const patient1 = await Patient.create({
      userId: p1User._id,
      phone: '+1 123-456-7890'
    });

    const p2User = await User.create({
      role: 'patient',
      name: 'Sarah Connor',
      email: 'sarah@gmail.com',
      passwordHash
    });
    const patient2 = await Patient.create({
      userId: p2User._id,
      phone: '+1 098-765-4321'
    });

    const p3User = await User.create({
      role: 'patient',
      name: 'Bruce Wayne',
      email: 'bruce@gmail.com',
      passwordHash
    });
    const patient3 = await Patient.create({
      userId: p3User._id,
      phone: '+1 555-555-5555'
    });

    const p4User = await User.create({
      role: 'patient',
      name: 'Clark Kent',
      email: 'clark@gmail.com',
      passwordHash
    });
    const patient4 = await Patient.create({
      userId: p4User._id,
      phone: '+1 777-777-7777'
    });

    console.log('Patients seeded.');

    // 5. Seed Historical Completed Consultations for Dr. Alice Smith to create dynamic wait times
    // We will generate 10 completed consultations in the last 2 days
    const mockDurations = [10, 14, 11, 9, 15, 8, 12, 13, 16, 10]; // average is 11.8 mins
    const baseDate = new Date();

    for (let i = 0; i < mockDurations.length; i++) {
      const duration = mockDurations[i];
      const start = new Date(baseDate);
      start.setHours(start.getHours() - (12 - i)); // spread throughout the last day
      const end = new Date(start);
      end.setMinutes(start.getMinutes() + duration);

      // Create a dummy completed token
      const t = await Token.create({
        tokenNumber: 100 + i,
        doctorId: doctor1._id,
        patientId: patient1._id,
        status: 'completed',
        emergency: i % 4 === 0, // make some emergency
        createdAt: start
      });

      await Consultation.create({
        doctorId: doctor1._id,
        tokenId: t._id,
        startTime: start,
        endTime: end,
        duration: duration
      });
    }

    // Seed 5 completed consultations for Dr. Bob Jones
    const mockDurationsPediatrics = [15, 18, 12, 20, 15]; // average is 16 mins
    for (let i = 0; i < mockDurationsPediatrics.length; i++) {
      const duration = mockDurationsPediatrics[i];
      const start = new Date(baseDate);
      start.setHours(start.getHours() - (6 - i));
      const end = new Date(start);
      end.setMinutes(start.getMinutes() + duration);

      const t = await Token.create({
        tokenNumber: 200 + i,
        doctorId: doctor2._id,
        patientId: patient2._id,
        status: 'completed',
        emergency: false,
        createdAt: start
      });

      await Consultation.create({
        doctorId: doctor2._id,
        tokenId: t._id,
        startTime: start,
        endTime: end,
        duration: duration
      });
    }

    console.log('Historical consultations seeded.');

    // 6. Create Active Queue for Dr. Alice Smith
    // Patient 1 is current in consultation
    const tCurrent = await Token.create({
      tokenNumber: 1,
      doctorId: doctor1._id,
      patientId: patient1._id,
      status: 'in_consultation',
      emergency: false
    });
    await Consultation.create({
      doctorId: doctor1._id,
      tokenId: tCurrent._id,
      startTime: new Date()
    });

    // Patient 2, 3, 4 are waiting
    await Token.create({
      tokenNumber: 2,
      doctorId: doctor1._id,
      patientId: patient2._id,
      status: 'waiting',
      emergency: false,
      queuePosition: 1
    });

    await Token.create({
      tokenNumber: 3,
      doctorId: doctor1._id,
      patientId: patient3._id,
      status: 'waiting',
      emergency: true, // Emergency patient gets higher priority
      queuePosition: 2
    });

    await Token.create({
      tokenNumber: 4,
      doctorId: doctor1._id,
      patientId: patient4._id,
      status: 'waiting',
      emergency: false,
      queuePosition: 3
    });

    console.log('Active tokens for Dr. Alice Smith seeded.');
    console.log('Database seeding successfully finished.');
  } catch (error) {
    console.error('Seeding script failed:', error);
    throw error;
  }
};

if (require.main === module) {
  connectDB().then(() => seedData().then(() => process.exit(0)).catch(() => process.exit(1)));
}

module.exports = { seedData };
