import React, { useState, useEffect, useContext } from 'react';
import API from '../services/api';
import { SocketContext } from '../context/SocketContext';

const PublicQueueTracker = () => {
  const { joinQueue, leaveQueue, socket } = useContext(SocketContext);

  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [queueState, setQueueState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [queueLoading, setQueueLoading] = useState(false);
  const [error, setError] = useState('');
  const [emergencyWarning, setEmergencyWarning] = useState('');

  // Fetch available doctors on mount
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await API.get('/queue/doctors');
        if (res.data.success) {
          setDoctors(res.data.data);
          if (res.data.data.length > 0) {
            setSelectedDoctorId(res.data.data[0]._id);
          }
        }
      } catch (err) {
        console.error(err);
        setError('Failed to load doctors list');
      } finally {
        setLoading(false);
      }
    };

    fetchDoctors();
  }, []);

  // Fetch queue details of selected doctor
  const fetchQueueStatus = async (doctorId) => {
    if (!doctorId) return;
    setQueueLoading(true);
    try {
      const res = await API.get(`/queue/status/${doctorId}`);
      if (res.data.success) {
        setQueueState(res.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch clinic queue status');
    } finally {
      setQueueLoading(false);
    }
  };

  // Sync WebSocket room joins and updates on selection changes
  useEffect(() => {
    if (!selectedDoctorId) return;

    fetchQueueStatus(selectedDoctorId);
    joinQueue(selectedDoctorId);

    if (socket) {
      socket.on('queueUpdated', (updatedState) => {
        if (updatedState.doctorId === selectedDoctorId) {
          setQueueState(updatedState);
        }
      });

      socket.on('emergencyAlert', (data) => {
        setEmergencyWarning(data.message);
        setTimeout(() => setEmergencyWarning(''), 15000);
      });
    }

    return () => {
      leaveQueue(selectedDoctorId);
      if (socket) {
        socket.off('queueUpdated');
        socket.off('emergencyAlert');
      }
    };
  }, [selectedDoctorId, socket]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex justify-center items-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Search Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 p-6 bg-white border border-slate-200 rounded-3xl shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Public Queue Tracker</h1>
          <p className="text-slate-500 font-medium text-sm mt-0.5">Track live clinics and doctor schedules in real-time.</p>
        </div>

        {/* Dropdown Selector */}
        <div className="w-full md:w-80">
          <label htmlFor="doctor-select" className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
            Select Clinic / Physician
          </label>
          <select
            id="doctor-select"
            value={selectedDoctorId}
            onChange={(e) => {
              setSelectedDoctorId(e.target.value);
              setEmergencyWarning('');
            }}
            className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all text-sm"
          >
            <option value="">-- Choose a Doctor --</option>
            {doctors.map((doc) => (
              <option key={doc._id} value={doc._id}>
                {doc.userId.name} ({doc.specialization}) - {doc.clinicName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl flex items-center gap-2">
          <svg className="w-5 h-5 fill-current flex-shrink-0" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Emergency alert delay notice */}
      {emergencyWarning && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl flex items-center gap-3 animate-pulse">
          <span className="flex h-3.5 w-3.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-600"></span>
          </span>
          <div className="text-sm font-bold">{emergencyWarning}</div>
        </div>
      )}

      {/* Live queue metrics display */}
      {queueLoading ? (
        <div className="flex justify-center items-center py-24">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-brand-600"></div>
        </div>
      ) : queueState ? (
        <div className="space-y-8 animate-in fade-in duration-200">
          
          {/* Status Headline */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-800">{queueState.doctorName}'s Queue</h2>
              <p className="text-slate-500 font-semibold text-sm mt-0.5">{queueState.clinicName}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${queueState.isPaused ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500 animate-ping'}`}></span>
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                {queueState.isPaused ? 'Temporarily Paused' : 'Live updates active'}
              </span>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            
            {/* Current token */}
            <div className="p-6 bg-brand-50 border border-brand-200 rounded-3xl relative overflow-hidden shadow-sm shadow-slate-100">
              <span className="text-xs font-bold text-brand-700 uppercase tracking-wider block">Now Consulting</span>
              {queueState.currentToken ? (
                <div className="mt-2">
                  <span className="text-4xl font-extrabold text-brand-900">#{queueState.currentToken.tokenNumber}</span>
                  <span className="text-xs font-bold text-brand-700 block mt-1 truncate">{queueState.currentToken.patientName}</span>
                </div>
              ) : (
                <span className="text-3xl font-extrabold text-slate-400 block mt-2">None</span>
              )}
            </div>

            {/* Waiting count */}
            <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Waiting Patients</span>
              <span className="text-4xl font-extrabold text-slate-800 block mt-2">{queueState.waitingPatientsCount}</span>
            </div>

            {/* Avg Consultation Duration */}
            <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Est. Consultation Time</span>
              <span className="text-4xl font-extrabold text-slate-800 block mt-2">
                {queueState.avgConsultationTime} <span className="text-sm font-semibold text-slate-500">mins</span>
              </span>
            </div>
          </div>

          {/* Queue List Table */}
          <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-6">Upcoming Queue Lineup</h3>

            {queueState.waitingList.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-slate-400 font-semibold">No patients are waiting in the queue.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 text-xs font-bold uppercase tracking-wider">
                      <th className="pb-3 text-center w-16">Pos</th>
                      <th className="pb-3 w-28">Token</th>
                      <th className="pb-3">Patient</th>
                      <th className="pb-3 text-center w-28">Priority</th>
                      <th className="pb-3 text-right pr-4 w-32">Est. Wait</th>
                    </tr>
                  </thead>
                  <tbody>
                    {queueState.waitingList.map((patient) => (
                      <tr key={patient.id} className="border-b border-slate-50 last:border-b-0">
                        <td className="py-4 text-center">
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                            {patient.queuePosition}
                          </span>
                        </td>
                        <td className="py-4 font-bold text-slate-900">#{patient.tokenNumber}</td>
                        <td className="py-4 font-semibold text-slate-800">
                          {patient.patientName}
                        </td>
                        <td className="py-4 text-center">
                          {patient.emergency ? (
                            <span className="inline-block px-2.5 py-1 text-[9px] font-extrabold text-red-600 bg-red-50 border border-red-100 rounded-full uppercase tracking-wider">
                              Emergency
                            </span>
                          ) : (
                            <span className="inline-block px-2.5 py-1 text-[9px] font-semibold text-slate-500 bg-slate-100 rounded-full uppercase">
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
      ) : (
        <div className="p-12 text-center bg-white border border-slate-200 rounded-3xl">
          <p className="text-slate-400 font-semibold">Please select a doctor to begin tracking the live queue.</p>
        </div>
      )}
    </div>
  );
};

export default PublicQueueTracker;
