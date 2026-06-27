import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import DocumentRegister from './components/DocumentRegister';
import DocumentList from './components/DocumentList';
import VersionHistory from './components/VersionHistory';
import CopyDistribution from './components/CopyDistribution';
import Reports from './components/Reports';
import Settings from './components/Settings';
import Users from './components/Users';
import Logo from './components/Logo';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [editDoc, setEditDoc] = useState(null);
  const [historyDoc, setHistoryDoc] = useState(null);

  // Restore session from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLoginSuccess = (token, userData) => {
    setUser(userData);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setActiveTab('dashboard');
    setEditDoc(null);
    setHistoryDoc(null);
  };

  const handleEditDoc = (doc) => {
    setEditDoc(doc);
    setActiveTab('register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewHistory = (doc) => {
    setHistoryDoc(doc);
    setActiveTab('history');
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab !== 'register') setEditDoc(null);
    if (tab !== 'history') setHistoryDoc(null);
  };

  const handleDocSaveSuccess = () => {
    setEditDoc(null);
    setActiveTab('list');
  };

  const handleCancelEdit = () => {
    setEditDoc(null);
    setActiveTab('list');
  };

  // Not logged in: show Login
  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // Logged in: show main app layout
  return (
    <div className="app-layout">
      {/* Fixed Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        user={user}
        onLogout={handleLogout}
      />

      {/* Main Content */}
      <div className="app-main">
        {/* Top Navigation Bar */}
        <header className="app-topbar">
          <div className="topbar-left">
            <Logo size="small" />
            <div className="topbar-title-block">
              <span className="topbar-hospital-name">Yekatit 12 Hospital Medical College</span>
              <span className="topbar-system-name">Document Control Management System</span>
            </div>
          </div>
          <div className="topbar-right">
            <span className="topbar-user-greeting">
              <span className="greeting-text">Welcome,</span>
              <strong>{user.username}</strong>
            </span>
            <span className={`topbar-role-badge role-${user.role?.toLowerCase()}`}>{user.role}</span>
          </div>
        </header>

        {/* Page Content */}
        <main className="app-content">
          {activeTab === 'dashboard' && <Dashboard user={user} />}

          {activeTab === 'list' && (
            <DocumentList
              onEditDoc={handleEditDoc}
              onViewHistory={handleViewHistory}
            />
          )}

          {activeTab === 'register' && (
            <DocumentRegister
              editDoc={editDoc}
              onSaveSuccess={handleDocSaveSuccess}
              onCancel={handleCancelEdit}
            />
          )}

          {activeTab === 'history' && (
            <VersionHistory
              document={historyDoc}
              onBack={() => handleTabChange('list')}
            />
          )}

          {activeTab === 'copies' && <CopyDistribution />}

          {activeTab === 'reports' && <Reports />}

          {activeTab === 'users' && user.role === 'Admin' && <Users user={user} />}

          {activeTab === 'settings' && user.role === 'Admin' && <Settings />}
        </main>
      </div>
    </div>
  );
}

export default App;
