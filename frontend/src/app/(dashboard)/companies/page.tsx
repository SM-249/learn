'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Building2, Search, Plus, Eye, Edit2, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function CompaniesPage() {
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['companies', search],
    queryFn: async () => {
      const { data } = await api.get('/companies', { params: { search } });
      return data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/companies/${id}`),
    onSuccess: () => {
      toast.success('Company deleted');
      queryClient.invalidateQueries({ queryKey: ['companies'] });
    },
    onError: () => toast.error('Failed to delete company'),
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Companies</h1>
          <p className="page-subtitle">Manage your client organizations and accounts.</p>
        </div>
        <Link href="/companies/new">
          <button className="btn btn-primary"><Plus size={16} /> New Company</button>
        </Link>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters-bar">
            <div className="search-bar">
              <Search size={16} className="text-muted" />
              <input
                type="text"
                placeholder="Search companies..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Company Name</th>
                  <th>Primary Contact</th>
                  <th>Industry</th>
                  <th>Active Deals</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.map((company: any) => (
                  <tr key={company.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', color: 'var(--text-primary)' }}>
                          <Building2 size={14} />
                        </div>
                        <div>
                          <Link href={`/companies/${company.slug || company.id}`} style={{ fontWeight: 600, color: 'var(--text-primary)', textDecoration: 'none' }}>
                            {company.name}
                          </Link>
                          {company.website && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{company.website}</div>}
                        </div>
                      </div>
                    </td>
                    <td>
                      {company.contacts?.[0] ? (
                        <div>
                          <div>{company.contacts[0].name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{company.contacts[0].email}</div>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>No primary contact</span>
                      )}
                    </td>
                    <td>
                      {company.industry ? (
                        <span className="badge badge-indigo">{company.industry}</span>
                      ) : '-'}
                    </td>
                    <td>
                      <span style={{ fontWeight: 600 }}>{company._count?.deals || 0}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link href={`/companies/${company.slug || company.id}`}>
                          <button className="btn btn-icon btn-secondary" title="View"><Eye size={14} /></button>
                        </Link>
                        <Link href={`/companies/${company.id}?edit=true`}>
                          <button className="btn btn-icon btn-secondary" title="Edit"><Edit2 size={14} /></button>
                        </Link>
                        <button
                          className="btn btn-icon btn-danger"
                          title="Delete"
                          onClick={() => setDeleteId(company.id)}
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
                      No companies found.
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
        title="Delete Company"
        message="This company and all associated data will be permanently deleted. This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => { if (deleteId) deleteMutation.mutate(deleteId); }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
