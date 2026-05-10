'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { FileText, Download, TrendingUp, AlertTriangle, Users, Building2 } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';

export default function ReportsPage() {
  const { data: outstanding, isLoading: loadingOutstanding } = useQuery({
    queryKey: ['report-outstanding'],
    queryFn: async () => {
      const { data } = await api.get('/analytics/outstanding-report');
      return data.data;
    },
  });

  const { data: ltv, isLoading: loadingLtv } = useQuery({
    queryKey: ['report-ltv'],
    queryFn: async () => {
      const { data } = await api.get('/analytics/ltv-report');
      return data.data;
    },
  });

  const { data: overview } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: async () => {
      const { data } = await api.get('/analytics/overview');
      return data.data;
    },
  });

  const reportCards = [
    { title: 'Outstanding Invoices Report', desc: 'All unpaid & overdue invoices', icon: AlertTriangle, color: 'var(--danger)', count: outstanding?.length || 0, href: '#outstanding' },
    { title: 'Client LTV Report', desc: 'Lifetime value by company', icon: Building2, color: 'var(--accent)', count: ltv?.length || 0, href: '#ltv' },
    { title: 'Pipeline Summary', desc: 'Deal stage distribution', icon: TrendingUp, color: 'var(--success)', count: overview?.totalDeals || 0, href: '/analytics' },
    { title: 'Lead Conversion Report', desc: 'Lead funnel analysis', icon: Users, color: 'var(--warning)', count: overview?.totalLeads || 0, href: '/analytics' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Business intelligence and financial reports.</p>
        </div>
      </div>

      {/* Report Cards */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        {reportCards.map((r, i) => (
          <Link key={i} href={r.href} style={{ textDecoration: 'none' }}>
            <div className="card" style={{ cursor: 'pointer', transition: 'border-color 0.15s', border: '1px solid var(--bg-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 20 }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: `${r.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <r.icon size={22} style={{ color: r.color }} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>{r.title}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{r.desc}</div>
                </div>
                <div style={{ fontSize: 24, fontWeight: 800, color: r.color }}>{r.count}</div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Outstanding Invoices Report */}
      <div className="card" id="outstanding" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <h3 className="card-title"><AlertTriangle size={16} style={{ color: 'var(--danger)' }} /> Outstanding Invoices</h3>
          <div style={{ fontSize: 14, color: 'var(--danger)', fontWeight: 600 }}>
            Total: ₹{outstanding?.reduce((sum: number, inv: any) => sum + inv.balanceDue, 0).toLocaleString() || 0}
          </div>
        </div>
        {loadingOutstanding ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Client</th>
                  <th>Total</th>
                  <th>Balance Due</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th>Days Overdue</th>
                </tr>
              </thead>
              <tbody>
                {outstanding?.map((inv: any) => {
                  const daysOverdue = inv.dueDate ? Math.floor((new Date().getTime() - new Date(inv.dueDate).getTime()) / (1000 * 3600 * 24)) : 0;
                  return (
                    <tr key={inv.id}>
                      <td>
                        <Link href={`/invoices/${inv.invoiceNumber}`} style={{ fontWeight: 600, color: 'var(--accent)', textDecoration: 'none' }}>{inv.invoiceNumber}</Link>
                      </td>
                      <td style={{ fontWeight: 600 }}>{inv.company?.name || '-'}</td>
                      <td>₹{inv.total.toLocaleString()}</td>
                      <td style={{ fontWeight: 700, color: 'var(--danger)' }}>₹{inv.balanceDue.toLocaleString()}</td>
                      <td>
                        {inv.status === 'OVERDUE' ? <span className="badge badge-red">Overdue</span> :
                          inv.status === 'PARTIALLY_PAID' ? <span className="badge badge-yellow">Partial</span> :
                            <span className="badge badge-yellow">Unpaid</span>}
                      </td>
                      <td style={{ fontSize: 13, color: daysOverdue > 0 ? 'var(--danger)' : 'var(--text-secondary)' }}>
                        {inv.dueDate ? format(new Date(inv.dueDate), 'dd MMM yyyy') : '-'}
                      </td>
                      <td>
                        {daysOverdue > 0 ? (
                          <span style={{ color: 'var(--danger)', fontWeight: 700 }}>{daysOverdue}d overdue</span>
                        ) : (
                          <span style={{ color: 'var(--success)' }}>Not due</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {!outstanding?.length && (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>🎉 All invoices are paid!</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Client LTV Report */}
      <div className="card" id="ltv">
        <div className="card-header">
          <h3 className="card-title"><Building2 size={16} style={{ color: 'var(--accent)' }} /> Client Lifetime Value (Top 20)</h3>
        </div>
        {loadingLtv ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Company</th>
                  <th>Lifetime Revenue</th>
                  <th>Health Score</th>
                </tr>
              </thead>
              <tbody>
                {ltv?.map((company: any, i: number) => (
                  <tr key={company.id}>
                    <td style={{ color: 'var(--text-muted)', fontWeight: 700 }}>#{i + 1}</td>
                    <td>
                      <Link href={`/companies/${company.slug || company.id}`} style={{ fontWeight: 600, color: 'var(--text-primary)', textDecoration: 'none' }}>{company.name}</Link>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--success)' }}>₹{(company.totalRevenue || 0).toLocaleString()}</td>
                    <td>
                      {company.healthScore !== null ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 80, height: 6, background: 'var(--bg-elevated)', borderRadius: 3, overflow: 'hidden' }}>
                            <div style={{ width: `${company.healthScore}%`, height: '100%', background: company.healthScore >= 70 ? 'var(--success)' : company.healthScore >= 40 ? 'var(--warning)' : 'var(--danger)', borderRadius: 3 }} />
                          </div>
                          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{company.healthScore}/100</span>
                        </div>
                      ) : <span style={{ color: 'var(--text-muted)' }}>-</span>}
                    </td>
                  </tr>
                ))}
                {!ltv?.length && (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No client data available.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
