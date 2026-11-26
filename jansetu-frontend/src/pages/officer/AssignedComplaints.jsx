import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ClipboardList,
  Eye,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'REJECTED',
  'REOPENED',
  'CLOSED',
];

const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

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

function AssignedComplaints() {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');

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
        console.error('Failed to load assigned complaints:', err);
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              'Unable to load assigned complaints.',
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
    const searchText = search.trim().toLowerCase();

    return complaints
      .filter((complaint) => {
        const matchesSearch =
          !searchText ||
          [
            complaint.complaintNumber,
            complaint.title,
            complaint.description,
            complaint.category,
            complaint.address,
          ]
            .filter(Boolean)
            .some((value) => value.toLowerCase().includes(searchText));
        const matchesStatus =
          !statusFilter || complaint.status === statusFilter;
        const matchesPriority =
          !priorityFilter || complaint.priority === priorityFilter;
        const matchesCategory =
          !categoryFilter || complaint.category === categoryFilter;

        return (
          matchesSearch &&
          matchesStatus &&
          matchesPriority &&
          matchesCategory
        );
      })
      .sort((first, second) => {
        if (sortBy === 'priority') {
          return (
            (PRIORITY_RANK[second.priority] || 0) -
              (PRIORITY_RANK[first.priority] || 0) ||
            new Date(second.createdAt || 0) - new Date(first.createdAt || 0)
          );
        }

        const dateDifference =
          new Date(second.createdAt || 0) - new Date(first.createdAt || 0);
        return sortBy === 'oldest' ? -dateDifference : dateDifference;
      });
  }, [
    complaints,
    search,
    statusFilter,
    priorityFilter,
    categoryFilter,
    sortBy,
  ]);

  const getStatusClass = (status) =>
    `officer-status-badge ${status?.toLowerCase().replaceAll('_', '-') || ''}`;

  const getPriorityClass = (priority) =>
    `officer-priority-badge ${priority?.toLowerCase() || ''}`;

  return (
    <div className="assigned-complaints-page">
      <div className="assigned-page-heading">
        <div>
          <span className="officer-dashboard-tag">WORKSPACE</span>
          <h1>Assigned Complaints</h1>
          <p>Review and manage complaints assigned to your officer account.</p>
        </div>

        <button
          type="button"
          className="officer-refresh-btn"
          onClick={refreshComplaints}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="assigned-complaint-summary">
        <ClipboardList size={22} />
        <div>
          <strong>{loading || error ? '—' : complaints.length}</strong>
          <span>Total assigned complaints</span>
        </div>
      </div>

      {error && (
        <div className="officer-dashboard-error" role="alert">
          {error}
          <button type="button" onClick={refreshComplaints} disabled={loading}>
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <div className="officer-table-message" role="status">
          Loading assigned complaints...
        </div>
      ) : !error && complaints.length === 0 ? (
        <div className="officer-assigned-empty">
          <ClipboardList size={34} />
          <h2>No assigned complaints</h2>
          <p>Complaints assigned to you will appear here.</p>
        </div>
      ) : (
        !error && (
          <>
            <div className="assigned-complaint-filters" aria-label="Complaint filters">
              <label className="assigned-search">
                <Search size={18} aria-hidden="true" />
                <span className="officer-visually-hidden">
                  Search complaints
                </span>
                <input
                  type="search"
                  placeholder="Search number, title, description, category or location"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>

              <label className="officer-filter-control">
                <span className="officer-visually-hidden">Filter by status</span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="">All statuses</option>
                  {STATUSES.map((status) => (
                    <option value={status} key={status}>
                      {formatStatus(status)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="officer-filter-control">
                <SlidersHorizontal size={16} aria-hidden="true" />
                <span className="officer-visually-hidden">
                  Filter by priority
                </span>
                <select
                  value={priorityFilter}
                  onChange={(event) => setPriorityFilter(event.target.value)}
                >
                  <option value="">All priorities</option>
                  {PRIORITIES.map((priority) => (
                    <option value={priority} key={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </label>

              <label className="officer-filter-control">
                <span className="officer-visually-hidden">
                  Filter by category
                </span>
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

              <label className="officer-filter-control officer-sort-control">
                <span className="officer-visually-hidden">
                  Sort complaints
                </span>
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="priority">Highest priority</option>
                </select>
              </label>
            </div>

            <div className="assigned-complaint-results-heading">
              <h2>Complaint Queue</h2>
              <span>
                {filteredComplaints.length} of {complaints.length} shown
              </span>
            </div>

            {filteredComplaints.length === 0 ? (
              <div className="officer-assigned-empty">
                No complaints match the current search and filters.
              </div>
            ) : (
              <div className="assigned-complaints-table-wrapper">
                <table className="assigned-complaints-table">
                  <thead>
                    <tr>
                      <th>Complaint</th>
                      <th>Description</th>
                      <th>Category</th>
                      <th>Location</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Submitted</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredComplaints.map((complaint) => (
                      <tr key={complaint.id}>
                        <td>
                          <strong>{complaint.title || 'Title unavailable'}</strong>
                          <span className="officer-complaint-number">
                            {complaint.complaintNumber || `ID ${complaint.id}`}
                          </span>
                        </td>
                        <td>
                          <span className="officer-complaint-description">
                            {complaint.description || 'Description unavailable'}
                          </span>
                        </td>
                        <td>{complaint.category || '—'}</td>
                        <td>
                          <span className="officer-complaint-location">
                            {complaint.address ? (
                              <>
                                <MapPin size={14} />
                                {complaint.address}
                              </>
                            ) : (
                              '—'
                            )}
                          </span>
                        </td>
                        <td>
                          <span className={getPriorityClass(complaint.priority)}>
                            {complaint.priority || '—'}
                          </span>
                        </td>
                        <td>
                          <span className={getStatusClass(complaint.status)}>
                            {formatStatus(complaint.status)}
                          </span>
                        </td>
                        <td>
                          <span className="officer-submission-date">
                            <CalendarDays size={14} />
                            {formatDate(complaint.createdAt)}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="officer-view-btn"
                            onClick={() =>
                              navigate(`/officer/complaints/${complaint.id}`)
                            }
                          >
                            <Eye size={16} />
                            Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )
      )}
    </div>
  );
}

export default AssignedComplaints;
