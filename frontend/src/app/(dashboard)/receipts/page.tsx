'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Search, Plus, Receipt, FileText, Send, CheckCircle } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const PAYMENT_METHODS = ['UPI', 'NEFT', 'CASH', 'CARD', 'CHEQUE', 'BANK_TRANSFER'];

export default function ReceiptsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ invoiceId: '', amount: '', paymentMethod: 'UPI', transactionRef: '', paymentDate: '', notes: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['receipts'],
    queryFn: async () => {
      const { data } = await api.get('/receipts');
      return data.data;
    },
  });

  const { data: invoices } = useQuery({
    queryKey: ['invoices-unpaid'],
    queryFn: async () => {
      const { data } = await api.get('/invoices', { params: { status: 'UNPAID' } });
      const partial = await api.get('/invoices', { params: { status: 'PARTIALLY_PAID' } });
      return [...data.data, ...partial.data.data];
    },
  });

  const createMutation = useMutation({
    mutationFn: (body: any) => api.post('/receipts', body),
    onSuccess: () => {
      toast.success('Payment recorded');
      queryClient.invalidateQueries({ queryKey: ['receipts'] });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      setShowModal(false);
      setForm({ invoiceId: '', amount: '', paymentMethod: 'UPI', transactionRef: '', paymentDate: '', notes: '' });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to record payment'),
  });

  const verifyMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/receipts/${id}/verify`, {}),
    onSuccess: () => {
      toast.success('Payment verified');
      queryClient.invalidateQueries({ queryKey: ['receipts'] });
    },
    onError: () => toast.error('Failed to verify payment'),
  });

  const handleSend = async (id: string) => {
    toast.promise(api.post(`/receipts/${id}/send`, {}), {
      loading: 'Sending receipt...',
      success: 'Receipt sent',
      error: 'Failed to send receipt',
    });
  };

  const filtered = data?.filter((r: any) =>
    r.receiptNumber?.toLowerCase().includes(search.toLowerCase()) ||
    r.company?.name?.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ ...form, amount: parseFloat(form.amount) });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Receipts</h1>
          <p className="page-subtitle">Record and manage payment receipts.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Record Payment</button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="search-bar">
            <Search size={16} />
            <input type="text" placeholder="Search receipts..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Receipt #</th>
                  <th>Invoice</th>
                  <th>Client</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r: any) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 600, color: 'var(--accent)' }}>{r.receiptNumber}</td>
                    <td style={{ fontSize: 13 }}>{r.invoice?.invoiceNumber || '-'}</td>
                    <td style={{ fontWeight: 600 }}>{r.company?.name || '-'}</td>
                    <td style={{ fontWeight: 700, color: 'var(--success)' }}>₹{r.amount.toLocaleString()}</td>
                    <td><span className="badge badge-indigo">{r.paymentMethod}</span></td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {r.paymentDate ? format(new Date(r.paymentDate), 'dd MMM yyyy') : '-'}
                    </td>
                    <td>
                      {r.verifiedByStaff
                        ? <span className="badge badge-green">Verified</span>
                        : <span className="badge badge-yellow">Pending</span>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {!r.verifiedByStaff && (
                          <button className="btn btn-icon btn-secondary" onClick={() => verifyMutation.mutate(r.id)} title="Verify">
                            <CheckCircle size={14} />
                          </button>
                        )}
                        <a href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1'}/receipts/${r.id}/pdf`} target="_blank" rel="noreferrer" download>
                          <button className="btn btn-icon btn-secondary" title="Download PDF"><FileText size={14} /></button>
                        </a>
                        <button className="btn btn-icon btn-primary" onClick={() => handleSend(r.id)} title="Send Receipt"><Send size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>No receipts found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Payment</h3>
              <button className="btn btn-icon btn-secondary" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Invoice *</label>
                  <select className="form-input form-select" required value={form.invoiceId} onChange={(e) => setForm({ ...form, invoiceId: e.target.value })}>
                    <option value="">Select Invoice</option>
                    {invoices?.map((inv: any) => (
                      <option key={inv.id} value={inv.id}>{inv.invoiceNumber} - {inv.company?.name} (₹{inv.balanceDue.toLocaleString()} due)</option>
                    ))}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Amount Received (₹) *</label>
                    <input className="form-input" type="number" required min="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="50000" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <select className="form-input form-select" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                      {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Transaction Reference</label>
                    <input className="form-input" value={form.transactionRef} onChange={(e) => setForm({ ...form, transactionRef: e.target.value })} placeholder="UTR/Ref number" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Date</label>
                    <input className="form-input" type="date" value={form.paymentDate} onChange={(e) => setForm({ ...form, paymentDate: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-input" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional notes..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={createMutation.isPending}>Record Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
