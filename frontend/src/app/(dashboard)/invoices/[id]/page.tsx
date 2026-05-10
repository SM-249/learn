'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { ArrowLeft, Send, Download, Plus, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const STATUS_BADGE: Record<string, string> = {
  UNPAID: 'badge-red',
  PARTIALLY_PAID: 'badge-yellow',
  PAID: 'badge-green',
  OVERDUE: 'badge-red',
};

const PAYMENT_METHODS = ['UPI', 'NEFT', 'CASH', 'CARD', 'CHEQUE', 'BANK_TRANSFER'];

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showPayModal, setShowPayModal] = useState(false);
  const [payForm, setPayForm] = useState({ amount: '', paymentMethod: 'UPI', transactionRef: '', paymentDate: '', notes: '' });

  const invalidId = !id || id === 'undefined';
  useEffect(() => { if (invalidId) router.replace('/invoices'); }, [invalidId, router]);

  const { data: invoice, isLoading } = useQuery({
    queryKey: ['invoice', id],
    queryFn: async () => {
      const { data } = await api.get(`/invoices/${id}`);
      return data.data;
    },
    enabled: !invalidId,
  });

  const sendMutation = useMutation({
    mutationFn: () => api.post(`/invoices/${id}/send`, {}),
    onSuccess: () => {
      toast.success('Invoice sent to client');
      queryClient.invalidateQueries({ queryKey: ['invoice', id] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to send invoice'),
  });

  const recordPayment = useMutation({
    mutationFn: (body: any) => api.post('/receipts', { invoiceId: id, ...body }),
    onSuccess: () => {
      toast.success('Payment recorded');
      queryClient.invalidateQueries({ queryKey: ['invoice', id] });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['receipts'] });
      setShowPayModal(false);
      setPayForm({ amount: '', paymentMethod: 'UPI', transactionRef: '', paymentDate: '', notes: '' });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to record payment'),
  });

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="spinner" /></div>;
  if (!invoice) return <div className="empty-state"><p>Invoice not found.</p></div>;

  const paidPercent = invoice.total > 0 ? Math.min(100, (invoice.amountPaid / invoice.total) * 100) : 0;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/invoices">
            <button className="btn btn-icon btn-secondary"><ArrowLeft size={16} /></button>
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 2 }}>
              <h1 className="page-title">{invoice.invoiceNumber}</h1>
              <span className={`badge ${STATUS_BADGE[invoice.status] || 'badge-indigo'}`}>{invoice.status.replace('_', ' ')}</span>
            </div>
            <p className="page-subtitle">{invoice.title}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <a href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1'}/invoices/${id}/pdf`} target="_blank" rel="noreferrer" download>
            <button className="btn btn-secondary"><Download size={16} /> Download PDF</button>
          </a>
          <button className="btn btn-secondary" onClick={() => sendMutation.mutate()} disabled={sendMutation.isPending}>
            <Send size={16} /> {sendMutation.isPending ? 'Sending...' : 'Send to Client'}
          </button>
          {invoice.status !== 'PAID' && (
            <button className="btn btn-primary" onClick={() => { setPayForm({ ...payForm, amount: String(invoice.balanceDue) }); setShowPayModal(true); }}>
              <Plus size={16} /> Record Payment
            </button>
          )}
        </div>
      </div>

      {/* Payment Progress */}
      {invoice.status !== 'PAID' && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Payment Progress</div>
              <div style={{ display: 'flex', gap: 20, fontSize: 14 }}>
                <div><span style={{ color: 'var(--text-muted)' }}>Paid: </span><span style={{ fontWeight: 700, color: 'var(--success)' }}>₹{invoice.amountPaid?.toLocaleString()}</span></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Balance: </span><span style={{ fontWeight: 700, color: 'var(--danger)' }}>₹{invoice.balanceDue?.toLocaleString()}</span></div>
              </div>
            </div>
            <div style={{ height: 8, background: 'var(--bg-elevated)', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ width: `${paidPercent}%`, height: '100%', background: 'linear-gradient(90deg, var(--success), #16a34a)', borderRadius: 4, transition: 'width 0.5s ease' }} />
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, textAlign: 'right' }}>{paidPercent.toFixed(0)}% collected</div>
          </div>
        </div>
      )}

      <div className="grid-2" style={{ gap: 20, marginBottom: 20 }}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Invoice Information</h3></div>
          <div style={{ padding: '0 20px 20px' }}>
            {[
              { label: 'Client', value: invoice.company?.name },
              { label: 'Due Date', value: invoice.dueDate ? format(new Date(invoice.dueDate), 'dd MMMM yyyy') : 'No due date' },
              { label: 'Created', value: format(new Date(invoice.createdAt), 'dd MMM yyyy') },
              { label: 'Quote', value: invoice.quote?.quoteNumber },
            ].filter(({ value }) => value).map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--bg-border)', fontSize: 14 }}>
                <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3 className="card-title">Financial Summary</h3></div>
          <div style={{ padding: '0 20px 20px' }}>
            {[
              { label: 'Subtotal', value: `₹${invoice.subtotal?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` },
              { label: `Discount (${invoice.discountPercent}%)`, value: `-₹${invoice.discountAmount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, color: 'var(--danger)' },
              { label: `GST (${invoice.taxPercent}%)`, value: `₹${invoice.taxAmount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--bg-border)', fontSize: 14 }}>
                <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                <span style={{ color: color || 'var(--text-primary)' }}>{value}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--bg-border)' }}>
              <span style={{ fontSize: 16, fontWeight: 700 }}>Total</span>
              <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>₹{invoice.total?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--bg-border)' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>Amount Paid</span>
              <span style={{ fontWeight: 700, color: 'var(--success)', fontSize: 14 }}>₹{invoice.amountPaid?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 0' }}>
              <span style={{ fontWeight: 700, fontSize: 16 }}>Balance Due</span>
              <span style={{ fontWeight: 800, fontSize: 22, color: invoice.balanceDue > 0 ? 'var(--danger)' : 'var(--success)' }}>₹{invoice.balanceDue?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Line Items */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header"><h3 className="card-title">Line Items</h3></div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Description</th>
                <th>HSN</th>
                <th>Qty</th>
                <th>Unit</th>
                <th>Rate</th>
                <th>Tax %</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items?.map((item: any, i: number) => (
                <tr key={item.id}>
                  <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                  <td style={{ fontWeight: 600 }}>{item.description}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{item.hsn || '-'}</td>
                  <td>{item.qty}</td>
                  <td>{item.unit}</td>
                  <td>₹{item.rate?.toLocaleString()}</td>
                  <td>{item.taxPercent}%</td>
                  <td style={{ fontWeight: 600, color: 'var(--success)' }}>₹{(item.qty * item.rate).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Receipt History */}
      {invoice.receipts?.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header"><h3 className="card-title"><CheckCircle size={16} style={{ color: 'var(--success)' }} /> Payment History</h3></div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Receipt #</th><th>Amount</th><th>Method</th><th>Date</th><th>Reference</th></tr>
              </thead>
              <tbody>
                {invoice.receipts.map((r: any) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 600, color: 'var(--accent)' }}>{r.receiptNumber}</td>
                    <td style={{ fontWeight: 700, color: 'var(--success)' }}>₹{r.amount.toLocaleString()}</td>
                    <td><span className="badge badge-indigo">{r.paymentMethod}</span></td>
                    <td style={{ fontSize: 12 }}>{r.paymentDate ? format(new Date(r.paymentDate), 'dd MMM yyyy') : '-'}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.transactionRef || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Terms */}
      {(invoice.notes || invoice.terms) && (
        <div className="grid-2" style={{ gap: 20 }}>
          {invoice.notes && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Notes</h3></div>
              <div style={{ padding: '0 20px 20px', fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{invoice.notes}</div>
            </div>
          )}
          {invoice.terms && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Terms & Conditions</h3></div>
              <div style={{ padding: '0 20px 20px', fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>{invoice.terms}</div>
            </div>
          )}
        </div>
      )}

      {/* Record Payment Modal */}
      {showPayModal && (
        <div className="modal-overlay" onClick={() => setShowPayModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Payment</h3>
              <button className="btn btn-icon btn-secondary" onClick={() => setShowPayModal(false)}>✕</button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); recordPayment.mutate({ ...payForm, amount: parseFloat(payForm.amount) }); }}>
              <div className="modal-body">
                <div style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 14 }}>
                  Balance Due: <strong style={{ color: 'var(--danger)' }}>₹{invoice.balanceDue?.toLocaleString()}</strong>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Amount Received (₹) *</label>
                    <input className="form-input" type="number" required min="1" max={invoice.balanceDue} value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <select className="form-input form-select" value={payForm.paymentMethod} onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}>
                      {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Transaction Reference</label>
                    <input className="form-input" value={payForm.transactionRef} onChange={(e) => setPayForm({ ...payForm, transactionRef: e.target.value })} placeholder="UTR / Ref No." />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Date</label>
                    <input className="form-input" type="date" value={payForm.paymentDate} onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-input" rows={2} value={payForm.notes} onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPayModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={recordPayment.isPending}>Record Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
