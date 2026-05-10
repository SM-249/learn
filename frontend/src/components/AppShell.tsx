'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, UserCheck, Briefcase, FileText, Receipt,
  CheckSquare, Calendar, BarChart2, Settings, LogOut, Building2,
  Mail, MessageSquare, ShieldCheck, Activity, CreditCard, TrendingUp,
  Bell, Sun, Moon, ChevronRight, Search, Plus,
  PanelLeftClose, PanelLeftOpen, Clock, TreePalm, MailOpen,
} from 'lucide-react';
import { useEffect, useState, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { Avatar } from '@/components/ui/avatar';
import { useNotifications } from '@/hooks/useNotifications';
import { CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem, CommandSeparator } from '@/components/ui/command';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import { getInitials } from '@/lib/utils';

type Role = 'ADMIN' | 'MANAGER' | 'STAFF' | 'VIEW';

interface NavItem {
  href: string;
  label: string;
  icon: any;
  shortcut?: string;
  roles?: Role[]; // undefined = all roles
}

interface NavGroup {
  label: string;
  roles?: Role[]; // undefined = all roles
  items: NavItem[];
}

/* ── Navigation structure with role gates ─────────────────── */
const navGroups: NavGroup[] = [
  {
    label: 'Main',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, shortcut: 'G D' },
      { href: '/attendance', label: 'Attendance', icon: Clock, shortcut: 'G H' },
    ],
  },
  {
    label: 'Sales',
    roles: ['ADMIN', 'MANAGER'],
    items: [
      { href: '/leads',    label: 'Leads',    icon: UserCheck,  shortcut: 'G L' },
      { href: '/pipeline', label: 'Pipeline', icon: TrendingUp, shortcut: 'G P' },
      { href: '/deals',    label: 'Deals',    icon: Briefcase,  shortcut: 'G E' },
    ],
  },
  {
    label: 'Clients',
    roles: ['ADMIN', 'MANAGER'],
    items: [
      { href: '/companies', label: 'Companies', icon: Building2,   shortcut: 'G C' },
      { href: '/contacts',  label: 'Contacts',  icon: Users,       shortcut: 'G T' },
      { href: '/projects',  label: 'Projects',  icon: CheckSquare, shortcut: 'G R' },
    ],
  },
  {
    label: 'Finance',
    roles: ['ADMIN', 'MANAGER'],
    items: [
      { href: '/quotes',   label: 'Quotes',   icon: FileText,   shortcut: 'G Q' },
      { href: '/invoices', label: 'Invoices', icon: CreditCard, shortcut: 'G I' },
      { href: '/receipts', label: 'Receipts', icon: Receipt,    shortcut: 'G X' },
    ],
  },
  {
    label: 'Productivity',
    items: [
      { href: '/tasks',    label: 'Tasks',    icon: CheckSquare, shortcut: 'G K' },
      { href: '/calendar', label: 'Calendar', icon: Calendar,    shortcut: 'G A' },
      { href: '/leaves',   label: 'Leaves',   icon: TreePalm,    shortcut: 'G V' },
      { href: '/email',    label: 'Email Templates', icon: Mail, shortcut: 'G M', roles: ['ADMIN', 'MANAGER'] },
    ],
  },
  {
    label: 'Insights',
    roles: ['ADMIN', 'MANAGER'],
    items: [
      { href: '/analytics',  label: 'Analytics',    icon: BarChart2,    shortcut: 'G N' },
      { href: '/reports',    label: 'Reports',      icon: MessageSquare },
      { href: '/activities', label: 'Activity Log', icon: Activity },
      { href: '/audit',      label: 'Audit Log',    icon: ShieldCheck,  roles: ['ADMIN'] },
    ],
  },
  {
    label: 'Admin',
    roles: ['ADMIN'],
    items: [
      { href: '/settings',       label: 'Settings',       icon: Settings },
      { href: '/email-settings', label: 'Mail Setup',     icon: MailOpen },
      { href: '/users',          label: 'Users & Roles',  icon: Users    },
    ],
  },
];

/* ── Role-based filtering ─────────────────────────────────── */
function filterNavForRole(groups: NavGroup[], role: Role): NavGroup[] {
  return groups
    .filter(g => !g.roles || g.roles.includes(role))
    .map(g => ({
      ...g,
      items: g.items.filter(i => !i.roles || i.roles.includes(role)),
    }))
    .filter(g => g.items.length > 0);
}

/* ── Role badge colour ────────────────────────────────────── */
const ROLE_COLORS: Record<Role, string> = {
  ADMIN:   '#7c3aed',
  MANAGER: '#2563eb',
  STAFF:   '#16a34a',
  VIEW:    '#6b7280',
};

/* ── Active item colour pill ──────────────────────────────── */
function NavItemPill({ active }: { active: boolean }) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          layoutId="active-pill"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
          style={{
            position: 'absolute', inset: 0, borderRadius: 8,
            background: 'var(--accent-light)',
            border: '1px solid rgba(124,58,237,0.25)',
          }}
        />
      )}
    </AnimatePresence>
  );
}

/* ══════════════════════════════════════════════════════════
   APPSHELL
══════════════════════════════════════════════════════════ */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const { notifications, unreadCount, markRead, markAllRead, deleteNotif } = useNotifications();

  /* Close notif panel on outside click */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [notifOpen]);

  /* Mobile detection */
  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setMobileOpen(false);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  /* Auto-close mobile sidebar on route change */
  useEffect(() => {
    if (isMobile) setMobileOpen(false);
  }, [pathname, isMobile]);

  const userRole = (user?.role || 'STAFF') as Role;
  const visibleGroups = filterNavForRole(navGroups, userRole);
  const allVisibleItems = visibleGroups.flatMap(g => g.items);

  /* Keyboard shortcuts */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setCmdOpen(v => !v); }
      if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
        e.preventDefault();
        if (isMobile) setMobileOpen(v => !v);
        else setCollapsed(v => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isMobile]);

  /* Combined auth + role guard — single effect prevents concurrent pushState calls */
  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.replace('/login');
      return;
    }

    const role = user.role as Role;
    if (role === 'ADMIN' || role === 'MANAGER') return;

    const allowedPrefixes =
      role === 'STAFF'
        ? ['/dashboard', '/attendance', '/tasks', '/calendar', '/leaves']
        : ['/dashboard']; // VIEW

    const isAllowed = allowedPrefixes.some(
      p => pathname === p || pathname.startsWith(p + '/')
    );
    if (!isAllowed) router.replace('/dashboard');
  }, [pathname, user, isLoading, router]);

  const handleLogout = useCallback(() => {
    logout();
    toast.success('Logged out');
    router.push('/login');
  }, [logout, router]);

  const currentPage = allVisibleItems.find(i => pathname === i.href || pathname.startsWith(i.href + '/'));

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--bg-base)' }}>
        <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}>
          <img src="/logo-mark.svg" alt="Haftusa" width={40} height={28} />
        </motion.div>
      </div>
    );
  }

  if (!user) return null;

  const sidebarW = collapsed ? 64 : 240;
  // On mobile: sidebar is always full-width and overlays (not collapsed icon view)
  const effectiveCollapsed = isMobile ? false : collapsed;
  const mainMarginLeft = isMobile ? 0 : sidebarW;

  return (
    <TooltipProvider delayDuration={300}>
      <div className="aurora-bg" />

      {/* Command Palette */}
      <CommandDialog open={cmdOpen} onClose={() => setCmdOpen(false)}>
        <CommandInput placeholder="Search pages, actions..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          {visibleGroups.map(group => (
            <CommandGroup key={group.label} heading={group.label}>
              {group.items.map(item => (
                <CommandItem key={item.href} onSelect={() => { router.push(item.href); setCmdOpen(false); }}>
                  <item.icon size={15} style={{ color: 'var(--text-muted)' }} />
                  <span>{item.label}</span>
                  {item.shortcut && (
                    <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-muted)', opacity: 0.7 }}>
                      {item.shortcut}
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
          {userRole !== 'STAFF' && userRole !== 'VIEW' && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Actions">
                <CommandItem onSelect={() => { router.push('/quotes/new'); setCmdOpen(false); }}>
                  <Plus size={15} style={{ color: 'var(--text-muted)' }} /> New Quote
                </CommandItem>
                <CommandItem onSelect={() => { router.push('/leads/new'); setCmdOpen(false); }}>
                  <Plus size={15} style={{ color: 'var(--text-muted)' }} /> New Lead
                </CommandItem>
                <CommandItem onSelect={() => { router.push('/deals/new'); setCmdOpen(false); }}>
                  <Plus size={15} style={{ color: 'var(--text-muted)' }} /> New Deal
                </CommandItem>
              </CommandGroup>
            </>
          )}
        </CommandList>
        <div style={{ borderTop: '1px solid var(--bg-border)', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 16, fontSize: 11, color: 'var(--text-muted)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><kbd className="kbd">↑↓</kbd> navigate</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><kbd className="kbd">↵</kbd> open</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><kbd className="kbd">Esc</kbd> close</span>
        </div>
      </CommandDialog>

      {/* ── Mobile backdrop ── */}
      <AnimatePresence>
        {isMobile && mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setMobileOpen(false)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)', zIndex: 49 }}
          />
        )}
      </AnimatePresence>

      {/* ── Sidebar ── */}
      <motion.aside
        className="sidebar"
        animate={{
          width: isMobile ? 240 : sidebarW,
          x: isMobile ? (mobileOpen ? 0 : -260) : 0,
        }}
        transition={{ type: 'spring', stiffness: 400, damping: 35 }}
        style={{ overflow: 'hidden', zIndex: isMobile ? 60 : 50 }}
      >
        {/* Logo */}
        <div className="sidebar-logo" style={{ justifyContent: effectiveCollapsed ? 'center' : undefined, padding: effectiveCollapsed ? '20px 16px 16px' : '16px 16px 12px' }}>
          <AnimatePresence mode="wait">
            {effectiveCollapsed ? (
              <motion.img key="mark" src="/logo-mark.svg" alt="Haftusaar"
                style={{ width: 32, height: 'auto', display: 'block', flexShrink: 0 }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} />
            ) : (
              <motion.div key="full" style={{ display: 'flex', alignItems: 'center', gap: 9 }}
                initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -6 }} transition={{ duration: 0.2 }}>
                <img src="/logo-mark.svg" alt="" style={{ width: 28, height: 'auto', display: 'block', flexShrink: 0 }} />
                <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>Haftusaar</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: 1, overflowY: 'auto', overflowX: 'hidden' }}>
          {visibleGroups.map((group, gi) => (
            <div key={group.label}>
              <AnimatePresence>
                {!effectiveCollapsed && (
                  <motion.div className="nav-section-label"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                    {group.label}
                  </motion.div>
                )}
              </AnimatePresence>
              {effectiveCollapsed && gi > 0 && <div style={{ height: 1, background: 'var(--bg-border)', margin: '6px 8px' }} />}
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(href + '/');
                const navEl = (
                  <motion.div key={href} whileHover={{ x: collapsed ? 0 : 2 }} whileTap={{ scale: 0.97 }} style={{ position: 'relative' }}>
                    <NavItemPill active={active} />
                    <Link href={href} className={`nav-item${active ? ' active' : ''}`}
                      style={{ justifyContent: effectiveCollapsed ? 'center' : undefined, paddingLeft: effectiveCollapsed ? 0 : undefined, paddingRight: effectiveCollapsed ? 0 : undefined, position: 'relative', zIndex: 1 }}>
                      <Icon size={16} className="nav-icon" strokeWidth={active ? 2.2 : 1.8}
                        style={{ color: active ? 'var(--accent)' : undefined, flexShrink: 0 }} />
                      <AnimatePresence>
                        {!effectiveCollapsed && (
                          <motion.span initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 'auto' }}
                            exit={{ opacity: 0, width: 0 }} transition={{ duration: 0.2 }}
                            style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            {label}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </Link>
                  </motion.div>
                );

                if (effectiveCollapsed) {
                  return (
                    <Tooltip key={href}>
                      <TooltipTrigger asChild>{navEl}</TooltipTrigger>
                      <TooltipContent side="right">{label}</TooltipContent>
                    </Tooltip>
                  );
                }
                return navEl;
              })}
            </div>
          ))}
        </nav>

        {/* User section */}
        <div style={{ borderTop: '1px solid var(--bg-border)', padding: '10px 8px', flexShrink: 0 }}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} style={{
                width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)',
                borderRadius: 9, padding: effectiveCollapsed ? '8px' : '9px 12px',
                display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer',
                justifyContent: effectiveCollapsed ? 'center' : undefined, transition: 'background 0.15s',
              }}>
                <Avatar name={user.name} size="sm" />
                <AnimatePresence>
                  {!effectiveCollapsed && (
                    <motion.div initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }} transition={{ duration: 0.2 }}
                      style={{ flex: 1, overflow: 'hidden', textAlign: 'left' }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {user.name}
                      </div>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.06em', marginTop: 1, color: ROLE_COLORS[userRole] }}>
                        {userRole}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" style={{ minWidth: 200 }}>
              <DropdownMenuLabel>Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push('/attendance')}>
                <Clock size={14} /> My Attendance
              </DropdownMenuItem>
              {userRole === 'ADMIN' && (
                <DropdownMenuItem onClick={() => router.push('/settings')}>
                  <Settings size={14} /> Settings
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={toggleTheme}>
                {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
                {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem destructive onClick={handleLogout}>
                <LogOut size={14} /> Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </motion.aside>

      {/* ── Main Content ── */}
      <motion.div className="main-content" animate={{ marginLeft: mainMarginLeft }} transition={{ type: 'spring', stiffness: 400, damping: 35 }}>
        {/* Topbar */}
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <motion.button className="btn btn-ghost btn-icon"
              onClick={() => isMobile ? setMobileOpen(v => !v) : setCollapsed(v => !v)}
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              title={isMobile ? 'Toggle menu' : (collapsed ? 'Expand sidebar (⌘B)' : 'Collapse sidebar (⌘B)')}>
              {isMobile
                ? (mobileOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />)
                : (collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />)
              }
            </motion.button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {!isMobile && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Haftusaar</span>}
              {!isMobile && <ChevronRight size={13} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />}
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                {currentPage?.label || 'Dashboard'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <motion.button className="btn btn-secondary" onClick={() => setCmdOpen(true)}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} style={{ gap: 8, paddingRight: isMobile ? 8 : 10 }}>
              <Search size={13} style={{ color: 'var(--text-muted)' }} />
              {!isMobile && <span style={{ fontSize: 12, color: 'var(--text-muted)', minWidth: 80 }}>Search...</span>}
              {!isMobile && <kbd className="kbd" style={{ marginLeft: 4 }}>⌘K</kbd>}
            </motion.button>

            <Tooltip>
              <TooltipTrigger asChild>
                <motion.button className="btn btn-ghost btn-icon" onClick={toggleTheme}
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95, rotate: 15 }}>
                  <AnimatePresence mode="wait">
                    <motion.div key={theme} initial={{ opacity: 0, rotate: -30, scale: 0.7 }}
                      animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: 30, scale: 0.7 }} transition={{ duration: 0.2 }}>
                      {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                    </motion.div>
                  </AnimatePresence>
                </motion.button>
              </TooltipTrigger>
              <TooltipContent>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</TooltipContent>
            </Tooltip>

            <div ref={notifRef} style={{ position: 'relative' }}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.button className="btn btn-ghost btn-icon" onClick={() => setNotifOpen(v => !v)}
                    whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} style={{ position: 'relative' }}>
                    <Bell size={16} />
                    {unreadCount > 0 && (
                      <span style={{
                        position: 'absolute', top: 4, right: 4, width: 8, height: 8,
                        borderRadius: '50%', background: '#ef4444',
                        border: '1.5px solid var(--bg-base)',
                      }} />
                    )}
                  </motion.button>
                </TooltipTrigger>
                <TooltipContent>Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}</TooltipContent>
              </Tooltip>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.96 }}
                    transition={{ duration: 0.15 }}
                    style={{
                      position: 'absolute', right: 0, top: 'calc(100% + 8px)',
                      width: 360, maxWidth: 'calc(100vw - 24px)', maxHeight: 480,
                      background: 'var(--bg-card)', border: '1px solid var(--bg-border)',
                      borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
                      display: 'flex', flexDirection: 'column', zIndex: 200,
                      overflow: 'hidden',
                    }}
                  >
                    {/* Header */}
                    <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--bg-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Notifications</span>
                        {unreadCount > 0 && (
                          <span style={{ fontSize: 10, fontWeight: 800, padding: '1px 6px', borderRadius: 10, background: '#ef4444', color: '#fff' }}>{unreadCount}</span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button onClick={() => markAllRead()} style={{ fontSize: 11, color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                          Mark all read
                        </button>
                      )}
                    </div>

                    {/* List */}
                    <div style={{ overflowY: 'auto', flex: 1 }}>
                      {notifications.length === 0 ? (
                        <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                          No notifications yet
                        </div>
                      ) : notifications.map(n => {
                        const isApproved = n.type.endsWith('_APPROVED');
                        const dotColor = isApproved ? '#16a34a' : n.type.endsWith('_REJECTED') ? '#dc2626' : '#7c3aed';
                        return (
                          <div key={n.id}
                            onClick={() => { if (!n.isRead) markRead(n.id); }}
                            style={{
                              padding: '12px 16px', cursor: 'pointer',
                              background: n.isRead ? 'transparent' : 'var(--accent-light)',
                              borderBottom: '1px solid var(--bg-border)',
                              display: 'flex', gap: 10, alignItems: 'flex-start',
                              transition: 'background 0.15s',
                            }}
                          >
                            <div style={{ width: 8, height: 8, borderRadius: '50%', background: dotColor, flexShrink: 0, marginTop: 5 }} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: n.isRead ? 500 : 700, color: 'var(--text-primary)', marginBottom: 3 }}>{n.title}</div>
                              <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5, wordBreak: 'break-word' }}>{n.body}</div>
                              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, opacity: 0.7 }}>
                                {new Date(n.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                            <button onClick={e => { e.stopPropagation(); deleteNotif(n.id); }}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2, flexShrink: 0, fontSize: 14, lineHeight: 1 }}>
                              ×
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Footer */}
                    <div style={{ padding: '8px 16px', borderTop: '1px solid var(--bg-border)', flexShrink: 0 }}>
                      <button onClick={() => { router.push('/leaves'); setNotifOpen(false); }}
                        style={{ fontSize: 12, color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                        View Leaves & Permissions →
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <motion.button style={{ background: 'none', border: 'none', cursor: 'pointer', borderRadius: 8, padding: 2 }}
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Avatar name={user.name} size="sm" />
                </motion.button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" style={{ minWidth: 220 }}>
                <div style={{ padding: '10px 12px 8px' }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{user.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{user.email}</div>
                  <div style={{ marginTop: 6 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.06em', padding: '2px 7px', borderRadius: 4, background: `${ROLE_COLORS[userRole]}18`, color: ROLE_COLORS[userRole], border: `1px solid ${ROLE_COLORS[userRole]}40` }}>
                      {userRole}
                    </span>
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/attendance')}>
                  <Clock size={14} /> My Attendance
                </DropdownMenuItem>
                {userRole === 'ADMIN' && (
                  <DropdownMenuItem onClick={() => router.push('/settings')}>
                    <Settings size={14} /> Settings
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive onClick={handleLogout}>
                  <LogOut size={14} /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="page-content">
          <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
            {children}
          </motion.div>
        </main>
      </motion.div>
    </TooltipProvider>
  );
}
