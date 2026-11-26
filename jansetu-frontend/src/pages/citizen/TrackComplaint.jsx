import { useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle,
  MapPin,
  Search,
} from 'lucide-react';
import ComplaintTimeline from '../../components/citizen/ComplaintTimeline';
import api from '../../services/api';

const PROGRESS_STAGES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
];

const STATUS_CLASSES = {
  SUBMITTED: 'status-submitted',
  UNDER_REVIEW: 'status-review',
  ASSIGNED: 'status-assigned',
  IN_PROGRESS: 'status-progress',
  RESOLVED: 'status-resolved',
  REJECTED: 'status-rejected',
  REOPENED: 'status-reopened',
  CLOSED: 'status-closed',
};

function formatStatus(status) {
  if (!status) return 'Unknown';

  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(date) {
  if (!date) return 'Not available';

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return 'Not available';

  return parsedDate.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getProgressIndex(status) {
  if (status === 'REOPENED') return PROGRESS_STAGES.indexOf('IN_PROGRESS');
  return PROGRESS_STAGES.indexOf(status);
}

function TrackComplaint() {
  const [complaintNumber, setComplaintNumber] = useState('');
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTrack = async (event) => {
    event.preventDefault();
    const trackingNumber = complaintNumber.trim();
    if (!trackingNumber) return;

    try {
      setLoading(true);
      setError('');
      setComplaint(null);

      const response = await api.get(
        `/citizen/complaints/track/${encodeURIComponent(trackingNumber)}`,
      );
      setComplaint(response.data);
    } catch (err) {
      console.error('Failed to track complaint:', err);
      console.error('Backend response:', err.response?.data);

      setError(
        err.response?.data?.message ||
          'Unable to find that complaint. Check the complaint number and try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const currentStage = getProgressIndex(complaint?.status);
  const isRejected = complaint?.status === 'REJECTED';

  return (
    <div className="track-complaint-page">
      <header className="track-complaint-heading">
        <span className="track-complaint-eyebrow">CITIZEN SERVICES</span>
        <h1>Track Complaint</h1>
        <p>Enter your complaint number to view its latest status and updates.</p>
      </header>

      <form className="track-complaint-search" onSubmit={handleTrack}>
        <label htmlFor="complaint-number">Complaint number</label>
        <div className="track-complaint-search-row">
          <input
            id="complaint-number"
            type="text"
            value={complaintNumber}
            onChange={(event) => setComplaintNumber(event.target.value)}
            placeholder="Enter your complaint number"
            autoComplete="off"
            required
          />
          <button type="submit" disabled={loading || !complaintNumber.trim()}>
            <Search size={18} />
            {loading ? 'Searching...' : 'Track'}
          </button>
        </div>
        <p>
          Find your complaint number in <strong>My Complaints</strong>.
        </p>
      </form>

      {error && (
        <div className="track-complaint-error" role="alert">
          <AlertCircle size={19} />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="track-complaint-message" role="status">
          Looking up your complaint...
        </div>
      )}

      {complaint && (
        <section className="track-complaint-result">
          <div className="track-complaint-summary">
            <div className="track-complaint-summary-heading">
              <div>
                <span className="track-complaint-reference">
                  {complaint.complaintNumber || `ID ${complaint.id}`}
                </span>
                <h2>{complaint.title || 'Title not available'}</h2>
              </div>
              <span
                className={`complaint-status-badge ${
                  STATUS_CLASSES[complaint.status] || ''
                }`}
              >
                {formatStatus(complaint.status)}
              </span>
            </div>

            <div className="track-complaint-meta">
              <span>
                <CalendarDays size={16} />
                Submitted {formatDate(complaint.createdAt)}
              </span>
              {complaint.address && (
                <span>
                  <MapPin size={16} />
                  {complaint.address}
                </span>
              )}
            </div>
          </div>

          <section className="track-progress-card">
            <div className="track-section-heading">
              <div>
                <h2>Progress overview</h2>
                <p>
                  An overview inferred from the current status, not a record of
                  the dates each step occurred.
                </p>
              </div>
            </div>

            {isRejected ? (
              <div className="track-rejected-notice">
                <AlertCircle size={21} />
                <span>
                  This complaint is currently marked as rejected. Review the
                  status history below for recorded remarks.
                </span>
              </div>
            ) : (
              <div className="track-progress-steps">
                {PROGRESS_STAGES.map((stage, index) => {
                  const completed = index <= currentStage;

                  return (
                    <div
                      className={`track-progress-step ${
                        completed ? 'completed' : ''
                      }`}
                      key={stage}
                    >
                      <span className="track-progress-marker">
                        {completed ? (
                          <CheckCircle size={20} />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span>{formatStatus(stage)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <ComplaintTimeline complaintId={complaint.id} />
        </section>
      )}
    </div>
  );
}

export default TrackComplaint;
