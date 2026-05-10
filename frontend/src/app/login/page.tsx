'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { HiArrowTrendingUp } from 'react-icons/hi2';
import { RiUserStarLine, RiShieldCheckLine, RiSparklingLine, RiBuildingLine, RiHandCoinLine, RiBarChartBoxLine } from 'react-icons/ri';

/* ══════════════════════════════════════════════════════
   LEFT PANEL CONTENT
══════════════════════════════════════════════════════ */
function LeftPanel() {
  const floatA = { animate: { y: [0, -10, 0] }, transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' } };
  const floatB = { animate: { y: [0, 10, 0] },  transition: { duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.8 } };
  const floatC = { animate: { y: [0, -7, 0] },  transition: { duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 1.4 } };

  return (
    <div className="left-inner">


      {/* ── Illustration area ── */}
      <div className="illus-area">

        {/* Main dashboard window */}
        <motion.div
          className="dash-window"
          initial={{ opacity: 0, y: 32, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.35, duration: 0.7, ease: 'easeOut' }}
        >
          {/* Window chrome */}
          <div className="win-chrome">
            <span className="dot r"/><span className="dot y"/><span className="dot g"/>
            <span className="win-title">Revenue Overview</span>
          </div>

          {/* Chart SVG */}
          <svg viewBox="0 0 320 160" fill="none" xmlns="http://www.w3.org/2000/svg" className="chart-svg">
            {/* Grid */}
            {[0,1,2,3].map(i => (
              <line key={i} x1="32" y1={140 - i*34} x2="310" y2={140 - i*34}
                stroke="rgba(255,255,255,0.05)" strokeWidth="1"/>
            ))}

            {/* Y labels */}
            {['0','30K','60K','90K'].map((l,i) => (
              <text key={i} x="28" y={144 - i*34} fill="rgba(255,255,255,0.25)"
                fontSize="7" textAnchor="end">{l}</text>
            ))}

            {/* Bars - animated via CSS */}
            {[
              { x:44,  h:52,  c:'url(#barGrad1)' },
              { x:74,  h:80,  c:'url(#barGrad1)' },
              { x:104, h:62,  c:'url(#barGrad1)' },
              { x:134, h:102, c:'url(#barGrad1)' },
              { x:164, h:72,  c:'url(#barGrad2)' },
              { x:194, h:116, c:'url(#barGrad2)' },
              { x:224, h:88,  c:'url(#barGrad1)' },
              { x:254, h:128, c:'url(#barGrad3)' },
              { x:284, h:108, c:'url(#barGrad2)' },
            ].map((b, i) => (
              <rect
                key={i}
                x={b.x} y={140 - b.h} width="22" height={b.h} rx="5"
                fill={b.c}
                className="bar"
                style={{ animationDelay: `${0.5 + i * 0.07}s` }}
              />
            ))}

            {/* Trend line - animated via CSS */}
            <polyline
              className="trend-line"
              points="55,100 85,76 115,90 145,50 175,68 205,36 235,54 265,24 295,40"
              stroke="url(#trendGrad)" strokeWidth="2.5"
              fill="none" strokeLinecap="round" strokeLinejoin="round"
            />
            <defs>
              <linearGradient id="trendGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#23f298"/>
                <stop offset="100%" stopColor="#00b3ff"/>
              </linearGradient>
              <linearGradient id="barGrad1" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#9333ea" stopOpacity="0.95"/>
                <stop offset="100%" stopColor="#5b21b6" stopOpacity="0.55"/>
              </linearGradient>
              <linearGradient id="barGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.9"/>
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0.5"/>
              </linearGradient>
              <linearGradient id="barGrad3" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#a78bfa" stopOpacity="1"/>
                <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.6"/>
              </linearGradient>
            </defs>

            {/* Glow dots */}
            {[55,85,115,145,175,205,235,265,295].map((x, i) => {
              const ys = [100,76,90,50,68,36,54,24,40];
              return (
                <g key={i}>
                  <circle cx={x} cy={ys[i]} r="5" fill="rgba(35,242,152,0.12)"
                    className="dot-pulse" style={{ animationDelay: `${i*0.15}s` }}/>
                  <circle cx={x} cy={ys[i]} r="3" fill="#23f298"/>
                </g>
              );
            })}

            {/* Tooltip */}
            <rect x="226" y="4" width="78" height="40" rx="9" fill="url(#tooltipGrad)" opacity="0.97"/>
            <rect x="226" y="4" width="78" height="40" rx="9" fill="none" stroke="rgba(167,139,250,0.4)" strokeWidth="1"/>
            <text x="265" y="19" fill="rgba(196,181,253,0.8)" fontSize="7" textAnchor="middle" fontWeight="600">This Month</text>
            <text x="265" y="35" fill="#fff" fontSize="11" fontWeight="800" textAnchor="middle">₹4.2 Cr</text>
            <defs>
              <linearGradient id="tooltipGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6d28d9"/>
                <stop offset="100%" stopColor="#4c1d95"/>
              </linearGradient>
            </defs>
          </svg>
        </motion.div>

        {/* ── Floating card 1 - Revenue ── */}
        <motion.div className="float-card fc-1" {...floatA}
          initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0, ...floatA.animate }}
          transition={{ delay: 0.7, duration: 0.5 }}
        >
          <div className="fc-icon" style={{ background: 'rgba(35,242,152,0.15)' }}>
            <HiArrowTrendingUp size={14} color="#23f298"/>
          </div>
          <div>
            <div className="fc-val">₹4.2 Cr</div>
            <div className="fc-lbl">Monthly Revenue</div>
          </div>
          <div className="fc-badge green">+18%</div>
        </motion.div>

        {/* ── Floating card 2 - Leads ── */}
        <motion.div className="float-card fc-2" {...floatB}
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0, ...floatB.animate }}
          transition={{ delay: 0.85, duration: 0.5 }}
        >
          <div className="fc-icon" style={{ background: 'rgba(0,179,255,0.15)' }}>
            <RiUserStarLine size={15} color="#00b3ff"/>
          </div>
          <div>
            <div className="fc-val">1,284</div>
            <div className="fc-lbl">Active Leads</div>
          </div>
          <div className="fc-badge blue">+32</div>
        </motion.div>

        {/* ── Floating card 3 - Win rate ── */}
        <motion.div className="float-card fc-3" {...floatC}
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, ...floatC.animate }}
          transition={{ delay: 1, duration: 0.5 }}
        >
          <div className="fc-icon" style={{ background: 'rgba(35,242,152,0.13)' }}>
            <RiShieldCheckLine size={15} color="#23f298"/>
          </div>
          <div>
            <div className="fc-val">94.2%</div>
            <div className="fc-lbl">Win Rate</div>
          </div>
        </motion.div>

        {/* ── Notification bubble ── */}
        <motion.div
          className="notif-bubble"
          initial={{ opacity: 0, x: 60, scale: 0.85 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ delay: 1.3, duration: 0.45, ease: 'easeOut' }}
        >
          <span className="notif-dot"/>
          <span className="notif-text">Deal closed <strong>₹45L</strong></span>
          <RiSparklingLine size={13} color="#23f298"/>
        </motion.div>

      </div>

      {/* ── Stats footer ── */}
      <motion.div
        className="stats-row"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9 }}
      >
        {[
          { v: '500+',   l: 'Companies',       icon: <RiBuildingLine size={14}/>,  color: '#23f298', bg: 'rgba(35,242,152,0.12)',  border: 'rgba(35,242,152,0.22)' },
          { v: '12K+',   l: 'Deals tracked',   icon: <RiBarChartBoxLine size={14}/>, color: '#00b3ff', bg: 'rgba(0,179,255,0.12)',   border: 'rgba(0,179,255,0.22)'  },
          { v: '₹24Cr+', l: 'Revenue managed', icon: <RiHandCoinLine size={14}/>,  color: '#23f298', bg: 'rgba(35,242,152,0.12)',  border: 'rgba(35,242,152,0.22)' },
        ].map((s, i) => (
          <div key={i} className="stat-item">
            <div className="stat-pill" style={{ borderColor: s.border, background: s.bg }}>
              <span className="stat-icon" style={{ color: s.color }}>{s.icon}</span>
              <span className="stat-val" style={{ color: s.color }}>{s.v}</span>
            </div>
            <span className="stat-lbl">{s.l}</span>
          </div>
        ))}
      </motion.div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   LOGIN PAGE
══════════════════════════════════════════════════════ */
const DEMO_CREDENTIALS = [
  { label: 'Admin',   email: 'admin@haftusaar.com',   password: 'Admin@123'   },
  { label: 'Manager', email: 'manager@haftusaar.com', password: 'Manager@123' },
  { label: 'Staff',   email: 'staff@haftusaar.com',   password: 'Staff@123'   },
];

export default function LoginPage() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [loading, setLoading]   = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      window.location.href = '/dashboard';
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
      setLoading(false);
    }
  };

  const canSubmit = !loading && !!email && !!password;

  return (
    <div className="login-root">

      {/* ══ LEFT ══════════════════════════════════════════ */}
      <motion.div
        className="login-left"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        {/* Ambient glows */}
        <div className="glow g-purple"/>
        <div className="glow g-blue"/>
        <div className="glow g-green"/>

        {/* Dot grid */}
        <svg className="dot-grid" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="dotpat" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1.1" fill="white"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dotpat)"/>
        </svg>

        <LeftPanel/>
      </motion.div>

      {/* ══ RIGHT ══════════════════════════════════════════ */}
      <div className="login-right">
        <div className="right-glow"/>

        <motion.div
          className="form-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        >
          {/* Original logo */}
          <div className="form-logo">
            <img src="/logo-light.svg" alt="Haftusaar" style={{ height: 28, width: 'auto', display: 'block' }}/>
          </div>

          <div className="form-heading">
            <h2>Welcome back</h2>
            <p>Enter your credentials to access your workspace</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="field">
              <label htmlFor="email">Email address</label>
              <input id="email" type="email" value={email}
                onChange={e => setEmail(e.target.value)}
                required placeholder="you@company.com"
                autoComplete="email" autoFocus className="input"/>
            </div>

            <div className="field">
              <div className="field-top">
                <label htmlFor="password">Password</label>
                <button type="button" className="forgot-btn">Forgot password?</button>
              </div>
              <div className="input-wrap">
                <input id="password"
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required placeholder="••••••••"
                  autoComplete="current-password"
                  className="input" style={{ paddingRight: 44 }}/>
                <button type="button" onClick={() => setShowPwd(v => !v)} className="eye-btn">
                  <AnimatePresence mode="wait">
                    <motion.div key={showPwd ? 'on' : 'off'}
                      initial={{ opacity: 0, scale: 0.75 }} animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.75 }} transition={{ duration: 0.12 }}>
                      {showPwd ? <EyeOff size={16}/> : <Eye size={16}/>}
                    </motion.div>
                  </AnimatePresence>
                </button>
              </div>
            </div>

            <motion.button type="submit" disabled={!canSubmit}
              className={`submit-btn${canSubmit ? ' active' : ''}`}
              whileHover={{ scale: canSubmit ? 1.013 : 1 }}
              whileTap={{ scale: canSubmit ? 0.975 : 1 }}>
              {loading ? <span className="spinner"/> : <>Sign in <ArrowRight size={16}/></>}
            </motion.button>
          </form>

          {/* Demo credentials */}
          <div className="demo-creds">
            <span className="demo-label">Demo credentials</span>
            <div className="demo-list">
              {DEMO_CREDENTIALS.map(c => (
                <button
                  key={c.label}
                  type="button"
                  className="demo-item"
                  onClick={() => { setEmail(c.email); setPassword(c.password); }}
                >
                  <span className="demo-role">{c.label}</span>
                  <span className="demo-email">{c.email}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="footer-link">
            Don&apos;t have an account?{' '}
            <Link href="/register">Request access</Link>
          </p>
        </motion.div>
      </div>

      {/* ── Global styles ─────────────────────────────────── */}
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .login-root {
          display: flex;
          min-height: 100vh;
          font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
        }

        /* ════ LEFT ════ */
        .login-left {
          display: none;
          flex: 1.2;
          background: linear-gradient(155deg, #06041a 0%, #0e0a2e 45%, #091726 100%);
          position: relative;
          overflow: hidden;
        }

        .glow {
          position: absolute;
          border-radius: 50%;
          pointer-events: none;
        }
        .g-purple { top:-160px; left:-100px; width:580px; height:580px;
          background: radial-gradient(circle, rgba(124,58,237,0.18) 0%, transparent 65%);
          filter: blur(80px); }
        .g-blue   { bottom:-100px; right:-80px; width:480px; height:480px;
          background: radial-gradient(circle, rgba(0,179,255,0.12) 0%, transparent 65%);
          filter: blur(70px); }
        .g-green  { top:40%; left:35%; width:300px; height:300px;
          background: radial-gradient(circle, rgba(35,242,152,0.07) 0%, transparent 65%);
          filter: blur(60px); }

        .dot-grid {
          position: absolute; inset: 0;
          width: 100%; height: 100%;
          opacity: 0.03; pointer-events: none;
        }

        /* Left inner layout */
        .left-inner {
          position: relative; z-index: 2;
          display: flex; flex-direction: column;
          height: 100%;
          padding: 44px 48px 40px;
        }


        /* Illustration container */
        .illus-area {
          flex: 1;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* Dashboard window */
        .dash-window {
          width: 100%;
          max-width: 420px;
          background: linear-gradient(160deg, rgba(124,58,237,0.1) 0%, rgba(10,8,30,0.7) 60%);
          border: 1px solid rgba(124,58,237,0.28);
          border-radius: 18px;
          overflow: hidden;
          backdrop-filter: blur(12px);
          box-shadow:
            0 0 0 1px rgba(124,58,237,0.1) inset,
            0 28px 72px rgba(0,0,0,0.5),
            0 0 80px rgba(124,58,237,0.12);
        }

        .win-chrome {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 10px 14px;
          background: rgba(124,58,237,0.08);
          border-bottom: 1px solid rgba(124,58,237,0.15);
        }
        .dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
        .dot.r { background:#ff5f57; }
        .dot.y { background:#febc2e; }
        .dot.g { background:#28c840; }
        .win-title {
          margin-left: 8px;
          font-size: 11px; font-weight: 600;
          color: rgba(167,139,250,0.7);
          letter-spacing: 0.02em;
        }

        .chart-svg { width: 100%; display: block; padding: 12px 8px 8px; }

        /* Bar grow animation */
        .bar {
          transform-origin: bottom;
          transform-box: fill-box;
          animation: barGrow 0.7s cubic-bezier(0.34,1.56,0.64,1) both;
        }
        @keyframes barGrow {
          from { transform: scaleY(0); opacity: 0; }
          to   { transform: scaleY(1); opacity: 1; }
        }

        /* Trend line draw */
        .trend-line {
          stroke-dasharray: 600;
          stroke-dashoffset: 600;
          animation: drawLine 1.4s ease forwards;
          animation-delay: 0.9s;
        }
        @keyframes drawLine {
          to { stroke-dashoffset: 0; }
        }

        /* Dot pulse */
        .dot-pulse {
          animation: pulse 2.5s ease-out infinite;
        }
        @keyframes pulse {
          0%   { r: 3; opacity: 0.6; }
          70%  { r: 9; opacity: 0; }
          100% { r: 9; opacity: 0; }
        }

        /* Floating metric cards */
        .float-card {
          position: absolute;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 11px 15px;
          background: rgba(10,8,30,0.9);
          border: 1px solid rgba(35,242,152,0.18);
          border-radius: 14px;
          backdrop-filter: blur(16px);
          box-shadow:
            0 8px 32px rgba(0,0,0,0.5),
            0 0 0 1px rgba(35,242,152,0.04) inset,
            0 0 20px rgba(0,179,255,0.07);
          white-space: nowrap;
        }
        .fc-1 { top: 4%;  left: -4%; }
        .fc-2 { top: 4%;  right: -4%; }
        .fc-3 { bottom: 8%; left: -4%; }

        .fc-icon {
          width: 32px; height: 32px;
          border-radius: 9px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          border: 1px solid rgba(255,255,255,0.07);
        }
        .fc-val  { font-size: 14px; font-weight: 800; color: #fff; letter-spacing: -0.02em; }
        .fc-lbl  { font-size: 10px; color: rgba(255,255,255,0.38); margin-top: 1px; }
        .fc-badge {
          font-size: 10px; font-weight: 700;
          padding: 3px 9px; border-radius: 100px;
        }
        .fc-badge.green {
          color: #23f298; background: rgba(35,242,152,0.12);
          border: 1px solid rgba(35,242,152,0.22);
          box-shadow: 0 0 8px rgba(35,242,152,0.12);
        }
        .fc-badge.blue  {
          color: #00b3ff; background: rgba(0,179,255,0.12);
          border: 1px solid rgba(0,179,255,0.22);
          box-shadow: 0 0 8px rgba(0,179,255,0.12);
        }

        /* Notification bubble */
        .notif-bubble {
          position: absolute;
          bottom: 8%;
          right: -4%;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 9px 15px;
          background: rgba(10,8,30,0.92);
          border: 1px solid rgba(35,242,152,0.3);
          border-radius: 100px;
          backdrop-filter: blur(16px);
          box-shadow: 0 4px 24px rgba(35,242,152,0.15), 0 0 0 1px rgba(35,242,152,0.06) inset;
        }
        .notif-dot {
          width: 7px; height: 7px; border-radius: 50%;
          background: #23f298;
          box-shadow: 0 0 8px #23f298, 0 0 16px rgba(35,242,152,0.4);
          flex-shrink: 0;
          animation: blink 1.6s ease infinite;
        }
        @keyframes blink {
          0%,100% { opacity: 1; }
          50%      { opacity: 0.2; }
        }
        .notif-text {
          font-size: 11.5px; color: rgba(255,255,255,0.75);
        }
        .notif-text strong { color: #23f298; }

        /* Stats */
        .stats-row {
          display: flex;
          gap: 10px;
          padding-top: 20px;
          margin-top: 20px;
          border-top: 1px solid rgba(35,242,152,0.1);
        }
        .stat-item { flex: 1; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
        .stat-pill {
          display: flex; align-items: center; gap: 6px;
          padding: 6px 12px;
          border-radius: 100px;
          border: 1px solid;
          backdrop-filter: blur(8px);
        }
        .stat-icon { display: flex; align-items: center; flex-shrink: 0; }
        .stat-val {
          font-size: 15px; font-weight: 800;
          letter-spacing: -0.03em;
          line-height: 1;
        }
        .stat-lbl {
          display: block;
          font-size: 9.5px; color: rgba(255,255,255,0.35);
          text-transform: uppercase; letter-spacing: 0.06em;
          padding-left: 4px;
        }

        /* ════ RIGHT ════ */
        .login-right {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #fafafa;
          padding: 48px 24px;
          position: relative;
        }
        .right-glow {
          position: absolute; top: 0; right: 0;
          width: 300px; height: 300px;
          background: radial-gradient(circle at top right, rgba(124,58,237,0.07) 0%, transparent 70%);
          pointer-events: none;
        }

        .form-card {
          width: 100%; max-width: 400px;
          background: #fff;
          border-radius: 20px;
          border: 1px solid #e8eaf0;
          padding: 44px 40px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04), 0 8px 32px rgba(0,0,0,0.07);
        }

        .form-logo  { margin-bottom: 36px; }

        .form-heading { margin-bottom: 32px; }
        .form-heading h2 {
          font-size: 26px; font-weight: 800;
          color: #0f172a; letter-spacing: -0.04em;
          line-height: 1.2; margin-bottom: 6px;
        }
        .form-heading p {
          font-size: 13.5px; color: #64748b; line-height: 1.5;
        }

        .login-form { display: flex; flex-direction: column; gap: 20px; }

        .field { display: flex; flex-direction: column; gap: 7px; }
        .field label { font-size: 12.5px; font-weight: 600; color: #374151; }
        .field-top { display: flex; justify-content: space-between; align-items: center; }

        .input-wrap { position: relative; }
        .input {
          width: 100%; padding: 11px 14px;
          font-size: 14px; font-family: inherit;
          color: #0f172a; background: #f8fafc;
          border: 1.5px solid #e2e8f0; border-radius: 10px;
          outline: none; display: block;
          transition: border-color 0.15s, box-shadow 0.15s, background 0.15s;
        }
        .input::placeholder { color: #a0aec0; }
        .input:focus {
          border-color: #7c3aed;
          box-shadow: 0 0 0 3.5px rgba(124,58,237,0.1);
          background: #fff;
        }

        .eye-btn {
          position: absolute; right: 12px; top: 50%;
          transform: translateY(-50%);
          background: none; border: none; cursor: pointer;
          color: #94a3b8; display: flex; align-items: center; padding: 0;
        }
        .eye-btn:hover { color: #64748b; }

        .forgot-btn {
          font-size: 12px; font-weight: 600; color: #7c3aed;
          background: none; border: none; cursor: pointer;
          padding: 0; font-family: inherit;
        }
        .forgot-btn:hover { color: #6d28d9; }

        .submit-btn {
          width: 100%; padding: 13px 24px;
          font-size: 14px; font-weight: 700; font-family: inherit;
          color: #fff; background: rgba(124,58,237,0.38);
          border: none; border-radius: 10px; cursor: not-allowed;
          display: flex; align-items: center; justify-content: center; gap: 8px;
          margin-top: 4px;
          transition: box-shadow 0.2s, background 0.2s;
        }
        .submit-btn.active {
          background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%);
          box-shadow: 0 4px 18px rgba(124,58,237,0.35);
          cursor: pointer;
        }
        .submit-btn.active:hover { box-shadow: 0 6px 24px rgba(124,58,237,0.42); }

        .spinner {
          width: 18px; height: 18px; border-radius: 50%;
          border: 2px solid rgba(255,255,255,0.28);
          border-top-color: #fff;
          animation: spin 0.65s linear infinite;
          display: inline-block; flex-shrink: 0;
        }

        /* Demo credentials */
        .demo-creds {
          margin-top: 20px;
          padding: 14px 16px;
          background: #f8f7ff;
          border: 1px dashed #c4b5fd;
          border-radius: 10px;
        }
        .demo-label {
          display: block;
          font-size: 10.5px; font-weight: 700;
          text-transform: uppercase; letter-spacing: 0.07em;
          color: #7c3aed; margin-bottom: 10px;
        }
        .demo-list { display: flex; flex-direction: column; gap: 6px; }
        .demo-item {
          display: flex; align-items: center; justify-content: space-between;
          padding: 7px 10px;
          background: #fff; border: 1px solid #e9e3ff;
          border-radius: 7px; cursor: pointer;
          font-family: inherit; text-align: left;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .demo-item:hover {
          border-color: #7c3aed;
          box-shadow: 0 0 0 2.5px rgba(124,58,237,0.1);
        }
        .demo-role {
          font-size: 11.5px; font-weight: 700; color: #5b21b6;
          min-width: 60px;
        }
        .demo-email { font-size: 11.5px; color: #64748b; font-family: monospace; }

        .footer-link {
          margin-top: 24px; text-align: center;
          font-size: 13px; color: #94a3b8;
        }
        .footer-link a {
          color: #7c3aed; font-weight: 700; text-decoration: none;
        }
        .footer-link a:hover { color: #6d28d9; }

        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── Responsive ── */
        @media (min-width: 1024px) {
          .login-left { display: flex; flex-direction: column; }
          .login-right { background: #fff; }
          .form-card { border: none; box-shadow: none; padding: 0; background: transparent; }
        }
        @media (max-width: 480px) {
          .form-card { padding: 32px 24px; }
        }
      `}</style>
    </div>
  );
}
