'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Search, Plus, Eye, Send, Download, Edit2, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';
import ConfirmDialog from '@/components/ConfirmDialog';
import { downloadPdf } from '@/lib/api';

export default function InvoicesPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['invoices', search, status],
    queryFn: async () => {
      const { data } = await api.get('/invoices', { params: { search, status } });
      return data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/invoices/${id}`),
    onSuccess: () => {
      toast.success('Invoice deleted');
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
    onError: () => toast.error('Failed to delete invoice'),
  });

  const handleSendEmail = async (id: string) => {
    toast.promise(api.post(`/invoices/${id}/send`), {
      loading: 'Sending invoice...',
      success: 'Invoice sent successfully',
      error: 'Failed to send invoice',
    });
  };

  const handleDownloadPdf = async (id: string, invoiceNumber: string) => {
    try {
      await downloadPdf(`/invoices/${id}/pdf`, `${invoiceNumber}.pdf`);
    } catch {
      toast.error('Failed to download PDF');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'UNPAID': return <span className="badge badge-red">Unpaid</span>;
      case 'PARTIALLY_PAID': return <span className="badge badge-yellow">Partial</span>;
      case 'PAID': return <span className="badge badge-green">Paid</span>;
      case 'OVERDUE': return <span className="badge badge-red" style={{ border: '1px solid #ef4444' }}>Overdue</span>;
      default: return <span className="badge bg-gray-500">{status}</span>;
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Invoices</h1>
          <p className="page-subtitle">Manage client billing and collect payments.</p>
        </div>
        <Link href="/invoices/new">
          <button className="btn btn-primary"><Plus size={16} /> New Invoice</button>
        </Link>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters-bar">
            <div className="search-bar">
              <Search size={16} className="text-muted" />
              <input
                type="text"
                placeholder="Search invoices..."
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
              <option value="UNPAID">Unpaid</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="PAID">Paid</option>
              <option value="OVERDUE">Overdue</option>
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
                  <th>Invoice</th>
                  <th>Client</th>
                  <th>Amount</th>
                  <th>Balance Due</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.map((inv: any) => (
                  <tr key={inv.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--accent)' }}>{inv.invoiceNumber}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{inv.title}</div>
                    </td>
                    <td>
                      <Link href={`/companies/${inv.company?.slug || inv.companyId}`} style={{ fontWeight: 600, color: 'var(--text-primary)', textDecoration: 'none' }}>
                        {inv.company?.name || 'N/A'}
                      </Link>
                    </td>
                    <td style={{ fontWeight: 600 }}>₹{inv.total.toLocaleString()}</td>
                    <td style={{ fontWeight: 600, color: inv.balanceDue > 0 ? 'var(--danger)' : 'var(--success)' }}>
                      ₹{inv.balanceDue.toLocaleString()}
                    </td>
                    <td>{getStatusBadge(inv.status)}</td>
                    <td>
                      {inv.dueDate ? (
                        <span style={{ color: new Date(inv.dueDate) < new Date() && inv.status !== 'PAID' ? 'var(--danger)' : 'inherit' }}>
                          {new Date(inv.dueDate).toLocaleDateString()}
                        </span>
                      ) : '-'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link href={`/invoices/${inv.invoiceNumber}`}>
                          <button className="btn btn-icon btn-secondary" title="View"><Eye size={14} /></button>
                        </Link>
                        <Link href={`/invoices/${inv.id}/edit`}>
                          <button className="btn btn-icon btn-secondary" title="Edit"><Edit2 size={14} /></button>
                        </Link>
                        <button className="btn btn-icon btn-secondary" title="Download PDF" onClick={() => handleDownloadPdf(inv.id, inv.invoiceNumber)}>
                          <Download size={14} />
                        </button>
                        <button className="btn btn-icon btn-primary" title="Send Email" onClick={() => handleSendEmail(inv.id)}>
                          <Send size={14} />
                        </button>
                        <button
                          className="btn btn-icon btn-danger"
                          title="Delete"
                          onClick={() => setDeleteId(inv.id)}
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
                      No invoices found matching your criteria.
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
        title="Delete Invoice"
        message="This invoice will be permanently deleted. This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => { if (deleteId) deleteMutation.mutate(deleteId); }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
