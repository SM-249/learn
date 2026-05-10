'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api, { downloadPdf } from '@/lib/api';
import { Search, Plus, Eye, Download, Send, Edit2, Trash2, X, Mail } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';
import ConfirmDialog from '@/components/ConfirmDialog';

// ── Send-email dialog ────────────────────────────────────────────
function SendEmailDialog({ quote, onClose }: { quote: any; onClose: () => void }) {
  const [email, setEmail] = useState(quote.company?.email || '');
  const [sending, setSending] = useState(false);
  const queryClient = useQueryClient();

  const handleSend = async () => {
    if (!email.trim()) { toast.error('Enter an email address'); return; }
    setSending(true);
    try {
      await api.post(`/quotes/${quote.id}/send`, { email: email.trim() });
      toast.success('Quotation sent successfully!');
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      onClose();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to send quote');
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ position:'fixed', inset:0, zIndex:9999, background:'rgba(15,23,42,0.7)', display:'flex', alignItems:'center', justifyContent:'center', backdropFilter:'blur(4px)' }}
      onMouseDown={e=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div style={{ background:'var(--bg-surface,#fff)', borderRadius:14, boxShadow:'0 24px 64px rgba(0,0,0,0.3)', width:420, overflow:'hidden', fontFamily:'Inter,system-ui,sans-serif' }}>
        {/* Header */}
        <div style={{ padding:'18px 20px 14px', borderBottom:'1px solid var(--bg-border,#e2e8f0)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <div style={{ width:32, height:32, background:'#eff0ff', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Send size={15} color="#6366f1" />
            </div>
            <div>
              <div style={{ fontSize:14, fontWeight:700, color:'var(--text-primary,#0f172a)' }}>Send Quotation</div>
              <div style={{ fontSize:11, color:'var(--text-secondary,#64748b)' }}>{quote.quoteNumber}</div>
            </div>
          </div>
          <button onClick={onClose} style={{ width:28, height:28, border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:6, cursor:'pointer', background:'transparent', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <X size={13} />
          </button>
        </div>
        {/* Body */}
        <div style={{ padding:'18px 20px' }}>
          <div style={{ marginBottom:14 }}>
            <label style={{ display:'block', fontSize:11, fontWeight:600, color:'var(--text-secondary,#64748b)', marginBottom:5, textTransform:'uppercase', letterSpacing:'0.06em' }}>Recipient Email</label>
            <div style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 12px', border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:8, background:'var(--bg-surface,#fff)' }}>
              <Mail size={14} color="#94a3b8" />
              <input
                type="email" value={email} onChange={e=>setEmail(e.target.value)}
                placeholder="client@company.com"
                onKeyDown={e=>e.key==='Enter'&&handleSend()}
                style={{ flex:1, border:'none', outline:'none', fontSize:13, background:'transparent', color:'var(--text-primary,#0f172a)' }}
              />
            </div>
            {!quote.company?.email && (
              <div style={{ fontSize:11, color:'#f59e0b', marginTop:6, display:'flex', alignItems:'center', gap:4 }}>
                ⚠ No email on company profile — enter one above
              </div>
            )}
          </div>
          <div style={{ padding:'10px 12px', background:'#f8fafc', borderRadius:8, fontSize:11, color:'#64748b', lineHeight:1.5 }}>
            The PDF will be generated and attached automatically. Status will change to <strong>Sent</strong>.
          </div>
        </div>
        {/* Footer */}
        <div style={{ padding:'12px 20px', borderTop:'1px solid var(--bg-border,#e2e8f0)', display:'flex', justifyContent:'flex-end', gap:8 }}>
          <button onClick={onClose} style={{ padding:'7px 14px', border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:7, background:'transparent', cursor:'pointer', fontSize:12, fontWeight:500, color:'#64748b' }}>
            Cancel
          </button>
          <button onClick={handleSend} disabled={sending}
            style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 16px', background:sending?'#94a3b8':'#6366f1', color:'#fff', border:'none', borderRadius:7, cursor:sending?'wait':'pointer', fontSize:12, fontWeight:600 }}>
            {sending ? 'Sending…' : <><Send size={13}/> Send Quote</>}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function QuotesPage() {
  const [search, setSearch]     = useState('');
  const [status, setStatus]     = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [sendQuote, setSendQuote] = useState<any>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['quotes', search, status],
    queryFn: async () => {
      const { data } = await api.get('/quotes', { params: { search, status } });
      return data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/quotes/${id}`),
    onSuccess: () => {
      toast.success('Quote deleted');
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      setDeleteId(null);
    },
    onError: () => toast.error('Failed to delete quote'),
  });

  const handleDownloadPdf = async (id: string, quoteNumber: string) => {
    setDownloadingId(id);
    try {
      await downloadPdf(`/quotes/${id}/pdf`, `${quoteNumber}.pdf`);
      toast.success('PDF downloaded!');
    } catch {
      toast.error('PDF download failed. Try exporting from the editor instead.');
    } finally {
      setDownloadingId(null);
    }
  };

  const getStatusBadge = (s: string) => {
    const map: Record<string, [string, string]> = {
      DRAFT:    ['Draft',    'badge-yellow'],
      SENT:     ['Sent',     'badge-blue'],
      ACCEPTED: ['Accepted', 'badge-green'],
      EXPIRED:  ['Expired',  'badge-red'],
    };
    const [label, cls] = map[s] || [s, ''];
    return <span className={`badge ${cls}`}>{label}</span>;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Quotations</h1>
          <p className="page-subtitle">Send sales proposals and estimates to clients.</p>
        </div>
        <Link href="/quotes/new">
          <button className="btn btn-primary"><Plus size={16} /> New Quote</button>
        </Link>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters-bar">
            <div className="search-bar">
              <Search size={16} className="text-muted" />
              <input type="text" placeholder="Search quotes..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select className="form-input form-select" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="SENT">Sent</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="EXPIRED">Expired</option>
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
                  <th>Quote</th>
                  <th>Client</th>
                  <th>Value</th>
                  <th>Status</th>
                  <th>Valid Until</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.map((quote: any) => {
                  const isExpired = quote.validUntil && new Date(quote.validUntil) < new Date() && quote.status !== 'ACCEPTED';
                  const canSend   = ['DRAFT', 'SENT'].includes(quote.status);
                  const isDownloading = downloadingId === quote.id;

                  return (
                    <tr key={quote.id}>
                      <td>
                        <Link href={`/quotes/${quote.quoteNumber}`} style={{ fontWeight: 600, color: 'var(--accent)', textDecoration: 'none' }}>
                          {quote.quoteNumber}
                        </Link>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{quote.title}</div>
                      </td>
                      <td>
                        {quote.company
                          ? <Link href={`/companies/${quote.company.slug || quote.companyId}`} style={{ fontWeight: 600, color: 'var(--text-primary)', textDecoration: 'none' }}>{quote.company.name}</Link>
                          : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td style={{ fontWeight: 600 }}>₹{(quote.total || 0).toLocaleString('en-IN')}</td>
                      <td>{getStatusBadge(quote.status)}</td>
                      <td>
                        {quote.validUntil
                          ? <span style={{ color: isExpired ? 'var(--danger)' : 'inherit', fontWeight: isExpired ? 600 : 400 }}>
                              {new Date(quote.validUntil).toLocaleDateString('en-IN')}
                              {isExpired && <span style={{ fontSize: 10, marginLeft: 4 }}>Expired</span>}
                            </span>
                          : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 5 }}>
                          {/* View */}
                          <Link href={`/quotes/${quote.quoteNumber}`}>
                            <button className="btn btn-icon btn-secondary" title="View quote"><Eye size={14} /></button>
                          </Link>
                          {/* Edit */}
                          <Link href={`/quotes/${quote.quoteNumber}/edit`}>
                            <button className="btn btn-icon btn-secondary" title="Edit in editor"><Edit2 size={14} /></button>
                          </Link>
                          {/* Download PDF */}
                          <button
                            className="btn btn-icon btn-secondary"
                            title="Download PDF"
                            disabled={isDownloading}
                            onClick={() => handleDownloadPdf(quote.id, quote.quoteNumber)}
                            style={{ opacity: isDownloading ? 0.6 : 1 }}
                          >
                            {isDownloading
                              ? <div style={{ width:12, height:12, border:'2px solid #cbd5e1', borderTop:'2px solid #6366f1', borderRadius:'50%', animation:'spin 0.8s linear infinite' }} />
                              : <Download size={14} />}
                          </button>
                          {/* Send Email */}
                          <button
                            className="btn btn-icon btn-primary"
                            title={canSend ? 'Send to client' : `Cannot send — status is ${quote.status}`}
                            disabled={!canSend}
                            onClick={() => canSend && setSendQuote(quote)}
                            style={{ opacity: canSend ? 1 : 0.4, cursor: canSend ? 'pointer' : 'not-allowed' }}
                          >
                            <Send size={14} />
                          </button>
                          {/* Delete */}
                          <button
                            className="btn btn-icon btn-danger"
                            title="Delete quote"
                            onClick={() => setDeleteId(quote.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!data?.length && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                      No quotes found. <Link href="/quotes/new" style={{ color: 'var(--accent)' }}>Create your first quote →</Link>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Send Email Dialog */}
      {sendQuote && <SendEmailDialog quote={sendQuote} onClose={() => setSendQuote(null)} />}

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteId}
        title="Delete Quote"
        message="This quote will be permanently deleted. This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => { if (deleteId) deleteMutation.mutate(deleteId); }}
        onCancel={() => setDeleteId(null)}
      />

      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
