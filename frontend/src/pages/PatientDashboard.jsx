import React, { useState, useEffect, useContext } from 'react';
import API from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';

const PatientDashboard = () => {
  const { profile } = useContext(AuthContext);
  const { joinQueue, leaveQueue, socket } = useContext(SocketContext);

  const [hasToken, setHasToken] = useState(false);
  const [tokenData, setTokenData] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState('');
  const [emergencyWarning, setEmergencyWarning] = useState('');

  // Request browser notification permissions on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await API.get('/patient/dashboard');
      if (res.data.success) {
        if (res.data.hasActiveToken) {
          setHasToken(true);
          setTokenData(res.data.data);
          joinQueue(res.data.data.doctor.id);
        } else {
          setHasToken(false);
          setTokenData(null);
          // Fetch available doctors if patient has no booking
          fetchDoctors();
        }
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load patient dashboard info');
    } finally {
      setLoading(false);
    }
  };

  const fetchDoctors = async () => {
    try {
      const res = await API.get('/patient/doctors');
      if (res.data.success) {
        setDoctors(res.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch available doctors');
    }
  };

  useEffect(() => {
    fetchDashboard();

    return () => {
      if (tokenData?.doctor?.id) {
        leaveQueue(tokenData.doctor.id);
      }
    };
  }, []);

  // Listen to socket events for real-time queue shifts and emergency notifications
  useEffect(() => {
    if (!socket || !hasToken || !tokenData) return;

    const handleQueueUpdate = (updatedState) => {
      if (updatedState.doctorId === tokenData.doctor.id) {
        // Find patient's token in updated waiting list
        const myTokenInList = updatedState.waitingList.find(
          (t) => t.tokenNumber === tokenData.tokenNumber
        );

        if (myTokenInList) {
          setTokenData((prev) => {
            const nextPosition = myTokenInList.queuePosition;
            
            // Check if position just became 2 to trigger a browser notification
            if (nextPosition === 2 && prev.queuePosition !== 2) {
              triggerBrowserNotification(tokenData.tokenNumber);
            }

            return {
              ...prev,
              queuePosition: nextPosition,
              tokensAhead: nextPosition - 1,
              estimatedWaitTime: myTokenInList.estimatedWaitTime,
              currentConsultingToken: updatedState.currentToken ? updatedState.currentToken.tokenNumber : null
            };
          });
        } else {
          // If token isn't in waiting list, it could be currently consulting or completed
          if (updatedState.currentToken && updatedState.currentToken.tokenNumber === tokenData.tokenNumber) {
            setTokenData((prev) => ({
              ...prev,
              status: 'in_consultation',
              queuePosition: 0,
              tokensAhead: 0,
              estimatedWaitTime: 0,
              currentConsultingToken: tokenData.tokenNumber
            }));
          } else {
            // Patient was completed or cancelled
            setHasToken(false);
            setTokenData(null);
            fetchDoctors();
          }
        }
      }
    };

    const handleEmergencyAlert = (data) => {
      setEmergencyWarning(data.message);
      // Automatically clear delay banner alert after 15 seconds
      setTimeout(() => setEmergencyWarning(''), 15000);
    };

    socket.on('queueUpdated', handleQueueUpdate);
    socket.on('emergencyAlert', handleEmergencyAlert);

    return () => {
      socket.off('queueUpdated', handleQueueUpdate);
      socket.off('emergencyAlert', handleEmergencyAlert);
    };
  }, [socket, hasToken, tokenData]);

  const triggerBrowserNotification = (tokenNumber) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Smart Clinic Queue Alert', {
        body: `Your appointment (Token #${tokenNumber}) is approaching. Please arrive at the clinic.`,
        icon: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%230d9488"%3E%3Cpath d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/%3E%3C/svg%3E'
      });
    }
  };

  const handleBookToken = async (doctorId) => {
    setError('');
    setBookingLoading(true);
    try {
      const res = await API.post('/patient/book', { doctorId });
      if (res.data.success) {
        // Refresh dashboard to load the active booking card
        await fetchDashboard();
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to book token slot');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancelToken = async () => {
    if (!window.confirm('Are you sure you want to cancel your appointment?')) {
      return;
    }
    setError('');
    setBookingLoading(true);
    try {
      const res = await API.post('/patient/cancel');
      if (res.data.success) {
        // Leave the socket room of the current doctor
        if (tokenData?.doctor?.id) {
          leaveQueue(tokenData.doctor.id);
        }
        setHasToken(false);
        setTokenData(null);
        // Refresh available doctors
        await fetchDoctors();
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to cancel appointment');
    } finally {
      setBookingLoading(false);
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
      {/* Title */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Patient Dashboard</h1>
        <p className="text-slate-500 font-medium mt-1">Manage active tokens and book appointments.</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl flex items-center gap-2">
          <svg className="w-5 h-5 fill-current flex-shrink-0" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Emergency delay warning alert banner */}
      {emergencyWarning && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl flex items-center gap-3 animate-bounce">
          <span className="flex h-3 w-3 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
          </span>
          <div className="text-sm font-bold">{emergencyWarning}</div>
        </div>
      )}

      {hasToken && tokenData ? (
        /* ACTIVE TOKEN TICKET CARD */
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xl shadow-slate-100">
            
            {/* Header portion */}
            <div className="bg-gradient-to-r from-brand-600 to-emerald-600 px-6 py-8 text-white relative">
              <div className="absolute right-4 top-4 border border-white/20 bg-white/10 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                {tokenData.status === 'in_consultation' ? 'Consulting Now' : 'In Queue'}
              </div>
              <h2 className="text-2xl font-extrabold">{tokenData.doctor.clinicName}</h2>
              <p className="text-brand-100 font-medium text-sm mt-1">
                Doctor: <span className="font-bold text-white">{tokenData.doctor.name}</span> ({tokenData.doctor.specialization})
              </p>
            </div>

            {/* Ticket breakdown details */}
            <div className="p-6 sm:p-8 grid md:grid-cols-3 gap-6 text-center divide-y md:divide-y-0 md:divide-x divide-slate-100">
              
              {/* Token Ticket Number */}
              <div className="flex flex-col justify-center items-center py-4 md:py-0">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Your Token</span>
                <span className="text-5xl font-extrabold text-brand-600 mt-2">#{tokenData.tokenNumber}</span>
                {tokenData.emergency && (
                  <span className="mt-2 px-2 py-0.5 text-[9px] font-extrabold text-red-600 bg-red-50 rounded-full uppercase tracking-wider">
                    Emergency Priority
                  </span>
                )}
              </div>

              {/* Queue Position and Tokens Ahead */}
              <div className="flex flex-col justify-center items-center py-4 md:py-0">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Queue Position</span>
                {tokenData.status === 'in_consultation' ? (
                  <span className="text-2xl font-extrabold text-emerald-600 mt-3 uppercase tracking-tight">Active Now</span>
                ) : (
                  <>
                    <span className="text-4xl font-extrabold text-slate-800 mt-2">{tokenData.queuePosition}</span>
                    <span className="text-xs text-slate-500 font-semibold mt-1">({tokenData.tokensAhead} patients ahead)</span>
                  </>
                )}
              </div>

              {/* Estimated Wait Time */}
              <div className="flex flex-col justify-center items-center py-4 md:py-0">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Est. Wait Time</span>
                {tokenData.status === 'in_consultation' ? (
                  <span className="text-2xl font-extrabold text-emerald-600 mt-3 uppercase tracking-tight">Called</span>
                ) : (
                  <>
                    <span className="text-4xl font-extrabold text-brand-600 mt-2">{tokenData.estimatedWaitTime}</span>
                    <span className="text-xs text-slate-500 font-semibold mt-1">minutes</span>
                  </>
                )}
              </div>
            </div>

            {/* Bottom notification indicator */}
            <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
                <span>Live updates are streaming. No page refresh required.</span>
              </div>
              {tokenData.queuePosition <= 2 && tokenData.status !== 'in_consultation' && (
                <span className="text-xs font-bold text-red-600 bg-red-50 px-3 py-1.5 rounded-xl border border-red-100">
                  Your turn is approaching! Please arrive at the clinic.
                </span>
              )}
            </div>

          </div>
          
          {/* Cancel button section */}
          {tokenData.status === 'waiting' && (
            <div className="flex justify-center">
              <button
                onClick={handleCancelToken}
                disabled={bookingLoading}
                className="py-3 px-6 font-bold text-sm text-red-600 hover:text-white border border-red-200 hover:bg-red-600 disabled:opacity-50 transition-all rounded-2xl shadow-sm hover:shadow-md hover-lift flex items-center gap-2 bg-white"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                {bookingLoading ? 'Cancelling...' : 'Cancel Appointment'}
              </button>
            </div>
          )}
        </div>
      ) : (
        /* BOOK A NEW TOKEN SECTION */
        <div className="space-y-6">
          <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 mb-2">Book an Appointment Token</h2>
            <p className="text-sm text-slate-500 font-medium">Select a physician below to secure your queue ticket.</p>
          </div>

          {doctors.length === 0 ? (
            <div className="p-12 text-center bg-white border border-slate-200 rounded-3xl">
              <p className="text-slate-400 font-semibold">No doctors or clinics are currently registered in the system.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {doctors.map((doc) => (
                <div
                  key={doc._id}
                  className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 hover-lift text-left flex flex-col"
                >
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{doc.userId.name}</h3>
                      <p className="text-sm text-brand-600 font-bold mt-0.5">{doc.specialization}</p>
                    </div>
                    {doc.isPaused && (
                      <span className="px-2.5 py-1 text-[9px] font-extrabold text-amber-600 bg-amber-50 rounded-full uppercase tracking-wider">
                        Paused
                      </span>
                    )}
                  </div>

                  <div className="space-y-2 text-sm text-slate-500 font-medium mb-6 flex-grow">
                    <p className="flex items-center gap-1.5">
                      <strong>Clinic:</strong> <span className="text-slate-800 font-semibold">{doc.clinicName}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <strong>Avg Consultation:</strong> <span className="text-slate-800 font-semibold">{doc.avgConsultationTime} mins</span>
                    </p>
                  </div>

                  <button
                    onClick={() => handleBookToken(doc._id)}
                    disabled={bookingLoading || doc.isPaused}
                    className="w-full py-3 px-4 font-bold text-sm text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 transition-all rounded-2xl shadow-md shadow-brand-100 hover-lift"
                  >
                    {bookingLoading ? 'Securing Slot...' : 'Book Token'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PatientDashboard;
