'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Briefcase, Search, Plus, Eye, Calendar, Edit2, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function DealsPage() {
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['deals', search, stage],
    queryFn: async () => {
      const { data } = await api.get('/deals', { params: { search, stage } });
      return data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/deals/${id}`),
    onSuccess: () => {
      toast.success('Deal deleted');
      queryClient.invalidateQueries({ queryKey: ['deals'] });
    },
    onError: () => toast.error('Failed to delete deal'),
  });

  const getStageBadge = (stage: string) => {
    switch (stage) {
      case 'NEW': return <span className="badge badge-blue">New</span>;
      case 'CONTACTED': return <span className="badge badge-indigo">Contacted</span>;
      case 'PROPOSAL_SENT': return <span className="badge badge-yellow">Proposal Sent</span>;
      case 'NEGOTIATION': return <span className="badge badge-purple">Negotiation</span>;
      case 'CLOSED_WON': return <span className="badge badge-green">Closed Won</span>;
      case 'CLOSED_LOST': return <span className="badge badge-red">Closed Lost</span>;
      default: return <span className="badge bg-gray-500">{stage}</span>;
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Deals List</h1>
          <p className="page-subtitle">Tabular view of your sales pipeline and opportunities.</p>
        </div>
        <Link href="/deals/new">
          <button className="btn btn-primary"><Plus size={16} /> New Deal</button>
        </Link>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters-bar">
            <div className="search-bar">
              <Search size={16} className="text-muted" />
              <input
                type="text"
                placeholder="Search deals..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-input form-select"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
            >
              <option value="">All Stages</option>
              <option value="NEW">New</option>
              <option value="CONTACTED">Contacted</option>
              <option value="PROPOSAL_SENT">Proposal Sent</option>
              <option value="NEGOTIATION">Negotiation</option>
              <option value="CLOSED_WON">Closed Won</option>
              <option value="CLOSED_LOST">Closed Lost</option>
            </select>
          </div>
          <Link href="/pipeline">
            <button className="btn btn-secondary">Board View</button>
          </Link>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Deal Name</th>
                  <th>Client</th>
                  <th>Value</th>
                  <th>Stage</th>
                  <th>Closing Date</th>
                  <th>Assigned To</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.map((deal: any) => (
                  <tr key={deal.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', color: 'var(--text-primary)' }}>
                          <Briefcase size={14} />
                        </div>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{deal.title}</div>
                      </div>
                    </td>
                    <td>
                      {deal.company ? (
                        <Link href={`/companies/${deal.company.slug || deal.company.id}`} style={{ color: 'var(--text-primary)', textDecoration: 'none', fontWeight: 600 }}>
                          {deal.company.name}
                        </Link>
                      ) : '-'}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--success)' }}>
                        ₹{(deal.value || 0).toLocaleString()}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{deal.probability}% Prob.</div>
                    </td>
                    <td>{getStageBadge(deal.stage)}</td>
                    <td>
                      {deal.closeDate ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-secondary)' }}>
                          <Calendar size={12} /> {new Date(deal.closeDate).toLocaleDateString()}
                        </div>
                      ) : '-'}
                    </td>
                    <td>
                      {deal.assignedTo ? (
                        <span style={{ fontSize: 13, background: 'var(--bg-elevated)', padding: '4px 8px', borderRadius: 4, border: '1px solid var(--bg-border)' }}>
                          {deal.assignedTo.name}
                        </span>
                      ) : '-'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link href={`/deals/${deal.slug || deal.id}`}>
                          <button className="btn btn-icon btn-secondary" title="View"><Eye size={14} /></button>
                        </Link>
                        <Link href={`/deals/${deal.id}/edit`}>
                          <button className="btn btn-icon btn-secondary" title="Edit"><Edit2 size={14} /></button>
                        </Link>
                        <button
                          className="btn btn-icon btn-danger"
                          title="Delete"
                          onClick={() => setDeleteId(deal.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!data?.length && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                      No deals found.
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
        title="Delete Deal"
        message="This deal will be permanently deleted. This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => { if (deleteId) deleteMutation.mutate(deleteId); }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
