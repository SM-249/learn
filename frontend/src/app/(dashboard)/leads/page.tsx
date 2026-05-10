'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Search, Plus, Eye, UserCheck, Edit2, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function LeadsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['leads', search, status],
    queryFn: async () => {
      const { data } = await api.get('/leads', { params: { search, status } });
      return data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/leads/${id}`),
    onSuccess: () => {
      toast.success('Lead deleted');
      queryClient.invalidateQueries({ queryKey: ['leads'] });
    },
    onError: () => toast.error('Failed to delete lead'),
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'NEW': return <span className="badge badge-blue">New</span>;
      case 'CONTACTED': return <span className="badge badge-yellow">Contacted</span>;
      case 'QUALIFIED': return <span className="badge badge-green">Qualified</span>;
      case 'DISQUALIFIED': return <span className="badge badge-red">Disqualified</span>;
      default: return <span className="badge bg-gray-500 text-white">{status}</span>;
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Leads</h1>
          <p className="page-subtitle">Track and manage potential prospects.</p>
        </div>
        <Link href="/leads/new">
          <button className="btn btn-primary"><Plus size={16} /> New Lead</button>
        </Link>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters-bar">
            <div className="search-bar">
              <Search size={16} className="text-muted" />
              <input
                type="text"
                placeholder="Search leads..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-input form-select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="NEW">New</option>
              <option value="CONTACTED">Contacted</option>
              <option value="QUALIFIED">Qualified</option>
              <option value="DISQUALIFIED">Disqualified</option>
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
                  <th>Prospect</th>
                  <th>Company Info</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.map((lead: any) => (
                  <tr key={lead.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', color: 'var(--text-primary)' }}>
                          <UserCheck size={14} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{lead.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{lead.email || lead.phone || '-'}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div>{lead.company || '-'}</div>
                      {lead.estimatedValue > 0 && (
                        <div style={{ fontSize: 12, color: 'var(--success)' }}>
                          ₹{lead.estimatedValue.toLocaleString()}
                        </div>
                      )}
                    </td>
                    <td>{getStatusBadge(lead.status)}</td>
                    <td>
                      {lead.assignedTo ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div className="avatar" style={{ width: 24, height: 24, fontSize: 10 }}>
                            {lead.assignedTo.name.charAt(0)}
                          </div>
                          <span style={{ fontSize: 13 }}>{lead.assignedTo.name}</span>
                        </div>
                      ) : '-'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link href={`/leads/${lead.slug || lead.id}`}>
                          <button className="btn btn-icon btn-secondary" title="View"><Eye size={14} /></button>
                        </Link>
                        <Link href={`/leads/${lead.id}?edit=true`}>
                          <button className="btn btn-icon btn-secondary" title="Edit"><Edit2 size={14} /></button>
                        </Link>
                        <button
                          className="btn btn-icon btn-danger"
                          title="Delete"
                          onClick={() => setDeleteId(lead.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!data?.length && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                      No leads found matching your criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteId}
        title="Delete Lead"
        message="This lead will be permanently deleted. This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => { if (deleteId) deleteMutation.mutate(deleteId); }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
