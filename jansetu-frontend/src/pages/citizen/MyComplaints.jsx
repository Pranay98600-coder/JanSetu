import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Eye,
  FileText,
  MapPin,
  PlusCircle,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import api from '../../services/api';

const COMPLAINT_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'REJECTED',
  'REOPENED',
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
  if (!date) return 'Date unavailable';

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return 'Date unavailable';

  return parsedDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function MyComplaints() {
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const refreshComplaints = () => {
    setError('');
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  useEffect(() => {
    let active = true;

    api.get('/citizen/complaints')
      .then((response) => {
        if (active) {
          setComplaints(Array.isArray(response.data) ? response.data : []);
        }
      })
      .catch((err) => {
        console.error('Failed to fetch complaints:', err);
        console.error('Backend response:', err.response?.data);

        if (active) {
          setError(
            err.response?.data?.message ||
              'Unable to load your complaints. Please try again.',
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

  const categories = useMemo(
    () =>
      [...new Set(complaints.map((complaint) => complaint.category).filter(Boolean))]
        .sort((first, second) => first.localeCompare(second)),
    [complaints],
  );

  const filteredComplaints = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return complaints.filter((complaint) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          complaint.title,
          complaint.description,
          complaint.complaintNumber,
          complaint.id == null ? '' : String(complaint.id),
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(normalizedSearch));
      const matchesStatus =
        !statusFilter || complaint.status === statusFilter;
      const matchesCategory =
        !categoryFilter || complaint.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [complaints, search, statusFilter, categoryFilter]);

  return (
    <div className="my-complaints-page">
      <div className="my-complaints-heading">
        <div>
          <h1>My Complaints</h1>
          <p>View and monitor the civic complaints you have submitted.</p>
        </div>

        <button
          type="button"
          className="my-complaints-refresh"
          onClick={refreshComplaints}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="complaints-message" role="status">
          Loading your complaints...
        </div>
      ) : error ? (
        <div className="complaints-error" role="alert">
          {error}
          <button type="button" onClick={refreshComplaints}>
            Try Again
          </button>
        </div>
      ) : complaints.length === 0 ? (
        <div className="complaints-empty">
          <div className="complaints-empty-icon">
            <FileText size={35} />
          </div>
          <h2>No Complaints Yet</h2>
          <p>
            You haven&apos;t submitted any civic complaints. Report an issue to
            help improve your community.
          </p>
          <button
            type="button"
            className="citizen-submit-btn"
            onClick={() => navigate('/citizen/submit-complaint')}
          >
            <PlusCircle size={18} />
            Submit Your First Complaint
          </button>
        </div>
      ) : (
        <>
          <div className="complaint-filters" aria-label="Filter complaints">
            <label className="complaint-search">
              <Search size={18} aria-hidden="true" />
              <span className="visually-hidden">Search complaints</span>
              <input
                type="search"
                placeholder="Search title, description or complaint ID"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <label className="complaint-filter-select">
              <SlidersHorizontal size={17} aria-hidden="true" />
              <span className="visually-hidden">Filter by status</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="">All statuses</option>
                {COMPLAINT_STATUSES.map((status) => (
                  <option value={status} key={status}>
                    {formatStatus(status)}
                  </option>
                ))}
              </select>
            </label>

            <label className="complaint-filter-select">
              <span className="visually-hidden">Filter by category</span>
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option value={category} key={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="my-complaints-list-heading">
            <h2>Complaint History</h2>
            <span>
              {filteredComplaints.length} of {complaints.length} complaints
            </span>
          </div>

          {filteredComplaints.length === 0 ? (
            <div className="complaints-message">
              No complaints match your search or filters.
            </div>
          ) : (
            <div className="citizen-complaint-list">
              {filteredComplaints.map((complaint) => (
                <article className="citizen-complaint-card" key={complaint.id}>
                  <div className="citizen-complaint-card-main">
                    <div className="citizen-complaint-card-heading">
                      <div>
                        <span className="complaint-number">
                          {complaint.complaintNumber || `ID ${complaint.id}`}
                        </span>
                        <h3>{complaint.title || 'Title not available'}</h3>
                      </div>
                      <span
                        className={`complaint-status-badge citizen-complaint-status ${
                          STATUS_CLASSES[complaint.status] || ''
                        }`}
                      >
                        {formatStatus(complaint.status)}
                      </span>
                    </div>

                    {complaint.description && (
                      <p className="citizen-complaint-description">
                        {complaint.description}
                      </p>
                    )}

                    <div className="citizen-complaint-meta">
                      <span>
                        <FileText size={15} />
                        {complaint.category || 'Category unavailable'}
                      </span>
                      <span>
                        <CalendarDays size={15} />
                        {formatDate(complaint.createdAt)}
                      </span>
                      {complaint.priority && (
                        <span
                          className={`priority-badge priority-${complaint.priority.toLowerCase()}`}
                        >
                          Priority: {complaint.priority}
                        </span>
                      )}
                      {complaint.address && (
                        <span>
                          <MapPin size={15} />
                          {complaint.address}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="complaint-view-btn"
                    onClick={() =>
                      navigate(`/citizen/complaints/${complaint.id}`)
                    }
                  >
                    <Eye size={16} />
                    View Details
                  </button>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default MyComplaints;
