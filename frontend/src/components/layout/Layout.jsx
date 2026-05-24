import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const adminNav = [
  { label: 'Dashboard',       path: '/dashboard', icon: 'ti-layout-dashboard' },
  { label: 'Inventory',       path: '/inventory',  icon: 'ti-packages'         },
  { label: 'Reports',         path: '/reports',    icon: 'ti-chart-bar'        },
  { label: 'Bill History',    path: '/history',    icon: 'ti-history'          },
  { label: 'Staff',           path: '/staff',      icon: 'ti-users'            },
  { label: 'Settings',        path: '/settings',   icon: 'ti-settings'         },
];

const salesmanNav = [
  { label: 'New Bill',       path: '/billing', icon: 'ti-receipt'  },
  { label: "Today's Sales",  path: '/today',   icon: 'ti-sun'      },
  { label: 'Bill History',   path: '/history', icon: 'ti-history'  },
];

export default function Layout({ children }) {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const navItems = isAdmin ? adminNav : salesmanNav;
  const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'U';

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <div className="app-layout">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h2>Madhav Paridhan</h2>
          <span>{isAdmin ? 'Admin Panel' : 'Sales Counter'}</span>
        </div>

        <div className="sidebar-role">
          <div className="avatar">{initials}</div>
          <div className="info">
            <div className="name">{user?.name}</div>
            <div className="role-badge">{isAdmin ? '👑 Admin' : '🧾 Salesman'}</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">{isAdmin ? 'Management' : 'Counter'}</div>
          {navItems.map(item => (
            <button
              key={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <i className={`ti ${item.icon}`} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="logout-btn" onClick={handleLogout}>
            <i className="ti ti-logout" />
            Logout
          </button>
        </div>
      </aside>

      {/* ── Main content ── */}
      <main className="main-content">{children}</main>
    </div>
  );
}
