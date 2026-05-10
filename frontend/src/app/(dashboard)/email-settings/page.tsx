'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Save, Send, ExternalLink, MailOpen,
  CheckCircle, AlertTriangle, Info,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

const PROVIDERS = [
  {
    value: 'smtp',
    label: 'SMTP',
    sub: 'Gmail, Outlook, any server',
    badge: 'Universal',
    badgeColor: '#6366f1',
  },
  {
    value: 'resend',
    label: 'Resend',
    sub: 'resend.com',
    badge: 'Best deliverability',
    badgeColor: '#07c07e',
  },
  {
    value: 'sendgrid',
    label: 'SendGrid',
    sub: 'Twilio SendGrid',
    badge: 'Enterprise',
    badgeColor: '#0891b2',
  },
  {
    value: 'mailgun',
    label: 'Mailgun',
    sub: 'mailgun.com',
    badge: 'Developer',
    badgeColor: '#f59e0b',
  },
];

const ANTISPAM_TIPS = [
  {
    icon: 'spf',
    title: 'SPF Record',
    status: 'dns',
    desc: 'Add a TXT record to your domain DNS: v=spf1 include:_spf.google.com ~all (adjust for your provider)',
  },
  {
    icon: 'dkim',
    title: 'DKIM Signing',
    status: 'dns',
    desc: 'Enable DKIM in your email provider dashboard and add the TXT record they give you to your DNS.',
  },
  {
    icon: 'dmarc',
    title: 'DMARC Policy',
    status: 'dns',
    desc: 'Add TXT record: _dmarc.yourdomain.com → v=DMARC1; p=none; rua=mailto:dmarc@yourdomain.com',
  },
  {
    icon: 'domain',
    title: 'Use a Custom Domain',
    status: 'important',
    desc: 'Send from your own domain (e.g. no-reply@yourcompany.com), not a free Gmail/Yahoo address.',
  },
  {
    icon: 'api',
    title: 'Use Resend or SendGrid',
    status: 'tip',
    desc: 'API providers handle DKIM/SPF automatically for verified domains — much better inbox rates than raw SMTP.',
  },
];

export default function EmailSettingsPage() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const [form, setForm] = useState<any>({
    mailerProvider: 'smtp',
    smtpHost: '', smtpPort: '587', smtpUser: '', smtpPass: '', smtpFrom: '', smtpReplyTo: '',
    mailerApiKey: '', mailerApiFrom: '',
  });
  const [testTo, setTestTo] = useState('');

  const { data: settings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => { const { data } = await api.get('/settings'); return data.data; },
  });

  useEffect(() => {
    if (settings) {
      setForm((prev: any) => ({
        ...prev,
        mailerProvider: settings.mailerProvider || 'smtp',
        smtpHost:    settings.smtpHost    || '',
        smtpPort:    settings.smtpPort    || '587',
        smtpUser:    settings.smtpUser    || '',
        smtpPass:    settings.smtpPass    || '',
        smtpFrom:    settings.smtpFrom    || '',
        smtpReplyTo: settings.smtpReplyTo || '',
        mailerApiKey:  settings.mailerApiKey  || '',
        mailerApiFrom: settings.mailerApiFrom || '',
      }));
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: (body: any) => api.post('/settings', body),
    onSuccess: () => {
      toast.success('Mail settings saved');
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: () => toast.error('Failed to save settings'),
  });

  const testMutation = useMutation({
    mutationFn: (to: string) => api.post('/settings/test-email', { to }),
    onSuccess: (res) => {
      if (res.data?.success) toast.success('Test email sent — check your inbox!');
      else toast.error(res.data?.message || 'Send failed — check your config');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Send failed'),
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(form);
  };

  const p = form.mailerProvider;

  if (isLoading) return <div style={{ padding: 40 }}><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <MailOpen size={22} style={{ color: 'var(--accent)' }} /> Mail Setup
          </h1>
          <p className="page-subtitle">Configure your outgoing mail provider. Emails go to leads, clients, invoices, and campaigns.</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => router.push('/email')}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <ExternalLink size={14} /> Email Templates
        </button>
      </div>

      <form onSubmit={handleSave}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* ── Provider picker ── */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Mail Provider</h3>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                API providers (Resend, SendGrid) give the best inbox delivery rates
              </span>
            </div>
            <div style={{ padding: '0 20px 20px', display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
              {PROVIDERS.map(pr => {
                const active = p === pr.value;
                return (
                  <button
                    key={pr.value}
                    type="button"
                    onClick={() => setForm({ ...form, mailerProvider: pr.value })}
                    style={{
                      padding: '14px 16px',
                      borderRadius: 10,
                      border: `2px solid ${active ? 'var(--accent)' : 'var(--bg-border)'}`,
                      background: active ? 'var(--accent-light, #eef2ff)' : 'var(--bg-elevated)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'border-color .15s, background .15s',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: active ? 'var(--accent)' : 'var(--text-primary)' }}>{pr.label}</span>
                      {active && <CheckCircle size={14} style={{ color: 'var(--accent)' }} />}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8 }}>{pr.sub}</div>
                    <span style={{
                      fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 4,
                      background: pr.badgeColor + '22', color: pr.badgeColor,
                    }}>{pr.badge}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── SMTP config ── */}
          {p === 'smtp' && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">SMTP Configuration</h3></div>
              <div style={{ padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">SMTP Host</label>
                    <input className="form-input" value={form.smtpHost} onChange={e => setForm({ ...form, smtpHost: e.target.value })} placeholder="smtp.gmail.com" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Port</label>
                    <input className="form-input" type="number" value={form.smtpPort} onChange={e => setForm({ ...form, smtpPort: e.target.value })} placeholder="587" />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Username</label>
                    <input className="form-input" value={form.smtpUser} onChange={e => setForm({ ...form, smtpUser: e.target.value })} placeholder="you@gmail.com" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password / App Password</label>
                    <input className="form-input" type="password" value={form.smtpPass} onChange={e => setForm({ ...form, smtpPass: e.target.value })} placeholder="••••••••••••••••" />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">From Address</label>
                    <input className="form-input" value={form.smtpFrom} onChange={e => setForm({ ...form, smtpFrom: e.target.value })} placeholder="YourCo <noreply@yourco.com>" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reply-To</label>
                    <input className="form-input" value={form.smtpReplyTo} onChange={e => setForm({ ...form, smtpReplyTo: e.target.value })} placeholder="support@yourco.com" />
                  </div>
                </div>
                <div style={{ padding: '10px 14px', borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.7 }}>
                  <strong style={{ color: 'var(--text-secondary)' }}>Gmail:</strong> Go to Google Account → Security → App Passwords and generate one. Use port <strong>587</strong> (STARTTLS) or <strong>465</strong> (SSL). Do <em>not</em> use your login password.
                </div>
              </div>
            </div>
          )}

          {/* ── API mailer config ── */}
          {p !== 'smtp' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  {p === 'resend' ? 'Resend' : p === 'sendgrid' ? 'SendGrid' : 'Mailgun'} Configuration
                </h3>
              </div>
              <div style={{ padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">
                    API Key
                    {p === 'mailgun' && (
                      <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>
                        {' '}— format: <code>yourdomain.com|your-api-key</code>
                      </span>
                    )}
                  </label>
                  <input
                    className="form-input"
                    type="password"
                    value={form.mailerApiKey}
                    onChange={e => setForm({ ...form, mailerApiKey: e.target.value })}
                    placeholder={
                      p === 'resend'    ? 're_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' :
                      p === 'sendgrid'  ? 'SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' :
                                          'yourdomain.com|key-xxxxxxxxxxxxxxxx'
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">From Address</label>
                  <input
                    className="form-input"
                    value={form.mailerApiFrom}
                    onChange={e => setForm({ ...form, mailerApiFrom: e.target.value })}
                    placeholder="YourCo <noreply@yourco.com>"
                  />
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    The domain must be verified in your {p === 'resend' ? 'Resend' : p === 'sendgrid' ? 'SendGrid' : 'Mailgun'} dashboard before you can send.
                  </div>
                </div>

                {p === 'resend' && (
                  <div style={{ padding: '10px 14px', borderRadius: 8, background: '#07c07e18', border: '1px solid #07c07e44', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.7 }}>
                    <strong style={{ color: '#07c07e' }}>Resend setup:</strong> Go to resend.com → Domains → Add Domain → verify DNS. Then create an API key under API Keys. Resend handles DKIM/SPF automatically for verified domains.
                  </div>
                )}
                {p === 'sendgrid' && (
                  <div style={{ padding: '10px 14px', borderRadius: 8, background: '#0891b218', border: '1px solid #0891b244', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.7 }}>
                    <strong style={{ color: '#0891b2' }}>SendGrid setup:</strong> Settings → Sender Authentication → Authenticate your domain. Then API Keys → Create API Key with "Mail Send" permission.
                  </div>
                )}
                {p === 'mailgun' && (
                  <div style={{ padding: '10px 14px', borderRadius: 8, background: '#f59e0b18', border: '1px solid #f59e0b44', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.7 }}>
                    <strong style={{ color: '#f59e0b' }}>Mailgun setup:</strong> Sending → Domains → Add domain and verify DNS records. API key is under Account → API Keys. Enter as <code>yourdomain.com|key-xxx</code>.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Test email ── */}
          <div className="card">
            <div className="card-header"><h3 className="card-title">Test Connection</h3></div>
            <div style={{ padding: '0 20px 20px' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                  <label className="form-label">Send a test email to</label>
                  <input
                    className="form-input"
                    type="email"
                    value={testTo}
                    onChange={e => setTestTo(e.target.value)}
                    placeholder="your@email.com"
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ whiteSpace: 'nowrap' }}
                  disabled={!testTo || testMutation.isPending}
                  onClick={() => testTo && testMutation.mutate(testTo)}
                >
                  <Send size={14} />
                  {testMutation.isPending ? 'Sending...' : 'Send Test'}
                </button>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                Save your settings first, then send a test to verify the config is working.
              </div>
            </div>
          </div>

          {/* ── Anti-spam / Deliverability guide ── */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Deliverability & Anti-Spam Checklist</h3>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>DNS changes needed on your domain registrar</span>
            </div>
            <div style={{ padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {ANTISPAM_TIPS.map((tip, i) => {
                const colors: Record<string, string> = {
                  dns:       '#6366f1',
                  important: '#ef4444',
                  tip:       '#07c07e',
                };
                const icons: Record<string, React.ReactNode> = {
                  dns:       <Info size={14} />,
                  important: <AlertTriangle size={14} />,
                  tip:       <CheckCircle size={14} />,
                };
                const color = colors[tip.status];
                return (
                  <div key={i} style={{
                    display: 'flex', gap: 12, padding: '12px 14px', borderRadius: 8,
                    background: color + '0f', border: `1px solid ${color}33`,
                  }}>
                    <div style={{ color, marginTop: 2, flexShrink: 0 }}>{icons[tip.status]}</div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{tip.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>{tip.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={saveMutation.isPending}>
              <Save size={16} /> {saveMutation.isPending ? 'Saving...' : 'Save Mail Settings'}
            </button>
          </div>

        </div>
      </form>
    </div>
  );
}
