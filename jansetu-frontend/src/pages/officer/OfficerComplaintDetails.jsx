import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import api from '../../services/api';
import OfficerComplaintAttachments from '../../components/officer/OfficerComplaintAttachments';
import OfficerEvidenceGallery from '../../components/officer/OfficerEvidenceGallery';
import ResolutionSubmission from '../../components/officer/ResolutionSubmission';

const STATUS_CLASSES = {
  SUBMITTED: 'submitted',
  UNDER_REVIEW: 'under-review',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in-progress',
  RESOLVED: 'resolved',
  REJECTED: 'rejected',
  REOPENED: 'reopened',
  CLOSED: 'closed',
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

function OfficerComplaintDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [investigationRemarks, setInvestigationRemarks] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    Promise.all([
      api.get(`/officer/complaints/${id}`),
      api.get(`/officer/complaints/${id}/history`),
    ])
      .then(([complaintResponse, historyResponse]) => {
        if (!active) return;

        setComplaint(complaintResponse.data);
        setHistory(
          Array.isArray(historyResponse.data) ? historyResponse.data : [],
        );
        setError('');
      })
      .catch((requestError) => {
        console.error('Failed to load complaint details:', requestError);
        if (active) {
          setError(
            requestError.response?.data?.message ||
              'Unable to load complaint details.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const refreshDetails = () => {
    setError('');
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  const handleInvestigationUpdate = async (event) => {
    event.preventDefault();
    const remarks = investigationRemarks.trim();

    if (!remarks) {
      setActionError('Enter an investigation update before submitting.');
      return;
    }

    try {
      setUpdatingStatus(true);
      setActionError('');
      setActionSuccess('');

      const response = await api.patch(`/officer/complaints/${id}/status`, {
        status: 'IN_PROGRESS',
        remarks,
      });

      setComplaint(response.data);
      setInvestigationRemarks('');
      setActionSuccess(
        complaint.status === 'ASSIGNED'
          ? 'Investigation started and update added to the status history.'
          : 'Investigation update added to the status history.',
      );
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      console.error('Investigation update failed:', requestError);
      setActionError(
        requestError.response?.data?.message ||
          'Unable to save the investigation update.',
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleResolutionSuccess = () => {
    setActionError('');
    setActionSuccess('Resolution evidence submitted and complaint resolved.');
    setReloadKey((key) => key + 1);
  };

  const isCurrentComplaint = complaint && complaint.id === Number(id);

  if ((loading && !isCurrentComplaint) || (!isCurrentComplaint && !error)) {
    return (
      <div className="officer-details-message" role="status">
        Loading complaint details...
      </div>
    );
  }

  if (!isCurrentComplaint) {
    return (
      <div className="officer-details-error" role="alert">
        <p>{error || 'Complaint not found.'}</p>
        <button type="button" onClick={refreshDetails}>
          Try again
        </button>
        <button
          type="button"
          onClick={() => navigate('/officer/complaints')}
        >
          Back to Assigned Complaints
        </button>
      </div>
    );
  }

  const hasCoordinates =
    complaint.latitude != null &&
    complaint.longitude != null &&
    Number.isFinite(Number(complaint.latitude)) &&
    Number.isFinite(Number(complaint.longitude));
  const resolvedUpdate = [...history]
    .reverse()
    .find((item) => item.newStatus === 'RESOLVED');
  const canAddInvestigationUpdate =
    complaint.status === 'ASSIGNED' || complaint.status === 'IN_PROGRESS';

  return (
    <div className="officer-complaint-details">
      <button
        type="button"
        className="officer-back-btn"
        onClick={() => navigate('/officer/complaints')}
      >
        <ArrowLeft size={18} />
        Back to Assigned Complaints
      </button>

      {error && (
        <div className="officer-dashboard-error" role="alert">
          {error}
          <button type="button" onClick={refreshDetails} disabled={loading}>
            Retry
          </button>
        </div>
      )}

      <div className="officer-details-heading">
        <div>
          <span className="officer-dashboard-tag">COMPLAINT DETAILS</span>
          <h1>{complaint.title || 'Title unavailable'}</h1>
          <p>Complaint Number: {complaint.complaintNumber || `ID ${complaint.id}`}</p>
        </div>

        <button
          type="button"
          className="officer-refresh-btn"
          onClick={refreshDetails}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {actionError && (
        <div className="officer-resolution-error" role="alert">
          <AlertCircle size={18} />
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div className="officer-resolution-success" role="status">
          {actionSuccess}
        </div>
      )}

      <div className="officer-details-grid">
        <section className="officer-details-card">
          <h2>Complaint Information</h2>
          <div className="officer-detail-row">
            <span>Category</span>
            <strong>{complaint.category || 'Not available'}</strong>
          </div>
          <div className="officer-detail-row">
            <span>Priority</span>
            <strong>
              <span
                className={`officer-priority-badge ${complaint.priority?.toLowerCase() || ''}`}
              >
                {complaint.priority || 'Not available'}
              </span>
            </strong>
          </div>
          <div className="officer-detail-row">
            <span>Current Status</span>
            <strong>
              <span
                className={`officer-status-badge ${STATUS_CLASSES[complaint.status] || ''}`}
              >
                {formatStatus(complaint.status)}
              </span>
            </strong>
          </div>
          <div className="officer-detail-row">
            <span>Submitted On</span>
            <strong>{formatDate(complaint.createdAt)}</strong>
          </div>
          <div className="officer-detail-row">
            <span>Last Updated</span>
            <strong>{formatDate(complaint.updatedAt)}</strong>
          </div>
          {resolvedUpdate && (
            <div className="officer-detail-row">
              <span>Resolved On</span>
              <strong>{formatDate(resolvedUpdate.changedAt)}</strong>
            </div>
          )}
          {complaint.citizenId != null && (
            <div className="officer-detail-row">
              <span>Citizen Reference</span>
              <strong>{complaint.citizenId}</strong>
            </div>
          )}
        </section>

        <section className="officer-details-card">
          <h2>Complaint Description</h2>
          <p className="officer-description">
            {complaint.description || 'Description not available.'}
          </p>
          <h3>
            <MapPin size={17} />
            Reported Address
          </h3>
          <p>{complaint.address || 'Address not available.'}</p>
        </section>
      </div>

      <section className="officer-details-card officer-location-section">
        <h2>
          <MapPin size={19} />
          Reported Location
        </h2>
        {hasCoordinates ? (
          <>
            <div className="officer-coordinate-text">
              Latitude: {Number(complaint.latitude).toFixed(6)}
              {' | '}
              Longitude: {Number(complaint.longitude).toFixed(6)}
            </div>
            <MapContainer
              center={[
                Number(complaint.latitude),
                Number(complaint.longitude),
              ]}
              zoom={16}
              scrollWheelZoom
              className="officer-details-map"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker
                position={[
                  Number(complaint.latitude),
                  Number(complaint.longitude),
                ]}
              >
                <Popup>{complaint.title}</Popup>
              </Marker>
            </MapContainer>
          </>
        ) : (
          <p>Location coordinates were not provided for this complaint.</p>
        )}
      </section>

      {canAddInvestigationUpdate && (
        <section className="officer-details-card officer-investigation-card">
          <h2>
            <Clock size={19} />
            {complaint.status === 'ASSIGNED'
              ? 'Start Investigation'
              : 'Investigation Update'}
          </h2>
          <p>
            Record a factual update. It will be saved to the complaint status
            history and is limited to 500 characters.
          </p>
          <form onSubmit={handleInvestigationUpdate}>
            <label htmlFor="investigation-remarks">Investigation remarks</label>
            <textarea
              id="investigation-remarks"
              value={investigationRemarks}
              onChange={(event) => setInvestigationRemarks(event.target.value)}
              maxLength={500}
              rows={4}
              placeholder="Describe the inspection, action taken, or next step..."
              required
            />
            <div className="officer-investigation-actions">
              <span>{investigationRemarks.length}/500</span>
              <button
                type="submit"
                className="officer-start-work-btn"
                disabled={updatingStatus || !investigationRemarks.trim()}
              >
                {updatingStatus
                  ? 'Saving update...'
                  : complaint.status === 'ASSIGNED'
                    ? 'Start Work'
                    : 'Add Update'}
              </button>
            </div>
          </form>
        </section>
      )}

      <OfficerComplaintAttachments complaintId={id} />

      {complaint.status === 'IN_PROGRESS' && (
        <ResolutionSubmission
          complaintId={id}
          onSuccess={handleResolutionSuccess}
        />
      )}

      <OfficerEvidenceGallery complaintId={id} />

      <section className="officer-details-card officer-history-section">
        <h2>
          <Clock size={19} />
          Complaint Status History
        </h2>
        {history.length === 0 ? (
          <p>No status history is available yet.</p>
        ) : (
          <div className="officer-history-list">
            {history.map((item, index) => (
              <div className="officer-history-item" key={item.id ?? index}>
                <span className="officer-history-dot" />
                <div>
                  <strong>{formatStatus(item.newStatus)}</strong>
                  <p>
                    {item.previousStatus
                      ? `${formatStatus(item.previousStatus)} → ${formatStatus(item.newStatus)}`
                      : 'Complaint created'}
                  </p>
                  <span className="officer-history-date">
                    <CalendarDays size={13} />
                    {formatDate(item.changedAt)}
                  </span>
                  {item.changedByName && (
                    <span className="officer-history-actor">
                      Recorded by {item.changedByName}
                      {item.changedByRole
                        ? ` (${formatStatus(item.changedByRole)})`
                        : ''}
                    </span>
                  )}
                  {item.remarks && <p>{item.remarks}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default OfficerComplaintDetails;
