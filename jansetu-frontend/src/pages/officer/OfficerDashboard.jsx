import { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle,
  ClipboardList,
  Clock,
  MapPin,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import authService from '../../services/authService';

const PRIORITY_RANK = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

function formatStatus(status) {
  if (!status) return 'Unknown';

  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(date) {
  if (!date) return 'Date unavailable';

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return 'Date unavailable';

  return parsedDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function OfficerDashboard() {
  const navigate = useNavigate();
  const user = authService.getUser();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const refreshComplaints = () => {
    setError('');
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  useEffect(() => {
    let active = true;

    api.get('/officer/complaints')
      .then((response) => {
        if (!Array.isArray(response.data)) {
          throw new Error('Unexpected complaint data received from the server.');
        }
        if (active) setComplaints(response.data);
      })
      .catch((err) => {
        console.error('Officer dashboard API error:', err);
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              'Unable to load your assigned complaints.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const stats = [
    {
      title: 'Pending Action',
      value: complaints.filter((complaint) => complaint.status === 'ASSIGNED').length,
      icon: ClipboardList,
      color: 'blue',
    },
    {
      title: 'Under Review',
      value: complaints.filter((complaint) => complaint.status === 'UNDER_REVIEW').length,
      icon: Clock,
      color: 'purple',
    },
    {
      title: 'In Progress',
      value: complaints.filter((complaint) => complaint.status === 'IN_PROGRESS').length,
      icon: Activity,
      color: 'orange',
    },
    {
      title: 'Resolved',
      value: complaints.filter((complaint) => complaint.status === 'RESOLVED').length,
      icon: CheckCircle,
      color: 'green',
    },
    {
      title: 'High Priority',
      value: complaints.filter(
        (complaint) =>
          complaint.priority === 'HIGH' || complaint.priority === 'CRITICAL',
      ).length,
      icon: ShieldAlert,
      color: 'red',
    },
  ];

  const recentComplaints = [...complaints]
    .sort((first, second) => {
      const firstDate = new Date(first.createdAt || 0).getTime();
      const secondDate = new Date(second.createdAt || 0).getTime();
      return secondDate - firstDate;
    })
    .slice(0, 5);

  const priorityComplaints = complaints
    .filter(
      (complaint) =>
        complaint.priority === 'HIGH' || complaint.priority === 'CRITICAL',
    )
    .sort(
      (first, second) =>
        PRIORITY_RANK[second.priority] - PRIORITY_RANK[first.priority],
    )
    .slice(0, 5);

  const openComplaint = (complaintId) =>
    navigate(`/officer/complaints/${complaintId}`);

  return (
    <div className="officer-dashboard">
      <div className="officer-welcome">
        <div>
          <span className="officer-dashboard-tag">OFFICER DASHBOARD</span>
          <h1>Welcome, {user?.fullName || 'Officer'}!</h1>
          <p>
            Review assigned civic complaints, record investigation updates,
            and document completed resolutions.
          </p>
          <button
            type="button"
            className="officer-dashboard-cta"
            onClick={() => navigate('/officer/complaints')}
          >
            <ClipboardList size={17} />
            Manage assigned complaints
          </button>
        </div>
      </div>

      <div className="officer-dashboard-actions">
        <div>
          <h2>Work Overview</h2>
          <p>Statistics are based on complaints assigned to your account.</p>
        </div>
        <button
          type="button"
          onClick={refreshComplaints}
          disabled={loading}
          className="officer-refresh-btn"
        >
          <RefreshCw size={16} />
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div className="officer-dashboard-error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button type="button" onClick={refreshComplaints} disabled={loading}>
            Try again
          </button>
        </div>
      )}

      <div className="officer-stats-grid">
        <div className="officer-stat-card">
          <div className="officer-stat-icon blue">
            <ClipboardList size={23} />
          </div>
          <div>
            <p>Total Assigned</p>
            <h2>{loading || error ? '—' : complaints.length}</h2>
          </div>
        </div>
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="officer-stat-card" key={stat.title}>
              <div className={`officer-stat-icon ${stat.color}`}>
                <Icon size={23} />
              </div>
              <div>
                <p>{stat.title}</p>
                <h2>{loading || error ? '—' : stat.value}</h2>
              </div>
            </div>
          );
        })}
      </div>

      {loading ? (
        <div className="officer-dashboard-state" role="status">
          Loading assigned complaints...
        </div>
      ) : !error && complaints.length === 0 ? (
        <div className="officer-dashboard-state officer-dashboard-empty">
          <ClipboardList size={30} />
          <h2>No complaints assigned</h2>
          <p>New assignments will appear here when they are assigned to you.</p>
        </div>
      ) : (
        !error && (
          <div className="officer-dashboard-lists">
            <section className="officer-dashboard-list-card">
              <div className="officer-dashboard-list-heading">
                <div>
                  <h2>Recent Assigned Complaints</h2>
                  <p>Latest complaints assigned to your account.</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/officer/complaints')}
                >
                  View all
                </button>
              </div>
              {recentComplaints.length === 0 ? (
                <p className="officer-dashboard-list-empty">
                  No recent complaints.
                </p>
              ) : (
                <div className="officer-dashboard-complaints">
                  {recentComplaints.map((complaint) => (
                    <button
                      type="button"
                      className="officer-dashboard-complaint"
                      key={complaint.id}
                      onClick={() => openComplaint(complaint.id)}
                    >
                      <span className="officer-dashboard-complaint-icon">
                        <ClipboardList size={18} />
                      </span>
                      <span className="officer-dashboard-complaint-copy">
                        <strong>{complaint.title}</strong>
                        <small>
                          {complaint.complaintNumber} · {formatDate(complaint.createdAt)}
                        </small>
                      </span>
                      <span
                        className={`officer-status-badge ${complaint.status?.toLowerCase().replaceAll('_', '-')}`}
                      >
                        {formatStatus(complaint.status)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="officer-dashboard-list-card">
              <div className="officer-dashboard-list-heading">
                <div>
                  <h2>Priority Complaints</h2>
                  <p>High and critical priority assignments.</p>
                </div>
                <ShieldAlert size={20} />
              </div>
              {priorityComplaints.length === 0 ? (
                <p className="officer-dashboard-list-empty">
                  No high or critical priority complaints are assigned.
                </p>
              ) : (
                <div className="officer-dashboard-complaints">
                  {priorityComplaints.map((complaint) => (
                    <button
                      type="button"
                      className="officer-dashboard-complaint"
                      key={complaint.id}
                      onClick={() => openComplaint(complaint.id)}
                    >
                      <span
                        className={`officer-priority-badge ${complaint.priority.toLowerCase()}`}
                      >
                        {complaint.priority}
                      </span>
                      <span className="officer-dashboard-complaint-copy">
                        <strong>{complaint.title}</strong>
                        <small>
                          {complaint.complaintNumber}
                          {complaint.address ? (
                            <>
                              {' · '}
                              <MapPin size={12} />
                              {complaint.address}
                            </>
                          ) : null}
                        </small>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        )
      )}
    </div>
  );
}

export default OfficerDashboard;
