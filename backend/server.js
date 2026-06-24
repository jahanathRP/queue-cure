const express = require('express');
const http = require('http');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

// Load environment configurations
dotenv.config();

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { initSocket } = require('./services/socketService');

// Route files
const authRoutes = require('./routes/auth');
const doctorRoutes = require('./routes/doctor');
const patientRoutes = require('./routes/patient');
const queueRoutes = require('./routes/queue');

// DB connection
connectDB();

const app = express();
const server = http.createServer(app);

// Initialize Socket.io engine
initSocket(server);

// App Security & Logging Middleware
app.use(helmet({
  contentSecurityPolicy: false // Allow socket.io-client scripts/etc in dev if needed
}));
app.use(cors({
  origin: function (origin, callback) {
    const allowed = process.env.FRONTEND_URL || 'http://localhost:5173';
    if (!origin || origin === allowed || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json());
app.use(morgan('dev'));

// Mount routers
app.use('/api/auth', authRoutes);
app.use('/api/doctor', doctorRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/queue', queueRoutes);

// Basic health check route
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'Server is healthy' });
});

// Centralized error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Smart Clinic Queue server running on port ${PORT}`);
});
