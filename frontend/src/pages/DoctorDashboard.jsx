import React, { useState, useEffect, useContext } from 'react';
import API from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';

const DoctorDashboard = () => {
  const { profile } = useContext(AuthContext);
  const { joinQueue, leaveQueue, socket } = useContext(SocketContext);

  const [queueState, setQueueState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Emergency Modal Form States
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [eName, setEName] = useState('');
  const [eEmail, setEEmail] = useState('');
  const [ePhone, setEPhone] = useState('');
  const [eSubmitLoading, setESubmitLoading] = useState(false);

  const fetchDashboard = async () => {
    try {
      const res = await API.get('/doctor/dashboard');
      if (res.data.success) {
        setQueueState(res.data.data);
      }
    } catch (err) {
      setError('Failed to fetch queue dashboard metrics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile && profile._id) {
      // REST fetch initial state
      fetchDashboard();

      // Join Socket Room
      joinQueue(profile._id);

      // Listen to real-time broadcasts
      if (socket) {
        socket.on('queueUpdated', (updatedState) => {
          if (updatedState.doctorId === profile._id) {
            setQueueState(updatedState);
          }
        });
      }
    }

    return () => {
      if (profile && profile._id) {
        leaveQueue(profile._id);
      }
      if (socket) {
        socket.off('queueUpdated');
      }
    };
  }, [profile, socket]);

  const handleCallNext = async () => {
    try {
      setError('');
      await API.post('/doctor/call-next');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to call the next patient');
    }
  };

  const handleToggleQueue = async () => {
    try {
      setError('');
      await API.post('/doctor/toggle-queue', { isPaused: !queueState.isPaused });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to toggle queue state');
    }
  };

  const handleAddEmergency = async (e) => {
    e.preventDefault();
    setError('');
    setESubmitLoading(true);

    try {
      const res = await API.post('/doctor/emergency', {
        name: eName,
        email: eEmail,
        phone: ePhone
      });

      if (res.data.success) {
        setEName('');
        setEEmail('');
        setEPhone('');
        setShowEmergencyModal(false);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add emergency patient');
    } finally {
      setESubmitLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex justify-center items-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Queue Control Center</h1>
          <p className="text-slate-500 font-medium mt-1">
            Clinic: <span className="text-slate-800 font-semibold">{queueState?.clinicName || profile?.clinicName}</span>
          </p>
        </div>

        {/* Global Pause/Resume Control */}
        <button
          onClick={handleToggleQueue}
          className={`px-6 py-3 rounded-2xl font-bold shadow-sm transition-all hover-lift flex items-center gap-2 ${
            queueState?.isPaused
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-100'
              : 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-100'
          }`}
        >
          {queueState?.isPaused ? (
            <>
              <svg className="w-5 h-5 fill-current" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
              </svg>
              <span>Resume Queue</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5 fill-current" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span>Pause Queue</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl flex items-center gap-2">
          <svg className="w-5 h-5 fill-current flex-shrink-0" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Queue Paused Warning Banner */}
      {queueState?.isPaused && (
        <div className="mb-8 p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl flex items-center gap-3 animate-pulse">
          <svg className="w-6 h-6 fill-current text-amber-500 flex-shrink-0" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <div className="text-sm font-bold">
            Queue is paused. Patients are notified that consultation is temporarily halted.
          </div>
        </div>
      )}

      {/* Grid statistics cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        
        {/* Total Today */}
        <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm hover:shadow-md transition-shadow">
          <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">Patients Today</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">{queueState?.totalPatientsToday || 0}</p>
        </div>

        {/* Currently consulting */}
        <div className="p-6 bg-brand-50 border border-brand-200 rounded-3xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 text-brand-100 opacity-30">
            <svg className="w-24 h-24 fill-current" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm0-4h-2V7h2v8z" />
            </svg>
          </div>
          <p className="text-sm font-bold text-brand-700 uppercase tracking-wider">Current Consultation</p>
          {queueState?.currentToken ? (
            <div className="mt-2">
              <p className="text-2xl font-extrabold text-brand-900">Token #{queueState.currentToken.tokenNumber}</p>
              <p className="text-sm font-semibold text-brand-700 mt-1 truncate">{queueState.currentToken.patientName}</p>
            </div>
          ) : (
            <p className="text-2xl font-extrabold text-slate-400 mt-2">None</p>
          )}
        </div>

        {/* Waiting List count */}
        <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm hover:shadow-md transition-shadow">
          <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">Waiting Patients</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">{queueState?.waitingPatientsCount || 0}</p>
        </div>

        {/* Dynamic average duration */}
        <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm hover:shadow-md transition-shadow">
          <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">Avg Consultation Time</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">{queueState?.avgConsultationTime || profile?.avgConsultationTime} <span className="text-sm font-semibold text-slate-500">mins</span></p>
        </div>
      </div>

      {/* Main Panel layout */}
      <div className="grid lg:grid-cols-3 gap-8">
        
        {/* Left 2 columns: Queue control and active list */}
        <div className="lg:col-span-2 space-y-6">
          <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <h2 className="text-xl font-bold text-slate-900">Active Waiting List</h2>
              
              <div className="flex gap-3">
                <button
                  onClick={() => setShowEmergencyModal(true)}
                  className="px-4 py-2.5 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-all flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <span>Add Emergency</span>
                </button>

                <button
                  onClick={handleCallNext}
                  disabled={queueState?.isPaused || queueState?.waitingPatientsCount === 0}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 rounded-xl transition-all shadow-sm shadow-brand-100 flex items-center gap-1.5 hover-lift"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                  <span>Call Next</span>
                </button>
              </div>
            </div>

            {queueState?.waitingList?.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed border-slate-100 rounded-2xl">
                <svg className="w-12 h-12 text-slate-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
                <p className="text-slate-400 text-sm font-semibold">Queue is empty. No patients waiting.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 text-xs font-bold uppercase tracking-wider">
                      <th className="pb-3 text-center w-16">Pos</th>
                      <th className="pb-3 w-28">Token</th>
                      <th className="pb-3">Patient</th>
                      <th className="pb-3 text-center w-28">Type</th>
                      <th className="pb-3 text-right pr-4 w-32">Est. Wait</th>
                    </tr>
                  </thead>
                  <tbody>
                    {queueState?.waitingList?.map((patient) => (
                      <tr key={patient.id} className="border-b border-slate-50 last:border-b-0 hover:bg-slate-50/50 transition-colors">
                        <td className="py-4 text-center">
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                            {patient.queuePosition}
                          </span>
                        </td>
                        <td className="py-4 font-bold text-slate-900">#{patient.tokenNumber}</td>
                        <td className="py-4 font-semibold text-slate-800">{patient.patientName}</td>
                        <td className="py-4 text-center">
                          {patient.emergency ? (
                            <span className="inline-block px-2.5 py-1 text-[10px] font-extrabold text-red-600 bg-red-50 border border-red-100 rounded-full uppercase tracking-wider">
                              Emergency
                            </span>
                          ) : (
                            <span className="inline-block px-2.5 py-1 text-[10px] font-semibold text-slate-500 bg-slate-100 rounded-full uppercase">
                              Regular
                            </span>
                          )}
                        </td>
                        <td className="py-4 text-right pr-4 font-bold text-brand-600">
                          {patient.estimatedWaitTime} <span className="text-[10px] text-slate-400 font-semibold uppercase">min</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right 1 column: Actions Quick Guide & Clinic State */}
        <div className="space-y-6">
          <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Quick Instructions</h3>
            <div className="space-y-4 text-sm text-slate-500 leading-relaxed font-medium">
              <div className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center font-bold text-xs">1</span>
                <p>Clicking <strong>Call Next</strong> finishes the current visit, logs consultation times, and calls the next slot.</p>
              </div>
              <div className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center font-bold text-xs">2</span>
                <p><strong>Add Emergency</strong> inserts patients right after the current consultation, shifting all subsequent times.</p>
              </div>
              <div className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center font-bold text-xs">3</span>
                <p>Pausing the queue freezes operations and alerts patients who are waiting.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Emergency Modal */}
      {showEmergencyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 sm:p-8 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowEmergencyModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <h3 className="text-2xl font-bold text-slate-900 mb-2">Register Emergency Patient</h3>
            <p className="text-sm text-slate-500 mb-6 font-medium">
              This patient will jump to the top of the queue and waiting patients will be notified.
            </p>

            <form onSubmit={handleAddEmergency} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={eName}
                  onChange={(e) => setEName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all placeholder-slate-400 text-sm"
                  placeholder="e.g. Sarah Connor"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={eEmail}
                  onChange={(e) => setEEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all placeholder-slate-400 text-sm"
                  placeholder="e.g. sarah@gmail.com"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={ePhone}
                  onChange={(e) => setEPhone(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all placeholder-slate-400 text-sm"
                  placeholder="e.g. 555-555-5555"
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowEmergencyModal(false)}
                  className="flex-1 py-3 px-4 text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={eSubmitLoading}
                  className="flex-1 py-3 px-4 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-md shadow-red-100 hover-lift disabled:opacity-50 transition-all"
                >
                  {eSubmitLoading ? 'Submitting...' : 'Call Immediate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;
