import React, { useState, useEffect } from 'react';
import { API_URL } from '../config';
import './Reports.css';

const REPORT_TYPES = [
  { id: 'master', label: 'Master Document List', icon: '📋' },
  { id: 'active', label: 'Active Documents', icon: '✅' },
  { id: 'obsolete', label: 'Obsolete Documents', icon: '🗂' },
  { id: 'due_for_review', label: 'Documents Due for Review', icon: '⏰' }
];

const Reports = () => {
  const [reportType, setReportType] = useState('master');
  const [data, setData] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ department: '', type: '' });

  useEffect(() => {
    const fetchTypes = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/rules`, { headers: { 'Authorization': `Bearer ${token}` } });
        const d = await res.json();
        setTypes(d.types || []);
      } catch (e) {}
    };
    fetchTypes();
  }, []);

  useEffect(() => { generateReport(); }, [reportType, filters]);

  const generateReport = async () => {
    setLoading(true); setError('');
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams({
        reportType,
        department: filters.department,
        type: filters.type
      });
      const res = await fetch(`${API_URL}/reports?${params}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      setData(result);
    } catch (err) {
      setError('Failed to generate report: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  // Export to CSV
  const exportToExcel = () => {
    if (!data.length) return;
    const headers = ['Document Number', 'Title', 'Type', 'Department', 'Version', 'Effective Date', 'Review Date', 'Status'];
    const rows = data.map(doc => [
      doc.document_number, doc.title, doc.type, doc.department, doc.version,
      doc.effective_date ? new Date(doc.effective_date).toLocaleDateString() : '',
      doc.review_date ? new Date(doc.review_date).toLocaleDateString() : '',
      doc.status
    ]);
    const csvContent = [headers, ...rows].map(r => r.map(v => `"${v || ''}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const reportLabel = REPORT_TYPES.find(r => r.id === reportType)?.label || 'report';
    a.download = `yekatit12_${reportType}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportToPDF = () => window.print();

  const formatDate = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const activeReportLabel = REPORT_TYPES.find(r => r.id === reportType)?.label || '';

  return (
    <div className="reports-container">
      {/* Page Header */}
      <div className="page-header no-print">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Generate and export controlled document reports</p>
        </div>
        <div className="report-actions">
          <button className="export-excel-btn" onClick={exportToExcel} disabled={!data.length}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
            </svg>
            Export to Excel (CSV)
          </button>
          <button className="export-pdf-btn" onClick={exportToPDF} disabled={!data.length}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            Export to PDF
          </button>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="report-type-panel no-print">
        {REPORT_TYPES.map(rt => (
          <button
            key={rt.id}
            className={`report-type-btn ${reportType === rt.id ? 'active' : ''}`}
            onClick={() => setReportType(rt.id)}
          >
            <span className="rt-icon">{rt.icon}</span>
            <span>{rt.label}</span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="report-filters no-print">
        <input
          name="department" value={filters.department} onChange={handleFilterChange}
          placeholder="Filter by Department…" className="report-filter-input"
        />
        <select name="type" value={filters.type} onChange={handleFilterChange} className="report-filter-input">
          <option value="">All Document Types</option>
          {types.map(t => (
            <option key={t.code} value={t.code}>{t.code} — {t.name}</option>
          ))}
        </select>
      </div>

      {/* Print Header */}
      <div className="print-report-header print-only">
        <div className="print-logo-placeholder">Yekatit 12 Hospital Medical College</div>
        <h2>{activeReportLabel}</h2>
        <div className="print-meta">
          {filters.department && <span>Department: {filters.department} | </span>}
          {filters.type && <span>Type: {filters.type} | </span>}
          <span>Generated: {new Date().toLocaleString()}</span>
        </div>
      </div>

      {/* Result Count */}
      {!loading && !error && (
        <div className="result-summary no-print">
          <strong>{data.length}</strong> document{data.length !== 1 ? 's' : ''} found in <em>{activeReportLabel}</em>
        </div>
      )}

      {error && <div className="report-error no-print">{error}</div>}

      {/* Report Table */}
      <div className="report-table-wrapper">
        {loading ? (
          <div className="report-loading no-print"><div className="loading-spinner" /> Generating report…</div>
        ) : data.length === 0 ? (
          <div className="report-empty no-print">No documents match the selected criteria.</div>
        ) : (
          <table className="report-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Document Number</th>
                <th>Title</th>
                <th>Type</th>
                <th>Department</th>
                <th>Version</th>
                <th>Effective Date</th>
                <th>Review Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.map((doc, idx) => (
                <tr key={doc.id}>
                  <td className="row-num">{idx + 1}</td>
                  <td className="doc-num-cell">{doc.document_number}</td>
                  <td>{doc.title}</td>
                  <td><span className="type-tag">{doc.type}</span></td>
                  <td>{doc.department}</td>
                  <td>v{doc.version}</td>
                  <td>{formatDate(doc.effective_date)}</td>
                  <td>{formatDate(doc.review_date)}</td>
                  <td>
                    <span className={`status-badge status-${doc.status.toLowerCase().replace(' ', '-')}`}>
                      {doc.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Reports;
