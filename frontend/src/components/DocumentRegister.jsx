import React, { useState, useEffect, useRef } from 'react';
import { API_URL } from '../config';
import './DocumentRegister.css';

const initialForm = {
  title: '', type: '', department: '', version: '1.0',
  effective_date: '', review_date: '', location_clause: '',
  distribution_site: '', physical_locations: [], author: '',
  approver: '', description: '', status: 'Active', reason_for_change: ''
};

const DocumentRegister = ({ editDoc, onSaveSuccess, onCancel }) => {
  const [form, setForm] = useState(initialForm);
  const [rules, setRules] = useState({ types: [], locations: [], sites: [] });
  const [generatedNumber, setGeneratedNumber] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [rulesLoading, setRulesLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const isEditMode = !!editDoc;
  const formRef = useRef(null);

  // Load rules from API
  useEffect(() => {
    const fetchRules = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/rules`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setRules(data);
      } catch (err) {
        setError('Could not load numbering rules from server.');
      } finally {
        setRulesLoading(false);
      }
    };
    fetchRules();
  }, []);

  // Populate form if in edit mode
  useEffect(() => {
    if (editDoc) {
      setForm({
        title: editDoc.title || '',
        type: editDoc.type || '',
        department: editDoc.department || '',
        version: editDoc.version || '',
        effective_date: editDoc.effective_date?.split('T')[0] || '',
        review_date: editDoc.review_date?.split('T')[0] || '',
        location_clause: editDoc.location_clause || '',
        distribution_site: editDoc.distribution_site || '',
        physical_locations: editDoc.physical_locations || [],
        author: editDoc.author || '',
        approver: editDoc.approver || '',
        description: editDoc.description || '',
        status: editDoc.status || 'Active',
        reason_for_change: ''
      });
      setGeneratedNumber(editDoc.document_number || '');
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      setForm(initialForm);
      setGeneratedNumber('');
      setFile(null);
    }
  }, [editDoc]);

  // Auto-generate document number preview whenever key fields change
  useEffect(() => {
    if (isEditMode) return; // Don't re-generate in edit mode by default
    const { type, location_clause, distribution_site } = form;
    if (!type || !location_clause || !distribution_site) {
      setGeneratedNumber('');
      return;
    }
    const fetchNextNumber = async () => {
      try {
        const token = localStorage.getItem('token');
        const params = new URLSearchParams({ type, location_clause, distribution_site });
        const res = await fetch(`${API_URL}/documents/next-number?${params}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) setGeneratedNumber(data.documentNumber);
      } catch (err) {
        setGeneratedNumber('');
      }
    };
    fetchNextNumber();
  }, [form.type, form.location_clause, form.distribution_site, isEditMode]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const addLocation = () => {
    const trimmed = locationInput.trim();
    if (trimmed && !form.physical_locations.includes(trimmed)) {
      setForm(prev => ({ ...prev, physical_locations: [...prev.physical_locations, trimmed] }));
      setLocationInput('');
    }
  };

  const removeLocation = (loc) => {
    setForm(prev => ({
      ...prev,
      physical_locations: prev.physical_locations.filter(l => l !== loc)
    }));
  };

  const handleLocationKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addLocation(); }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');

    if (form.physical_locations.length === 0) {
      setError('Please add at least one physical location.');
      return;
    }
    if (isEditMode && !form.reason_for_change.trim()) {
      setError('Reason for Change is required when editing a document.');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const url = isEditMode ? `${API_URL}/documents/${editDoc.id}` : `${API_URL}/documents`;
      const method = isEditMode ? 'PUT' : 'POST';

      const formData = new FormData();
      Object.keys(form).forEach(key => {
        if (key === 'physical_locations') {
          formData.append(key, JSON.stringify(form[key]));
        } else {
          formData.append(key, form[key]);
        }
      });
      if (file) {
        formData.append('file', file);
      }

      const res = await fetch(url, {
        method,
        headers: { 'Authorization': `Bearer ${token}` }, // Do NOT set Content-Type, fetch will set it for FormData
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save document');

      setSuccess(isEditMode
        ? `Document "${data.document_number}" updated successfully!`
        : `Document "${data.document_number}" registered successfully!`
      );

      if (!isEditMode) {
        setForm(initialForm);
        setGeneratedNumber('');
        setFile(null);
      }

      if (onSaveSuccess) onSaveSuccess(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (rulesLoading) {
    return (
      <div className="reg-loading">
        <div className="loading-spinner" />
        <span>Loading numbering rules…</span>
      </div>
    );
  }

  return (
    <div className="register-container" ref={formRef}>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">{isEditMode ? 'Edit Document' : 'Register New Document'}</h1>
          <p className="page-subtitle">
            {isEditMode
              ? `Updating: ${editDoc.document_number}`
              : 'Fill the form below to register a new controlled document'}
          </p>
        </div>
        {isEditMode && (
          <button className="cancel-btn" onClick={onCancel}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
            Cancel Edit
          </button>
        )}
      </div>

      {/* Alerts */}
      {error && <div className="form-alert form-alert-error">{error}</div>}
      {success && <div className="form-alert form-alert-success">{success}</div>}

      {/* Generated Number Preview */}
      <div className="doc-number-preview-box">
        <span className="doc-number-label">Generated Document Number</span>
        <span className="doc-number-value">{generatedNumber || 'Select Type, Location & Site to preview…'}</span>
      </div>

      <form onSubmit={handleSubmit} className="register-form">
        {/* Row 1 — Type, Location Clause, Distribution Site */}
        <div className="form-row form-row-3">
          <div className="form-group">
            <label>Document Type <span className="required">*</span></label>
            <select name="type" value={form.type} onChange={handleChange} required>
              <option value="">Select Type</option>
              {rules.types.map(t => (
                <option key={t.code} value={t.code}>{t.code} — {t.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Location Clause <span className="required">*</span></label>
            <select name="location_clause" value={form.location_clause} onChange={handleChange} required>
              <option value="">Select Location</option>
              {rules.locations.map(l => (
                <option key={l.name} value={l.name}>{l.clause_number} — {l.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Distribution Site <span className="required">*</span></label>
            <select name="distribution_site" value={form.distribution_site} onChange={handleChange} required>
              <option value="">Select Site</option>
              {rules.sites.map(s => (
                <option key={s.code} value={s.code}>{s.code} — {s.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2 — Title, Department */}
        <div className="form-row form-row-2">
          <div className="form-group">
            <label>Document Title <span className="required">*</span></label>
            <input type="text" name="title" value={form.title} onChange={handleChange} placeholder="Enter full document title" required />
          </div>
          <div className="form-group">
            <label>Department <span className="required">*</span></label>
            <select name="department" value={form.department} onChange={handleChange} required>
              <option value="">Select Department</option>
              {rules.locations.map(l => (
                <option key={`dept-${l.name}`} value={l.name}>{l.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 3 — Version, Effective Date, Review Date */}
        <div className="form-row form-row-3">
          <div className="form-group">
            <label>Version Number <span className="required">*</span></label>
            <input type="text" name="version" value={form.version} onChange={handleChange} placeholder="e.g., 1.0, 1.1, 2.0" required />
          </div>
          <div className="form-group">
            <label>Effective Date <span className="required">*</span></label>
            <input type="date" name="effective_date" value={form.effective_date} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Review Date <span className="required">*</span></label>
            <input type="date" name="review_date" value={form.review_date} onChange={handleChange} required />
          </div>
        </div>

        {/* Row 4 — Author, Approver */}
        <div className="form-row form-row-2">
          <div className="form-group">
            <label>Author <span className="required">*</span></label>
            <input type="text" name="author" value={form.author} onChange={handleChange} placeholder="Document Author Name" required />
          </div>
          <div className="form-group">
            <label>Approver <span className="required">*</span></label>
            <input type="text" name="approver" value={form.approver} onChange={handleChange} placeholder="Document Approver Name" required />
          </div>
        </div>

        {/* Physical Locations (multi-tag) */}
        <div className="form-group">
          <label>Physical Locations <span className="required">*</span></label>
          <div className="location-input-row">
            <input
              type="text"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              onKeyDown={handleLocationKeyDown}
              placeholder="Type a location and press Enter or click +"
            />
            <button type="button" className="add-location-btn" onClick={addLocation}>+</button>
          </div>
          {form.physical_locations.length > 0 && (
            <div className="location-chips">
              {form.physical_locations.map((loc, idx) => (
                <span key={idx} className="location-chip">
                  {loc}
                  <button type="button" className="chip-remove" onClick={() => removeLocation(loc)}>×</button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Document File Upload */}
        <div className="form-group">
          <label>Document File {isEditMode && <span className="help-text">(leave blank to keep current file)</span>}</label>
          <div 
            className={`file-drop-zone ${isDragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => document.getElementById('file-upload-input').click()}
          >
            <input 
              id="file-upload-input"
              type="file" 
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" 
              onChange={(e) => setFile(e.target.files[0])} 
              style={{ display: 'none' }}
            />
            {file ? (
              <div className="file-preview">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="32" height="32" className="doc-icon">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                <div className="file-info">
                  <span className="file-name">{file.name}</span>
                  <span className="file-size">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                </div>
                <button type="button" className="remove-file-btn" onClick={(e) => { e.stopPropagation(); setFile(null); }}>×</button>
              </div>
            ) : (
              <div className="file-drop-content">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="40" height="40" className="upload-icon">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                <p><strong>Click to browse</strong> or drag & drop</p>
                <span className="file-hint">Supported formats: PDF, DOC, DOCX</span>
              </div>
            )}
          </div>
        </div>

        {/* Status (Edit mode only) */}
        {isEditMode && (
          <div className="form-group">
            <label>Document Status <span className="required">*</span></label>
            <select name="status" value={form.status} onChange={handleChange} required>
              <option value="Active">Active</option>
              <option value="Under Review">Under Review</option>
              <option value="Obsolete">Obsolete</option>
            </select>
          </div>
        )}

        {/* Description */}
        <div className="form-group">
          <label>Description</label>
          <textarea name="description" value={form.description} onChange={handleChange} rows="3" placeholder="Optional description or notes about this document" />
        </div>

        {/* Reason for Change (Edit mode) */}
        {isEditMode && (
          <div className="form-group reason-group">
            <label>Reason for Change <span className="required">*</span></label>
            <textarea
              name="reason_for_change"
              value={form.reason_for_change}
              onChange={handleChange}
              rows="3"
              placeholder="Describe what changed and why — required for audit trail"
              required
            />
          </div>
        )}

        {/* Actions */}
        <div className="form-actions">
          {isEditMode && (
            <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
          )}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <div className="btn-spinner" /> : (isEditMode ? 'Save Changes' : 'Register Document')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default DocumentRegister;
