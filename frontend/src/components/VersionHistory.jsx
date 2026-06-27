import React, { useState, useEffect } from 'react';
import { API_URL } from '../config';
import './VersionHistory.css';

const VersionHistory = ({ document, onBack }) => {
  const [revisions, setRevisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    if (!document?.id) return;
    const fetchRevisions = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/documents/${document.id}/revisions`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setRevisions(data);
      } catch (err) {
        setError('Failed to load revision history.');
      } finally {
        setLoading(false);
      }
    };
    fetchRevisions();
  }, [document]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString(undefined, {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const formatShortDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  if (!document) return null;

  return (
    <div className="history-container">
      {/* Back Button */}
      <button className="back-btn" onClick={onBack}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Back to Document List
      </button>

      {/* Document Header */}
      <div className="history-doc-header">
        <div className="history-doc-info">
          <h1 className="history-doc-number">{document.document_number}</h1>
          <h2 className="history-doc-title">{document.title}</h2>
          <div className="history-doc-meta">
            <span><strong>Department:</strong> {document.department}</span>
            <span><strong>Current Version:</strong> v{document.version}</span>
            <span><strong>Status:</strong> {document.status}</span>
          </div>
        </div>
        <div className="revision-count-badge">
          {revisions.length} revision{revisions.length !== 1 ? 's' : ''}
        </div>
      </div>

      <h2 className="section-heading">Revision History Timeline</h2>

      {error && <div className="history-error">{error}</div>}

      {loading ? (
        <div className="history-loading"><div className="loading-spinner" /><span>Loading revision history…</span></div>
      ) : revisions.length === 0 ? (
        <div className="history-empty">No revision history found for this document.</div>
      ) : (
        <div className="timeline">
          {revisions.map((rev, idx) => (
            <div key={rev.id} className={`timeline-entry ${idx === 0 ? 'latest' : ''}`}>
              {/* Timeline Marker */}
              <div className="timeline-marker">
                <div className={`marker-dot ${idx === 0 ? 'dot-latest' : 'dot-past'}`} />
                {idx < revisions.length - 1 && <div className="marker-line" />}
              </div>

              {/* Card */}
              <div className={`revision-card ${idx === 0 ? 'revision-card-latest' : ''}`}>
                <div className="revision-card-header">
                  <div className="revision-version-block">
                    <span className={`version-tag ${idx === 0 ? 'version-tag-latest' : ''}`}>
                      v{rev.version}
                    </span>
                    {idx === 0 && <span className="current-tag">Current</span>}
                  </div>
                  <div className="revision-meta-right">
                    <span className="changed-at">{formatDate(rev.changed_at)}</span>
                    <span className="changed-by">by {rev.changed_by_username || 'System'}</span>
                  </div>
                </div>

                <div className="revision-reason">
                  <strong>Reason:</strong> {rev.reason_for_change}
                  {rev.has_file && (
                    <div style={{ marginTop: '10px' }}>
                      <a href={`${API_URL}/revisions/${rev.id}/download`} target="_blank" rel="noopener noreferrer" className="action-btn" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                        Download Document
                      </a>
                    </div>
                  )}
                </div>

                {/* Expandable snapshot */}
                <button
                  className="expand-btn"
                  onClick={() => setExpandedId(expandedId === rev.id ? null : rev.id)}
                >
                  {expandedId === rev.id ? 'Hide Details ▲' : 'View Snapshot Details ▼'}
                </button>

                {expandedId === rev.id && (
                  <div className="revision-snapshot">
                    <div className="snapshot-grid">
                      <div><span className="snap-label">Title</span><span className="snap-value">{rev.title}</span></div>
                      <div><span className="snap-label">Status</span><span className="snap-value">{rev.status}</span></div>
                      <div><span className="snap-label">Author</span><span className="snap-value">{rev.author}</span></div>
                      <div><span className="snap-label">Approver</span><span className="snap-value">{rev.approver}</span></div>
                      <div><span className="snap-label">Effective Date</span><span className="snap-value">{formatShortDate(rev.effective_date)}</span></div>
                      <div><span className="snap-label">Review Date</span><span className="snap-value">{formatShortDate(rev.review_date)}</span></div>
                      <div className="snap-full"><span className="snap-label">Physical Locations</span>
                        <div className="snapshot-chips">
                          {(rev.physical_locations || []).map((loc, i) => (
                            <span key={i} className="snap-chip">{loc}</span>
                          ))}
                        </div>
                      </div>
                      {rev.description && (
                        <div className="snap-full"><span className="snap-label">Description</span><span className="snap-value">{rev.description}</span></div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default VersionHistory;
