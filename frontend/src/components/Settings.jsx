import React, { useState, useEffect } from 'react';
import { API_URL } from '../config';
import Logo from './Logo';
import './Settings.css';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('types');
  const [rules, setRules] = useState({ types: [], locations: [], sites: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Logo state
  const [currentLogo, setCurrentLogo] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [logoSaving, setLogoSaving] = useState(false);

  // Inline-edit forms for rules
  const [addTypeForm, setAddTypeForm] = useState({ code: '', name: '', clause_number: '' });
  const [addLocForm, setAddLocForm] = useState({ name: '', clause_number: '' });
  const [addSiteForm, setAddSiteForm] = useState({ code: '', name: '' });
  const [editItem, setEditItem] = useState(null);
  const [editForm, setEditForm] = useState({});

  const token = localStorage.getItem('token');

  const fetchRules = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/rules`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      setRules(data);
    } catch (e) {
      setError('Failed to load settings data.');
    } finally {
      setLoading(false);
    }
  };

  const fetchLogo = async () => {
    try {
      const res = await fetch(`${API_URL}/settings/logo`);
      const data = await res.json();
      if (data.logo) setCurrentLogo(data.logo);
    } catch (e) {}
  };

  useEffect(() => {
    fetchRules();
    fetchLogo();
  }, []);

  const showMessage = (msg, isError = false) => {
    if (isError) { setError(msg); setSuccess(''); }
    else { setSuccess(msg); setError(''); }
    setTimeout(() => { setError(''); setSuccess(''); }, 4000);
  };

  // Logo Upload
  const handleLogoFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setLogoPreview(ev.target.result);
      setLogoFile(ev.target.result); // base64 string
    };
    reader.readAsDataURL(file);
  };

  const handleLogoSave = async () => {
    if (!logoFile) { showMessage('Please select an image file first.', true); return; }
    setLogoSaving(true);
    try {
      const res = await fetch(`${API_URL}/settings/logo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ logo: logoFile })
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      setCurrentLogo(logoFile);
      setLogoFile(null); setLogoPreview(null);
      showMessage('Hospital logo updated successfully! It will now appear throughout the system.');
      window.dispatchEvent(new Event('branding-updated'));
    } catch (err) {
      showMessage(err.message, true);
    } finally {
      setLogoSaving(false);
    }
  };

  // ---- Document Types CRUD ----
  const addType = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/settings/types`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(addTypeForm)
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      showMessage('Document type added.'); fetchRules();
      setAddTypeForm({ code: '', name: '', clause_number: '' });
    } catch (err) { showMessage(err.message, true); }
  };

  const saveEditType = async () => {
    try {
      const res = await fetch(`${API_URL}/settings/types/${editItem.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(editForm)
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      showMessage('Document type updated.'); fetchRules(); setEditItem(null);
    } catch (err) { showMessage(err.message, true); }
  };

  const deleteType = async (id) => {
    if (!window.confirm('Delete this document type?')) return;
    try {
      const res = await fetch(`${API_URL}/settings/types/${id}`, {
        method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      showMessage('Document type deleted.'); fetchRules();
    } catch (err) { showMessage(err.message, true); }
  };

  // ---- Location Clauses CRUD ----
  const addLocation = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/settings/locations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(addLocForm)
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      showMessage('Location clause added.'); fetchRules();
      setAddLocForm({ name: '', clause_number: '' });
    } catch (err) { showMessage(err.message, true); }
  };

  const saveEditLocation = async () => {
    try {
      const res = await fetch(`${API_URL}/settings/locations/${editItem.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(editForm)
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      showMessage('Location clause updated.'); fetchRules(); setEditItem(null);
    } catch (err) { showMessage(err.message, true); }
  };

  const deleteLocation = async (id) => {
    if (!window.confirm('Delete this location clause?')) return;
    try {
      const res = await fetch(`${API_URL}/settings/locations/${id}`, {
        method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      showMessage('Location clause deleted.'); fetchRules();
    } catch (err) { showMessage(err.message, true); }
  };

  // ---- Distribution Sites CRUD ----
  const addSite = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/settings/sites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(addSiteForm)
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      showMessage('Distribution site added.'); fetchRules();
      setAddSiteForm({ code: '', name: '' });
    } catch (err) { showMessage(err.message, true); }
  };

  const saveEditSite = async () => {
    try {
      const res = await fetch(`${API_URL}/settings/sites/${editItem.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(editForm)
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      showMessage('Distribution site updated.'); fetchRules(); setEditItem(null);
    } catch (err) { showMessage(err.message, true); }
  };

  const deleteSite = async (id) => {
    if (!window.confirm('Delete this distribution site?')) return;
    try {
      const res = await fetch(`${API_URL}/settings/sites/${id}`, {
        method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      showMessage('Distribution site deleted.'); fetchRules();
    } catch (err) { showMessage(err.message, true); }
  };

  const startEdit = (item) => { setEditItem(item); setEditForm({ ...item }); };
  const cancelEdit = () => { setEditItem(null); setEditForm({}); };

  return (
    <div className="settings-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">System Settings</h1>
          <p className="page-subtitle">Manage document numbering rules and branding</p>
        </div>
      </div>

      {error && <div className="settings-alert settings-alert-error">{error}</div>}
      {success && <div className="settings-alert settings-alert-success">{success}</div>}

      {/* Branding Section */}
      <div className="settings-section">
        <h2 className="section-heading">Hospital Branding</h2>
        <div className="branding-panel">
          <div className="branding-current">
            <span className="branding-label">Current Logo</span>
            <div className="branding-logo-preview">
              <Logo size="large" />
            </div>
          </div>
          <div className="branding-upload">
            <span className="branding-label">Upload New Logo (PNG, JPG, SVG)</span>
            <div className="upload-area">
              {logoPreview && (
                <div className="logo-preview-box">
                  <img src={logoPreview} alt="Preview" className="logo-preview-img" />
                </div>
              )}
              <input
                type="file" id="logo-upload" accept="image/png, image/jpeg, image/svg+xml"
                onChange={handleLogoFileChange} className="file-input"
              />
              <label htmlFor="logo-upload" className="file-label">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                  <polyline points="16 16 12 12 8 16" />
                  <line x1="12" y1="12" x2="12" y2="21" />
                  <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
                </svg>
                Choose File
              </label>
              <button className="save-logo-btn" onClick={handleLogoSave} disabled={logoSaving || !logoFile}>
                {logoSaving ? <div className="btn-spinner" /> : 'Save Logo'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Numbering Rules Tabs */}
      <div className="settings-section">
        <h2 className="section-heading">Document Numbering Rules</h2>
        <div className="settings-tabs">
          {['types', 'locations', 'sites'].map(tab => (
            <button key={tab} className={`settings-tab ${activeTab === tab ? 'active' : ''}`} onClick={() => { setActiveTab(tab); setEditItem(null); }}>
              {tab === 'types' ? 'Document Types' : tab === 'locations' ? 'Location Clauses' : 'Distribution Sites'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="settings-loading"><div className="loading-spinner" /> Loading rules…</div>
        ) : (
          <div className="rules-panel">
            {/* DOCUMENT TYPES TAB */}
            {activeTab === 'types' && (
              <>
                <form onSubmit={addType} className="add-rule-form">
                  <input className="rule-input" placeholder="Code (e.g. PO)" value={addTypeForm.code}
                    onChange={e => setAddTypeForm(p => ({ ...p, code: e.target.value }))} required />
                  <input className="rule-input" placeholder="Full Name" value={addTypeForm.name}
                    onChange={e => setAddTypeForm(p => ({ ...p, name: e.target.value }))} required />
                  <input className="rule-input rule-input-sm" placeholder="Clause #" type="number" value={addTypeForm.clause_number}
                    onChange={e => setAddTypeForm(p => ({ ...p, clause_number: e.target.value }))} required />
                  <button type="submit" className="add-rule-btn">+ Add Type</button>
                </form>
                <table className="rules-table">
                  <thead><tr><th>Code</th><th>Name</th><th>Clause #</th><th>Actions</th></tr></thead>
                  <tbody>
                    {rules.types.map(t => (
                      <tr key={t.id}>
                        {editItem?.id === t.id ? (
                          <>
                            <td><input className="rule-edit-input" value={editForm.code} onChange={e => setEditForm(p => ({ ...p, code: e.target.value }))} /></td>
                            <td><input className="rule-edit-input" value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} /></td>
                            <td><input className="rule-edit-input rule-input-sm" type="number" value={editForm.clause_number} onChange={e => setEditForm(p => ({ ...p, clause_number: e.target.value }))} /></td>
                            <td><button className="save-rule-btn" onClick={saveEditType}>Save</button> <button className="cancel-rule-btn" onClick={cancelEdit}>Cancel</button></td>
                          </>
                        ) : (
                          <>
                            <td><span className="code-tag">{t.code}</span></td>
                            <td>{t.name}</td>
                            <td className="clause-num">{t.clause_number}</td>
                            <td><button className="edit-rule-btn" onClick={() => startEdit(t)}>Edit</button> <button className="delete-rule-btn" onClick={() => deleteType(t.id)}>Delete</button></td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}

            {/* LOCATION CLAUSES TAB */}
            {activeTab === 'locations' && (
              <>
                <form onSubmit={addLocation} className="add-rule-form">
                  <input className="rule-input" placeholder="Location Name" value={addLocForm.name}
                    onChange={e => setAddLocForm(p => ({ ...p, name: e.target.value }))} required />
                  <input className="rule-input rule-input-sm" placeholder="Clause #" type="number" value={addLocForm.clause_number}
                    onChange={e => setAddLocForm(p => ({ ...p, clause_number: e.target.value }))} required />
                  <button type="submit" className="add-rule-btn">+ Add Location</button>
                </form>
                <table className="rules-table">
                  <thead><tr><th>Location Name</th><th>Clause #</th><th>Actions</th></tr></thead>
                  <tbody>
                    {rules.locations.map(l => (
                      <tr key={l.id}>
                        {editItem?.id === l.id ? (
                          <>
                            <td><input className="rule-edit-input" value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} /></td>
                            <td><input className="rule-edit-input rule-input-sm" type="number" value={editForm.clause_number} onChange={e => setEditForm(p => ({ ...p, clause_number: e.target.value }))} /></td>
                            <td><button className="save-rule-btn" onClick={saveEditLocation}>Save</button> <button className="cancel-rule-btn" onClick={cancelEdit}>Cancel</button></td>
                          </>
                        ) : (
                          <>
                            <td>{l.name}</td>
                            <td className="clause-num">{l.clause_number}</td>
                            <td><button className="edit-rule-btn" onClick={() => startEdit(l)}>Edit</button> <button className="delete-rule-btn" onClick={() => deleteLocation(l.id)}>Delete</button></td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}

            {/* DISTRIBUTION SITES TAB */}
            {activeTab === 'sites' && (
              <>
                <form onSubmit={addSite} className="add-rule-form">
                  <input className="rule-input" placeholder="Site Code (e.g. ICU)" value={addSiteForm.code}
                    onChange={e => setAddSiteForm(p => ({ ...p, code: e.target.value }))} required />
                  <input className="rule-input" placeholder="Site Name" value={addSiteForm.name}
                    onChange={e => setAddSiteForm(p => ({ ...p, name: e.target.value }))} required />
                  <button type="submit" className="add-rule-btn">+ Add Site</button>
                </form>
                <table className="rules-table">
                  <thead><tr><th>Code</th><th>Name</th><th>Actions</th></tr></thead>
                  <tbody>
                    {rules.sites.map(s => (
                      <tr key={s.id}>
                        {editItem?.id === s.id ? (
                          <>
                            <td><input className="rule-edit-input" value={editForm.code} onChange={e => setEditForm(p => ({ ...p, code: e.target.value }))} /></td>
                            <td><input className="rule-edit-input" value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} /></td>
                            <td><button className="save-rule-btn" onClick={saveEditSite}>Save</button> <button className="cancel-rule-btn" onClick={cancelEdit}>Cancel</button></td>
                          </>
                        ) : (
                          <>
                            <td><span className="code-tag">{s.code}</span></td>
                            <td>{s.name}</td>
                            <td><button className="edit-rule-btn" onClick={() => startEdit(s)}>Edit</button> <button className="delete-rule-btn" onClick={() => deleteSite(s.id)}>Delete</button></td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;
