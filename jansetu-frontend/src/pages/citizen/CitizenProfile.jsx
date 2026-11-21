
import {
  UserCircle,
  Mail,
  Phone,
  ShieldCheck,
  ArrowLeft,
  MapPin,
  FileText
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import authService from '../../services/authService';

function CitizenProfile() {
  const navigate = useNavigate();
  const user = authService.getUser();

  const fullName =
    user?.fullName || user?.name || user?.username || 'Citizen';

  const email =
    user?.email || user?.emailAddress || null;

  const phone =
    user?.phoneNumber || user?.phone || user?.mobileNumber || user?.mobile || null;

  const userId =
    user?.id || user?.userId || user?.citizenId || null;

  const role =
    user?.role || 'CITIZEN';

  const address =
    user?.address || user?.residentialAddress || user?.location || null;

  return (
    <div className="citizen-profile-page">

      {/* Header */}
      <div className="citizen-profile-header">
        <button
          className="citizen-profile-back"
          onClick={() => navigate('/citizen/dashboard')}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <h1>My Profile</h1>
        <p>View your personal and account information.</p>
      </div>

      {/* Profile Card */}
      <div className="citizen-profile-card">
        <div className="citizen-profile-avatar">
          <UserCircle size={75} />
        </div>

        <div className="citizen-profile-main">
          <h2>{fullName}</h2>

          <span className="citizen-profile-role">
            <ShieldCheck size={15} />
            {role}
          </span>

          {email && (
            <p className="citizen-profile-email">
              <Mail size={16} />
              {email}
            </p>
          )}
        </div>
      </div>

      {/* Personal Information */}
      <div className="citizen-profile-details-card">
        <h2>Personal Information</h2>

        <div className="citizen-profile-detail">
          <div className="citizen-profile-detail-icon">
            <UserCircle size={20} />
          </div>
          <div>
            <span>Full Name</span>
            <strong>{fullName}</strong>
          </div>
        </div>

        <div className="citizen-profile-detail">
          <div className="citizen-profile-detail-icon">
            <Mail size={20} />
          </div>
          <div>
            <span>Email Address</span>
            <strong>{email || 'Not available'}</strong>
          </div>
        </div>

        <div className="citizen-profile-detail">
          <div className="citizen-profile-detail-icon">
            <Phone size={20} />
          </div>
          <div>
            <span>Phone Number</span>
            <strong>{phone || 'Not available'}</strong>
          </div>
        </div>

        {address && (
          <div className="citizen-profile-detail">
            <div className="citizen-profile-detail-icon">
              <MapPin size={20} />
            </div>
            <div>
              <span>Address</span>
              <strong>{address}</strong>
            </div>
          </div>
        )}

        <div className="citizen-profile-detail">
          <div className="citizen-profile-detail-icon">
            <ShieldCheck size={20} />
          </div>
          <div>
            <span>Account Role</span>
            <strong>{role}</strong>
          </div>
        </div>

        {userId && (
          <div className="citizen-profile-detail">
            <div className="citizen-profile-detail-icon">
              <FileText size={20} />
            </div>
            <div>
              <span>User ID</span>
              <strong>{userId}</strong>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}

export default CitizenProfile;
