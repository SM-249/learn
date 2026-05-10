'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { ArrowLeft, Building2, Mail, Phone, Globe, Edit2, Plus, Briefcase, CreditCard, FileText, CheckSquare } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

function CompanyDetail() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'overview' | 'deals' | 'quotes' | 'invoices' | 'contacts' | 'tasks'>('overview');
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});

  const invalidId = !id || id === 'undefined';
  useEffect(() => { if (invalidId) router.replace('/companies'); }, [invalidId, router]);
  useEffect(() => { if (searchParams.get('edit') === 'true') setEditing(true); }, [searchParams]);

  const { data: company, isLoading } = useQuery({
    queryKey: ['company', id],
    queryFn: async () => {
      const { data } = await api.get(`/companies/${id}`);
      return data.data;
    },
    enabled: !invalidId,
  });

  const { data: companyTasks } = useQuery({
    queryKey: ['company-tasks', id],
    queryFn: async () => {
      const { data } = await api.get('/tasks', { params: { companyId: id, limit: 50 } });
      return data.data;
    },
    enabled: !!id,
  });

  useEffect(() => {
    if (company && !editing) {
      setEditForm({
        name: company.name || '', email: company.email || '', phone: company.phone || '',
        website: company.website || '', address: company.address || '',
        industry: company.industry || '', gstin: company.gstin || '',
      });
    }
  }, [company, editing]);

  const updateMutation = useMutation({
    mutationFn: (body: any) => api.put(`/companies/${id}`, body),
    onSuccess: () => {
      toast.success('Company updated');
      queryClient.invalidateQueries({ queryKey: ['company', id] });
      setEditing(false);
    },
    onError: () => toast.error('Failed to update company'),
  });

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="spinner" /></div>;
  if (!company) return <div className="empty-state"><p>Company not found.</p></div>;

  const tabs = [
    { key: 'overview', label: 'Overview', icon: Building2 },
    { key: 'deals', label: `Deals (${company.deals?.length || 0})`, icon: Briefcase },
    { key: 'quotes', label: `Quotes (${company.quotes?.length || 0})`, icon: FileText },
    { key: 'invoices', label: `Invoices (${company.invoices?.length || 0})`, icon: CreditCard },
    { key: 'contacts', label: `Contacts (${company.contacts?.length || 0})`, icon: Mail },
    { key: 'tasks', label: `Tasks (${companyTasks?.length || 0})`, icon: CheckSquare },
  ] as const;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/companies">
            <button className="btn btn-icon btn-secondary"><ArrowLeft size={16} /></button>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div className="avatar" style={{ width: 48, height: 48, fontSize: 20, background: 'linear-gradient(135deg, var(--accent), #8b5cf6)' }}>
              {company.name.charAt(0)}
            </div>
            <div>
              <h1 className="page-title" style={{ marginBottom: 2 }}>{company.name}</h1>
              <div style={{ display: 'flex', gap: 12, fontSize: 13, color: 'var(--text-muted)' }}>
                {company.industry && <span className="badge badge-indigo">{company.industry}</span>}
                {!company.isActive && <span className="badge badge-red">Inactive</span>}
              </div>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href={`/quotes/new?companyId=${id}`}>
            <button className="btn btn-secondary"><Plus size={16} /> New Quote</button>
          </Link>
          <button className="btn btn-primary" onClick={() => setEditing(!editing)}>
            <Edit2 size={16} /> {editing ? 'Cancel' : 'Edit'}
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid-stats" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 20 }}>
        <div className="stat-card">
          <div style={{ flex: 1 }}>
            <div className="stat-label">Total Revenue</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>₹{(company.totalRevenue || 0).toLocaleString()}</div>
          </div>
        </div>
        <div className="stat-card">
          <div style={{ flex: 1 }}>
            <div className="stat-label">Active Deals</div>
            <div className="stat-value">{company.deals?.filter((d: any) => !['CLOSED_WON', 'CLOSED_LOST'].includes(d.stage)).length || 0}</div>
          </div>
        </div>
        <div className="stat-card">
          <div style={{ flex: 1 }}>
            <div className="stat-label">Outstanding</div>
            <div className="stat-value" style={{ color: 'var(--danger)' }}>₹{company.invoices?.filter((i: any) => i.status !== 'PAID').reduce((s: number, i: any) => s + i.balanceDue, 0).toLocaleString() || 0}</div>
          </div>
        </div>
        <div className="stat-card">
          <div style={{ flex: 1 }}>
            <div className="stat-label">Health Score</div>
            <div className="stat-value">{company.healthScore ?? '-'}/100</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16, borderBottom: '1px solid var(--bg-border)', paddingBottom: 0 }}>
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key as any)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer', padding: '10px 16px', fontSize: 13, fontWeight: 600,
              color: activeTab === key ? 'var(--accent)' : 'var(--text-secondary)',
              borderBottom: activeTab === key ? '2px solid var(--accent)' : '2px solid transparent',
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <Icon size={14} />{label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid-2">
          <div className="card">
            <div className="card-header"><h3 className="card-title">Contact Information</h3></div>
            {editing ? (
              <div style={{ padding: '0 20px 20px' }}>
                {[
                  { label: 'Company Name', key: 'name', type: 'text' },
                  { label: 'Email', key: 'email', type: 'email' },
                  { label: 'Phone', key: 'phone', type: 'text' },
                  { label: 'Website', key: 'website', type: 'text' },
                  { label: 'Industry', key: 'industry', type: 'text' },
                  { label: 'GSTIN', key: 'gstin', type: 'text' },
                ].map(({ label, key, type }) => (
                  <div key={key} className="form-group">
                    <label className="form-label">{label}</label>
                    <input className="form-input" type={type} value={editForm[key] || ''} onChange={(e) => setEditForm({ ...editForm, [key]: e.target.value })} />
                  </div>
                ))}
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea className="form-input" rows={3} value={editForm.address || ''} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                  <button className="btn btn-secondary" onClick={() => setEditing(false)} style={{ flex: 1 }}>Cancel</button>
                  <button className="btn btn-primary" onClick={() => updateMutation.mutate(editForm)} disabled={updateMutation.isPending} style={{ flex: 1 }}>
                    {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ padding: '0 20px 20px' }}>
                {[
                  { icon: Mail, label: 'Email', value: company.email },
                  { icon: Phone, label: 'Phone', value: company.phone },
                  { icon: Globe, label: 'Website', value: company.website },
                ].map(({ icon: Icon, label, value }) => value ? (
                  <div key={label} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--bg-border)' }}>
                    <Icon size={16} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>{label}</div>
                      <div style={{ color: 'var(--text-primary)' }}>{value}</div>
                    </div>
                  </div>
                ) : null)}
                {company.address && (
                  <div style={{ padding: '10px 0' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>Address</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{company.address}</div>
                  </div>
                )}
                {company.gstin && (
                  <div style={{ padding: '10px 0' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>GSTIN</div>
                    <div style={{ fontFamily: 'monospace', fontSize: 13 }}>{company.gstin}</div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header"><h3 className="card-title">Primary Contacts</h3></div>
            <div style={{ padding: '0 20px 20px' }}>
              {company.contacts?.length === 0 && <div className="empty-state" style={{ padding: 20 }}><p>No contacts added.</p></div>}
              {company.contacts?.map((c: any) => (
                <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--bg-border)' }}>
                  <div className="avatar" style={{ width: 36, height: 36, fontSize: 14 }}>{c.name.charAt(0)}</div>
                  <div>
                    <div style={{ fontWeight: 600 }}>{c.name} {c.isPrimary && <span className="badge badge-green" style={{ fontSize: 10 }}>Primary</span>}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.role || ''} {c.email ? `· ${c.email}` : ''}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Deals Tab */}
      {activeTab === 'deals' && (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Deal</th><th>Value</th><th>Stage</th><th>Close Date</th></tr></thead>
              <tbody>
                {company.deals?.map((d: any) => (
                  <tr key={d.id}>
                    <td><Link href={`/deals/${d.slug || d.id}`} style={{ fontWeight: 600, color: 'var(--text-primary)', textDecoration: 'none' }}>{d.title}</Link></td>
                    <td style={{ fontWeight: 600, color: 'var(--success)' }}>₹{d.value.toLocaleString()}</td>
                    <td><span className="badge badge-indigo">{d.stage.replace('_', ' ')}</span></td>
                    <td style={{ fontSize: 12 }}>{d.closeDate ? format(new Date(d.closeDate), 'dd MMM yyyy') : '-'}</td>
                  </tr>
                ))}
                {!company.deals?.length && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No deals found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quotes Tab */}
      {activeTab === 'quotes' && (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Quote #</th><th>Title</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {company.quotes?.map((q: any) => (
                  <tr key={q.id}>
                    <td style={{ fontWeight: 600, color: 'var(--accent)' }}>{q.quoteNumber}</td>
                    <td>{q.title}</td>
                    <td style={{ fontWeight: 600 }}>₹{q.total.toLocaleString()}</td>
                    <td><span className="badge badge-blue">{q.status}</span></td>
                    <td><Link href={`/quotes/${q.quoteNumber}`}><button className="btn btn-sm btn-secondary">View</button></Link></td>
                  </tr>
                ))}
                {!company.quotes?.length && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No quotes found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invoices Tab */}
      {activeTab === 'invoices' && (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Invoice #</th><th>Total</th><th>Balance Due</th><th>Status</th><th>Due Date</th><th>Actions</th></tr></thead>
              <tbody>
                {company.invoices?.map((inv: any) => (
                  <tr key={inv.id}>
                    <td style={{ fontWeight: 600, color: 'var(--accent)' }}>{inv.invoiceNumber}</td>
                    <td>₹{inv.total.toLocaleString()}</td>
                    <td style={{ fontWeight: 700, color: inv.balanceDue > 0 ? 'var(--danger)' : 'var(--success)' }}>₹{inv.balanceDue.toLocaleString()}</td>
                    <td><span className="badge badge-yellow">{inv.status}</span></td>
                    <td style={{ fontSize: 12 }}>{inv.dueDate ? format(new Date(inv.dueDate), 'dd MMM yyyy') : '-'}</td>
                    <td><Link href={`/invoices/${inv.invoiceNumber}`}><button className="btn btn-sm btn-secondary">View</button></Link></td>
                  </tr>
                ))}
                {!company.invoices?.length && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No invoices found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Contacts Tab */}
      {activeTab === 'contacts' && (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Name</th><th>Role</th><th>Email</th><th>Phone</th></tr></thead>
              <tbody>
                {company.contacts?.map((c: any) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.name}</div>
                      {c.isPrimary && <span className="badge badge-green" style={{ fontSize: 10 }}>Primary</span>}
                    </td>
                    <td>{c.role || '-'}</td>
                    <td style={{ fontSize: 13 }}>{c.email || '-'}</td>
                    <td style={{ fontSize: 13 }}>{c.phone || '-'}</td>
                  </tr>
                ))}
                {!company.contacts?.length && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No contacts found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tasks Tab */}
      {activeTab === 'tasks' && (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Task</th><th>Priority</th><th>Status</th><th>Due Date</th></tr></thead>
              <tbody>
                {companyTasks?.map((t: any) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 600 }}>{t.title}</td>
                    <td><span className="badge badge-yellow">{t.priority}</span></td>
                    <td><span className="badge badge-blue">{t.status.replace('_', ' ')}</span></td>
                    <td style={{ fontSize: 12 }}>{t.dueDate ? format(new Date(t.dueDate), 'dd MMM yyyy') : '-'}</td>
                  </tr>
                ))}
                {!companyTasks?.length && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No tasks found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CompanyDetailPage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="spinner" /></div>}>
      <CompanyDetail />
    </Suspense>
  );
}
