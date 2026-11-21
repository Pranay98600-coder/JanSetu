
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus,
  ClipboardList,
  MapPin,
  Home,
  UserCircle
} from 'lucide-react';

function CitizenSidebar() {
  const navClass = ({ isActive }) =>
    isActive ? 'citizen-nav-link active' : 'citizen-nav-link';

  return (
    <aside className="citizen-sidebar">
      <div className="citizen-sidebar-brand">
        <div className="citizen-brand-icon">J</div>
        <div>
          <h2>JanSetu</h2>
          <span>Citizen Portal</span>
        </div>
      </div>

      <div className="citizen-menu-label">MAIN MENU</div>

      <nav className="citizen-nav">
        <NavLink to="/citizen/dashboard" className={navClass}>
          <LayoutDashboard size={19} />
          <span>Dashboard</span>
        </NavLink>

        <NavLink to="/citizen/submit-complaint" className={navClass}>
          <FilePlus size={19} />
          <span>Submit Complaint</span>
        </NavLink>

        <NavLink to="/citizen/complaints" className={navClass}>
          <ClipboardList size={19} />
          <span>My Complaints</span>
        </NavLink>

        <NavLink to="/citizen/track" className={navClass}>
          <MapPin size={19} />
          <span>Track Complaint</span>
        </NavLink>

        {/* My Profile */}
        <NavLink to="/citizen/profile" className={navClass}>
          <UserCircle size={19} />
          <span>My Profile</span>
        </NavLink>
      </nav>

      <div className="citizen-sidebar-bottom">
        <NavLink to="/" className="citizen-nav-link">
          <Home size={19} />
          <span>Back to Home</span>
        </NavLink>
      </div>
    </aside>
  );
}

export default CitizenSidebar;
