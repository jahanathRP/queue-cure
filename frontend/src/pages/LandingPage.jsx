import React from 'react';
import { Link } from 'react-router-dom';

const LandingPage = () => {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50 overflow-hidden">
      
      {/* Background Decorative Blobs */}
      <div className="absolute top-0 -left-4 w-72 h-72 bg-brand-100 rounded-full filter blur-3xl opacity-60 animate-pulse"></div>
      <div className="absolute bottom-0 right-4 w-96 h-96 bg-emerald-100 rounded-full filter blur-3xl opacity-50"></div>

      <div className="relative max-w-4xl w-full text-center space-y-8">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-semibold uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-brand-500 animate-ping"></span> Live Queue Updates
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 leading-tight">
            Skip the Waiting Room.<br />
            <span className="bg-gradient-to-r from-brand-600 to-emerald-600 bg-clip-text text-transparent">
              Track Clinic Queue Live.
            </span>
          </h1>
          <p className="max-w-2xl mx-auto text-lg sm:text-xl text-slate-500 font-medium">
            Smart Clinic connects patients and doctors in real-time. Estimate your consultation time dynamically and coordinate your arrivals.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto pt-6">
          {/* Patient Access Card */}
          <div className="flex flex-col p-8 bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 hover-lift text-left group">
            <div className="w-12 h-12 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center mb-6 group-hover:bg-brand-600 group-hover:text-white transition-all duration-300">
              <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
              </svg>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Patients Portal</h3>
            <p className="text-slate-500 text-sm mb-6 flex-grow leading-relaxed">
              Book appointment tokens, track your queue slot live via sockets, and receive notifications when you are close to your turn.
            </p>
            <div className="flex items-center gap-3">
              <Link
                to="/register"
                className="px-4 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl transition-colors shadow-sm"
              >
                Register
              </Link>
              <Link
                to="/login"
                className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>

          {/* Doctor Access Card */}
          <div className="flex flex-col p-8 bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 hover-lift text-left group">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mb-6 group-hover:bg-slate-900 group-hover:text-white transition-all duration-300">
              <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Doctors & Clinics</h3>
            <p className="text-slate-500 text-sm mb-6 flex-grow leading-relaxed">
              Manage live tokens, call the next patient, declare emergency bookings, pause/resume queues, and view performance charts.
            </p>
            <div className="flex items-center gap-3">
              <Link
                to="/register?role=doctor"
                className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors shadow-sm"
              >
                Register
              </Link>
              <Link
                to="/login"
                className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>

        {/* Live Public Tracking Link Banner */}
        <div className="pt-6">
          <Link
            to="/tracker"
            className="inline-flex items-center gap-2 text-slate-600 hover:text-brand-600 font-bold transition-all group"
          >
            <span>Or click here to search for a doctor & track their queue publicly</span>
            <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </div>

      </div>
    </div>
  );
};

export default LandingPage;
