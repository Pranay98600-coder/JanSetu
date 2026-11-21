
import { useEffect, useState } from 'react';
import {
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  PlusCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

function CitizenDashboard() {
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState('');

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        setLoadingStats(true);
        setStatsError('');

        const response = await api.get('/citizen/complaints');

        setComplaints(Array.isArray(response.data) ? response.data : []);
      } catch (error) {
        console.error('Failed to fetch citizen complaints:', error);

        setStatsError('Unable to load complaint statistics.');
      } finally {
        setLoadingStats(false);
      }
    };

    fetchComplaints();
  }, []);

  // Normalize status for consistent comparison
  const normalizeStatus = (status) =>
    String(status || '')
      .toUpperCase()
      .replace(/[\s-]+/g, '_')
      .trim();

  const totalComplaints = complaints.length;

  const inProgressComplaints = complaints.filter((complaint) => {
    const status = normalizeStatus(complaint.status);

    return status === 'IN_PROGRESS';
  }).length;

  const resolvedComplaints = complaints.filter((complaint) => {
    const status = normalizeStatus(complaint.status);

    return status === 'RESOLVED';
  }).length;

  const pendingComplaints = complaints.filter((complaint) => {
    const status = normalizeStatus(complaint.status);

    return ![
      'IN_PROGRESS',
      'RESOLVED',
      'REJECTED'
    ].includes(status);
  }).length;

  const displayStat = (value) => {
    if (loadingStats) return '...';
    if (statsError) return '--';
    return value;
  };

  return (
    <div className="citizen-dashboard">
      <div className="citizen-welcome">
        <div>
          <h1>Welcome to JanSetu 👋</h1>
          <p>
            Your voice matters. Report civic issues and help make
            your community better.
          </p>
        </div>

        <button
          className="citizen-submit-btn"
          onClick={() => navigate('/citizen/submit-complaint')}
        >
          <PlusCircle size={19} />
          Submit Complaint
        </button>
      </div>

      <div className="citizen-stats-grid">
        {/* Total Complaints */}
        <div className="citizen-stat-card">
          <div className="citizen-stat-icon blue">
            <FileText size={23} />
          </div>
          <div>
            <p>Total Complaints</p>
            <h2>{displayStat(totalComplaints)}</h2>
          </div>
        </div>

        {/* In Progress */}
        <div className="citizen-stat-card">
          <div className="citizen-stat-icon orange">
            <Clock size={23} />
          </div>
          <div>
            <p>In Progress</p>
            <h2>{displayStat(inProgressComplaints)}</h2>
          </div>
        </div>

        {/* Resolved */}
        <div className="citizen-stat-card">
          <div className="citizen-stat-icon green">
            <CheckCircle size={23} />
          </div>
          <div>
            <p>Resolved</p>
            <h2>{displayStat(resolvedComplaints)}</h2>
          </div>
        </div>

        {/* Pending */}
        <div className="citizen-stat-card">
          <div className="citizen-stat-icon red">
            <AlertCircle size={23} />
          </div>
          <div>
            <p>Pending</p>
            <h2>{displayStat(pendingComplaints)}</h2>
          </div>
        </div>
      </div>

      {statsError && (
        <p style={{ color: '#dc2626', marginTop: '10px' }}>
          {statsError}
        </p>
      )}

      <div className="citizen-empty-card">
        <div className="citizen-empty-icon">
          <FileText size={35} />
        </div>

        <h2>Your complaints will appear here</h2>
        <p>
          Once you submit a civic complaint, you can monitor its
          progress from your dashboard.
        </p>

        <button
          className="citizen-submit-btn"
          onClick={() => navigate('/citizen/submit-complaint')}
        >
          <PlusCircle size={18} />
          Report an Issue
        </button>
      </div>
    </div>
  );
}

export default CitizenDashboard;
