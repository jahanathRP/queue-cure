import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const RegisterPage = () => {
  const { registerDoctor, registerPatient } = useContext(AuthContext);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Determine active tab from query string or default to patient
  const [role, setRole] = useState('patient');

  useEffect(() => {
    const roleParam = searchParams.get('role');
    if (roleParam === 'doctor') {
      setRole('doctor');
    } else {
      setRole('patient');
    }
  }, [searchParams]);

  // Common Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Patient Fields
  const [phone, setPhone] = useState('');

  // Doctor Fields
  const [specialization, setSpecialization] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [avgConsultationTime, setAvgConsultationTime] = useState(15);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    let result;
    if (role === 'doctor') {
      result = await registerDoctor({
        name,
        email,
        password,
        specialization,
        clinicName,
        avgConsultationTime
      });
    } else {
      result = await registerPatient({
        name,
        email,
        password,
        phone
      });
    }

    setLoading(false);

    if (result.success) {
      if (role === 'doctor') {
        navigate('/doctor-dashboard');
      } else {
        navigate('/patient-dashboard');
      }
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-1/4 -left-16 w-80 h-80 bg-brand-100 rounded-full filter blur-3xl opacity-60"></div>
      <div className="absolute bottom-1/4 -right-16 w-80 h-80 bg-emerald-50 rounded-full filter blur-3xl opacity-60"></div>

      <div className="max-w-md w-full space-y-6 glass-panel p-8 sm:p-10 rounded-3xl shadow-xl relative z-10 my-4">
        <div>
          <h2 className="text-center text-3xl font-extrabold text-slate-900 tracking-tight">
            Create an Account
          </h2>
          <p className="mt-2 text-center text-sm text-slate-500 font-medium">
            Join Smart Clinic Queue Management
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex p-1 bg-slate-100 rounded-2xl">
          <button
            onClick={() => setRole('patient')}
            className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${
              role === 'patient'
                ? 'bg-white text-brand-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            I'm a Patient
          </button>
          <button
            onClick={() => setRole('doctor')}
            className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${
              role === 'doctor'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            I'm a Doctor
          </button>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl flex items-center gap-2">
            <svg className="w-5 h-5 flex-shrink-0 fill-current" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="name" className="block text-sm font-bold text-slate-700 mb-1.5">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all placeholder-slate-400 text-sm"
              placeholder="e.g. John Doe"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-bold text-slate-700 mb-1.5">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all placeholder-slate-400 text-sm"
              placeholder="e.g. john@example.com"
            />
          </div>

          {/* Role specific inputs */}
          {role === 'patient' ? (
            <div>
              <label htmlFor="phone" className="block text-sm font-bold text-slate-700 mb-1.5">
                Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all placeholder-slate-400 text-sm"
                placeholder="e.g. +1 123-456-7890"
              />
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="specialization" className="block text-sm font-bold text-slate-700 mb-1.5">
                  Specialization
                </label>
                <input
                  id="specialization"
                  type="text"
                  required
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all placeholder-slate-400 text-sm"
                  placeholder="e.g. Cardiologist"
                />
              </div>
              <div>
                <label htmlFor="clinicName" className="block text-sm font-bold text-slate-700 mb-1.5">
                  Clinic Name
                </label>
                <input
                  id="clinicName"
                  type="text"
                  required
                  value={clinicName}
                  onChange={(e) => setClinicName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all placeholder-slate-400 text-sm"
                  placeholder="e.g. City Health Clinic"
                />
              </div>
              <div>
                <label htmlFor="avgConsultationTime" className="block text-sm font-bold text-slate-700 mb-1.5">
                  Average Consultation Time (minutes)
                </label>
                <input
                  id="avgConsultationTime"
                  type="number"
                  required
                  min="1"
                  value={avgConsultationTime}
                  onChange={(e) => setAvgConsultationTime(parseInt(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all placeholder-slate-400 text-sm"
                  placeholder="e.g. 15"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="password" className="block text-sm font-bold text-slate-700 mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all placeholder-slate-400 text-sm"
              placeholder="••••••••"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className={`w-full flex justify-center py-3.5 px-4 border border-transparent text-sm font-bold rounded-2xl text-white focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 transition-all shadow-md hover-lift ${
                role === 'doctor'
                  ? 'bg-slate-900 hover:bg-slate-800 focus:ring-slate-500'
                  : 'bg-brand-600 hover:bg-brand-700 focus:ring-brand-500 shadow-brand-100'
              }`}
            >
              {loading ? 'Creating Account...' : 'Sign Up'}
            </button>
          </div>
        </form>

        <div className="text-center pt-2">
          <p className="text-sm text-slate-500 font-medium">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-brand-600 hover:text-brand-700 transition-colors">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
