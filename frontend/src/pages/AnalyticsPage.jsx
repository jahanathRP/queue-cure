import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

// Register Chart.js components for React rendering
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const AnalyticsPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await API.get('/doctor/analytics');
        if (res.data.success) {
          setStats(res.data.data);
        }
      } catch (err) {
        console.error(err);
        setError('Failed to fetch clinic performance metrics');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex justify-center items-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl">
          {error}
        </div>
      </div>
    );
  }

  // Calculate regular visits today for chart breakdown
  const regularSeenToday = Math.max(0, stats.patientsSeenToday - stats.totalEmergencyCases);

  // Line Chart Data configuration: Daily Patients Seen (Last 7 Days)
  const lineChartData = {
    labels: stats.dailyStats?.length > 0 ? stats.dailyStats.map(s => s.date) : ['No Data'],
    datasets: [
      {
        label: 'Patients Completed',
        data: stats.dailyStats?.length > 0 ? stats.dailyStats.map(s => s.count) : [0],
        borderColor: '#0d9488',
        backgroundColor: 'rgba(13, 148, 136, 0.1)',
        tension: 0.3,
        fill: true,
        pointBackgroundColor: '#0d9488',
        pointHoverRadius: 7,
      }
    ]
  };

  const lineChartOptions = {
    responsive: true,
    plugins: {
      legend: {
        display: false
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1
        }
      }
    }
  };

  // Doughnut Chart Data configuration: Emergency vs Regular Visits Today
  const doughnutChartData = {
    labels: ['Regular consultations', 'Emergency cases'],
    datasets: [
      {
        data: [regularSeenToday, stats.totalEmergencyCases],
        backgroundColor: ['#14b8a6', '#f87171'],
        borderWidth: 0,
      }
    ]
  };

  const doughnutChartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          usePointStyle: true,
          boxWidth: 8,
          font: {
            family: 'Outfit',
            weight: '600'
          }
        }
      }
    },
    cutout: '70%'
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Title */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Clinic Analytics</h1>
        <p className="text-slate-500 font-medium mt-1">Review clinic efficiency, consultation logs and queue histories.</p>
      </div>

      {/* KPI grids */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-5 mb-8">
        <div className="p-5 bg-white border border-slate-200 rounded-3xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Seen Today</span>
          <span className="text-2xl font-extrabold text-slate-900 block mt-2">{stats.patientsSeenToday}</span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-3xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Avg Duration</span>
          <span className="text-2xl font-extrabold text-slate-900 block mt-2">{stats.avgConsultationTime} <span className="text-xs font-semibold text-slate-400">min</span></span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-3xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Longest Visit</span>
          <span className="text-2xl font-extrabold text-slate-900 block mt-2">{stats.longestConsultation} <span className="text-xs font-semibold text-slate-400">min</span></span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-3xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Peak Hour</span>
          <span className="text-2xl font-extrabold text-slate-900 block mt-2">{stats.peakConsultationHour}</span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-3xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Emergency Cases</span>
          <span className="text-2xl font-extrabold text-slate-900 block mt-2">{stats.totalEmergencyCases}</span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-3xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Waiting List</span>
          <span className="text-2xl font-extrabold text-slate-900 block mt-2">{stats.totalWaitingPatients}</span>
        </div>
      </div>

      {/* Charts Panels */}
      <div className="grid lg:grid-cols-3 gap-8">
        
        {/* Daily Patients seen (Line Chart) */}
        <div className="lg:col-span-2 p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="text-lg font-bold text-slate-800">Completed consultations</h3>
            <p className="text-xs text-slate-400 font-semibold mt-0.5">Visits completed over the past 7 days</p>
          </div>
          <div className="w-full flex-grow pt-4">
            <Line data={lineChartData} options={lineChartOptions} />
          </div>
        </div>

        {/* Emergency Breakdown (Doughnut) */}
        <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="text-lg font-bold text-slate-800">Case Breakdown</h3>
            <p className="text-xs text-slate-400 font-semibold mt-0.5">Consultation priority logs for today</p>
          </div>
          <div className="w-full max-w-[200px] mx-auto flex-grow flex items-center justify-center py-4">
            {stats.patientsSeenToday === 0 ? (
              <div className="text-center py-6">
                <p className="text-slate-300 font-bold text-sm">No patients seen yet today</p>
              </div>
            ) : (
              <Doughnut data={doughnutChartData} options={doughnutChartOptions} />
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default AnalyticsPage;
