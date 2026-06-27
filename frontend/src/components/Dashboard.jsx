import React, { useState, useEffect } from 'react';
import { API_URL } from '../config';
import './Dashboard.css';

const Dashboard = ({ user }) => {
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    underReview: 0,
    obsolete: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/dashboard/stats`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (!res.ok) {
          throw new Error('Failed to retrieve dashboard stats');
        }
        
        const data = await res.json();
        setStats(data);
      } catch (err) {
        console.error('Stats loading error:', err);
        setError('Could not connect to database to fetch real-time stats.');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const getLocalDateString = () => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return new Date().toLocaleDateString(undefined, options);
  };

  const statCards = [
    {
      title: 'Total Documents',
      value: stats.total,
      description: 'System Registered Documents',
      class: 'stat-total',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
      )
    },
    {
      title: 'Active Documents',
      value: stats.active,
      description: 'Effective & Enforced Files',
      class: 'stat-active',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      )
    },
    {
      title: 'Under Review',
      value: stats.underReview,
      description: 'Awaiting Accreditation / Audit',
      class: 'stat-review',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      )
    },
    {
      title: 'Obsolete Documents',
      value: stats.obsolete,
      description: 'Archived Historical Versions',
      class: 'stat-obsolete',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      )
    }
  ];

  return (
    <div className="dashboard-container">
      {/* Welcome Header */}
      <header className="dashboard-welcome">
        <div className="welcome-text-container">
          <h1 className="welcome-title">Welcome back, {user?.username || 'Officer'}</h1>
          <p className="welcome-date">{getLocalDateString()}</p>
        </div>
        <div className="college-badge">
          <span className="badge-bullet" />
          <span className="badge-text">{user?.role} Access Mode</span>
        </div>
      </header>

      {error && (
        <div className="dashboard-error">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Grid of Stat Cards */}
      <section className="stats-grid">
        {statCards.map((card, idx) => (
          <div key={idx} className={`stat-card ${card.class} ${loading ? 'shimmer-card' : ''}`}>
            <div className="card-header-info">
              <span className="stat-title">{card.title}</span>
              <span className="stat-icon-wrapper">{card.icon}</span>
            </div>
            <div className="card-value-container">
              <span className="stat-value">{loading ? '...' : card.value}</span>
            </div>
            <div className="card-footer-info">
              <span className="stat-desc">{card.description}</span>
            </div>
          </div>
        ))}
      </section>

      {/* Hospital Quality Framework / Accreditation Guidelines Showcase */}
      <section className="college-guidelines-showcase">
        <h2 className="section-title">Yekatit 12 Hospital Medical College Standards</h2>
        <div className="showcase-grid">
          <div className="showcase-card">
            <h3>Accreditation Readiness</h3>
            <p>Ensure that all technical SOPs, managerial guidelines, and forms strictly adhere to college numbering policies and are reviewed within their designated cycles to secure accreditation compliance.</p>
          </div>
          <div className="showcase-card">
            <h3>Controlled Copy Distribution</h3>
            <p>All printed or digital document copies must be registered under Copy Control. Assign holders, departments, and track issue dates to safeguard document integrity across service areas.</p>
          </div>
          <div className="showcase-card">
            <h3>Revision Control Logs</h3>
            <p>Any updates to title, department, or location rules require creating a new version of the document. Write detailed logs on the reason for change for audits and quality checks.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
