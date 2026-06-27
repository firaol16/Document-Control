import React, { useState, useEffect, useCallback } from 'react';
import { API_URL } from '../config';
import './DocumentList.css';

const STATUS_COLORS = {
  'Active': 'status-active',
  'Under Review': 'status-review',
  'Obsolete': 'status-obsolete'
};

const DocumentList = ({ onEditDoc, onViewHistory }) => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [types, setTypes] = useState([]);
  const [filters, setFilters] = useState({
    document_number: '', title: '', department: '', type: '', status: ''
  });
  const [sort, setSort] = useState({ sortBy: 'created_at', sortOrder: 'DESC' });

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams({
        ...filters,
        sortBy: sort.sortBy,
        sortOrder: sort.sortOrder
      });
      const res = await fetch(`${API_URL}/documents?${params}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDocuments(data);
    } catch (err) {
      setError('Failed to load documents. Check server connection.');
    } finally {
      setLoading(false);
    }
  }, [filters, sort]);

  useEffect(() => { fetchDocuments(); }, [fetchDocuments]);

  useEffect(() => {
    const fetchTypes = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/rules`, { headers: { 'Authorization': `Bearer ${token}` } });
        const data = await res.json();
        setTypes(data.types || []);
      } catch (e) {}
    };
    fetchTypes();
  }, []);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const clearFilters = () => {
    setFilters({ document_number: '', title: '', department: '', type: '', status: '' });
  };

  const handleSort = (field) => {
    setSort(prev => ({
      sortBy: field,
      sortOrder: prev.sortBy === field && prev.sortOrder === 'ASC' ? 'DESC' : 'ASC'
    }));
  };

  const SortIcon = ({ field }) => {
    if (sort.sortBy !== field) return <span className="sort-icon sort-neutral">↕</span>;
    return <span className="sort-icon sort-active">{sort.sortOrder === 'ASC' ? '↑' : '↓'}</span>;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <div className="doclist-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Document List</h1>
          <p className="page-subtitle">Browse, search and manage all registered controlled documents</p>
        </div>
        <div className="doc-count-badge">{documents.length} document{documents.length !== 1 ? 's' : ''}</div>
      </div>

      {/* Filters Panel */}
      <div className="filters-panel">
        <div className="filters-grid">
          <input name="document_number" value={filters.document_number} onChange={handleFilterChange}
            placeholder="Search Document Number…" className="filter-input" />
          <input name="title" value={filters.title} onChange={handleFilterChange}
            placeholder="Search Title…" className="filter-input" />
          <input name="department" value={filters.department} onChange={handleFilterChange}
            placeholder="Search Department…" className="filter-input" />
          <select name="type" value={filters.type} onChange={handleFilterChange} className="filter-input">
            <option value="">All Document Types</option>
            {types.map(t => (
              <option key={t.code} value={t.code}>{t.code} — {t.name}</option>
            ))}
          </select>
          <select name="status" value={filters.status} onChange={handleFilterChange} className="filter-input">
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Under Review">Under Review</option>
            <option value="Obsolete">Obsolete</option>
          </select>
          <button className="clear-filters-btn" onClick={clearFilters}>Clear Filters</button>
        </div>
      </div>

      {error && <div className="list-error">{error}</div>}

      {/* Documents Table */}
      <div className="table-wrapper">
        {loading ? (
          <div className="table-loading">
            <div className="loading-spinner" /><span>Loading documents…</span>
          </div>
        ) : documents.length === 0 ? (
          <div className="table-empty">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="48" height="48">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            <p>No documents found. Try adjusting your filters or register a new document.</p>
          </div>
        ) : (
          <table className="doc-table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => handleSort('document_number')}>
                  Doc Number <SortIcon field="document_number" />
                </th>
                <th>Title</th>
                <th>Type</th>
                <th>Department</th>
                <th>Version</th>
                <th className="sortable" onClick={() => handleSort('effective_date')}>
                  Effective Date <SortIcon field="effective_date" />
                </th>
                <th>Status</th>
                <th>File</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map(doc => (
                <tr key={doc.id}>
                  <td className="doc-number-cell">{doc.document_number}</td>
                  <td className="doc-title-cell">{doc.title}</td>
                  <td><span className="type-badge">{doc.type}</span></td>
                  <td>{doc.department}</td>
                  <td className="version-cell">v{doc.version}</td>
                  <td>{formatDate(doc.effective_date)}</td>
                  <td>
                    <span className={`status-badge ${STATUS_COLORS[doc.status] || ''}`}>{doc.status}</span>
                  </td>
                  <td>
                    {doc.has_file ? (
                      <a href={`${API_URL}/documents/${doc.id}/download`} target="_blank" rel="noopener noreferrer" className="file-link" title={doc.original_filename || 'Download File'}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                      </a>
                    ) : (
                      <span className="no-file">—</span>
                    )}
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button className="action-btn action-edit" onClick={() => onEditDoc(doc)} title="Edit Document">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                        Edit
                      </button>
                      <button className="action-btn action-history" onClick={() => onViewHistory(doc)} title="Version History">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                          <polyline points="1 4 1 10 7 10" />
                          <path d="M3.51 15a9 9 0 1 0 .49-3.41" />
                        </svg>
                        History
                      </button>
                    </div>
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

export default DocumentList;
