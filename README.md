# Smart Clinic Queue Management System

A production-ready, highly secure, and scalable queue tracking system designed for clinics. Built with the MERN stack (MongoDB, Express, React, Node.js), Socket.io, Tailwind CSS, and Nodemailer. 

This platform enables patients to book appointment slots, track active clinic lists, view dynamic predictions of wait times, and receive notifications when they are nearing their turn or when emergency insertions delay scheduling. Doctors have a dedicated dashboard to call the next patient, declare emergency bookings, pause/resume queues, and view analytic charts.

---

## 1. Directory Structure

```
queue-cure/
├── backend/
│   ├── config/
│   │   └── db.js                 # MongoDB connection logic
│   ├── controllers/
│   │   ├── authController.js     # User registration, JWT, and bcrypt validation
│   │   ├── doctorController.js   # Next-call execution, emergency queue shifts, analytics
│   │   ├── patientController.js  # Booking validation and patient dashboard state loaders
│   │   └── queueController.js    # Public clinic queue tracker loader
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT token decoding and role protection (doctor vs patient)
│   │   └── errorHandler.js       # Centralized DB / Cast validation exception parser
│   ├── models/
│   │   ├── User.js               # Global authentication record schema
│   │   ├── Doctor.js             # Clinic details and specialization link
│   │   ├── Patient.js            # Contact phone numbers link
│   │   ├── Token.js              # State ticket schema (waiting, completed, cancelled, emergency)
│   │   └── Consultation.js       # Historical start/end/duration logs
│   ├── routes/
│   │   ├── auth.js               # /api/auth routes
│   │   ├── doctor.js             # /api/doctor protected endpoints
│   │   ├── patient.js            # /api/patient protected endpoints
│   │   └── queue.js              # /api/queue public tracking endpoints
│   ├── services/
│   │   ├── socketService.js      # WebSocket room channels emitter
│   │   └── notificationService.js# Nodemailer template constructors
│   ├── utils/
│   │   └── waitTimeHelper.js     # Smart dynamic average duration predictor
│   ├── .env                      # Backend environment variables
│   ├── seed.js                   # Seeder script containing mock entries
│   ├── package.json              # Node dependencies definition
│   └── server.js                 # Main server startup file
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   └── Common/
    │   │       ├── Navbar.jsx         # Contextual navigation header
    │   │       ├── Footer.jsx         # Taglines layout footer
    │   │       └── ProtectedRoute.jsx # Secure route guard layout component
    │   ├── context/
    │   │   ├── AuthContext.jsx        # Login, registers, and JWT local token storage
    │   │   └── SocketContext.jsx      # Global WebSocket connection manager
    │   ├── pages/
    │   │   ├── LandingPage.jsx        # Portal links homepage
    │   │   ├── LoginPage.jsx          # Credential forms
    │   │   ├── RegisterPage.jsx       # Switchable registration forms
    │   │   ├── DoctorDashboard.jsx    # Queue table controls
    │   │   ├── PatientDashboard.jsx   # Live ticket tracking page
    │   │   ├── PublicQueueTracker.jsx # Anonymized clinic tracking
    │   │   └── AnalyticsPage.jsx      # Chart.js line and doughnut breakdowns
    │   ├── services/
    │   │   └── api.js                 # Axios instance with request header interceptor
    │   ├── App.jsx                    # Routing configuration mapping
    │   ├── index.css                  # Custom scrollbars and Tailwind declarations
    │   └── main.jsx                   # Bootstrapping React root
    ├── package.json                   # Vite packages configuration
    ├── tailwind.config.js             # Tailwind CSS scans and color theme extension
    ├── postcss.config.js              # Autoprefixer settings
    └── vite.config.js                 # Vite plugins and dev port lock
```

---

## 2. Setup & Execution

### Prerequisites:
- **Node.js** (v18+)
- **MongoDB** (Local instance or MongoDB Atlas Connection String)

### Step 1: Clone and Install Backend Dependencies
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install packages:
   ```bash
   npm install
   ```

### Step 2: Configure Environment Variables
Create a `.env` file in the `backend/` directory using the following keys:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/queue_cure
JWT_SECRET=super_secret_jwt_key_for_smart_clinic_queue_system_2026
EMAIL_HOST=smtp.mailtrap.io
EMAIL_PORT=2525
EMAIL_USER=your_smtp_user
EMAIL_PASS=your_smtp_password
EMAIL_FROM="Smart Clinic Queue" <noreply@smartclinic.com>
FRONTEND_URL=http://localhost:5173
```

### Step 3: Run Database Seed Script
To pre-load the database with sample doctors, patients, completed consultation history logs, and active queues (useful for immediate demo visualization):
```bash
npm run seed
```

### Step 4: Run Backend Server
For development (with nodemon reload):
```bash
npm run dev
```
For production:
```bash
npm start
```

### Step 5: Install and Run Frontend
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd ../frontend
   ```
2. Install packages:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Access the web app in your browser at `http://localhost:5173`.

---

## 3. Core System Algorithms

### A. Smart Wait Time Prediction (Feature 5)
Instead of static estimated times, the system records consultation histories:
1. When a doctor clicks **Call Next**, the server closes the current consultation, setting:
   $$\text{Duration} = \text{EndTime} - \text{StartTime}$$
2. The server queries the **last 10 completed consultations** for this doctor.
3. The average duration is dynamically calculated:
   $$\text{Dynamic Average} = \frac{\sum(\text{Durations of last 10 visits})}{\min(10, \text{Completed count})}$$
4. A patient's estimated wait time is computed as:
   $$\text{Estimated Wait Time} = \text{Queue Position} \times \text{Dynamic Average}$$

### B. Emergency Priorities (Feature 6)
When a doctor inserts an emergency case:
- The token is placed at the top of the waiting list (ahead of all regular waiting patients).
- All waiting patients' queue positions increase by 1.
- Affected patients receive an immediate email delay warning outlining their adjusted wait durations.
- A WebSocket emit pushes a temporary delay banner alert to all active dashboard interfaces.

### C. Proximity Email Alerts (Feature 8)
When a doctor calls a patient, the system updates remaining positions. If any waiting patient's position shifts to **exactly 2**, the backend triggers:
1. An HTML5 desktop browser alert notification (if browser permissions are granted).
2. An automated transactional warning email via Nodemailer warning the patient to arrive at the clinic.

---

## 4. API Endpoints Reference

### Authentication (Public & Protected)
- **POST** `/api/auth/register/doctor`: Registers a doctor profile.
- **POST** `/api/auth/register/patient`: Registers a patient profile.
- **POST** `/api/auth/login`: Signs in user, issuing a JWT.
- **GET** `/api/auth/me`: Loads profile details based on Bearer token.

### Doctors (Protected, Role: `doctor`)
- **GET** `/api/doctor/dashboard`: Retrieves stats (patients today, current token, waiting count) and lists wait tokens.
- **POST** `/api/doctor/call-next`: Completes current consultation and shifts queue.
- **POST** `/api/doctor/emergency`: Inserts a priority patient and dispatches delay alerts.
- **POST** `/api/doctor/toggle-queue`: Pauses or resumes consultation queues.
- **GET** `/api/doctor/analytics`: Returns daily stats counts, peak hours, longest durations, and chart data.

### Patients (Protected, Role: `patient`)
- **GET** `/api/patient/doctors`: Fetches list of available doctors/clinics.
- **POST** `/api/patient/book`: Secures a queue token slot for a doctor (prevents duplicates).
- **GET** `/api/patient/dashboard`: Retrieves active token position and estimated wait time.

### Queue (Public)
- **GET** `/api/queue/doctors`: Fetches available doctors list for search.
- **GET** `/api/queue/status/:doctorId`: Retrieves live queues publicly (anonymized patient names).

---

## 5. Socket.io WebSockets Flow

- `joinQueueRoom` (Client $\rightarrow$ Server):
  - Emitted when a patient or doctor views a clinic queue.
  - Payload: `{ doctorId: "id_here" }` (Joins a room matching the doctor's ID).
- `leaveQueueRoom` (Client $\rightarrow$ Server):
  - Emitted when navigating away from the dashboard.
  - Payload: `{ doctorId: "id_here" }`.
- `queueUpdated` (Server $\rightarrow$ Client):
  - Emitted on room members when any queue mutation occurs (call next, book token, emergency insert, pause/resume).
  - Payload: Complete queue state (isPaused, currentToken, average time, waiting count, waiting list).
- `emergencyAlert` (Server $\rightarrow$ Client):
  - Emitted to room members when an emergency case is inserted.
  - Payload: `{ message: "Queue delayed due to emergency consultation." }`.

---

## 6. Deployment Guide

### Database: MongoDB Atlas
1. Create a free shared cluster on MongoDB Atlas.
2. In Database Access, configure a user and password.
3. In Network Access, whitelist `0.0.0.0/0` (or the IP ranges of Render).
4. Retrieve your Connection String (SRV) and replace it in the production environment variables (`MONGODB_URI`).

### Backend: Render
1. Create a new Web Service on Render and link it to your GitHub Repository.
2. Configure environmental settings:
   - **Environment**: `Node`
   - **Build Command**: `cd backend && npm install`
   - **Start Command**: `cd backend && npm start`
3. Under **Environment Variables**, define:
   - `MONGODB_URI`, `JWT_SECRET`, `PORT=5000`
   - `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`
   - `FRONTEND_URL` (Your production Vercel URL)
4. Confirm Render creates the server.

### Frontend: Vercel
1. Create a project on Vercel and link it to your repository.
2. Set configuration properties:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Under Environment Variables, define:
   - `VITE_API_URL` (Points to Render, e.g., `https://your-backend-app.onrender.com/api`)
   - `VITE_SOCKET_URL` (Points to Render root, e.g., `https://your-backend-app.onrender.com`)
4. Click Deploy.
