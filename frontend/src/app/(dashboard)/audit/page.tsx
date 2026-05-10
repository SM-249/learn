'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { ShieldCheck, Search } from 'lucide-react';
import { useState } from 'react';
import { format } from 'date-fns';

const ACTION_COLORS: Record<string, string> = {
  CREATE: 'badge-green',
  UPDATE: 'badge-blue',
  DELETE: 'badge-red',
  LOGIN: 'badge-indigo',
  LOGOUT: 'badge-yellow',
};

export default function AuditPage() {
  const [tableFilter, setTableFilter] = useState('');
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['audit', tableFilter],
    queryFn: async () => {
      const { data } = await api.get('/audit', { params: { table: tableFilter || undefined, limit: 100 } });
      return data.data;
    },
  });

  const filtered = data?.filter((log: any) =>
    log.table?.toLowerCase().includes(search.toLowerCase()) ||
    log.action?.toLowerCase().includes(search.toLowerCase()) ||
    log.user?.name?.toLowerCase().includes(search.toLowerCase())
  ) || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit Log</h1>
          <p className="page-subtitle">Complete audit trail of all data changes.</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters-bar">
            <div className="search-bar">
              <Search size={16} />
              <input type="text" placeholder="Search audit logs..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="form-input form-select" value={tableFilter} onChange={(e) => setTableFilter(e.target.value)}>
              <option value="">All Tables</option>
              {['lead', 'deal', 'company', 'contact', 'quote', 'invoice', 'receipt', 'task', 'user', 'project'].map((t) => (
                <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
              ))}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Action</th>
                  <th>Table</th>
                  <th>Record</th>
                  <th>Changes</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((log: any) => (
                  <tr key={log.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="avatar" style={{ width: 28, height: 28, fontSize: 11 }}>{log.user?.name?.charAt(0) || '?'}</div>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{log.user?.name || 'System'}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${ACTION_COLORS[log.action] || 'badge-indigo'}`}>{log.action}</span>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--accent)' }}>{log.table}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-muted)', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.recordId}</td>
                    <td style={{ maxWidth: 200 }}>
                      {log.diff ? (
                        <details style={{ fontSize: 11, cursor: 'pointer' }}>
                          <summary style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}>View changes</summary>
                          <pre style={{ marginTop: 4, color: 'var(--text-muted)', whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: 10 }}>
                            {(() => { try { return JSON.stringify(JSON.parse(log.diff), null, 2); } catch { return log.diff; } })()}
                          </pre>
                        </details>
                      ) : '-'}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                      {format(new Date(log.createdAt), 'dd MMM yyyy HH:mm')}
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}><ShieldCheck size={32} style={{ margin: '0 auto 8px', display: 'block' }} />No audit logs found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
