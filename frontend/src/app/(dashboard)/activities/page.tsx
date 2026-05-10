'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Activity, Search } from 'lucide-react';
import { useState } from 'react';
import { format } from 'date-fns';

const ENTITY_COLORS: Record<string, string> = {
  LEAD: 'badge-blue',
  DEAL: 'badge-indigo',
  CLIENT: 'badge-green',
  QUOTE: 'badge-yellow',
  INVOICE: 'badge-red',
  RECEIPT: 'badge-green',
  TASK: 'badge-purple',
  USER: 'badge-indigo',
};

export default function ActivitiesPage() {
  const [entityFilter, setEntityFilter] = useState('');
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['activities', entityFilter],
    queryFn: async () => {
      const { data } = await api.get('/activities', { params: { entity: entityFilter || undefined, limit: 100 } });
      return data.data;
    },
  });

  const filtered = data?.filter((a: any) =>
    a.action?.toLowerCase().includes(search.toLowerCase()) ||
    a.user?.name?.toLowerCase().includes(search.toLowerCase()) ||
    a.details?.toLowerCase().includes(search.toLowerCase())
  ) || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Activity Log</h1>
          <p className="page-subtitle">Real-time log of all CRM activity.</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters-bar">
            <div className="search-bar">
              <Search size={16} />
              <input type="text" placeholder="Search activities..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="form-input form-select" value={entityFilter} onChange={(e) => setEntityFilter(e.target.value)}>
              <option value="">All Entities</option>
              {['LEAD', 'DEAL', 'CLIENT', 'QUOTE', 'INVOICE', 'RECEIPT', 'TASK', 'USER'].map((e) => (
                <option key={e} value={e}>{e}</option>
              ))}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : (
          <div style={{ padding: '0 20px 20px' }}>
            {filtered.length === 0 && (
              <div className="empty-state"><Activity size={32} /><p>No activity found.</p></div>
            )}
            {filtered.map((activity: any) => (
              <div key={activity.id} style={{ display: 'flex', gap: 16, padding: '14px 0', borderBottom: '1px solid var(--bg-border)', alignItems: 'flex-start' }}>
                <div className="avatar" style={{ width: 36, height: 36, fontSize: 13, flexShrink: 0 }}>
                  {activity.user?.name?.charAt(0) || '?'}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{activity.user?.name || 'System'}</span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{activity.action}</span>
                    <span className={`badge ${ENTITY_COLORS[activity.entity] || 'badge-indigo'}`}>{activity.entity}</span>
                  </div>
                  {activity.details && (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{activity.details}</div>
                  )}
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    {format(new Date(activity.createdAt), 'dd MMM yyyy, HH:mm')}
                    {activity.ip && ` · ${activity.ip}`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
