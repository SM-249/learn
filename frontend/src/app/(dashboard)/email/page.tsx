'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  Mail, Plus, Trash2, Send, Eye, X, FileText,
  AlertCircle, Search,
  Building2, Globe, Phone, MapPin, CheckCircle2,
  Star, Sparkles, BarChart2, Layers, UserCheck, ChevronDown,
} from 'lucide-react';
import { useState, useMemo, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

/* ─── Brand constants ───────────────── */
const BRAND = {
  name:     'Haftusaar',
  tagline:  'Boost Your Online Visibility with Complete Web Development and Digital Marketing Services',
  taglineShort: 'Web Development & Digital Marketing',
  subline:  'Stunning web design, seamless development, impactful branding, and expert digital marketing - transform your vision into a thriving online success.',
  email:    'info@haftusaar.com',
  email2:   'haftusaar@gmail.com',
  phone:    '+91 6382008564',
  address:  '2nd Floor, Elumalai St, West Tambaram, Chennai, Tamil Nadu 600045',
  website:  'https://haftusaar.com',
  facebook: 'https://www.facebook.com/haftusaarpage/',
  instagram:'https://www.instagram.com/haftusaar/',
  linkedin: 'https://www.linkedin.com/company/haftusaar/',
  twitter:  'https://x.com/haftusaar',
  rating:   '4.1',
  reviews:  '142',
  /* Brand colors */
  dark:     '#080f2c',
  orange:   '#ffa42f',
  red:      '#fd3246',
  green:    '#07c07e',
  gradient: 'linear-gradient(135deg, #080f2c 0%, #121b4a 100%)',
  accent:   '#ffa42f',
  accent2:  '#fd3246',
  /* Logos - confirmed 200×40 (logo) and 432×40 (white-logo) */
  logo:     'https://haftusaar.com/assets/img/logo/logo.png',
  logoW:    'https://haftusaar.com/assets/img/logo/white-logo.png',
  logoW_w:  324, /* width at 30px height: 432/40*30 */
  logo_w:   150, /* width at 30px height: 200/40*30 */
};

/* ─── Services (from haftusaar.com) ── */
const SERVICES = [
  { icon:'monitor', title:'Web Design',      desc:'HTML · CSS · JS · Responsive'   },
  { icon:'code',    title:'Web Development', desc:'React · Node · PHP · Dynamic'   },
  { icon:'bag',     title:'CMS & Ecommerce', desc:'WordPress · Shopify · WooCommerce'},
  { icon:'star',    title:'Branding Design', desc:'Logo · Cards · Brand Identity'  },
  { icon:'chart',   title:'Digital Marketing',desc:'SEO · SMM · PPC · Analytics'   },
];

/* ─── Types ── */
type TemplateType = 'WELCOME'|'QUOTE'|'INVOICE'|'FOLLOW_UP'|'NEWSLETTER'|'CUSTOM';
type Tab = 'templates'|'compose'|'logs';

const TYPE_CFG: Record<TemplateType,{label:string;color:string;bg:string;desc:string;ik:string}> = {
  WELCOME:    {label:'Welcome',    color:'#ffa42f',bg:'#fff7ed',desc:'Greet new clients',    ik:'zap'    },
  QUOTE:      {label:'Proposal',   color:'#0891b2',bg:'#e0f2fe',desc:'Send proposals',       ik:'send'   },
  INVOICE:    {label:'Invoice',    color:'#07c07e',bg:'#d1fae5',desc:'Request payment',      ik:'chart'  },
  FOLLOW_UP:  {label:'Follow Up',  color:'#fd3246',bg:'#fff1f2',desc:'Nurture leads',        ik:'clock'  },
  NEWSLETTER: {label:'Newsletter', color:'#7c3aed',bg:'#ede9fe',desc:'Updates & promos',     ik:'globe'  },
  CUSTOM:     {label:'Custom',     color:'#080f2c',bg:'#f1f5f9',desc:'Any communication',    ik:'monitor'},
};

/* ══════════════════════════════════════════
   EMAIL HTML - STRIPE / LINEAR QUALITY
   ══════════════════════════════════════════ */

/* SVG social icons */
const _FB = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="14" height="14" fill="white"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>`;
const _IG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="14" height="14" fill="white"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>`;
const _LI = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="14" height="14" fill="white"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>`;
const _X  = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="14" height="14" fill="white"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`;

/* SVG service icons - stroke style */
function ico(type: string, clr = '#ffa42f', sz = 20): string {
  const a = `width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"`;
  const s = `stroke="${clr}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`;
  const m: Record<string,string> = {
    monitor:`<svg ${a}><rect x="2" y="3" width="20" height="14" rx="2" ${s}/><path d="M8 21h8M12 17v4" ${s}/></svg>`,
    code:   `<svg ${a}><polyline points="16 18 22 12 16 6" ${s}/><polyline points="8 6 2 12 8 18" ${s}/></svg>`,
    bag:    `<svg ${a}><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" ${s}/><line x1="3" y1="6" x2="21" y2="6" ${s}/><path d="M16 10a4 4 0 01-8 0" ${s}/></svg>`,
    star:   `<svg ${a}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" ${s}/></svg>`,
    chart:  `<svg ${a}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" ${s}/><polyline points="17 6 23 6 23 12" ${s}/></svg>`,
    target: `<svg ${a}><circle cx="12" cy="12" r="10" ${s}/><circle cx="12" cy="12" r="6" ${s}/><circle cx="12" cy="12" r="2" ${s}/></svg>`,
    check:  `<svg ${a}><polyline points="20 6 9 17 4 12" ${s}/></svg>`,
    zap:    `<svg ${a}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" ${s}/></svg>`,
    clock:  `<svg ${a}><circle cx="12" cy="12" r="10" ${s}/><polyline points="12 6 12 12 16 14" ${s}/></svg>`,
    globe:  `<svg ${a}><circle cx="12" cy="12" r="10" ${s}/><line x1="2" y1="12" x2="22" y2="12" ${s}/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" ${s}/></svg>`,
    shield: `<svg ${a}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" ${s}/></svg>`,
    send:   `<svg ${a}><line x1="22" y1="2" x2="11" y2="13" ${s}/><polygon points="22 2 15 22 11 13 2 9 22 2" ${s}/></svg>`,
  };
  return m[type] || m.send;
}

/* Brand mark - real logo image with text fallback
   white-logo.png: 432×40 → at 28px tall = 302px wide
   logo.png:       200×40 → at 28px tall = 140px wide */
function bMark(onDark = false): string {
  const logoUrl = onDark ? BRAND.logoW : BRAND.logo;
  /* scale to 28px height */
  const w = onDark ? 302 : 140;
  const nClr = onDark ? '#ffffff' : '#080f2c';
  return `<!--[if mso]><table cellpadding="0" cellspacing="0" border="0"><tr>
    <td style="vertical-align:middle;font-size:17px;font-weight:900;color:${nClr};font-family:Arial,sans-serif;letter-spacing:-0.3px;">Haftusaar</td>
  </tr></table><![endif]-->
<!--[if !mso]><!-->
<img src="${logoUrl}" alt="Haftusaar" height="28" width="${w}" style="display:block;height:28px;width:${w}px;border:0;outline:none;text-decoration:none;max-width:${w}px;" />
<!--<![endif]-->`;
}

/* Social icons */
function socials(co: any): string {
  return [
    {h:co?.facebook||BRAND.facebook,  svg:_FB, bg:'#1877f2'},
    {h:co?.instagram||BRAND.instagram,svg:_IG, bg:'linear-gradient(135deg,#f09433,#e6683c,#dc2743,#bc1888)'},
    {h:co?.linkedin||BRAND.linkedin,  svg:_LI, bg:'#0a66c2'},
    {h:co?.twitter||BRAND.twitter,    svg:_X,  bg:'#000'},
  ].map(s=>`<a href="${s.h}" style="display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:7px;background:${s.bg};margin:0 2px;">${s.svg}</a>`).join('');
}

/* Stars */
function stars(n=BRAND.rating):string{
  const f=Math.round(parseFloat(n));
  return Array.from({length:5},(_,i)=>`<span style="color:${i<f?'#ffa42f':'rgba(255,255,255,0.15)'};font-size:12px;">★</span>`).join('');
}

/* ── Shared footer ── */
function sharedFooter(co:any):string{
  const nm=co?.name||BRAND.name, yr=new Date().getFullYear();
  return `<table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#080f2c;">
  <tr><td style="padding:28px 40px 20px;border-bottom:1px solid rgba(255,255,255,0.08);">
    <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      <td style="vertical-align:middle;">
        <a href="${co?.website||BRAND.website}" style="text-decoration:none;display:inline-block;">
          <img src="${BRAND.logoW}" alt="${nm}" height="24" width="259" style="display:block;height:24px;width:259px;max-width:259px;border:0;outline:none;" />
        </a>
      </td>
      <td style="text-align:right;vertical-align:middle;">${socials(co||{})}</td>
    </tr></table>
  </td></tr>
  <tr><td style="padding:20px 40px;">
    <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      <td style="vertical-align:top;width:34%;padding-right:14px;">
        <div style="font-size:9px;font-weight:700;color:#ffa42f;text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:8px;">Services</div>
        ${['Web Design (Static)','Web Development','CMS & Ecommerce','Branding Design','Digital Marketing'].map(s=>`<div style="font-size:11px;color:rgba(255,255,255,0.35);padding:2px 0;font-family:Arial,sans-serif;">${s}</div>`).join('')}
      </td>
      <td style="vertical-align:top;width:34%;padding-right:14px;">
        <div style="font-size:9px;font-weight:700;color:#ffa42f;text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:8px;">Contact</div>
        <div style="font-size:11px;color:rgba(255,255,255,0.35);line-height:1.9;font-family:Arial,sans-serif;">${co?.phone||BRAND.phone}<br/>${co?.email||BRAND.email}<br/>${co?.address||BRAND.address}</div>
        <div style="margin-top:8px;"><a href="${co?.website||BRAND.website}" style="font-size:10px;color:#ffa42f;text-decoration:none;font-family:Arial,sans-serif;font-weight:600;">haftusaar.com</a></div>
      </td>
      <td style="vertical-align:top;width:32%;text-align:center;">
        <div style="font-size:9px;font-weight:700;color:#ffa42f;text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:8px;">Rating</div>
        <div style="font-size:26px;font-weight:900;color:#fff;font-family:Arial,sans-serif;line-height:1;">${BRAND.rating}</div>
        <div style="margin:4px 0;">${stars()}</div>
        <div style="font-size:10px;color:rgba(255,255,255,0.28);font-family:Arial,sans-serif;">${BRAND.reviews} reviews</div>
        <div style="margin-top:10px;"><a href="${co?.website||BRAND.website}" style="display:inline-block;padding:7px 16px;background:#ffa42f;border-radius:6px;font-size:10px;font-weight:700;color:#080f2c;text-decoration:none;font-family:Arial,sans-serif;">Visit Website →</a></div>
      </td>
    </tr></table>
  </td></tr>
  <tr><td style="padding:12px 40px;border-top:1px solid rgba(255,255,255,0.05);text-align:center;">
    <span style="font-size:10px;color:rgba(255,255,255,0.18);font-family:Arial,sans-serif;">© ${yr} ${nm}. All rights reserved.</span>
    &nbsp;&nbsp;<a href="#" style="font-size:10px;color:rgba(255,255,255,0.22);text-decoration:none;font-family:Arial,sans-serif;">Privacy</a>&nbsp;·&nbsp;<a href="#" style="font-size:10px;color:rgba(255,255,255,0.22);text-decoration:none;font-family:Arial,sans-serif;">Unsubscribe</a>
  </td></tr>
  </table>`;
}

/* ── Shared email wrapper ── */
const BASE_STYLE=`*{margin:0;padding:0;box-sizing:border-box;}body{background:#f1f3f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;}table{border-collapse:collapse;}`;

function wrap(rows:string):string{
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><style>${BASE_STYLE}</style></head><body>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f1f3f8;min-height:100vh;">
<tr><td align="center" style="padding:32px 16px;">
<table cellpadding="0" cellspacing="0" border="0" width="600" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.06),0 12px 32px rgba(0,0,0,0.06);">
${rows}
</table>
</td></tr></table></body></html>`;
}

/* ── Top header row ── */
function hdr(co:any, pill?:{text:string,bg:string,clr:string}):string{
  const website = co?.website || BRAND.website;
  return `<tr><td style="padding:0;background:#080f2c;">
    <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      <td style="padding:20px 36px;vertical-align:middle;">
        <a href="${website}" style="text-decoration:none;display:inline-block;">
          <img src="${BRAND.logoW}" alt="Haftusaar" height="28" width="302" style="display:block;height:28px;width:302px;max-width:302px;border:0;outline:none;text-decoration:none;" />
        </a>
      </td>
      <td style="padding:20px 36px 20px 0;text-align:right;vertical-align:middle;">
        ${pill
          ? `<span style="display:inline-block;padding:5px 14px;background:${pill.bg};border-radius:20px;font-size:10px;font-weight:700;color:${pill.clr};letter-spacing:0.08em;text-transform:uppercase;font-family:Arial,sans-serif;">${pill.text}</span>`
          : `<span style="font-size:10px;color:rgba(255,255,255,0.4);font-family:Arial,sans-serif;white-space:nowrap;letter-spacing:0.01em;">${BRAND.taglineShort}</span>`
        }
      </td>
    </tr></table>
    <div style="height:3px;background:linear-gradient(90deg,#ffa42f 0%,#fd3246 50%,#7c3aed 100%);"></div>
  </td></tr>`;
}

/* ══════════════════════════════════════════
   TEMPLATE BUILDERS
   ══════════════════════════════════════════ */

/* ── WELCOME ── */
function buildWelcomeHtml(template:any,co:any):string{
  const nm=co?.name||BRAND.name;
  return wrap(`
  ${hdr(co)}
  <!-- HERO -->
  <tr><td style="background:linear-gradient(150deg,#080f2c 0%,#0f1e4a 50%,#16275e 100%);padding:56px 48px;position:relative;overflow:hidden;">
    <div style="position:absolute;top:-40px;right:-40px;width:200px;height:200px;border-radius:50%;background:rgba(255,164,47,0.07);"></div>
    <div style="position:absolute;bottom:-60px;left:-20px;width:180px;height:180px;border-radius:50%;background:rgba(255,164,47,0.04);"></div>
    <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      <td style="vertical-align:middle;">
        <div style="display:inline-block;padding:5px 14px;background:rgba(255,164,47,0.15);border:1px solid rgba(255,164,47,0.3);border-radius:30px;font-size:10px;font-weight:700;color:#ffa42f;letter-spacing:0.12em;text-transform:uppercase;font-family:Arial,sans-serif;margin-bottom:20px;">Welcome Aboard ✦</div>
        <div style="font-size:36px;font-weight:900;color:#ffffff;line-height:1.12;letter-spacing:-1px;font-family:Arial,sans-serif;margin-bottom:14px;">Hi {{client_name}},<br/>we&rsquo;re glad you&rsquo;re here.</div>
        <div style="font-size:14px;color:rgba(255,255,255,0.48);line-height:1.7;font-family:Arial,sans-serif;max-width:360px;">${BRAND.subline}</div>
      </td>
      <td style="width:130px;text-align:center;vertical-align:middle;">
        <svg width="110" height="110" viewBox="0 0 110 110" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="55" cy="55" r="54" stroke="rgba(255,164,47,0.12)" stroke-width="1.5"/>
          <circle cx="55" cy="55" r="38" stroke="rgba(255,164,47,0.08)" stroke-width="1"/>
          <rect x="14" y="76" width="16" height="34" rx="3" fill="rgba(255,164,47,0.2)"/>
          <rect x="34" y="60" width="16" height="50" rx="3" fill="rgba(255,164,47,0.35)"/>
          <rect x="54" y="42" width="16" height="68" rx="3" fill="rgba(255,164,47,0.55)"/>
          <rect x="74" y="24" width="16" height="86" rx="3" fill="#ffa42f"/>
          <circle cx="82" cy="20" r="5" fill="#ffffff"/>
          <path d="M88 14l8-8M96 14h-8V6" stroke="#ffa42f" stroke-width="1.8" stroke-linecap="round" fill="none"/>
        </svg>
      </td>
    </tr></table>
  </td></tr>

  <!-- BODY -->
  <tr><td style="padding:44px 48px 12px;background:#ffffff;">
    <p style="font-size:15px;color:#374151;line-height:1.9;font-family:Arial,sans-serif;margin:0 0 32px;">${template.body||`Thank you for choosing <strong style="color:#080f2c;">${nm}</strong>. We specialise in affordable web development and digital marketing services that deliver real value &mdash; on time, within budget, and with complete transparency.`}</p>
    <table cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="padding-right:10px;"><a href="{{action_url}}" style="display:inline-block;background:#ffa42f;color:#080f2c;text-decoration:none;padding:15px 36px;border-radius:8px;font-size:14px;font-weight:800;font-family:Arial,sans-serif;letter-spacing:-0.2px;">Get Started →</a></td>
      <td><a href="${co?.website||BRAND.website}" style="display:inline-block;background:#f8fafc;color:#374151;text-decoration:none;padding:15px 22px;border-radius:8px;font-size:13px;font-weight:600;font-family:Arial,sans-serif;border:1.5px solid #e2e8f0;">Explore Services</a></td>
    </tr></table>
    <div style="margin-top:18px;font-size:12px;color:#94a3b8;font-family:Arial,sans-serif;">Questions? <a href="tel:${BRAND.phone}" style="color:#ffa42f;font-weight:700;text-decoration:none;">${BRAND.phone}</a></div>
  </td></tr>

  <!-- DIVIDER -->
  <tr><td style="padding:28px 48px 0;"><div style="height:1px;background:#f1f5f9;"></div></td></tr>

  <!-- SERVICES GRID -->
  <tr><td style="padding:28px 48px 36px;background:#f8fafc;">
    <div style="font-size:10px;font-weight:700;color:#ffa42f;text-transform:uppercase;letter-spacing:0.14em;font-family:Arial,sans-serif;margin-bottom:5px;">What We Offer</div>
    <div style="font-size:18px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:20px;letter-spacing:-0.3px;">Our Core Services</div>
    <table cellpadding="0" cellspacing="0" border="0" width="100%">
      <tr>${SERVICES.slice(0,3).map((s,i)=>{
        const bgs=['#fff7ed','#f0fdf4','#eff6ff'];
        const cls=['#ea580c','#16a34a','#2563eb'];
        return `<td width="33%" style="padding:0 5px 10px;vertical-align:top;">
          <div style="background:#fff;border-radius:10px;padding:16px 14px;border:1px solid #e8eef4;border-top:2.5px solid ${cls[i]};">
            <div style="margin-bottom:8px;">${ico(s.icon,cls[i],20)}</div>
            <div style="font-size:12px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:3px;">${s.title}</div>
            <div style="font-size:11px;color:#94a3b8;font-family:Arial,sans-serif;line-height:1.5;">${s.desc}</div>
          </div>
        </td>`;}).join('')}</tr>
      <tr><td colspan="3" style="height:6px;"></td></tr>
      <tr>
        ${SERVICES.slice(3).map((s,i)=>{
          const cls=['#9333ea','#0d9488'];const bgs=['#fdf4ff','#f0fdfa'];
          return `<td width="33%" style="padding:0 5px 10px;vertical-align:top;">
            <div style="background:#fff;border-radius:10px;padding:16px 14px;border:1px solid #e8eef4;border-top:2.5px solid ${cls[i]};">
              <div style="margin-bottom:8px;">${ico(s.icon,cls[i],20)}</div>
              <div style="font-size:12px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:3px;">${s.title}</div>
              <div style="font-size:11px;color:#94a3b8;font-family:Arial,sans-serif;line-height:1.5;">${s.desc}</div>
            </div>
          </td>`;}).join('')}
        <td width="33%" style="padding:0 5px 10px;vertical-align:top;">
          <div style="background:linear-gradient(135deg,#080f2c,#16275e);border-radius:10px;padding:16px 14px;text-align:center;">
            <div style="font-size:11px;font-weight:700;color:#ffa42f;font-family:Arial,sans-serif;margin-bottom:6px;">15% Off</div>
            <div style="font-size:10px;color:rgba(255,255,255,0.6);font-family:Arial,sans-serif;margin-bottom:10px;">Startup Offer</div>
            <a href="${BRAND.website}/pricing" style="display:inline-block;background:#ffa42f;color:#080f2c;text-decoration:none;padding:7px 14px;border-radius:6px;font-size:10px;font-weight:800;font-family:Arial,sans-serif;">View Plans</a>
          </div>
        </td>
      </tr>
    </table>
  </td></tr>

  <!-- BADGE BAR -->
  <tr><td style="background:#080f2c;padding:16px 48px;">
    <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      ${[{i:'check',t:'No Hidden Fees'},{i:'clock',t:'On-Time Delivery'},{i:'zap',t:'24/7 Support'},{i:'globe',t:'500+ Projects'}].map(p=>`
      <td style="text-align:center;"><table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr>
        <td style="padding-right:5px;vertical-align:middle;">${ico(p.i,'#ffa42f',12)}</td>
        <td style="font-size:10px;font-weight:700;color:rgba(255,255,255,0.75);font-family:Arial,sans-serif;white-space:nowrap;">${p.t}</td>
      </tr></table></td>`).join('')}
    </tr></table>
  </td></tr>
  <tr><td>${sharedFooter(co||{})}</td></tr>`);
}

/* ── QUOTE / PROPOSAL ── */
function buildQuoteHtml(template:any,co:any):string{
  const nm=co?.name||BRAND.name;
  return wrap(`
  ${hdr(co,{text:'Proposal',bg:'rgba(56,189,248,0.12)',clr:'#0891b2'})}
  <!-- HERO -->
  <tr><td style="background:linear-gradient(150deg,#080f2c 0%,#0c1d3e 55%,#102650 100%);padding:50px 48px;position:relative;overflow:hidden;">
    <div style="position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,0.03) 1px,transparent 1px);background-size:24px 24px;"></div>
    <div style="position:absolute;top:0;right:0;width:200px;height:200px;background:radial-gradient(circle at top right,rgba(56,189,248,0.08),transparent 70%);"></div>
    <div style="font-size:10px;font-weight:700;color:#38bdf8;text-transform:uppercase;letter-spacing:0.14em;font-family:Arial,sans-serif;margin-bottom:14px;">Project Proposal</div>
    <div style="font-size:34px;font-weight:900;color:#fff;line-height:1.15;letter-spacing:-0.8px;font-family:Arial,sans-serif;margin-bottom:10px;">Dear {{client_name}},</div>
    <div style="font-size:14px;color:rgba(255,255,255,0.42);font-family:Arial,sans-serif;max-width:380px;line-height:1.6;">We&rsquo;ve crafted a custom solution tailored specifically for your business goals.</div>
    <div style="margin-top:24px;display:inline-block;background:rgba(56,189,248,0.1);border:1px solid rgba(56,189,248,0.22);border-radius:8px;padding:12px 18px;">
      <div style="font-size:9px;color:rgba(255,255,255,0.38);text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;margin-bottom:3px;">Reference No.</div>
      <div style="font-size:20px;font-weight:900;color:#38bdf8;font-family:Arial,sans-serif;letter-spacing:-0.3px;">#{{reference_number}}</div>
      <div style="font-size:10px;color:rgba(255,255,255,0.28);margin-top:3px;font-family:Arial,sans-serif;">{{date}}</div>
    </div>
  </td></tr>

  <!-- BODY -->
  <tr><td style="padding:40px 48px 28px;">
    <p style="font-size:15px;color:#374151;line-height:1.9;font-family:Arial,sans-serif;margin:0 0 28px;">${template.body||`Thank you for considering <strong style="color:#080f2c;">${nm}</strong>. We&rsquo;ve prepared this proposal tailored specifically for your business. Our commitment to transparency means zero hidden costs &mdash; what you see is exactly what you pay.`}</p>

    <!-- Project breakdown -->
    <div style="border-radius:10px;overflow:hidden;border:1px solid #e8eef4;">
      <div style="background:#080f2c;padding:12px 20px;"><span style="font-size:9px;font-weight:700;color:rgba(255,255,255,0.55);text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;">Project Breakdown</span></div>
      ${[['Project Name','{{project_name}}'],['Scope of Work','{{scope}}'],['Timeline','{{timeline}}'],['Total Investment','{{budget}}']].map(([l,v],i)=>`
      <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${i%2?'#f8fafc':'#fff'};border-bottom:1px solid #f1f5f9;">
        <tr><td style="padding:13px 20px;font-size:13px;color:#64748b;font-family:Arial,sans-serif;">${l}</td>
            <td style="padding:13px 20px;font-size:13px;color:#080f2c;font-weight:700;text-align:right;font-family:Arial,sans-serif;">${v}</td></tr>
      </table>`).join('')}
    </div>
  </td></tr>

  <!-- WHY US -->
  <tr><td style="padding:0 48px 32px;">
    <div style="background:#f8fafc;border-radius:12px;padding:24px 20px;border:1px solid #e8eef4;">
      <div style="font-size:13px;font-weight:800;color:#080f2c;text-align:center;font-family:Arial,sans-serif;margin-bottom:20px;letter-spacing:-0.2px;">Why Choose ${nm}?</div>
      <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
        ${[{i:'shield',t:'Transparent',d:'Zero hidden costs'},{i:'zap',t:'Results-Driven',d:'ROI-focused work'},{i:'star',t:'4.1★ Rated',d:'142 happy clients'},{i:'code',t:'Modern Stack',d:'React · Node · PHP'}].map(c=>`
        <td style="text-align:center;vertical-align:top;padding:0 6px;">
          <div style="width:38px;height:38px;background:#fff;border:1.5px solid #e8eef4;border-radius:10px;margin:0 auto 8px;line-height:38px;text-align:center;">${ico(c.i,'#ffa42f',17)}</div>
          <div style="font-size:11px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:2px;">${c.t}</div>
          <div style="font-size:10px;color:#94a3b8;font-family:Arial,sans-serif;">${c.d}</div>
        </td>`).join('')}
      </tr></table>
    </div>
  </td></tr>

  <!-- CTAs -->
  <tr><td style="padding:0 48px 44px;">
    <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      <td style="padding-right:8px;"><a href="{{accept_url}}" style="display:block;background:#ffa42f;color:#080f2c;text-decoration:none;padding:15px;border-radius:8px;font-size:14px;font-weight:800;text-align:center;font-family:Arial,sans-serif;">Accept Proposal ✓</a></td>
      <td style="padding-left:8px;"><a href="{{discuss_url}}" style="display:block;background:#f8fafc;color:#374151;text-decoration:none;padding:15px;border-radius:8px;font-size:14px;font-weight:600;text-align:center;border:1.5px solid #e8eef4;font-family:Arial,sans-serif;">Schedule a Call →</a></td>
    </tr></table>
    <div style="margin-top:14px;font-size:12px;color:#94a3b8;font-family:Arial,sans-serif;text-align:center;">Questions? <a href="tel:${BRAND.phone}" style="color:#ffa42f;font-weight:700;text-decoration:none;">${BRAND.phone}</a></div>
  </td></tr>
  <tr><td>${sharedFooter(co||{})}</td></tr>`);
}

/* ── INVOICE ── */
function buildInvoiceHtml(template:any,co:any):string{
  const nm=co?.name||BRAND.name;
  return wrap(`
  ${hdr(co,{text:'Tax Invoice',bg:'rgba(7,192,126,0.12)',clr:'#059669'})}
  <!-- INVOICE HERO -->
  <tr><td style="background:#080f2c;padding:40px 48px;position:relative;overflow:hidden;">
    <div style="position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,#07c07e,#ffa42f,#fd3246);"></div>
    <div style="position:absolute;bottom:0;right:0;width:180px;height:180px;background:radial-gradient(circle at bottom right,rgba(7,192,126,0.06),transparent 70%);"></div>
    <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      <td style="vertical-align:middle;">
        <div style="font-size:10px;font-weight:700;color:#07c07e;text-transform:uppercase;letter-spacing:0.14em;font-family:Arial,sans-serif;margin-bottom:8px;">Invoice</div>
        <div style="font-size:36px;font-weight:900;color:#ffffff;letter-spacing:-1px;font-family:Arial,sans-serif;line-height:1;">#{{invoice_number}}</div>
        <div style="font-size:12px;color:rgba(255,255,255,0.32);font-family:Arial,sans-serif;margin-top:8px;">{{date}}</div>
      </td>
      <td style="text-align:right;vertical-align:middle;">
        <div style="background:rgba(7,192,126,0.1);border:1px solid rgba(7,192,126,0.22);border-radius:12px;padding:16px 20px;display:inline-block;">
          <div style="font-size:9px;color:rgba(255,255,255,0.36);text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;margin-bottom:5px;">Amount Due</div>
          <div style="font-size:26px;font-weight:900;color:#07c07e;font-family:Arial,sans-serif;letter-spacing:-0.5px;">{{total_amount}}</div>
          <div style="font-size:10px;color:rgba(255,255,255,0.28);margin-top:5px;font-family:Arial,sans-serif;">Due: {{due_date}}</div>
        </div>
      </td>
    </tr></table>
  </td></tr>

  <!-- FROM/TO -->
  <tr><td style="padding:28px 48px;border-bottom:1px solid #f1f5f9;">
    <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      <td width="50%" style="vertical-align:top;padding-right:24px;">
        <div style="font-size:9px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:8px;">From</div>
        <div style="font-size:14px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:5px;">${nm}</div>
        <div style="font-size:12px;color:#64748b;line-height:1.9;font-family:Arial,sans-serif;">${co?.phone||BRAND.phone}<br/>${co?.email||BRAND.email}<br/>${co?.address||BRAND.address}</div>
      </td>
      <td width="50%" style="vertical-align:top;text-align:right;border-left:1px solid #f1f5f9;padding-left:24px;">
        <div style="font-size:9px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:8px;">Bill To</div>
        <div style="font-size:14px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:5px;">{{client_name}}</div>
        <div style="font-size:12px;color:#64748b;font-family:Arial,sans-serif;line-height:1.9;">{{client_company}}<br/>{{client_email}}</div>
      </td>
    </tr></table>
  </td></tr>

  <!-- NOTE -->
  <tr><td style="padding:24px 48px 20px;"><p style="font-size:14px;color:#374151;line-height:1.85;font-family:Arial,sans-serif;margin:0;">${template.body||`Please find your invoice for services rendered. Kindly process payment by the due date. Thank you for your continued trust in <strong style="color:#080f2c;">${nm}</strong>.`}</p></td></tr>

  <!-- LINE ITEMS -->
  <tr><td style="padding:0 48px 28px;">
    <div style="border-radius:10px;overflow:hidden;border:1px solid #e8eef4;">
      <table cellpadding="0" cellspacing="0" border="0" width="100%">
        <tr style="background:#080f2c;">
          <td style="padding:12px 18px;font-size:9px;font-weight:700;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;">Description</td>
          <td style="padding:12px 18px;font-size:9px;font-weight:700;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:0.12em;text-align:center;font-family:Arial,sans-serif;width:60px;">Qty</td>
          <td style="padding:12px 18px;font-size:9px;font-weight:700;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:0.12em;text-align:right;font-family:Arial,sans-serif;width:100px;">Amount</td>
        </tr>
        ${[['{{service_1}}','1','{{amount_1}}'],['{{service_2}}','1','{{amount_2}}']].map(([d,q,a],i)=>`
        <tr style="background:${i%2?'#f8fafc':'#fff'};">
          <td style="padding:14px 18px;font-size:13px;color:#374151;border-bottom:1px solid #f1f5f9;font-family:Arial,sans-serif;">${d}</td>
          <td style="padding:14px 18px;font-size:13px;color:#374151;text-align:center;border-bottom:1px solid #f1f5f9;font-family:Arial,sans-serif;">${q}</td>
          <td style="padding:14px 18px;font-size:13px;font-weight:600;color:#374151;text-align:right;border-bottom:1px solid #f1f5f9;font-family:Arial,sans-serif;">${a}</td>
        </tr>`).join('')}
        <tr style="background:#f0fdf4;">
          <td colspan="2" style="padding:16px 18px;font-size:14px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;">Total Amount Due</td>
          <td style="padding:16px 18px;font-size:22px;font-weight:900;color:#07c07e;text-align:right;font-family:Arial,sans-serif;letter-spacing:-0.5px;">{{total_amount}}</td>
        </tr>
      </table>
    </div>
  </td></tr>

  <!-- PAYMENT DETAILS + CTA -->
  <tr><td style="padding:0 48px 44px;">
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:16px 20px;margin-bottom:22px;">
      <div style="font-size:11px;font-weight:700;color:#15803d;font-family:Arial,sans-serif;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.08em;">Payment Details</div>
      <div style="font-size:12px;color:#374151;font-family:Arial,sans-serif;line-height:1.8;">Bank: <strong>{{bank_name}}</strong> &nbsp;&middot;&nbsp; A/C: <strong>{{account_number}}</strong> &nbsp;&middot;&nbsp; IFSC: <strong>{{ifsc_code}}</strong></div>
    </div>
    <table cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="padding-right:10px;"><a href="{{pay_url}}" style="display:inline-block;background:#ffa42f;color:#080f2c;text-decoration:none;padding:15px 40px;border-radius:8px;font-size:14px;font-weight:800;font-family:Arial,sans-serif;">Pay Now →</a></td>
      <td><a href="tel:${BRAND.phone}" style="display:inline-block;background:#f8fafc;color:#374151;text-decoration:none;padding:15px 20px;border-radius:8px;font-size:13px;font-weight:600;font-family:Arial,sans-serif;border:1.5px solid #e8eef4;">Call Us</a></td>
    </tr></table>
  </td></tr>
  <tr><td>${sharedFooter(co||{})}</td></tr>`);
}

/* ── FOLLOW_UP ── */
function buildFollowUpHtml(template:any,co:any):string{
  const nm=co?.name||BRAND.name;
  return wrap(`
  ${hdr(co,{text:'Follow-Up',bg:'rgba(253,50,70,0.1)',clr:'#fd3246'})}
  <!-- HERO - dark, professional -->
  <tr><td style="background:linear-gradient(150deg,#080f2c 0%,#12173a 60%,#1a1f48 100%);padding:52px 48px;position:relative;overflow:hidden;">
    <div style="position:absolute;top:0;right:0;width:240px;height:240px;background:radial-gradient(circle at top right,rgba(253,50,70,0.08),transparent 65%);"></div>
    <div style="position:absolute;bottom:-30px;left:-20px;width:150px;height:150px;border-radius:50%;background:rgba(255,164,47,0.04);"></div>
    <div style="font-size:10px;font-weight:700;color:#fd3246;text-transform:uppercase;letter-spacing:0.14em;font-family:Arial,sans-serif;margin-bottom:16px;">Following Up</div>
    <div style="font-size:34px;font-weight:900;color:#ffffff;line-height:1.15;letter-spacing:-0.8px;font-family:Arial,sans-serif;margin-bottom:14px;">Hi {{client_name}},<br/>just checking in.</div>
    <div style="font-size:14px;color:rgba(255,255,255,0.42);font-family:Arial,sans-serif;max-width:360px;line-height:1.7;">We&rsquo;d love to help you move forward &mdash; ready to start whenever you are.</div>
  </td></tr>

  <!-- SUBJECT BOX -->
  <tr><td style="padding:32px 48px 0;">
    <div style="border-left:3px solid #ffa42f;padding:14px 18px;background:#fffbf5;border-radius:0 10px 10px 0;border:1px solid #fed7aa;border-left:3px solid #ffa42f;">
      <div style="font-size:9px;font-weight:700;color:#ffa42f;text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:3px;">Regarding</div>
      <div style="font-size:14px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;">${template.subject||'Following Up - {{subject}}'}</div>
    </div>
  </td></tr>

  <!-- BODY -->
  <tr><td style="padding:28px 48px 36px;">
    <p style="font-size:15px;color:#374151;line-height:1.9;font-family:Arial,sans-serif;margin:0 0 28px;">${template.body||`I wanted to follow up on our recent conversation. We believe <strong style="color:#080f2c;">${nm}</strong> is perfectly positioned to achieve your digital goals &mdash; and we&rsquo;re ready to get started whenever you are.`}</p>
    <table cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="padding-right:10px;"><a href="{{action_url}}" style="display:inline-block;background:#ffa42f;color:#080f2c;text-decoration:none;padding:15px 36px;border-radius:8px;font-size:14px;font-weight:800;font-family:Arial,sans-serif;">Let&rsquo;s Connect →</a></td>
      <td><a href="tel:${BRAND.phone}" style="display:inline-block;background:#f8fafc;color:#374151;text-decoration:none;padding:15px 20px;border-radius:8px;font-size:13px;font-weight:600;font-family:Arial,sans-serif;border:1.5px solid #e8eef4;">Call Us</a></td>
    </tr></table>
    <div style="margin-top:16px;font-size:12px;color:#94a3b8;font-family:Arial,sans-serif;">Questions? <a href="tel:${BRAND.phone}" style="color:#ffa42f;font-weight:700;text-decoration:none;">${BRAND.phone}</a></div>
  </td></tr>

  <!-- STATS -->
  <tr><td style="padding:0 48px 44px;">
    <div style="background:#f8fafc;border-radius:12px;border:1px solid #e8eef4;padding:24px 16px;">
      <div style="font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;text-align:center;margin-bottom:18px;">Why Businesses Choose Us</div>
      <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
        ${[{n:'500+',l:'Projects Done',i:'globe'},{n:'4.1★',l:'Google Rating',i:'star'},{n:'142',l:'Happy Clients',i:'shield'},{n:'24/7',l:'Support',i:'zap'}].map((s,idx)=>`
        <td style="text-align:center;padding:0 6px;${idx<3?'border-right:1px solid #e8eef4;':''}">
          <div style="font-size:20px;font-weight:900;color:#080f2c;font-family:Arial,sans-serif;line-height:1;">${s.n}</div>
          <div style="font-size:10px;color:#94a3b8;font-family:Arial,sans-serif;margin-top:4px;">${s.l}</div>
        </td>`).join('')}
      </tr></table>
    </div>
  </td></tr>
  <tr><td>${sharedFooter(co||{})}</td></tr>`);
}

/* ── NEWSLETTER ── */
function buildNewsletterHtml(template:any,co:any):string{
  const nm=co?.name||BRAND.name;
  const mon=new Date().toLocaleString('en-US',{month:'long',year:'numeric'});
  return wrap(`
  ${hdr(co,{text:`${mon} Edition`,bg:'#ffa42f',clr:'#080f2c'})}
  <!-- HERO -->
  <tr><td style="background:#080f2c;padding:52px 48px;position:relative;overflow:hidden;">
    <div style="position:absolute;inset:0;background-image:radial-gradient(rgba(255,164,47,0.05) 1px,transparent 1px);background-size:22px 22px;"></div>
    <div style="position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,#ffa42f,#fd3246,#8b5cf6,#07c07e);"></div>
    <div style="position:absolute;top:-40px;right:-40px;width:200px;height:200px;border-radius:50%;background:rgba(255,164,47,0.04);"></div>
    <div style="font-size:10px;font-weight:700;color:#ffa42f;text-transform:uppercase;letter-spacing:0.14em;font-family:Arial,sans-serif;margin-bottom:14px;">Monthly Newsletter</div>
    <div style="font-size:30px;font-weight:900;color:#fff;line-height:1.18;letter-spacing:-0.6px;font-family:Arial,sans-serif;margin-bottom:12px;">${template.subject||'Your Monthly Digital Growth Update'}</div>
    <div style="font-size:13px;color:rgba(255,255,255,0.36);font-family:Arial,sans-serif;">Curated by the ${nm} team &mdash; ${mon}</div>
  </td></tr>

  <!-- BODY INTRO -->
  <tr><td style="padding:40px 48px 24px;"><p style="font-size:15px;color:#374151;line-height:1.9;font-family:Arial,sans-serif;margin:0;">${template.body||`Welcome to the ${mon} edition. Here are the latest updates, insights, and offers from <strong style="color:#080f2c;">${nm}</strong> crafted just for you.`}</p></td></tr>

  <!-- FEATURED CARD -->
  <tr><td style="padding:0 48px 28px;">
    <div style="background:linear-gradient(135deg,#fff7ed 0%,#ffedd5 100%);border:1px solid #fed7aa;border-radius:12px;padding:28px 26px;">
      <div style="font-size:9px;font-weight:700;color:#ea580c;text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:10px;">✦ Featured This Month</div>
      <div style="font-size:20px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:10px;letter-spacing:-0.3px;">{{featured_title}}</div>
      <div style="font-size:13px;color:#64748b;line-height:1.8;font-family:Arial,sans-serif;margin-bottom:20px;">{{featured_excerpt}}</div>
      <a href="{{read_more_url}}" style="display:inline-block;background:#ffa42f;color:#080f2c;text-decoration:none;padding:11px 24px;border-radius:7px;font-size:12px;font-weight:800;font-family:Arial,sans-serif;">Read More →</a>
    </div>
  </td></tr>

  <!-- SERVICE LIST -->
  <tr><td style="padding:0 48px 28px;">
    <div style="font-size:16px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:18px;letter-spacing:-0.3px;">Service Highlights</div>
    ${SERVICES.slice(0,4).map((s,i)=>{const clrs=['#ea580c','#16a34a','#2563eb','#9333ea'];const bgs=['#fff7ed','#f0fdf4','#eff6ff','#fdf4ff'];return `
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:${i<3?'14':'0'}px;">
      <tr>
        <td width="46" style="vertical-align:middle;padding-right:14px;">
          <div style="width:46px;height:46px;border-radius:11px;background:${bgs[i]};border:1px solid ${clrs[i]}22;line-height:46px;text-align:center;">${ico(s.icon,clrs[i],22)}</div>
        </td>
        <td style="vertical-align:middle;border-bottom:${i<3?'1px solid #f1f5f9':'none'};padding-bottom:${i<3?'14':'0'}px;">
          <div style="font-size:13px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;">${s.title}</div>
          <div style="font-size:11px;color:#94a3b8;font-family:Arial,sans-serif;margin-top:2px;">${s.desc}</div>
        </td>
        <td style="text-align:right;vertical-align:middle;border-bottom:${i<3?'1px solid #f1f5f9':'none'};padding-bottom:${i<3?'14':'0'}px;white-space:nowrap;">
          <a href="${co?.website||BRAND.website}" style="font-size:12px;font-weight:700;color:#ffa42f;text-decoration:none;font-family:Arial,sans-serif;">Learn more →</a>
        </td>
      </tr>
    </table>`;}).join('')}
  </td></tr>

  <!-- DARK CTA -->
  <tr><td style="background:#080f2c;padding:44px 48px;text-align:center;position:relative;overflow:hidden;">
    <div style="position:absolute;inset:0;background-image:radial-gradient(rgba(255,164,47,0.04) 1px,transparent 1px);background-size:20px 20px;"></div>
    <div style="font-size:24px;font-weight:900;color:#fff;font-family:Arial,sans-serif;margin-bottom:8px;letter-spacing:-0.4px;">Ready to grow your business?</div>
    <div style="font-size:13px;color:rgba(255,255,255,0.38);font-family:Arial,sans-serif;margin-bottom:26px;">Startup Package from &#8377;8,499 &nbsp;&middot;&nbsp; 15% off for Startups &nbsp;&middot;&nbsp; Free consultation</div>
    <a href="${co?.website||BRAND.website}" style="display:inline-block;background:#ffa42f;color:#080f2c;text-decoration:none;padding:15px 48px;border-radius:8px;font-size:15px;font-weight:800;font-family:Arial,sans-serif;letter-spacing:-0.2px;">Get Started Today →</a>
  </td></tr>
  <tr><td>${sharedFooter(co||{})}</td></tr>`);
}

/* ── CUSTOM ── */
function buildCustomHtml(template:any,co:any):string{
  const nm=co?.name||BRAND.name;
  return wrap(`
  ${hdr(co)}
  <!-- HERO - minimal dark -->
  <tr><td style="background:linear-gradient(150deg,#080f2c 0%,#0e1740 100%);padding:48px 48px;position:relative;overflow:hidden;">
    <div style="position:absolute;top:0;right:0;width:180px;height:180px;background:radial-gradient(circle at top right,rgba(255,164,47,0.07),transparent 65%);"></div>
    <div style="font-size:10px;font-weight:700;color:rgba(255,164,47,0.75);text-transform:uppercase;letter-spacing:0.14em;font-family:Arial,sans-serif;margin-bottom:14px;">Message from ${nm}</div>
    <div style="font-size:32px;font-weight:900;color:#ffffff;line-height:1.18;letter-spacing:-0.6px;font-family:Arial,sans-serif;margin-bottom:10px;">Dear {{client_name}},</div>
    <div style="font-size:14px;color:rgba(255,255,255,0.42);font-family:Arial,sans-serif;line-height:1.7;">Boost your online visibility with complete web development &amp; digital marketing services.</div>
  </td></tr>

  <!-- BODY -->
  <tr><td style="padding:40px 48px 32px;background:#ffffff;">
    <p style="font-size:15px;color:#374151;line-height:1.9;font-family:Arial,sans-serif;margin:0 0 28px;">${template.body||`Thank you for connecting with <strong style="color:#080f2c;">${nm}</strong>. We deliver stunning web design, seamless development, impactful branding, and expert digital marketing to transform your vision into a thriving online success.`}</p>

    <!-- Subject callout -->
    <div style="background:#f8fafc;border:1px solid #e8eef4;border-left:3px solid #ffa42f;border-radius:0 10px 10px 0;padding:14px 18px;margin-bottom:30px;">
      <div style="font-size:9px;font-weight:700;color:#ffa42f;text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:3px;">RE:</div>
      <div style="font-size:14px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;">${template.subject||'Following Up - {{subject}}'}</div>
    </div>

    <table cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="padding-right:10px;"><a href="{{action_url}}" style="display:inline-block;background:#ffa42f;color:#080f2c;text-decoration:none;padding:15px 36px;border-radius:8px;font-size:14px;font-weight:800;font-family:Arial,sans-serif;">Take Action →</a></td>
      <td><a href="${co?.website||BRAND.website}" style="display:inline-block;background:#f8fafc;color:#374151;text-decoration:none;padding:15px 20px;border-radius:8px;font-size:13px;font-weight:600;font-family:Arial,sans-serif;border:1.5px solid #e8eef4;">Visit Website</a></td>
    </tr></table>
    <div style="margin-top:16px;font-size:12px;color:#94a3b8;font-family:Arial,sans-serif;">Questions? <a href="tel:${BRAND.phone}" style="color:#ffa42f;font-weight:700;text-decoration:none;">${BRAND.phone}</a></div>
  </td></tr>

  <!-- SERVICE STRIP -->
  <tr><td style="padding:24px 48px 32px;background:#f8fafc;border-top:1px solid #f1f5f9;">
    <div style="font-size:9px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.12em;text-align:center;font-family:Arial,sans-serif;margin-bottom:16px;">Our Services</div>
    <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      ${SERVICES.map(s=>`
      <td style="text-align:center;padding:0 4px;">
        <div style="width:38px;height:38px;background:#fff;border:1px solid #e8eef4;border-radius:10px;margin:0 auto 6px;line-height:38px;text-align:center;">${ico(s.icon,'#ffa42f',18)}</div>
        <div style="font-size:9px;font-weight:600;color:#64748b;font-family:Arial,sans-serif;white-space:nowrap;">${s.title}</div>
      </td>`).join('')}
    </tr></table>
  </td></tr>
  <tr><td>${sharedFooter(co||{})}</td></tr>`);
}
function buildEmailHtml(template: any, company: any): string {
  // If saved from visual builder, body is already complete HTML - use it directly
  if (template.blocksJson) return template.body;
  const type: TemplateType = template.type || 'CUSTOM';
  switch (type) {
    case 'WELCOME':    return buildWelcomeHtml(template, company);
    case 'QUOTE':      return buildQuoteHtml(template, company);
    case 'INVOICE':    return buildInvoiceHtml(template, company);
    case 'FOLLOW_UP':  return buildFollowUpHtml(template, company);
    case 'NEWSLETTER': return buildNewsletterHtml(template, company);
    default:           return buildCustomHtml(template, company);
  }
}

/* ─── Email Preview iframe ───────────── */
function EmailPreview({ template, company }: { template: any; company: any }) {
  return (
    <iframe srcDoc={buildEmailHtml(template, company)} title="Email Preview"
      style={{ width: '100%', height: '100%', border: 'none' }} sandbox="allow-same-origin allow-popups" />
  );
}

/* ─── Type Badge ─────────────────────── */
function TypeBadge({ type }: { type: TemplateType }) {
  const c = TYPE_CFG[type] || TYPE_CFG.CUSTOM;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 6, background: c.bg, color: c.color, whiteSpace: 'nowrap' }}>
      <span dangerouslySetInnerHTML={{ __html: ico(c.ik, c.color, 11) }} style={{ display: 'flex', alignItems: 'center' }} />
      {c.label}
    </span>
  );
}

/* ─── Stat Card ──────────────────────── */
function StatCard({ icon, label, value, color, sub }: { icon: React.ReactNode; label: string; value: string | number; color: string; sub?: string }) {
  return (
    <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '18px 20px' }}>
      <div style={{ width: 44, height: 44, borderRadius: 12, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <div style={{ color }}>{icon}</div>
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color, marginTop: 2, fontWeight: 600 }}>{sub}</div>}
      </div>
    </div>
  );
}

/* ─── Template Card ──────────────────── */
function TemplateCard({ t, onPreview, onDelete, onEditInBuilder, onSend }: {
  t: any; onPreview: () => void; onDelete: () => void; onEditInBuilder: () => void; onSend: () => void;
}) {
  const cfg = TYPE_CFG[t.type as TemplateType] || TYPE_CFG.CUSTOM;

  /* Per-type mini email content config */
  const contentCfg: Record<string, { heroTitle: string; heroSub: string; rows: { w: number; highlight?: boolean }[]; showCta?: boolean; showList?: boolean }> = {
    WELCOME:    { heroTitle: 'Welcome!', heroSub: 'We\'re excited to have you', rows: [{w:90},{w:75},{w:85},{w:60}], showCta: true },
    QUOTE:      { heroTitle: 'Your Proposal', heroSub: 'Tailored just for you', rows: [{w:80},{w:100},{w:70}], showList: true, showCta: true },
    INVOICE:    { heroTitle: 'Invoice #001', heroSub: 'Payment due in 7 days', rows: [{w:100},{w:60},{w:80},{w:55}], showCta: true },
    FOLLOW_UP:  { heroTitle: 'Following Up', heroSub: 'Just checking in', rows: [{w:90},{w:70},{w:85},{w:50}], showCta: true },
    NEWSLETTER: { heroTitle: 'Latest Updates', heroSub: 'What\'s new this month', rows: [{w:95},{w:80},{w:65}], showList: true },
    CUSTOM:     { heroTitle: 'Custom Email', heroSub: 'Professional communication', rows: [{w:85},{w:70},{w:90},{w:60}] },
  };
  const cc = contentCfg[t.type] || contentCfg.CUSTOM;

  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, boxShadow: '0 20px 48px rgba(0,0,0,0.14)' }}
      transition={{ type: 'spring', stiffness: 340, damping: 28 }}
      style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid var(--bg-border)', background: 'var(--bg-surface)', cursor: 'pointer', display: 'flex', flexDirection: 'column', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
      onClick={onPreview}>

      {/* ── Miniature Email Preview ── */}
      <div style={{ position: 'relative', height: 200, overflow: 'hidden', background: '#f0f4f8' }}>
        {/* Scaled email mock */}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 8 }}>
          <div style={{
            width: 340, transformOrigin: 'top center',
            transform: 'scale(0.72)',
            background: '#ffffff',
            borderRadius: 8,
            overflow: 'hidden',
            boxShadow: '0 4px 24px rgba(0,0,0,0.15)',
          }}>
            {/* Email header bar */}
            <div style={{ background: '#080f2c', padding: '10px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                {/* Brand mark: image + always-visible text fallback side by side */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 22, height: 22, borderRadius: 6, background: '#ffa42f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900, color: '#080f2c', fontFamily: 'Georgia,serif', flexShrink: 0 }}>H</div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 900, color: '#fff', letterSpacing: '-0.3px', lineHeight: 1.1 }}>Haftusaar</div>
                    <div style={{ fontSize: 8, color: 'rgba(255,255,255,0.45)', marginTop: 1 }}>Digital Agency</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <div style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(255,255,255,0.2)' }} />
                  <div style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(255,255,255,0.2)' }} />
                  <div style={{ width: 5, height: 5, borderRadius: '50%', background: cfg.color, opacity: 0.9 }} />
                </div>
              </div>
              <div style={{ height: 2, background: 'linear-gradient(90deg, #ffa42f 0%, #fd3246 100%)', marginTop: 8, borderRadius: 1 }} />
            </div>

            {/* Hero banner */}
            <div style={{ background: `linear-gradient(135deg, #080f2c 0%, ${cfg.color}dd 100%)`, padding: '22px 18px 18px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: -20, right: -20, width: 80, height: 80, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />
              <div style={{ position: 'absolute', bottom: -14, left: -14, width: 60, height: 60, borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />
              <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.18)', border: '1.5px solid rgba(255,255,255,0.25)', marginBottom: 10 }}>
                <span dangerouslySetInnerHTML={{ __html: ico(cfg.ik, '#fff', 18) }} style={{ display: 'flex', alignItems: 'center' }} />
              </div>
              <div style={{ fontSize: 16, fontWeight: 900, color: '#ffffff', letterSpacing: '-0.4px', lineHeight: 1.2 }}>{cc.heroTitle}</div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.65)', marginTop: 5 }}>{cc.heroSub}</div>
            </div>

            {/* Body content */}
            <div style={{ padding: '16px 18px', background: '#ffffff' }}>
              {cc.rows.map((r, i) => (
                <div key={i} style={{ height: 7, borderRadius: 4, background: i === 0 ? `${cfg.color}28` : '#e8eef4', width: `${r.w}%`, marginBottom: i < cc.rows.length - 1 ? 9 : 0 }} />
              ))}

              {/* Optional list items */}
              {cc.showList && (
                <div style={{ marginTop: 14, borderTop: '1px solid #f0f4f8', paddingTop: 12 }}>
                  {[['monitor','Web Design'], ['code','Development'], ['chart','SEO & SMM']].map(([ik, label], i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: i < 2 ? 9 : 0 }}>
                      <div style={{ width: 22, height: 22, borderRadius: 6, background: `${cfg.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <span dangerouslySetInnerHTML={{ __html: ico(ik, cfg.color, 12) }} style={{ display: 'flex', alignItems: 'center' }} />
                      </div>
                      <div style={{ height: 6, borderRadius: 3, background: '#e8eef4', flex: 1 }} />
                      <div style={{ height: 6, borderRadius: 3, background: '#e8eef4', width: '25%' }} />
                    </div>
                  ))}
                </div>
              )}

              {/* Optional CTA button */}
              {cc.showCta && (
                <div style={{ marginTop: 16, textAlign: 'center' }}>
                  <div style={{ display: 'inline-block', background: cfg.color, borderRadius: 7, padding: '8px 24px' }}>
                    <div style={{ height: 7, width: 80, borderRadius: 4, background: 'rgba(255,255,255,0.7)' }} />
                  </div>
                </div>
              )}
            </div>

            {/* Email footer */}
            <div style={{ background: '#080f2c', padding: '10px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 16, height: 16, borderRadius: 4, background: '#ffa42f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 900, color: '#080f2c', fontFamily: 'Georgia,serif' }}>H</div>
                <span style={{ fontSize: 10, fontWeight: 800, color: 'rgba(255,255,255,0.7)', letterSpacing: '-0.2px' }}>Haftusaar</span>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                {['#1877f2', '#e1306c', '#0a66c2', '#000'].map((bg, i) => (
                  <div key={i} style={{ width: 12, height: 12, borderRadius: '50%', background: bg }} />
                ))}
              </div>
            </div>
            <div style={{ background: '#060b1c', padding: '5px 18px', textAlign: 'center' }}>
              <div style={{ height: 4, borderRadius: 3, background: 'rgba(255,255,255,0.08)', width: '55%', margin: '0 auto' }} />
            </div>
          </div>
        </div>

        {/* Type badge overlay */}
        <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 2 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, fontWeight: 700, padding: '4px 10px', borderRadius: 20, background: cfg.color, color: '#fff', boxShadow: `0 2px 8px ${cfg.color}55`, whiteSpace: 'nowrap' }}>
            <span dangerouslySetInnerHTML={{ __html: ico(cfg.ik, '#fff', 10) }} style={{ display: 'flex', alignItems: 'center' }} />
            {cfg.label}
          </span>
        </div>
      </div>

      {/* ── Info + Actions ── */}
      <div style={{ padding: '14px 16px', borderTop: '1px solid var(--bg-border)', background: 'var(--bg-surface)' }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 2 }}>{t.name}</div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 12 }}>{t.subject}</div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            onClick={e => { e.stopPropagation(); onSend(); }}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '8px 0', borderRadius: 9, border: 'none', background: cfg.color, color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            <Send size={12} /> Send
          </button>
          <button
            onClick={e => { e.stopPropagation(); onPreview(); }}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '8px 0', borderRadius: 9, border: `1.5px solid ${cfg.color}50`, background: cfg.bg, color: cfg.color, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            <Eye size={12} /> Preview
          </button>
          <button
            onClick={e => { e.stopPropagation(); onEditInBuilder(); }}
            style={{ width: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 9, border: '1.5px solid #ffa42f60', background: '#fff7ed', color: '#ea580c', cursor: 'pointer', flexShrink: 0 }}>
            <Layers size={13} />
          </button>
          <button
            onClick={e => { e.stopPropagation(); onDelete(); }}
            style={{ width: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 9, border: 'none', background: 'var(--danger-bg)', color: 'var(--danger)', cursor: 'pointer', flexShrink: 0 }}>
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Preview Drawer ─────────────────── */
function PreviewDrawer({ template, company, onClose, onEditInBuilder, onSend }: {
  template: any; company: any; onClose: () => void; onEditInBuilder: () => void; onSend: () => void;
}) {
  const cfg = TYPE_CFG[template.type as TemplateType] || TYPE_CFG.CUSTOM;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}>
      <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 340, damping: 34 }}
        style={{ marginLeft: 'auto', width: '100%', maxWidth: 760, display: 'flex', flexDirection: 'column', background: 'var(--bg-surface)', boxShadow: '-16px 0 64px rgba(0,0,0,0.4)' }}
        onClick={e => e.stopPropagation()}>

        {/* ── Top bar ── */}
        <div style={{ padding: '0 20px', height: 56, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--bg-border)', flexShrink: 0, background: 'var(--bg-surface)' }}>
          <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', flexShrink: 0 }}>
            <X size={13} />
          </button>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{template.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Live preview</div>
          </div>
          <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 6, background: cfg.bg, color: cfg.color }}>{cfg.label}</span>
          <button onClick={onEditInBuilder} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 14px', borderRadius: 8, border: '1px solid #ffa42f60', background: '#fff7ed', color: '#ea580c', fontSize: 12, fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}>
            <Layers size={12} /> Edit in Builder
          </button>
        </div>

        {/* ── Email client chrome ── */}
        <div style={{ flexShrink: 0, background: 'var(--bg-elevated)', borderBottom: '1px solid var(--bg-border)' }}>
          {/* Mac-style window buttons */}
          <div style={{ padding: '10px 16px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
            {['#ff5f57','#febc2e','#28c840'].map(c => (
              <div key={c} style={{ width: 12, height: 12, borderRadius: '50%', background: c }} />
            ))}
            <div style={{ flex: 1, marginLeft: 10, background: 'var(--bg-surface)', borderRadius: 6, padding: '4px 10px', fontSize: 11, color: 'var(--text-muted)', border: '1px solid var(--bg-border)' }}>
              {`${BRAND.email} → {{client_email}}`}
            </div>
          </div>
          {/* Email metadata */}
          <div style={{ padding: '10px 16px 12px' }}>
            {[
              { icon: '✉', label: 'From',    val: BRAND.email           },
              { icon: '→', label: 'To',      val: '{{client_email}}'    },
              { icon: '◎', label: 'Subject', val: template.subject      },
            ].map(r => (
              <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 10, color: 'var(--text-muted)', width: 48, flexShrink: 0, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>{r.label}</span>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Email preview ── */}
        <div style={{ flex: 1, overflow: 'auto', background: '#e8eaf0' }}>
          <EmailPreview template={template} company={company || {}} />
        </div>

        {/* ── Bottom action bar ── */}
        <div style={{ padding: '12px 20px', borderTop: '1px solid var(--bg-border)', display: 'flex', gap: 8, flexShrink: 0, background: 'var(--bg-surface)' }}>
          <button onClick={onSend} style={{ flex: 1, padding: '9px 0', borderRadius: 9, background: cfg.color, color: '#fff', border: 'none', fontSize: 13, fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Send size={13} /> Send This Template
          </button>
          <button onClick={onEditInBuilder} style={{ padding: '9px 16px', borderRadius: 9, background: '#fff7ed', color: '#ea580c', border: '1px solid #ffa42f60', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Layers size={13} /> Edit
          </button>
          <button onClick={onClose} style={{ padding: '9px 16px', borderRadius: 9, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Template Editor Modal ──────────── */
function EditorModal({ initial, company, onClose, onSave, loading }: {
  initial: any; company: any; onClose: () => void; onSave: (d: any) => void; loading: boolean;
}) {
  const isEdit = !!initial?.id;
  const [form, setForm] = useState({
    name: initial?.name || '',
    subject: initial?.subject || '',
    body: initial?.body || '',
    type: (initial?.type as TemplateType) || 'WELCOME',
  });
  const [livePreview, setLivePreview] = useState(false);
  const [previewForm, setPreviewForm] = useState(form);

  // Enable live preview only on wide screens
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setLivePreview(window.innerWidth >= 1100);
    }
  }, []);
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  // Debounce preview so typing stays snappy
  useEffect(() => {
    const t = setTimeout(() => setPreviewForm(form), 350);
    return () => clearTimeout(t);
  }, [form]);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(0px, 2vw, 16px)' }}
      onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.96, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        style={{ width: '100%', maxWidth: livePreview ? 1140 : 660, maxHeight: '92dvh', background: 'var(--bg-surface)', borderRadius: 'clamp(12px, 2vw, 20px)', border: '1px solid var(--bg-border-strong)', boxShadow: 'var(--shadow-lg)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
        onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--bg-border)', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Sparkles size={17} style={{ color: 'var(--accent)' }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{isEdit ? 'Edit Template' : 'New Email Template'}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Powered by Haftusaar branding · auto header + footer</div>
          </div>
          <button onClick={() => setLivePreview(p => !p)} className="btn btn-sm btn-secondary">
            <Eye size={12} />{livePreview ? 'Hide Preview' : 'Live Preview'}
          </button>
          <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}><X size={14} /></button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Form panel */}
          <div style={{ width: livePreview ? 'min(480px, 100%)' : '100%', minWidth: 0, flexShrink: livePreview ? 0 : 1, padding: 'clamp(14px, 3vw, 24px)', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Type */}
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Template Style</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 8 }}>
                {(Object.keys(TYPE_CFG) as TemplateType[]).map(t => {
                  const c = TYPE_CFG[t];
                  const sel = form.type === t;
                  return (
                    <button key={t} onClick={() => set('type', t)} style={{
                      padding: '10px 6px', borderRadius: 9, cursor: 'pointer', textAlign: 'center',
                      border: `1.5px solid ${sel ? c.color : 'var(--bg-border-strong)'}`,
                      background: sel ? c.bg : 'var(--bg-elevated)', transition: 'all 0.15s',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 5 }}>
                        <span dangerouslySetInnerHTML={{ __html: ico(c.ik, sel ? c.color : 'var(--text-muted)', 18) }} style={{ display: 'flex', alignItems: 'center' }} />
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: sel ? c.color : 'var(--text-secondary)' }}>{c.label}</div>
                      <div style={{ fontSize: 10, color: sel ? c.color : 'var(--text-muted)', opacity: 0.8, marginTop: 1 }}>{c.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
            {/* Fields */}
            {[
              { k: 'name',    l: 'Template Name *',  p: 'e.g. Welcome New Client' },
              { k: 'subject', l: 'Email Subject *',   p: 'e.g. Welcome to Haftusaar!' },
            ].map(f => (
              <div key={f.k}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{f.l}</label>
                <input value={(form as any)[f.k]} onChange={e => set(f.k, e.target.value)} placeholder={f.p}
                  style={{ width: '100%', padding: '10px 13px', borderRadius: 9, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
              </div>
            ))}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Body Content *</label>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>HTML allowed</span>
              </div>
              <textarea rows={9} value={form.body} onChange={e => set('body', e.target.value)}
                placeholder="Dear {{client_name}},&#10;&#10;Your message here..."
                style={{ width: '100%', padding: '10px 13px', borderRadius: 9, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: 13, fontFamily: 'monospace', lineHeight: 1.6, outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
            </div>
            {/* Variables */}
            <div style={{ padding: '12px 14px', borderRadius: 9, background: 'var(--accent-light)', border: '1px solid var(--accent-glow)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)', marginBottom: 8 }}>AVAILABLE VARIABLES</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {['{{client_name}}','{{client_email}}','{{reference_number}}','{{action_url}}','{{date}}','{{project_name}}','{{budget}}','{{timeline}}'].map(v => (
                  <code key={v} style={{ fontSize: 11, padding: '2px 8px', background: 'rgba(109,40,217,0.15)', color: 'var(--accent)', borderRadius: 5, fontFamily: 'monospace', cursor: 'pointer' }}
                    onClick={() => navigator.clipboard?.writeText(v).then(() => toast.success(`Copied ${v}`))}>
                    {v}
                  </code>
                ))}
              </div>
            </div>
            <div style={{ padding: '10px 14px', borderRadius: 9, background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 8 }}>
              <Sparkles size={12} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 1 }} />
              <span>Header & footer with Haftusaar branding, social links, ratings and contact are added automatically.</span>
            </div>
          </div>

          {/* Live preview */}
          <AnimatePresence>
            {livePreview && (
              <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 'min(660px, 55vw)', opacity: 1 }} exit={{ width: 0, opacity: 0 }}
                style={{ borderLeft: '1px solid var(--bg-border)', overflow: 'hidden', flexShrink: 0, background: '#f0f0f8', display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--bg-border)', background: 'var(--bg-surface)', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', flexShrink: 0 }}>
                  LIVE PREVIEW - {TYPE_CFG[form.type]?.label} template
                </div>
                <div style={{ flex: 1, overflow: 'auto' }}>
                  <EmailPreview template={previewForm} company={company} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 24px', borderTop: '1px solid var(--bg-border)', display: 'flex', justifyContent: 'flex-end', gap: 8, flexShrink: 0 }}>
          <button onClick={onClose} style={{ padding: '9px 18px', borderRadius: 9, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>Cancel</button>
          <button onClick={() => onSave(form)} disabled={loading || !form.name || !form.subject || !form.body}
            style={{ padding: '9px 24px', borderRadius: 9, border: 'none', background: 'var(--accent)', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', opacity: (loading || !form.name || !form.subject || !form.body) ? 0.45 : 1, transition: 'opacity 0.15s' }}>
            {loading ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Template'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Variable helpers ───────────────── */
const VAR_LABELS: Record<string, { label: string; placeholder: string; type?: string }> = {
  client_name:      { label: 'Client Name',           placeholder: 'e.g. Rajesh Kumar'         },
  client_email:     { label: 'Client Email',           placeholder: 'client@email.com', type: 'email' },
  company_name:     { label: 'Client Company',         placeholder: 'e.g. Acme Pvt Ltd'         },
  reference_number: { label: 'Reference / Quote No.',  placeholder: 'e.g. QUO-001'              },
  action_url:       { label: 'Button Link (URL)',       placeholder: 'https://...'               },
  date:             { label: 'Date',                   placeholder: 'e.g. 28 March 2026'        },
  project_name:     { label: 'Project Name',           placeholder: 'e.g. Website Redesign'     },
  budget:           { label: 'Budget / Amount',        placeholder: 'e.g. ₹45,000'              },
  timeline:         { label: 'Timeline',               placeholder: 'e.g. 3 weeks'              },
  scope:            { label: 'Scope of Work',          placeholder: 'e.g. 5-page website + SEO' },
};

function detectTemplateVars(template: any): string[] {
  const content = (template.subject || '') + (template.body || '');
  const matches = content.match(/\{\{(\w+)\}\}/g) || [];
  return [...new Set(matches.map((m: string) => m.replace(/\{\{|\}\}/g, '')))] as string[];
}

function applyVars(str: string, vals: Record<string, string>): string {
  // Replace all known variables with their values
  const replaced = Object.entries(vals).reduce(
    (s, [k, v]) => s.split(`{{${k}}}`).join(v),
    str,
  );
  // Strip any remaining unfilled {{variables}} so they don't show in the email
  return replaced.replace(/\{\{\w+\}\}/g, '');
}

/* ─── Send Template Modal ────────────── */
function SendModal({ template, company, onClose }: { template: any; company: any; onClose: () => void }) {
  const qc = useQueryClient();

  // Build base HTML first so we can detect ALL variables — including ones
  // hardcoded in the template builder functions (e.g. {{client_name}} in buildWelcomeHtml)
  const baseHtml = useMemo(() => buildEmailHtml(template, company), [template, company]);

  const vars = useMemo(() => {
    const content = (template.subject || '') + baseHtml;
    const matches = content.match(/\{\{(\w+)\}\}/g) || [];
    return [...new Set(matches.map((m: string) => m.replace(/\{\{|\}\}/g, '')))] as string[];
  }, [template, baseHtml]);

  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

  const [to, setTo]         = useState('');
  const [contactQ, setContactQ] = useState('');
  const [showSugg, setShowSugg] = useState(false);
  const [varValues, setVarValues] = useState<Record<string, string>>(() => ({
    date: today,
  }));
  const [showPreview, setShowPreview] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  const { data: contacts = [] } = useQuery({
    queryKey: ['contacts-mini', contactQ],
    queryFn: async () => {
      const { data } = await api.get(`/contacts?search=${encodeURIComponent(contactQ)}&limit=6`);
      return (data.data || data.contacts || []) as any[];
    },
    enabled: contactQ.length >= 2,
  });

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setShowSugg(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const renderedHtml = useMemo(() =>
    applyVars(baseHtml, varValues),
    [baseHtml, varValues],
  );

  const renderedSubject = useMemo(() =>
    applyVars(template.subject || '', varValues),
    [template.subject, varValues],
  );

  const sendMut = useMutation({
    mutationFn: () => api.post('/email/send', { to, subject: renderedSubject, html: renderedHtml }),
    onSuccess: () => {
      toast.success('Email sent!');
      qc.invalidateQueries({ queryKey: ['email-logs'] });
      onClose();
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to send'),
  });

  const cfg = TYPE_CFG[template.type as TemplateType] || TYPE_CFG.CUSTOM;
  const canSend = !!to && !sendMut.isPending;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
      onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.96, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        style={{ width: '100%', maxWidth: showPreview ? 1120 : 580, maxHeight: '94dvh', background: 'var(--bg-surface)', borderRadius: 18, border: '1px solid var(--bg-border-strong)', boxShadow: 'var(--shadow-lg)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--bg-border)', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: `${cfg.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Send size={17} style={{ color: cfg.color }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>Send — {template.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Fill in recipient & personalisation fields</div>
          </div>
          <button type="button" onClick={() => setShowPreview(p => !p)}
            style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 12px', borderRadius: 8, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
            <Eye size={12} />{showPreview ? 'Hide Preview' : 'Preview'}
          </button>
          <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}><X size={14} /></button>
        </div>

        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* ── Form ── */}
          <div style={{ width: showPreview ? 'min(500px,44%)' : '100%', flexShrink: 0, padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Subject (read-only, shows rendered version) */}
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Subject</label>
              <div style={{ padding: '9px 13px', borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', fontSize: 13, color: 'var(--text-secondary)', fontStyle: renderedSubject === template.subject ? 'normal' : 'normal' }}>
                {renderedSubject || template.subject}
              </div>
            </div>

            {/* Recipient */}
            <div ref={dropRef} style={{ position: 'relative' }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>To (Recipient) *</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="email" value={to} onChange={e => setTo(e.target.value)} placeholder="client@email.com"
                  style={{ flex: 1, padding: '10px 13px', borderRadius: 9, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: 13, outline: 'none' }}
                />
                <div style={{ position: 'relative' }}>
                  <input
                    value={contactQ} onChange={e => { setContactQ(e.target.value); setShowSugg(true); }}
                    onFocus={() => setShowSugg(true)}
                    placeholder="Search contacts…"
                    style={{ padding: '10px 13px', borderRadius: 9, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: 12, outline: 'none', width: 160 }}
                  />
                  {showSugg && contacts.length > 0 && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 99, background: 'var(--bg-surface)', border: '1px solid var(--bg-border)', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.15)', marginTop: 4, overflow: 'hidden' }}>
                      {contacts.map((c: any) => (
                        <button key={c.id} type="button"
                          onClick={() => {
                            setTo(c.email || '');
                            const name = c.name || '';
                            const parts = name.split(' ');
                            setVarValues(v => ({ ...v, client_name: name, client_email: c.email || '', company_name: c.company?.name || v.company_name || '' }));
                            setContactQ('');
                            setShowSugg(false);
                          }}
                          style={{ width: '100%', padding: '9px 13px', textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer', borderBottom: '1px solid var(--bg-border)' }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.email}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Type email directly or search existing contacts →</div>
            </div>

            {/* Variable fields */}
            {vars.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '16px', background: 'var(--bg-elevated)', borderRadius: 12, border: '1px solid var(--bg-border)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>
                  Personalisation — {vars.length} variable{vars.length > 1 ? 's' : ''} in this template
                </div>
                {vars.map(v => {
                  const meta = VAR_LABELS[v] || { label: v.replace(/_/g, ' '), placeholder: `Enter ${v}` };
                  return (
                    <div key={v}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4 }}>
                        <code style={{ fontSize: 10, padding: '1px 6px', background: 'rgba(109,40,217,0.12)', color: 'var(--accent)', borderRadius: 4 }}>{`{{${v}}}`}</code>
                        {meta.label}
                      </label>
                      <input
                        type={meta.type || 'text'}
                        value={varValues[v] || ''}
                        onChange={e => setVarValues(prev => ({ ...prev, [v]: e.target.value }))}
                        placeholder={meta.placeholder}
                        style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {vars.length === 0 && (
              <div style={{ padding: '12px 14px', borderRadius: 9, background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', fontSize: 12, color: 'var(--text-muted)' }}>
                This template has no personalisation variables. It will be sent as-is.
              </div>
            )}
          </div>

          {/* ── Live preview ── */}
          <AnimatePresence>
            {showPreview && (
              <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 'min(620px,56%)', opacity: 1 }} exit={{ width: 0, opacity: 0 }}
                style={{ borderLeft: '1px solid var(--bg-border)', overflow: 'hidden', flexShrink: 0, background: '#e8eaf0', display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--bg-border)', background: 'var(--bg-surface)', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', flexShrink: 0 }}>
                  RENDERED PREVIEW
                </div>
                <div style={{ flex: 1, overflow: 'auto' }}>
                  <iframe srcDoc={renderedHtml} title="Send Preview" style={{ width: '100%', height: '100%', border: 'none', minHeight: 400 }} sandbox="allow-same-origin allow-popups" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 24px', borderTop: '1px solid var(--bg-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {vars.length > 0 && `${Object.values(varValues).filter(Boolean).length}/${vars.length} variables filled`}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={onClose} style={{ padding: '9px 18px', borderRadius: 9, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>Cancel</button>
            <button onClick={() => sendMut.mutate()} disabled={!canSend}
              style={{ padding: '9px 24px', borderRadius: 9, border: 'none', background: cfg.color, color: '#fff', fontSize: 13, fontWeight: 700, cursor: canSend ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', gap: 6, opacity: canSend ? 1 : 0.45, transition: 'opacity 0.15s' }}>
              <Send size={13} />{sendMut.isPending ? 'Sending…' : 'Send Email'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Compose Modal ──────────────────── */
function ComposeModal({ company, templates, onClose }: { company: any; templates: any[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ to: '', subject: '', html: '' });
  const [selTpl, setSelTpl] = useState<any>(null);
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const sendMut = useMutation({
    mutationFn: () => api.post('/email/send', form),
    onSuccess: () => { toast.success('Email sent!'); qc.invalidateQueries({ queryKey: ['email-logs'] }); onClose(); },
    onError: () => toast.error('Failed to send email'),
  });

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(8px, 2vw, 16px)' }}
      onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.96, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        style={{ width: '100%', maxWidth: 620, maxHeight: '92dvh', background: 'var(--bg-surface)', borderRadius: 'clamp(12px, 2vw, 18px)', border: '1px solid var(--bg-border-strong)', boxShadow: 'var(--shadow-lg)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
        onClick={e => e.stopPropagation()}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--bg-border)', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(37,99,235,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Send size={17} style={{ color: '#2563eb' }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>Compose Email</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>From: {BRAND.email}</div>
          </div>
          <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}><X size={14} /></button>
        </div>
        <div style={{ flex: 1, padding: '22px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {(templates as any[]).length > 0 && (
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Use Template</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(templates as any[]).slice(0, 6).map((t: any) => {
                  const c = TYPE_CFG[t.type as TemplateType] || TYPE_CFG.CUSTOM;
                  const sel = selTpl?.id === t.id;
                  return (
                    <button key={t.id} onClick={() => { setSelTpl(t); set('subject', t.subject); set('html', t.body); }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: `1.5px solid ${sel ? c.color : 'var(--bg-border-strong)'}`, background: sel ? c.bg : 'var(--bg-elevated)', color: sel ? c.color : 'var(--text-secondary)', transition: 'all 0.12s' }}>
                      <span dangerouslySetInnerHTML={{ __html: ico(c.ik, sel ? c.color : 'var(--text-muted)', 12) }} style={{ display: 'flex', alignItems: 'center' }} />
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {[
            { k: 'to', l: 'To *', p: 'client@example.com', t: 'email' },
            { k: 'subject', l: 'Subject *', p: 'Email subject...', t: 'text' },
          ].map(f => (
            <div key={f.k}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6, letterSpacing: '0.05em', textTransform: 'uppercase' }}>{f.l}</label>
              <input type={f.t} value={(form as any)[f.k]} onChange={e => set(f.k, e.target.value)} placeholder={f.p}
                style={{ width: '100%', padding: '10px 13px', borderRadius: 9, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
            </div>
          ))}
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Message *</label>
            <textarea rows={8} value={form.html} onChange={e => set('html', e.target.value)} placeholder="Your message..."
              style={{ width: '100%', padding: '10px 13px', borderRadius: 9, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: 13, lineHeight: 1.6, outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
          </div>
        </div>
        <div style={{ padding: '14px 24px', borderTop: '1px solid var(--bg-border)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button onClick={onClose} style={{ padding: '9px 18px', borderRadius: 9, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>Cancel</button>
          <button onClick={() => sendMut.mutate()} disabled={sendMut.isPending || !form.to || !form.subject || !form.html}
            style={{ padding: '9px 22px', borderRadius: 9, border: 'none', background: '#2563eb', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, opacity: (sendMut.isPending || !form.to || !form.subject || !form.html) ? 0.45 : 1 }}>
            <Send size={13} />{sendMut.isPending ? 'Sending…' : 'Send Email'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ═══════════════ Main Page ═══════════ */
export default function EmailPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('templates');
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<TemplateType | 'ALL'>('ALL');
  const [showCreate, setShowCreate] = useState(false);
  const [showPreview, setShowPreview] = useState<any>(null);
  const [showCompose, setShowCompose] = useState(false);
  const [showSend, setShowSend] = useState<any>(null);

  const { data: templates = [] } = useQuery({
    queryKey: ['email-templates'],
    queryFn: async () => { const { data } = await api.get('/email/templates'); return data.data; },
  });

  const { data: logs = [], isLoading: loadingL } = useQuery({
    queryKey: ['email-logs'],
    queryFn: async () => { const { data } = await api.get('/email/logs'); return data.data; },
    enabled: tab === 'logs',
  });

  const { data: company } = useQuery({
    queryKey: ['company-settings'],
    queryFn: async () => { const { data } = await api.get('/settings'); return data.data; },
  });

  const saveMut = useMutation({
    mutationFn: (body: any) => api.post('/email/templates', body),
    onSuccess: () => { toast.success('Template created'); qc.invalidateQueries({ queryKey: ['email-templates'] }); setShowCreate(false); },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to save'),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => api.delete(`/email/templates/${id}`),
    onSuccess: () => { toast.success('Deleted'); qc.invalidateQueries({ queryKey: ['email-templates'] }); },
    onError: () => toast.error('Failed to delete'),
  });

  const filtered = useMemo(() => {
    let list = templates as any[];
    if (filterType !== 'ALL') list = list.filter((t: any) => t.type === filterType);
    if (search.trim()) list = list.filter((t: any) =>
      t.name.toLowerCase().includes(search.toLowerCase()) || t.subject.toLowerCase().includes(search.toLowerCase())
    );
    return list;
  }, [templates, filterType, search]);

  const tCount    = (templates as any[]).length;
  const sentCount = (logs as any[]).length;
  const openedPct = sentCount ? Math.round((logs as any[]).filter((l: any) => l.opened).length / sentCount * 100) : 0;
  const failCount = (logs as any[]).filter((l: any) => l.status === 'FAILED').length;

  const TABS = [
    { id: 'templates', label: 'Templates', icon: FileText },
    { id: 'compose',   label: 'Compose',   icon: Send     },
    { id: 'logs',      label: 'Sent',      icon: BarChart2 },
  ] as const;

  return (
    <div>
      {/* Page header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Email Templates</h1>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={() => setShowCompose(true)}><Send size={14} /> Compose</button>
          <a href="/email/builder" style={{ textDecoration: 'none' }}>
            <button className="btn btn-secondary" style={{ background: '#fff7ed', color: '#ffa42f', border: '1.5px solid #ffa42f', fontWeight: 700 }}>
              <BarChart2 size={14} /> Visual Builder
            </button>
          </a>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus size={14} /> New Template</button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 22 }}>
        <StatCard icon={<FileText size={20}/>}    label="Templates"   value={tCount}    color="#7c3aed" />
        <StatCard icon={<Send size={20}/>}         label="Emails Sent" value={sentCount}  color="#2563eb" />
        <StatCard icon={<Eye size={20}/>}          label="Open Rate"   value={`${openedPct}%`} color="#059669"
          sub={sentCount ? `${(logs as any[]).filter((l: any) => l.opened).length} opened` : undefined} />
        <StatCard icon={<AlertCircle size={20}/>}  label="Failed"      value={failCount}  color="#dc2626" />
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 2, marginBottom: 20, background: 'var(--bg-surface)', padding: 4, borderRadius: 10, width: 'fit-content', border: '1px solid var(--bg-border)' }}>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id as Tab)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', border: 'none', transition: 'all 0.15s', background: tab === id ? 'var(--accent)' : 'transparent', color: tab === id ? '#fff' : 'var(--text-muted)' }}>
            <Icon size={13} />{label}
          </button>
        ))}
      </div>

      {/* ── Templates Tab ── */}
      {tab === 'templates' && (
        <>
          {/* Toolbar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '0 0 220px' }}>
              <Search size={13} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search templates…"
                style={{ width: '100%', padding: '9px 12px 9px 32px', borderRadius: 10, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', padding: '4px', background: 'var(--bg-elevated)', borderRadius: 10, border: '1px solid var(--bg-border)' }}>
              {(['ALL', ...Object.keys(TYPE_CFG)] as const).map(t => {
                const sel = filterType === t;
                const cfg = t !== 'ALL' ? TYPE_CFG[t as TemplateType] : null;
                return (
                  <button key={t} onClick={() => setFilterType(t as any)} style={{
                    padding: '5px 13px', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                    border: sel && cfg ? `1.5px solid ${cfg.color}60` : 'none',
                    background: sel && cfg ? cfg.bg : sel ? 'var(--accent)' : 'transparent',
                    color: sel && cfg ? cfg.color : sel ? '#fff' : 'var(--text-muted)',
                    transition: 'all 0.13s',
                  }}>
                    {t === 'ALL' ? 'All' : cfg?.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 0', gap: 16 }}>
              <div style={{ width: 72, height: 72, borderRadius: 22, background: `linear-gradient(135deg, ${BRAND.accent}, #e05a28)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 900, color: 'white', boxShadow: `0 8px 28px rgba(255,107,53,0.4)` }}>H</div>
              <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>No templates yet</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', maxWidth: 340, lineHeight: 1.7 }}>Create your first Haftusaar branded email template - auto header, footer & social links included.</div>
              <button className="btn btn-primary" style={{ padding: '10px 22px', fontSize: 13 }} onClick={() => setShowCreate(true)}><Plus size={14} /> Create First Template</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 18 }}>
              {filtered.map((t: any) => (
                <TemplateCard key={t.id} t={t}
                  onPreview={() => setShowPreview(t)}
                  onDelete={() => delMut.mutate(t.id)}
                  onEditInBuilder={() => router.push(`/email/builder?name=${encodeURIComponent(t.name)}`)}
                  onSend={() => setShowSend(t)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* ── Compose Tab ── */}
      {tab === 'compose' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20 }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">New Message</h3>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>From: {BRAND.email}</span>
            </div>
            <ComposeInline templates={templates} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Brand card */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ background: BRAND.gradient, padding: '20px 20px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 12, background: BRAND.accent, lineHeight: '42px', textAlign: 'center', fontSize: 20, fontWeight: 900, color: 'white', flexShrink: 0 }}>H</div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: 'white' }}>{BRAND.name}</div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }}>{BRAND.tagline}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
                  {[BRAND.rating+'★', BRAND.reviews+' reviews', '24/7 support'].map(b => (
                    <span key={b} style={{ fontSize: 10, fontWeight: 600, padding: '3px 8px', background: 'rgba(255,255,255,0.12)', borderRadius: 6, color: 'rgba(255,255,255,0.7)' }}>{b}</span>
                  ))}
                </div>
              </div>
              <div style={{ padding: '14px 20px' }}>
                {[
                  { icon: Phone,    v: BRAND.phone   },
                  { icon: Globe,    v: 'haftusaar.com' },
                  { icon: MapPin,   v: 'Chennai, Tamil Nadu' },
                ].map(({ icon: Icon, v }) => (
                  <div key={v} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
                    <Icon size={13} style={{ color: 'var(--accent)', flexShrink: 0 }} />{v}
                  </div>
                ))}
              </div>
            </div>
            {/* Tips */}
            <div className="card">
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12 }}>Template Benefits</div>
              {['Auto header with H logo + gradient','Social media links auto-added','Star ratings + address in footer','Services grid for Welcome emails','Project table for Proposals','Line-item invoice layout'].map((tip, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 8 }}>
                  <CheckCircle2 size={12} style={{ color: 'var(--success)', marginTop: 2, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{tip}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Logs Tab ── */}
      {tab === 'logs' && (
        <div className="card">
          {loadingL ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>
          ) : (logs as any[]).length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 0', gap: 12 }}>
              <Mail size={40} style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>No emails sent yet</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sent emails with open tracking appear here</div>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Recipient</th><th>Subject</th><th>Status</th><th>Opened</th><th>Sent By</th><th>Date</th></tr></thead>
                <tbody>
                  {(logs as any[]).map((log: any) => (
                    <tr key={log.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 28, height: 28, borderRadius: 7, background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Mail size={12} style={{ color: 'var(--accent)' }} />
                          </div>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{log.to}</span>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 13 }}>{log.subject}</td>
                      <td>
                        {log.status === 'SENT'    && <span className="badge badge-green">Sent</span>}
                        {log.status === 'FAILED'  && <span className="badge badge-red">Failed</span>}
                        {log.status === 'PENDING' && <span className="badge badge-yellow">Pending</span>}
                      </td>
                      <td>{log.opened ? <span style={{ fontSize: 12, color: 'var(--success)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Eye size={11}/>Opened</span> : <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>-</span>}</td>
                      <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{log.sentBy?.name || '-'}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{format(new Date(log.createdAt), 'dd MMM yyyy · HH:mm')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <AnimatePresence>
        {showPreview && <PreviewDrawer key="prev" template={showPreview} company={company} onClose={() => setShowPreview(null)} onEditInBuilder={() => router.push(`/email/builder?name=${encodeURIComponent(showPreview.name)}`)} onSend={() => { setShowSend(showPreview); setShowPreview(null); }} />}
        {showSend && <SendModal template={showSend} company={company} onClose={() => setShowSend(null)} />}
        {showCreate && <EditorModal key="create" initial={null} company={company} onClose={() => setShowCreate(false)} onSave={d => saveMut.mutate(d)} loading={saveMut.isPending} />}
        {showCompose && <ComposeModal key="comp" company={company} templates={templates} onClose={() => setShowCompose(false)} />}
      </AnimatePresence>
    </div>
  );
}

/* ─── Compose inline (in tab) ──────── */
function ComposeInline({ templates }: { templates: any[] }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ to: '', subject: '', html: '' });
  const [selTpl, setSelTpl] = useState<any>(null);
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const sendMut = useMutation({
    mutationFn: () => api.post('/email/send', form),
    onSuccess: () => { toast.success('Email sent!'); qc.invalidateQueries({ queryKey: ['email-logs'] }); setForm({ to: '', subject: '', html: '' }); setSelTpl(null); },
    onError: () => toast.error('Failed to send'),
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {(templates as any[]).length > 0 && (
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 7, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Quick Template</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(templates as any[]).slice(0, 6).map((t: any) => {
              const c = TYPE_CFG[t.type as TemplateType] || TYPE_CFG.CUSTOM;
              const sel = selTpl?.id === t.id;
              return (
                <button key={t.id} onClick={() => { setSelTpl(t); set('subject', t.subject); set('html', t.body); }}
                  style={{ padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: `1.5px solid ${sel ? c.color : 'var(--bg-border-strong)'}`, background: sel ? c.bg : 'var(--bg-elevated)', color: sel ? c.color : 'var(--text-secondary)', transition: 'all 0.12s' }}>
                  {t.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {[
        { k: 'to', l: 'To *', p: 'client@example.com', t: 'email' },
        { k: 'subject', l: 'Subject *', p: 'Subject...', t: 'text' },
      ].map(f => (
        <div key={f.k}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 5, letterSpacing: '0.05em', textTransform: 'uppercase' }}>{f.l}</label>
          <input type={f.t} value={(form as any)[f.k]} onChange={e => set(f.k, e.target.value)} placeholder={f.p}
            style={{ width: '100%', padding: '10px 13px', borderRadius: 9, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
        </div>
      ))}
      <div>
        <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 5, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Message *</label>
        <textarea rows={8} value={form.html} onChange={e => set('html', e.target.value)} placeholder="Your message..."
          style={{ width: '100%', padding: '10px 13px', borderRadius: 9, border: '1px solid var(--bg-border-strong)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: 13, lineHeight: 1.6, outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
      </div>
      <button onClick={() => sendMut.mutate()} disabled={sendMut.isPending || !form.to || !form.subject || !form.html}
        style={{ padding: '12px 0', borderRadius: 9, border: 'none', background: '#2563eb', color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: (sendMut.isPending || !form.to || !form.subject || !form.html) ? 0.45 : 1 }}>
        <Send size={14} />{sendMut.isPending ? 'Sending…' : 'Send Email'}
      </button>
    </div>
  );
}
