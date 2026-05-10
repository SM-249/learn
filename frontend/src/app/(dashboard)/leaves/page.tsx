'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import {
  TreePalm, Clock3, Plus, X, Users, FileText,
  Check, Ban, CalendarDays, Info, Trash2,
  CheckCircle2, XCircle, Clock, ClipboardList,
  ChevronDown, AlertCircle,
} from 'lucide-react';

/* ─── Types ─────────────────────────────────────── */
type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
type LeaveType = 'CASUAL' | 'SICK' | 'EARNED' | 'UNPAID' | 'HALF_DAY' | 'OTHER';

interface LeaveRequest {
  id: string; type: LeaveType; fromDate: string; toDate: string;
  days: number; reason: string; status: RequestStatus;
  reviewNote?: string; reviewedAt?: string; createdAt: string;
  user: { id: string; name: string; role: string };
  reviewer?: { id: string; name: string };
}
interface PermissionRequest {
  id: string; date: string; fromTime: string; toTime: string;
  reason: string; status: RequestStatus;
  reviewNote?: string; reviewedAt?: string; createdAt: string;
  user: { id: string; name: string; role: string };
  reviewer?: { id: string; name: string };
}

/* ─── Constants ──────────────────────────────────── */
const LEAVE_LABELS: Record<LeaveType, string> = {
  CASUAL: 'Casual', SICK: 'Sick', EARNED: 'Earned',
  UNPAID: 'Unpaid', HALF_DAY: 'Half Day', OTHER: 'Other',
};
const LEAVE_COLORS: Record<LeaveType, { bg: string; color: string }> = {
  CASUAL:   { bg: '#ede9fe', color: '#7c3aed' },
  SICK:     { bg: '#fee2e2', color: '#dc2626' },
  EARNED:   { bg: '#dbeafe', color: '#2563eb' },
  UNPAID:   { bg: '#f3f4f6', color: '#6b7280' },
  HALF_DAY: { bg: '#fef3c7', color: '#d97706' },
  OTHER:    { bg: '#e0f2fe', color: '#0891b2' },
};
const STATUS_CFG: Record<RequestStatus, { bg: string; color: string; border: string; label: string }> = {
  PENDING:  { bg: '#fffbeb', color: '#b45309', border: '#fde68a', label: 'Pending' },
  APPROVED: { bg: '#f0fdf4', color: '#15803d', border: '#86efac', label: 'Approved' },
  REJECTED: { bg: '#fef2f2', color: '#b91c1c', border: '#fca5a5', label: 'Rejected' },
};

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtRelative(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return fmtDate(d);
}

/* ─── Status Badge ───────────────────────────────── */
function StatusBadge({ status }: { status: RequestStatus }) {
  const c = STATUS_CFG[status];
  const Icon = status === 'PENDING' ? Clock : status === 'APPROVED' ? CheckCircle2 : XCircle;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      fontSize: 11, fontWeight: 600, padding: '4px 10px',
      borderRadius: 6, background: c.bg, color: c.color,
      border: `1px solid ${c.border}`, whiteSpace: 'nowrap',
    }}>
      <Icon size={11} strokeWidth={2.5} />
      {c.label}
    </span>
  );
}

/* ─── Leave type chip ────────────────────────────── */
function TypeChip({ type }: { type: LeaveType }) {
  const c = LEAVE_COLORS[type];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      fontSize: 11, fontWeight: 700, padding: '3px 9px',
      borderRadius: 6, background: c.bg, color: c.color,
      letterSpacing: '0.02em', whiteSpace: 'nowrap',
    }}>
      {LEAVE_LABELS[type]}
    </span>
  );
}

/* ─── Input / Label styles ───────────────────────── */
const inp: React.CSSProperties = {
  width: '100%', padding: '10px 13px', borderRadius: 9,
  border: '1px solid var(--bg-border-strong)',
  background: 'var(--bg-elevated)',
  color: 'var(--text-primary)', fontSize: 13, boxSizing: 'border-box',
  outline: 'none',
};
const lbl: React.CSSProperties = {
  display: 'block', fontSize: 11, fontWeight: 700,
  color: 'var(--text-muted)', marginBottom: 6,
  letterSpacing: '0.06em', textTransform: 'uppercase',
};

/* ─── Backdrop / Modal shell ─────────────────────── */
function Sheet({ onClose, children, width = 480 }: { onClose: () => void; children: React.ReactNode; width?: number }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(0,0,0,0.45)',
      backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
    }} onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        style={{
          width: '100%', maxWidth: width,
          background: 'var(--bg-surface)',
          borderRadius: 18,
          border: '1px solid var(--bg-border-strong)',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden',
        }}
        onClick={e => e.stopPropagation()}
      >
        {children}
      </motion.div>
    </div>
  );
}

/* ─── Section divider inside modal ──────────────── */
function Divider() {
  return <div style={{ height: 1, background: 'var(--bg-border)', margin: '0 24px' }} />;
}

/* ─── Shared modal header ────────────────────────── */
function ModalHeader({ icon, title, subtitle, onClose, iconBg = 'rgba(124,58,237,0.25)' }: {
  icon: React.ReactNode; title: string; subtitle: string; onClose: () => void; iconBg?: string;
}) {
  return (
    <div style={{ padding: '22px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
        <div style={{ width: 42, height: 42, borderRadius: 12, background: iconBg, border: '1px solid var(--bg-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          {icon}
        </div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>{title}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1 }}>{subtitle}</div>
        </div>
      </div>
      <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', transition: 'background 0.15s' }}>
        <X size={14} />
      </button>
    </div>
  );
}

/* ─── Shared modal footer ────────────────────────── */
function ModalFooter({ onClose, onSubmit, loading, disabled, submitLabel, submitBg = '#7c3aed' }: {
  onClose: () => void; onSubmit: () => void; loading: boolean; disabled: boolean; submitLabel: string; submitBg?: string;
}) {
  return (
    <>
      <Divider />
      <div style={{ padding: '16px 24px', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button onClick={onClose} style={{ padding: '9px 18px', borderRadius: 9, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
          Cancel
        </button>
        <button onClick={onSubmit} disabled={loading || disabled} style={{ padding: '9px 22px', borderRadius: 9, border: 'none', background: submitBg, color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', opacity: (loading || disabled) ? 0.45 : 1, transition: 'opacity 0.15s', letterSpacing: '0.01em' }}>
          {loading ? 'Submitting…' : submitLabel}
        </button>
      </div>
    </>
  );
}

/* ─── Leave Form ─────────────────────────────────── */
function LeaveFormModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [type, setType] = useState<LeaveType>('CASUAL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');

  const days = fromDate && toDate
    ? Math.max(1, Math.ceil((new Date(toDate).getTime() - new Date(fromDate).getTime()) / 86400000) + 1)
    : 0;

  const mut = useMutation({
    mutationFn: () => api.post('/leaves', { type, fromDate, toDate, days, reason }),
    onSuccess: () => { toast.success('Leave request submitted'); qc.invalidateQueries({ queryKey: ['my-leaves'] }); onClose(); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to submit'),
  });

  return (
    <Sheet onClose={onClose}>
      <ModalHeader icon={<TreePalm size={18} color="#a78bfa" />} title="Request Leave" subtitle="Submit a new leave request for approval" onClose={onClose} />
      <Divider />

      <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Leave type grid */}
        <div>
          <label style={lbl}>Leave Type</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {(Object.keys(LEAVE_LABELS) as LeaveType[]).map(v => {
              const c = LEAVE_COLORS[v];
              const selected = type === v;
              return (
                <button key={v} onClick={() => setType(v)} style={{
                  padding: '9px 8px', borderRadius: 9, cursor: 'pointer',
                  fontSize: 12, fontWeight: 600, textAlign: 'center',
                  border: `1.5px solid ${selected ? c.color : 'var(--bg-border-strong)'}`,
                  background: selected ? `${c.color}20` : 'var(--bg-elevated)',
                  color: selected ? c.color : 'var(--text-secondary)',
                  transition: 'all 0.15s',
                }}>
                  {LEAVE_LABELS[v]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Date row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={lbl}>From Date</label>
            <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} style={inp} />
          </div>
          <div>
            <label style={lbl}>To Date</label>
            <input type="date" value={toDate} min={fromDate} onChange={e => setToDate(e.target.value)} style={inp} />
          </div>
        </div>

        {/* Days pill */}
        <AnimatePresence>
          {days > 0 && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 9, background: 'var(--accent-light)', border: '1px solid var(--accent-glow)' }}>
              <CalendarDays size={14} color="var(--accent)" />
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent)' }}>
                {days} working day{days !== 1 ? 's' : ''} requested
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Reason */}
        <div>
          <label style={lbl}>Reason</label>
          <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3}
            placeholder="Briefly describe the reason for your leave..."
            style={{ ...inp, resize: 'vertical', lineHeight: 1.6 }} />
        </div>

        {/* Terms */}
        <div style={{ display: 'flex', gap: 10, padding: '11px 14px', borderRadius: 9, background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)' }}>
          <Info size={14} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: 1 }} />
          <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.7 }}>
            Your request will be reviewed by a manager. You will receive a notification once a decision is made. Approved leave is subject to team availability and company policy.
          </p>
        </div>
      </div>

      <ModalFooter onClose={onClose} onSubmit={() => mut.mutate()} loading={mut.isPending} disabled={!fromDate || !toDate || !reason.trim()} submitLabel="Submit Request" />
    </Sheet>
  );
}

/* ─── Permission Form ────────────────────────────── */
function PermFormModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [date, setDate] = useState('');
  const [fromTime, setFromTime] = useState('');
  const [toTime, setToTime] = useState('');
  const [reason, setReason] = useState('');

  const mut = useMutation({
    mutationFn: () => api.post('/leaves/permissions', { date, fromTime, toTime, reason }),
    onSuccess: () => { toast.success('Permission request submitted'); qc.invalidateQueries({ queryKey: ['my-permissions'] }); onClose(); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to submit'),
  });

  return (
    <Sheet onClose={onClose}>
      <ModalHeader icon={<Clock3 size={18} color="#60a5fa" />} title="Request Permission" subtitle="Early leave or adjusted working hours" onClose={onClose} iconBg="rgba(37,99,235,0.25)" />
      <Divider />

      <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <label style={lbl}>Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} style={inp} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={lbl}>From Time</label>
            <input type="time" value={fromTime} onChange={e => setFromTime(e.target.value)} style={inp} />
          </div>
          <div>
            <label style={lbl}>To Time</label>
            <input type="time" value={toTime} onChange={e => setToTime(e.target.value)} style={inp} />
          </div>
        </div>
        <div>
          <label style={lbl}>Reason</label>
          <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3}
            placeholder="Brief reason for permission..."
            style={{ ...inp, resize: 'vertical', lineHeight: 1.6 }} />
        </div>
        <div style={{ display: 'flex', gap: 10, padding: '11px 14px', borderRadius: 9, background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)' }}>
          <Info size={14} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: 1 }} />
          <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.7 }}>
            Permission requests allow short-duration absence. You will be notified once your request is reviewed.
          </p>
        </div>
      </div>

      <ModalFooter onClose={onClose} onSubmit={() => mut.mutate()} loading={mut.isPending} disabled={!date || !fromTime || !toTime || !reason.trim()} submitLabel="Submit Request" submitBg="#2563eb" />
    </Sheet>
  );
}

/* ─── Review Modal ───────────────────────────────── */
function ReviewModal({ item, type, onClose }: {
  item: LeaveRequest | PermissionRequest; type: 'leave' | 'permission'; onClose: () => void;
}) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [note, setNote] = useState('');
  const endpoint = type === 'leave' ? `/leaves/${item.id}/review` : `/leaves/permissions/${item.id}/review`;

  const mut = useMutation({
    mutationFn: () => api.patch(endpoint, { status, reviewNote: note }),
    onSuccess: () => {
      toast.success(`Request ${status === 'APPROVED' ? 'approved' : 'rejected'}`);
      qc.invalidateQueries({ queryKey: ['all-leaves'] });
      qc.invalidateQueries({ queryKey: ['all-permissions'] });
      onClose();
    },
    onError: () => toast.error('Failed to submit review'),
  });

  const l = item as LeaveRequest;
  const p = item as PermissionRequest;

  return (
    <Sheet onClose={onClose} width={440}>
      <ModalHeader icon={<FileText size={17} color="#a78bfa" />} title="Review Request" subtitle="Approve or reject this leave request" onClose={onClose} />
      <Divider />

      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Employee summary card */}
        <div style={{ padding: '14px 16px', background: 'var(--bg-elevated)', borderRadius: 11, border: '1px solid var(--bg-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{item.user.name}</span>
            {type === 'leave' && <TypeChip type={l.type} />}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            {type === 'leave'
              ? <><CalendarDays size={12} style={{ display: 'inline', marginRight: 4 }} />{fmtDate(l.fromDate)} → {fmtDate(l.toDate)} &nbsp;·&nbsp; <strong style={{ color: 'var(--text-primary)' }}>{l.days} day{l.days !== 1 ? 's' : ''}</strong></>
              : <><Clock size={12} style={{ display: 'inline', marginRight: 4 }} />{fmtDate(p.date)} &nbsp;·&nbsp; {p.fromTime} – {p.toTime}</>
            }
          </div>
          {item.reason && (
            <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic', borderTop: '1px solid var(--bg-border)', paddingTop: 8 }}>
              "{item.reason}"
            </div>
          )}
        </div>

        {/* Decision toggle */}
        <div>
          <label style={lbl}>Decision</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {(['APPROVED', 'REJECTED'] as const).map(s => (
              <button key={s} onClick={() => setStatus(s)} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                padding: '11px 0', borderRadius: 9, cursor: 'pointer',
                fontSize: 13, fontWeight: 700,
                border: `1.5px solid ${status === s ? (s === 'APPROVED' ? 'var(--success)' : 'var(--danger)') : 'var(--bg-border-strong)'}`,
                background: status === s ? (s === 'APPROVED' ? 'var(--success-bg)' : 'var(--danger-bg)') : 'var(--bg-elevated)',
                color: status === s ? (s === 'APPROVED' ? 'var(--success)' : 'var(--danger)') : 'var(--text-muted)',
                transition: 'all 0.15s',
              }}>
                {s === 'APPROVED' ? <Check size={14} /> : <Ban size={14} />}
                {s === 'APPROVED' ? 'Approve' : 'Reject'}
              </button>
            ))}
          </div>
        </div>

        {/* Note */}
        <div>
          <label style={lbl}>Review Note <span style={{ textTransform: 'none', fontWeight: 400, fontSize: 10, opacity: 0.7 }}>(optional)</span></label>
          <textarea value={note} onChange={e => setNote(e.target.value)} rows={2}
            placeholder={status === 'APPROVED' ? 'Any terms or conditions...' : 'Reason for rejection...'}
            style={{ ...inp, resize: 'none', lineHeight: 1.6 }} />
        </div>

        {/* Outcome hint */}
        <div style={{ display: 'flex', gap: 8, padding: '10px 13px', borderRadius: 9, background: status === 'APPROVED' ? 'var(--success-bg)' : 'var(--danger-bg)', border: `1px solid ${status === 'APPROVED' ? 'var(--success)' : 'var(--danger)'}`, opacity: 0.85 }}>
          <AlertCircle size={13} style={{ color: status === 'APPROVED' ? 'var(--success)' : 'var(--danger)', flexShrink: 0, marginTop: 1 }} />
          <span style={{ fontSize: 11, color: status === 'APPROVED' ? 'var(--success)' : 'var(--danger)', lineHeight: 1.6 }}>
            {status === 'APPROVED'
              ? 'The employee will receive an in-app notification confirming their approved leave.'
              : 'The employee will be notified of the rejection. Adding a note helps them understand why.'}
          </span>
        </div>
      </div>

      <ModalFooter
        onClose={onClose}
        onSubmit={() => mut.mutate()}
        loading={mut.isPending}
        disabled={false}
        submitLabel={status === 'APPROVED' ? 'Approve' : 'Reject'}
        submitBg={status === 'APPROVED' ? '#16a34a' : '#dc2626'}
      />
    </Sheet>
  );
}

/* ─── Table ──────────────────────────────────────── */
const TH = ({ children, right }: { children: React.ReactNode; right?: boolean }) => (
  <th style={{ padding: '10px 16px', textAlign: right ? 'right' : 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', whiteSpace: 'nowrap', borderBottom: '1px solid var(--bg-border)' }}>
    {children}
  </th>
);
const TD = ({ children, muted }: { children: React.ReactNode; muted?: boolean }) => (
  <td style={{ padding: '12px 16px', fontSize: 13, color: muted ? 'var(--text-muted)' : 'var(--text-primary)', verticalAlign: 'middle' }}>
    {children}
  </td>
);

function LeaveTable({ rows, canReview, onReview, onCancel }: {
  rows: LeaveRequest[]; canReview: boolean;
  onReview: (r: LeaveRequest) => void; onCancel: (id: string) => void;
}) {
  if (!rows.length) return <EmptyState label="leave requests" />;
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {canReview && <TH>Employee</TH>}
            <TH>Type</TH>
            <TH>From</TH>
            <TH>To</TH>
            <TH>Days</TH>
            <TH>Reason</TH>
            <TH>Status</TH>
            <TH>Reviewed By</TH>
            <TH>Submitted</TH>
            <TH>Actions</TH>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <motion.tr key={r.id}
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              style={{ borderBottom: '1px solid var(--bg-border)' }}>
              {canReview && (
                <TD>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--accent)', flexShrink: 0 }}>
                      {r.user.name.charAt(0).toUpperCase()}
                    </div>
                    <span style={{ fontWeight: 500 }}>{r.user.name}</span>
                  </div>
                </TD>
              )}
              <TD><TypeChip type={r.type} /></TD>
              <TD muted>{fmtDate(r.fromDate)}</TD>
              <TD muted>{fmtDate(r.toDate)}</TD>
              <TD>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{r.days}</span>
              </TD>
              <td style={{ padding: '12px 16px', maxWidth: 180, verticalAlign: 'middle' }}>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.reason}>
                  {r.reason}
                </span>
              </td>
              <TD><StatusBadge status={r.status} /></TD>
              <TD muted>
                {r.reviewer ? (
                  <div>
                    <div style={{ fontWeight: 500, color: 'var(--text-secondary)', fontSize: 12 }}>{r.reviewer.name}</div>
                    {r.reviewNote && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, fontStyle: 'italic' }}>"{r.reviewNote}"</div>}
                  </div>
                ) : '-'}
              </TD>
              <TD muted>{fmtRelative(r.createdAt)}</TD>
              <td style={{ padding: '12px 16px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                {canReview && r.status === 'PENDING' && (
                  <button onClick={() => onReview(r)} style={{ padding: '5px 12px', borderRadius: 6, border: '1px solid var(--accent)', background: 'var(--accent-light)', color: 'var(--accent)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                    Review
                  </button>
                )}
                {!canReview && r.status === 'PENDING' && (
                  <button onClick={() => onCancel(r.id)} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: '1px solid #fca5a5', background: '#fef2f2', color: '#b91c1c', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                    <Trash2 size={11} /> Cancel
                  </button>
                )}
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PermTable({ rows, canReview, onReview, onCancel }: {
  rows: PermissionRequest[]; canReview: boolean;
  onReview: (r: PermissionRequest) => void; onCancel: (id: string) => void;
}) {
  if (!rows.length) return <EmptyState label="permission requests" />;
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {canReview && <TH>Employee</TH>}
            <TH>Date</TH>
            <TH>From</TH>
            <TH>To</TH>
            <TH>Reason</TH>
            <TH>Status</TH>
            <TH>Reviewed By</TH>
            <TH>Submitted</TH>
            <TH>Actions</TH>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <motion.tr key={r.id}
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              style={{ borderBottom: '1px solid var(--bg-border)' }}>
              {canReview && (
                <TD>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#2563eb', flexShrink: 0 }}>
                      {r.user.name.charAt(0).toUpperCase()}
                    </div>
                    <span style={{ fontWeight: 500 }}>{r.user.name}</span>
                  </div>
                </TD>
              )}
              <TD muted>{fmtDate(r.date)}</TD>
              <TD muted>{r.fromTime}</TD>
              <TD muted>{r.toTime}</TD>
              <td style={{ padding: '12px 16px', maxWidth: 180, verticalAlign: 'middle' }}>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.reason}>
                  {r.reason}
                </span>
              </td>
              <TD><StatusBadge status={r.status} /></TD>
              <TD muted>
                {r.reviewer ? (
                  <div>
                    <div style={{ fontWeight: 500, color: 'var(--text-secondary)', fontSize: 12 }}>{r.reviewer.name}</div>
                    {r.reviewNote && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, fontStyle: 'italic' }}>"{r.reviewNote}"</div>}
                  </div>
                ) : '-'}
              </TD>
              <TD muted>{fmtRelative(r.createdAt)}</TD>
              <td style={{ padding: '12px 16px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                {canReview && r.status === 'PENDING' && (
                  <button onClick={() => onReview(r)} style={{ padding: '5px 12px', borderRadius: 6, border: '1px solid var(--accent)', background: 'var(--accent-light)', color: 'var(--accent)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                    Review
                  </button>
                )}
                {!canReview && r.status === 'PENDING' && (
                  <button onClick={() => onCancel(r.id)} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: '1px solid #fca5a5', background: '#fef2f2', color: '#b91c1c', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                    <Trash2 size={11} /> Cancel
                  </button>
                )}
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ─── Empty ──────────────────────────────────────── */
function EmptyState({ label }: { label: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 24px', gap: 12 }}>
      <div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <TreePalm size={24} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>No {label}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Requests you submit will appear here</div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════
   PAGE
════════════════════════════════════════════════════ */
export default function LeavesPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const role = user?.role as string;
  const canReview = role === 'ADMIN' || role === 'MANAGER';

  type Tab = 'leaves' | 'permissions' | 'team-leaves' | 'team-permissions';
  const [tab, setTab] = useState<Tab>('leaves');
  const [showLeave, setShowLeave] = useState(false);
  const [showPerm, setShowPerm] = useState(false);
  const [reviewItem, setReviewItem] = useState<{ item: LeaveRequest | PermissionRequest; type: 'leave' | 'permission' } | null>(null);

  const myLeaves    = useQuery<LeaveRequest[]>({ queryKey: ['my-leaves'],       queryFn: () => api.get('/leaves').then(r => r.data.data) });
  const myPerms     = useQuery<PermissionRequest[]>({ queryKey: ['my-permissions'], queryFn: () => api.get('/leaves/permissions').then(r => r.data.data) });
  const allLeaves   = useQuery<LeaveRequest[]>({ queryKey: ['all-leaves'],      queryFn: () => api.get('/leaves').then(r => r.data.data), enabled: canReview });
  const allPerms    = useQuery<PermissionRequest[]>({ queryKey: ['all-permissions'], queryFn: () => api.get('/leaves/permissions').then(r => r.data.data), enabled: canReview });

  const cancelLeave = useMutation({ mutationFn: (id: string) => api.delete(`/leaves/${id}`),             onSuccess: () => { toast.success('Cancelled'); qc.invalidateQueries({ queryKey: ['my-leaves'] }); } });
  const cancelPerm  = useMutation({ mutationFn: (id: string) => api.delete(`/leaves/permissions/${id}`), onSuccess: () => { toast.success('Cancelled'); qc.invalidateQueries({ queryKey: ['my-permissions'] }); } });

  const ml = myLeaves.data ?? [];
  const mp = myPerms.data ?? [];
  const pendingTeamLeaves = (allLeaves.data ?? []).filter(l => l.status === 'PENDING').length;
  const pendingTeamPerms  = (allPerms.data  ?? []).filter(p => p.status === 'PENDING').length;

  const stats = [
    { label: 'Total Requests',   value: ml.length,                                  color: '#7c3aed', Icon: ClipboardList },
    { label: 'Approved',         value: ml.filter(l => l.status === 'APPROVED').length, color: '#16a34a', Icon: CheckCircle2 },
    { label: 'Pending',          value: ml.filter(l => l.status === 'PENDING').length,  color: '#d97706', Icon: Clock },
    { label: 'Permissions',      value: mp.length,                                  color: '#2563eb', Icon: Clock3 },
  ];

  const tabs: { key: Tab; label: string; Icon: any; badge?: number }[] = [
    { key: 'leaves',            label: 'My Leaves',         Icon: TreePalm },
    { key: 'permissions',       label: 'My Permissions',    Icon: Clock3 },
    ...(canReview ? [
      { key: 'team-leaves' as Tab,      label: 'Team Leaves',      Icon: Users,    badge: pendingTeamLeaves },
      { key: 'team-permissions' as Tab, label: 'Team Permissions',  Icon: FileText, badge: pendingTeamPerms  },
    ] : []),
  ];

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Leave & Permissions
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
            Manage leave requests and permission slips
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setShowPerm(true)} style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '8px 16px', borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: 'pointer',
            border: '1px solid var(--bg-border)', background: 'var(--bg-card)', color: 'var(--text-primary)',
          }}>
            <Clock3 size={14} /> Permission
          </button>
          <button onClick={() => setShowLeave(true)} style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '8px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
            border: 'none', background: 'var(--accent)', color: '#fff',
          }}>
            <Plus size={14} /> Request Leave
          </button>
        </div>
      </div>

      {/* ── Stats ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {stats.map((s, i) => (
          <motion.div key={s.label}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            style={{ background: 'var(--bg-card)', border: '1px solid var(--bg-border)', borderRadius: 12, padding: '16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>{s.label}</span>
              <div style={{ width: 30, height: 30, borderRadius: 8, background: `${s.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <s.Icon size={15} color={s.color} />
              </div>
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>{s.value}</div>
          </motion.div>
        ))}
      </div>

      {/* ── Tab panel ── */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--bg-border)', borderRadius: 12, overflow: 'hidden' }}>

        {/* Tab bar */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--bg-border)', padding: '0 4px' }}>
          {tabs.map(t => {
            const active = tab === t.key;
            return (
              <button key={t.key} onClick={() => setTab(t.key)} style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '12px 16px', background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 13, fontWeight: active ? 600 : 400,
                color: active ? 'var(--accent)' : 'var(--text-muted)',
                borderBottom: `2px solid ${active ? 'var(--accent)' : 'transparent'}`,
                marginBottom: -1, transition: 'all 0.15s', whiteSpace: 'nowrap',
              }}>
                <t.Icon size={14} />
                {t.label}
                {!!t.badge && t.badge > 0 && (
                  <span style={{ fontSize: 10, fontWeight: 800, minWidth: 18, height: 18, borderRadius: 9, background: '#ef4444', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
            {tab === 'leaves'            && <LeaveTable rows={ml}                 canReview={false}      onReview={() => {}} onCancel={id => cancelLeave.mutate(id)} />}
            {tab === 'permissions'       && <PermTable  rows={mp}                 canReview={false}      onReview={() => {}} onCancel={id => cancelPerm.mutate(id)} />}
            {tab === 'team-leaves'       && <LeaveTable rows={allLeaves.data??[]} canReview={true}       onReview={r => setReviewItem({ item: r, type: 'leave' })}      onCancel={() => {}} />}
            {tab === 'team-permissions'  && <PermTable  rows={allPerms.data??[]}  canReview={true}       onReview={r => setReviewItem({ item: r, type: 'permission' })} onCancel={() => {}} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── Modals ── */}
      <AnimatePresence>
        {showLeave && <LeaveFormModal onClose={() => setShowLeave(false)} />}
        {showPerm  && <PermFormModal  onClose={() => setShowPerm(false)} />}
        {reviewItem && <ReviewModal item={reviewItem.item} type={reviewItem.type} onClose={() => setReviewItem(null)} />}
      </AnimatePresence>
    </div>
  );
}
