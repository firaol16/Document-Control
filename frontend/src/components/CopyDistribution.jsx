import React, { useState, useEffect } from 'react';
import { API_URL } from '../config';
import './CopyDistribution.css';

const CopyDistribution = () => {
  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [copies, setCopies] = useState([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [copiesLoading, setCopiesLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const today = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({
    copy_number: '', holder_name: '', department: '',
    location: '', issue_date: today
  });

  // Fetch all documents for dropdown
  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/documents`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setDocuments(data);
      } catch (e) {
        setError('Failed to load documents list.');
      } finally {
        setDocsLoading(false);
      }
    };
    fetchDocs();
  }, []);

  // Fetch copies when a document is selected
  useEffect(() => {
    if (!selectedDoc) { setCopies([]); return; }
    const fetchCopies = async () => {
      setCopiesLoading(true);
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/documents/${selectedDoc.id}/copies`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setCopies(data);
      } catch (e) {
        setError('Failed to load copy distribution records.');
      } finally {
        setCopiesLoading(false);
      }
    };
    fetchCopies();
  }, [selectedDoc]);

  const handleDocSelect = (e) => {
    const docId = e.target.value;
    if (!docId) { setSelectedDoc(null); return; }
    const doc = documents.find(d => d.id === parseInt(docId));
    setSelectedDoc(doc || null);
    setError(''); setSuccess('');
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleIssueCopy = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!selectedDoc) { setError('Please select a document first.'); return; }
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/documents/${selectedDoc.id}/copies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCopies(prev => [...prev, data]);
      setSuccess(`Copy "${form.copy_number}" issued successfully.`);
      setForm({ copy_number: '', holder_name: '', department: '', location: '', issue_date: today });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReturn = async (copy) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/copies/${copy.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ ...copy, return_date: today })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCopies(prev => prev.map(c => c.id === copy.id ? data : c));
      setSuccess(`Copy "${copy.copy_number}" marked as returned.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePrint = () => window.print();

  const formatDate = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <div className="copy-container">
      <div className="page-header no-print">
        <div>
          <h1 className="page-title">Copy Distribution Control</h1>
          <p className="page-subtitle">Track and manage controlled document copies issued to holders</p>
        </div>
        {selectedDoc && (
          <button className="print-btn" onClick={handlePrint}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            Print Controlled Copy Register
          </button>
        )}
      </div>

      {/* Document Selector */}
      <div className="doc-selector-panel no-print">
        <label className="selector-label">Select Document</label>
        {docsLoading ? (
          <div className="selector-loading">Loading documents…</div>
        ) : (
          <select className="doc-select" onChange={handleDocSelect} defaultValue="">
            <option value="">— Select a document to manage copies —</option>
            {documents.map(doc => (
              <option key={doc.id} value={doc.id}>
                {doc.document_number} — {doc.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {selectedDoc && (
        <>
          {/* Print Header (only visible on print) */}
          <div className="print-header print-only">
            <h1>Yekatit 12 Hospital Medical College</h1>
            <h2>Controlled Copy Distribution Register</h2>
            <div className="print-doc-info">
              <span><strong>Document Number:</strong> {selectedDoc.document_number}</span>
              <span><strong>Title:</strong> {selectedDoc.title}</span>
              <span><strong>Version:</strong> v{selectedDoc.version}</span>
              <span><strong>Printed:</strong> {new Date().toLocaleDateString()}</span>
            </div>
          </div>

          {/* Issue Copy Form */}
          <div className="issue-form-panel no-print">
            <h2 className="panel-title">Issue New Controlled Copy</h2>
            {error && <div className="copy-alert copy-alert-error">{error}</div>}
            {success && <div className="copy-alert copy-alert-success">{success}</div>}
            <form onSubmit={handleIssueCopy} className="issue-form">
              <div className="form-row-5">
                <div className="form-group">
                  <label>Copy Number <span className="required">*</span></label>
                  <input type="text" name="copy_number" value={form.copy_number} onChange={handleFormChange} placeholder="e.g. C-01" required />
                </div>
                <div className="form-group">
                  <label>Holder Name <span className="required">*</span></label>
                  <input type="text" name="holder_name" value={form.holder_name} onChange={handleFormChange} placeholder="Holder name" required />
                </div>
                <div className="form-group">
                  <label>Department <span className="required">*</span></label>
                  <input type="text" name="department" value={form.department} onChange={handleFormChange} placeholder="Department" required />
                </div>
                <div className="form-group">
                  <label>Location <span className="required">*</span></label>
                  <input type="text" name="location" value={form.location} onChange={handleFormChange} placeholder="Physical location" required />
                </div>
                <div className="form-group">
                  <label>Issue Date <span className="required">*</span></label>
                  <input type="date" name="issue_date" value={form.issue_date} onChange={handleFormChange} required />
                </div>
              </div>
              <button type="submit" className="issue-btn" disabled={saving}>
                {saving ? <div className="btn-spinner" /> : '+ Issue Controlled Copy'}
              </button>
            </form>
          </div>

          {/* Copies Table */}
          <div className="copies-table-wrapper">
            <h2 className="panel-title">
              Controlled Copy Register — {selectedDoc.document_number}
            </h2>
            {copiesLoading ? (
              <div className="copies-loading"><div className="loading-spinner" /> Loading copies…</div>
            ) : copies.length === 0 ? (
              <div className="copies-empty">No copies have been issued for this document yet.</div>
            ) : (
              <table className="copies-table">
                <thead>
                  <tr>
                    <th>Copy No.</th>
                    <th>Holder Name</th>
                    <th>Department</th>
                    <th>Location</th>
                    <th>Issue Date</th>
                    <th>Return Date</th>
                    <th className="no-print">Status</th>
                    <th className="no-print">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {copies.map(copy => (
                    <tr key={copy.id}>
                      <td className="copy-num-cell">{copy.copy_number}</td>
                      <td>{copy.holder_name}</td>
                      <td>{copy.department}</td>
                      <td>{copy.location}</td>
                      <td>{formatDate(copy.issue_date)}</td>
                      <td>{copy.return_date ? formatDate(copy.return_date) : <span className="not-returned no-print">Active</span>}</td>
                      <td className="no-print">
                        <span className={`copy-status ${copy.return_date ? 'returned' : 'active-copy'}`}>
                          {copy.return_date ? 'Returned' : 'Active'}
                        </span>
                      </td>
                      <td className="no-print">
                        {!copy.return_date && (
                          <button className="return-btn" onClick={() => handleReturn(copy)}>
                            Mark Returned
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default CopyDistribution;
