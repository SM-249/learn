'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, XCircle, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export interface Notification {
  id: string;
  type: 'LEAVE_APPROVED' | 'LEAVE_REJECTED' | 'PERMISSION_APPROVED' | 'PERMISSION_REJECTED' | 'GENERAL';
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export function useNotifications() {
  const qc = useQueryClient();
  const { token } = useAuth();
  const prevUnread = useRef<number>(0);

  const query = useQuery<{ data: Notification[]; meta: { total: number; unreadCount: number } }>({
    queryKey: ['notifications'],
    queryFn: () => api.get('/notifications?limit=50').then(r => r.data),
    refetchInterval: 15000,
    staleTime: 10000,
    enabled: !!token,
  });

  /* Show popup toast when new unread notifications arrive */
  useEffect(() => {
    const unread = query.data?.meta?.unreadCount ?? 0;
    if (unread > prevUnread.current && prevUnread.current !== 0) {
      const latest = query.data?.data?.find(n => !n.isRead);
      if (latest) {
        const isApproved = latest.type.endsWith('_APPROVED');
        toast.custom((t) => (
          <div
            onClick={() => toast.dismiss(t.id)}
            style={{
              display: 'flex', alignItems: 'flex-start', gap: 12,
              background: isApproved ? '#f0fdf4' : '#fef2f2',
              border: `1px solid ${isApproved ? '#86efac' : '#fca5a5'}`,
              borderLeft: `4px solid ${isApproved ? '#16a34a' : '#dc2626'}`,
              borderRadius: 12, padding: '14px 16px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.14)',
              maxWidth: 380, cursor: 'pointer', width: '100%',
            }}
          >
            <div style={{ flexShrink: 0, marginTop: 1 }}>
              {isApproved
                ? <CheckCircle2 size={20} color="#16a34a" />
                : <XCircle size={20} color="#dc2626" />
              }
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: isApproved ? '#15803d' : '#b91c1c', marginBottom: 4 }}>
                {latest.title.replace(/^[\u{1F000}-\u{1FFFF}\u2600-\u26FF\u2700-\u27BF]\s*/u, '')}
              </div>
              <div style={{ fontSize: 12, color: isApproved ? '#166534' : '#991b1b', lineHeight: 1.55, wordBreak: 'break-word' }}>
                {latest.body}
              </div>
            </div>
            <div style={{ flexShrink: 0 }}>
              <X size={14} color={isApproved ? '#16a34a' : '#dc2626'} />
            </div>
          </div>
        ), { duration: 8000, position: 'top-right' });
      }
    }
    prevUnread.current = unread;
  }, [query.data?.meta?.unreadCount]);

  const markRead = useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllRead = useMutation({
    mutationFn: () => api.patch('/notifications/read-all'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const deleteNotif = useMutation({
    mutationFn: (id: string) => api.delete(`/notifications/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return {
    notifications: query.data?.data ?? [],
    unreadCount: query.data?.meta?.unreadCount ?? 0,
    isLoading: query.isLoading,
    markRead: markRead.mutate,
    markAllRead: markAllRead.mutate,
    deleteNotif: deleteNotif.mutate,
  };
}
