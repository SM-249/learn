'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Save, Upload, X } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';

function ImageUpload({ label, value, onChange, hint, maxH = 60 }: {
  label: string; value: string; onChange: (v: string) => void; hint?: string; maxH?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const readFile = (file: File) => {
    if (!file.type.startsWith('image/')) return toast.error('Please drop an image file');
    if (file.size > 2 * 1024 * 1024) return toast.error('Image must be under 2 MB');
    const reader = new FileReader();
    reader.onload = (ev) => onChange(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) readFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragging(true); };
  const handleDragLeave = () => setDragging(false);

  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <div
        onClick={() => inputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        style={{
          border: `2px dashed ${dragging ? 'var(--accent)' : value ? 'var(--bg-border)' : 'var(--bg-border)'}`,
          borderRadius: 10,
          padding: value ? '12px 16px' : '28px 16px',
          marginBottom: 8,
          textAlign: 'center',
          cursor: 'pointer',
          background: dragging ? 'var(--accent-light, #eef2ff)' : value ? 'var(--bg-elevated)' : 'var(--bg-base)',
          transition: 'border-color 0.15s, background 0.15s',
          position: 'relative',
        }}
      >
        {value ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <img src={value} style={{ maxHeight: maxH, maxWidth: 200, objectFit: 'contain' }} alt={label} />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Drop new image<br/>or click to change</div>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onChange(''); }}
                style={{ background: 'none', border: '1px solid var(--danger)', color: 'var(--danger)', borderRadius: 6, padding: '3px 10px', cursor: 'pointer', fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <X size={11} /> Remove
              </button>
            </div>
          </div>
        ) : (
          <>
            <Upload size={24} style={{ display: 'block', margin: '0 auto 10px', color: dragging ? 'var(--accent)' : 'var(--text-muted)' }} />
            <div style={{ fontSize: 13, fontWeight: 600, color: dragging ? 'var(--accent)' : 'var(--text-secondary)', marginBottom: 4 }}>
              {dragging ? 'Drop to upload' : `Drag & drop ${label.toLowerCase()}`}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>or click to browse</div>
          </>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" style={{ display: 'none' }} onChange={handleFile} />
      {hint && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{hint}</div>}
    </div>
  );
}

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<any>({
    name: '', email: '', phone: '', address: '', city: '', state: '', pincode: '', website: '', gstin: '', pan: '',
    invoicePrefix: 'INV', quotePrefix: 'QUO', receiptPrefix: 'RCP',
    currency: 'INR', defaultTaxPercent: 18,
    footerNote: '', bankName: '', bankAccount: '', bankIfsc: '', upiId: '',
    logo: '', signature: '',
  });

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => { const { data } = await api.get('/settings'); return data.data; },
  });

  useEffect(() => {
    if (settings) setForm((prev: any) => ({ ...prev, ...settings }));
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: (body: any) => api.post('/settings', body),
    onSuccess: () => { toast.success('Settings saved'); queryClient.invalidateQueries({ queryKey: ['settings'] }); },
    onError: () => toast.error('Failed to save settings'),
  });

  const handleSave = (e: React.FormEvent) => { e.preventDefault(); saveMutation.mutate(form); };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configure your CRM, brand assets, and billing preferences.</p>
        </div>
      </div>

      <form onSubmit={handleSave}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* ── Brand Assets ── */}
          <div className="card">
            <div className="card-header"><h3 className="card-title">Brand Assets</h3><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Used on quotes, invoices &amp; PDFs</span></div>
            <div style={{ padding: '0 20px 20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              <ImageUpload
                label="Company Logo"
                value={form.logo || ''}
                onChange={(v) => setForm({ ...form, logo: v })}
                hint="PNG, JPG or SVG - max 2 MB. Shown in quote/invoice header."
                maxH={60}
              />
              <ImageUpload
                label="Authorised Signature"
                value={form.signature || ''}
                onChange={(v) => setForm({ ...form, signature: v })}
                hint="PNG with transparent background preferred. Shown in quote/invoice footer."
                maxH={60}
              />
            </div>
          </div>

          <div className="grid-2" style={{ gap: 20 }}>
            {/* Company Info */}
            <div className="card">
              <div className="card-header"><h3 className="card-title">Company Information</h3></div>
              <div style={{ padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Company Name *</label>
                  <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Haftusaar Inc." required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="info@company.com" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input className="form-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="123 Business Park" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input className="form-input" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Mumbai" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input className="form-input" value={form.state || ''} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="Maharashtra" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pincode</label>
                    <input className="form-input" value={form.pincode || ''} onChange={(e) => setForm({ ...form, pincode: e.target.value })} placeholder="400001" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">GSTIN</label>
                    <input className="form-input" value={form.gstin || ''} onChange={(e) => setForm({ ...form, gstin: e.target.value })} placeholder="27AAPFU0939F1ZV" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">PAN</label>
                    <input className="form-input" value={form.pan || ''} onChange={(e) => setForm({ ...form, pan: e.target.value })} placeholder="AAPFU0939F" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Website</label>
                  <input className="form-input" value={form.website || ''} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://company.com" />
                </div>
              </div>
            </div>

            {/* Billing Settings */}
            <div className="card">
              <div className="card-header"><h3 className="card-title">Billing &amp; Invoice</h3></div>
              <div style={{ padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Invoice Prefix</label>
                    <input className="form-input" value={form.invoicePrefix || 'INV'} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Quote Prefix</label>
                    <input className="form-input" value={form.quotePrefix || 'QUO'} onChange={(e) => setForm({ ...form, quotePrefix: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Receipt Prefix</label>
                    <input className="form-input" value={form.receiptPrefix || 'RCP'} onChange={(e) => setForm({ ...form, receiptPrefix: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Currency</label>
                    <select className="form-input form-select" value={form.currency || 'INR'} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                      <option value="INR">INR (₹)</option>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Default Tax %</label>
                    <input className="form-input" type="number" value={form.defaultTaxPercent || 18} onChange={(e) => setForm({ ...form, defaultTaxPercent: parseFloat(e.target.value) })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Bank Name</label>
                  <input className="form-input" value={form.bankName || ''} onChange={(e) => setForm({ ...form, bankName: e.target.value })} placeholder="HDFC Bank" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Account Number</label>
                    <input className="form-input" value={form.bankAccount || ''} onChange={(e) => setForm({ ...form, bankAccount: e.target.value })} placeholder="1234567890" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">IFSC Code</label>
                    <input className="form-input" value={form.bankIfsc || ''} onChange={(e) => setForm({ ...form, bankIfsc: e.target.value })} placeholder="HDFC0001234" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">UPI ID</label>
                  <input className="form-input" value={form.upiId || ''} onChange={(e) => setForm({ ...form, upiId: e.target.value })} placeholder="company@upi" />
                </div>
                <div className="form-group">
                  <label className="form-label">Footer Note</label>
                  <textarea className="form-input" rows={2} value={form.footerNote || ''} onChange={(e) => setForm({ ...form, footerNote: e.target.value })} placeholder="Thank you for your business!" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
          <button type="submit" className="btn btn-primary" disabled={saveMutation.isPending}>
            <Save size={16} /> {saveMutation.isPending ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

    </div>
  );
}
