'use client';

import React, {
  useState, useRef, useCallback, useEffect, useLayoutEffect, useMemo
} from 'react';
import { HexColorPicker } from 'react-colorful';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';
import {
  ArrowLeft, Undo2, Redo2, Copy, Clipboard, CopyPlus, Trash2,
  AlignLeft, AlignCenter, AlignRight, AlignStartVertical, AlignCenterVertical,
  AlignEndVertical, AlignHorizontalDistributeCenter, AlignVerticalDistributeCenter,
  BringToFront, SendToBack, MoveUp, MoveDown,
  Eye, EyeOff, Lock, Unlock, Layers, LayoutGrid, BarChart3,
  Type, Heading1, AlignJustify, MessageSquare,
  Square, Circle, Triangle, Minus, SeparatorHorizontal, Image, Zap, ArrowUpDown,
  Building2, UserCircle, Tag, Table2, Calculator, PenLine, Landmark, ShieldCheck,
  Download, FileText, ImageDown, FileImage, Printer,
  Bold, Italic, Underline, Strikethrough,
  Grid3X3, ChevronDown, Plus, X,
  Move, ZoomIn, ZoomOut, Palette, Upload, Pipette,
  PanelLeftClose, PanelRightClose, PanelLeftOpen, PanelRightOpen,
  LayoutTemplate, Sparkles, Check, ChevronRight,
} from 'lucide-react';

/* ─────────────────────────── TYPES ─────────────────────────── */
export type DocType = 'quote' | 'invoice' | 'receipt';
export type ElType =
  | 'text' | 'heading' | 'subheading' | 'richtext'
  | 'image' | 'logo'
  | 'rect' | 'circle' | 'triangle' | 'line'
  | 'table' | 'summary' | 'billing' | 'from_info'
  | 'badge' | 'signature' | 'divider' | 'callout'
  | 'kvtable' | 'spacer' | 'stamp';

export interface ElStyle {
  bg?: string; color?: string; fontSize?: number; fontFamily?: string;
  fontWeight?: string; fontStyle?: string; textDecoration?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  lineHeight?: number; letterSpacing?: number;
  borderColor?: string; borderWidth?: number;
  borderStyle?: 'solid' | 'dashed' | 'dotted' | 'none';
  borderRadius?: number; boxShadow?: string; padding?: number; opacity?: number;
  gradient?: string; accentColor?: string;
}

export interface LineItem {
  id: string; description: string; hsn: string; qty: number; unit: string;
  rate: number; taxPercent: number; discountPercent: number;
}

export interface DocEl {
  id: string; type: ElType; name: string;
  x: number; y: number; width: number; height: number; rotation: number;
  zIndex: number; locked: boolean; visible: boolean;
  style: ElStyle; content: Record<string, any>;
}

export interface DocData {
  title: string; companyId: string; dealId: string;
  validUntil: string; dueDate: string; notes: string; terms: string;
  items: LineItem[]; discountPercent: number; taxPercent: number;
  docNumber?: string;
}

export interface CanvasBg {
  type: 'solid' | 'gradient' | 'image';
  color: string;
  color2: string;
  angle: number;
  imageUrl: string;
  imageFit: 'cover' | 'contain' | 'repeat';
}

export interface HeaderBg {
  enabled: boolean;
  height: number;
  type: 'solid' | 'gradient' | 'image';
  color: string;
  color2: string;
  angle: number;
  imageUrl: string;
  imageFit: 'cover' | 'contain' | 'repeat';
}

interface SnapLine { axis: 'x' | 'y'; value: number; }

export interface DocumentEditorProps {
  docType: DocType;
  initialElements?: DocEl[];
  initialData?: Partial<DocData>;
  initialCanvasBg?: CanvasBg;
  initialHeaderBg?: HeaderBg;
  onSave: (elements: DocEl[], data: DocData, canvasBg: CanvasBg, headerBg: HeaderBg) => Promise<void>;
  isSaving?: boolean;
  editId?: string;
}

/* ─────────────────────────── CONSTANTS ─────────────────────── */
const CANVAS_W = 794;
const PAGE_H = 1123;

const FONTS = [
  'Inter', 'Poppins', 'DM Sans', 'Playfair Display', 'Georgia',
  'Roboto', 'Lato', 'Montserrat', 'Raleway', 'Nunito',
];

const COLORS_PALETTE = [
  '#0f172a','#1e293b','#334155','#475569','#64748b','#94a3b8','#cbd5e1','#e2e8f0','#f1f5f9','#ffffff',
  '#7c3aed','#6d28d9','#4f46e5','#2563eb','#0284c7','#0891b2','#0d9488','#16a34a','#65a30d','#ca8a04',
  '#dc2626','#e11d48','#db2777','#9333ea','#f97316','#84cc16','#22d3ee','#38bdf8','#818cf8','#f472b6',
  '#2E7D6A','#1d4ed8','#1e3a5f','#0e7490','#166534','#92400e','#881337','#2e1065','#1e1b4b','#fef3c7',
];

const BG_SOLID_PRESETS = [
  '#ffffff','#f8fafc','#f1f5f9','#e2e8f0','#0f172a','#1e293b',
  '#eff6ff','#faf5ff','#fff7ed','#f0fdf4','#fef2f2','#fefce8',
  '#dbeafe','#ede9fe','#ffedd5','#dcfce7','#fce7f3','#ecfeff',
];

const BG_GRADIENTS = [
  { label: 'Ocean',   c1: '#0284c7', c2: '#0891b2', a: 135 },
  { label: 'Forest',  c1: '#166534', c2: '#16a34a', a: 135 },
  { label: 'Night',   c1: '#0f172a', c2: '#1e293b', a: 135 },
  { label: 'Sunset',  c1: '#f97316', c2: '#dc2626', a: 135 },
  { label: 'Purple',  c1: '#7c3aed', c2: '#db2777', a: 135 },
  { label: 'Gold',    c1: '#ca8a04', c2: '#f97316', a: 135 },
  { label: 'Indigo',  c1: '#6366f1', c2: '#0891b2', a: 135 },
  { label: 'Rose',    c1: '#e11d48', c2: '#9333ea', a: 135 },
  { label: 'Teal',    c1: '#0d9488', c2: '#2563eb', a: 135 },
  { label: 'Warm',    c1: '#fef3c7', c2: '#fde68a', a: 135 },
  { label: 'Sky',     c1: '#bae6fd', c2: '#e0f2fe', a: 160 },
  { label: 'Mint',    c1: '#d1fae5', c2: '#a7f3d0', a: 135 },
];

const SHADOWS = [
  { label: 'None',   value: 'none' },
  { label: 'Soft',   value: '0 2px 8px rgba(0,0,0,0.08)' },
  { label: 'Medium', value: '0 4px 16px rgba(0,0,0,0.12)' },
  { label: 'Strong', value: '0 8px 32px rgba(0,0,0,0.2)' },
  { label: 'Inset',  value: 'inset 0 2px 4px rgba(0,0,0,0.1)' },
];

export const DEFAULT_CANVAS_BG: CanvasBg = {
  type: 'solid', color: '#ffffff', color2: '#e2e8f0',
  angle: 135, imageUrl: '', imageFit: 'cover',
};

export const DEFAULT_HEADER_BG: HeaderBg = {
  enabled: false, height: 128,
  type: 'solid', color: '#0f172a', color2: '#1e3a5f',
  angle: 135, imageUrl: '', imageFit: 'cover',
};

const HEADER_BG_PRESETS: { label: string; bg: Partial<HeaderBg> }[] = [
  { label: 'Dark',    bg: { type: 'solid',    color: '#0f172a' } },
  { label: 'Indigo',  bg: { type: 'solid',    color: '#4f46e5' } },
  { label: 'Teal',    bg: { type: 'solid',    color: '#0d9488' } },
  { label: 'Forest',  bg: { type: 'solid',    color: '#166534' } },
  { label: 'Crimson', bg: { type: 'solid',    color: '#991b1b' } },
  { label: 'Purple',  bg: { type: 'solid',    color: '#7c3aed' } },
  { label: 'Navy',    bg: { type: 'gradient', color: '#1e3a5f', color2: '#0284c7', angle: 135 } },
  { label: 'Sunset',  bg: { type: 'gradient', color: '#f97316', color2: '#dc2626', angle: 135 } },
  { label: 'Night',   bg: { type: 'gradient', color: '#0f172a', color2: '#1e293b', angle: 135 } },
  { label: 'Emerald', bg: { type: 'gradient', color: '#065f46', color2: '#0d9488', angle: 135 } },
  { label: 'Violet',  bg: { type: 'gradient', color: '#6d28d9', color2: '#db2777', angle: 135 } },
  { label: 'Gold',    bg: { type: 'gradient', color: '#92400e', color2: '#f59e0b', angle: 135 } },
];

type BlockDef = { type: ElType; label: string; Icon: React.ElementType; color: string; w: number; h: number };
const BLOCK_LIBRARY: { group: string; items: BlockDef[] }[] = [
  {
    group: 'Document Blocks',
    items: [
      { type: 'from_info', label: 'Company Info', Icon: Building2,   color: '#6366f1', w: 340, h: 90 },
      { type: 'billing',   label: 'Bill To',      Icon: UserCircle,  color: '#0891b2', w: 340, h: 90 },
      { type: 'badge',     label: 'Doc Badge',    Icon: Tag,         color: '#f59e0b', w: 220, h: 90 },
      { type: 'table',     label: 'Line Items',   Icon: Table2,      color: '#10b981', w: 754, h: 200 },
      { type: 'summary',   label: 'Totals',       Icon: Calculator,  color: '#f97316', w: 320, h: 140 },
      { type: 'signature', label: 'Signature',    Icon: PenLine,     color: '#8b5cf6', w: 300, h: 80 },
      { type: 'kvtable',   label: 'Bank Details', Icon: Landmark,    color: '#0d9488', w: 280, h: 110 },
      { type: 'stamp',     label: 'Stamp',        Icon: ShieldCheck, color: '#16a34a', w: 120, h: 120 },
    ],
  },
  {
    group: 'Text',
    items: [
      { type: 'heading',    label: 'Heading',    Icon: Heading1,      color: '#1e293b', w: 400, h: 50 },
      { type: 'subheading', label: 'Subheading', Icon: AlignJustify,  color: '#334155', w: 350, h: 36 },
      { type: 'text',       label: 'Text',       Icon: Type,          color: '#475569', w: 300, h: 60 },
      { type: 'richtext',   label: 'Rich Text',  Icon: AlignLeft,     color: '#64748b', w: 350, h: 80 },
      { type: 'callout',    label: 'Callout',    Icon: MessageSquare, color: '#3b82f6', w: 340, h: 60 },
    ],
  },
  {
    group: 'Shapes',
    items: [
      { type: 'rect',     label: 'Rectangle', Icon: Square,              color: '#94a3b8', w: 200, h: 80 },
      { type: 'circle',   label: 'Circle',    Icon: Circle,              color: '#94a3b8', w: 100, h: 100 },
      { type: 'triangle', label: 'Triangle',  Icon: Triangle,            color: '#94a3b8', w: 120, h: 100 },
      { type: 'line',     label: 'Line',      Icon: Minus,               color: '#94a3b8', w: 300, h: 4 },
      { type: 'divider',  label: 'Divider',   Icon: SeparatorHorizontal, color: '#94a3b8', w: 754, h: 24 },
    ],
  },
  {
    group: 'Media',
    items: [
      { type: 'image',  label: 'Image',  Icon: Image,       color: '#6366f1', w: 200, h: 150 },
      { type: 'logo',   label: 'Logo',   Icon: Zap,         color: '#f59e0b', w: 120, h: 50 },
      { type: 'spacer', label: 'Spacer', Icon: ArrowUpDown, color: '#94a3b8', w: 754, h: 32 },
    ],
  },
];

const DEFAULT_ELEMENT_CONTENT: Record<string, Record<string, any>> = {
  text:       { text: 'Add your text here' },
  heading:    { text: 'Section Heading' },
  subheading: { text: 'Subheading' },
  richtext:   { html: '<p>Type your content here…</p>' },
  callout:    { text: 'Important notice or highlight', variant: 'info' },
  rect: {}, circle: {}, triangle: {}, line: {},
  divider:    { label: '' },
  spacer:     {},
  image:      { url: '', fit: 'contain', alt: '', caption: '' },
  logo:       { url: '/logo-dark.svg' },
  from_info:  { showGstin: true, showPhone: true, showEmail: true },
  billing:    { showGstin: true },
  badge:      { badgeText: 'Quotation', showDate: true, showValid: true },
  table:      { showHsn: false, showDiscount: false, showTax: true, altRows: true, accent: '#2E7D6A', headerBg: '#0f172a' },
  summary:    { showWords: true, accent: '#2E7D6A' },
  signature:  { cols: 2, labels: ['Authorised Signatory', 'Client Acceptance'] },
  kvtable:    { title: 'Bank Details', rows: [{ k: 'Bank', v: 'HDFC Bank' }, { k: 'Account No', v: '' }, { k: 'IFSC', v: '' }] },
  stamp:      { text: 'APPROVED', color: '#16a34a', shape: 'round' },
};

const DEFAULT_ELEMENT_STYLE: Record<string, ElStyle> = {
  text:       { fontSize: 12, color: '#1e293b', fontFamily: 'Inter', fontWeight: '400', lineHeight: 1.6, padding: 8 },
  heading:    { fontSize: 22, color: '#0f172a', fontFamily: 'Inter', fontWeight: '700', lineHeight: 1.2, padding: 8 },
  subheading: { fontSize: 16, color: '#334155', fontFamily: 'Inter', fontWeight: '600', lineHeight: 1.3, padding: 6 },
  richtext:   { fontSize: 11, color: '#1e293b', fontFamily: 'Inter', fontWeight: '400', lineHeight: 1.7, padding: 10 },
  callout:    { fontSize: 11, color: '#1e40af', bg: '#eff6ff', fontFamily: 'Inter', borderRadius: 8, padding: 12, borderColor: '#bfdbfe', borderWidth: 1, borderStyle: 'solid' },
  rect:       { bg: '#e2e8f0', borderRadius: 6 },
  circle:     { bg: '#e2e8f0' },
  triangle:   { bg: '#e2e8f0' },
  line:       { bg: '#cbd5e1' },
  divider:    { bg: '#e2e8f0' },
  spacer:     { bg: 'transparent' },
  image:      { borderRadius: 0, padding: 0 },
  logo:       { padding: 0 },
  from_info:  { bg: '#f8fafc', borderRadius: 6, padding: 16, borderColor: '#e2e8f0', borderWidth: 1, borderStyle: 'solid' },
  billing:    { bg: '#f8fafc', borderRadius: 6, padding: 16, borderColor: '#e2e8f0', borderWidth: 1, borderStyle: 'solid' },
  badge:      { bg: '#0f172a', color: '#ffffff', borderRadius: 8, padding: 14 },
  table:      { bg: '#ffffff' },
  summary:    { bg: '#ffffff', borderRadius: 8 },
  signature:  { bg: '#f8fafc', borderRadius: 6, padding: 16, borderColor: '#e2e8f0', borderWidth: 1, borderStyle: 'solid' },
  kvtable:    { bg: '#f8fafc', borderRadius: 6, padding: 12, borderColor: '#e2e8f0', borderWidth: 1, borderStyle: 'solid' },
  stamp:      { opacity: 0.85 },
};

/* ─────────────────────────── HELPERS ───────────────────────── */
const uid = () => Math.random().toString(36).slice(2, 9);
const cloneDeep = (o: any) => JSON.parse(JSON.stringify(o));
const isLight = (hex: string) => {
  if (!hex || !hex.startsWith('#') || hex.length < 7) return true;
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 145;
};
const inr = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2 });
const fmtDate = (d: string) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
const isTextEl = (t: ElType) => ['text', 'heading', 'subheading', 'richtext', 'callout'].includes(t);

export function getCanvasBgCSS(bg: CanvasBg): React.CSSProperties {
  if (bg.type === 'gradient') {
    return {
      backgroundColor: 'transparent',
      backgroundImage: `linear-gradient(${bg.angle}deg, ${bg.color} 0%, ${bg.color2} 100%)`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    };
  }
  if (bg.type === 'image' && bg.imageUrl) {
    return {
      backgroundColor: '#ffffff',
      backgroundImage: `url(${bg.imageUrl})`,
      backgroundSize: bg.imageFit === 'repeat' ? 'auto' : bg.imageFit,
      backgroundPosition: 'center',
      backgroundRepeat: bg.imageFit === 'repeat' ? 'repeat' : 'no-repeat',
    };
  }
  // solid
  return {
    backgroundColor: bg.color || '#ffffff',
    backgroundImage: 'none',
    backgroundSize: 'auto',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
  };
}

function numberToWords(n: number): string {
  const ones = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  function conv(x: number): string {
    if (!x) return '';
    if (x < 20) return ones[x];
    if (x < 100) return tens[~~(x/10)]+(x%10?' '+ones[x%10]:'');
    if (x < 1e3) return ones[~~(x/100)]+' Hundred'+(x%100?' '+conv(x%100):'');
    if (x < 1e5) return conv(~~(x/1e3))+' Thousand'+(x%1e3?' '+conv(x%1e3):'');
    if (x < 1e7) return conv(~~(x/1e5))+' Lakh'+(x%1e5?' '+conv(x%1e5):'');
    return conv(~~(x/1e7))+' Crore'+(x%1e7?' '+conv(x%1e7):'');
  }
  if (!n) return 'Zero Rupees Only';
  const i = Math.floor(n), d = Math.round((n-i)*100);
  return 'Rupees '+conv(i)+(d?' and '+conv(d)+' Paise':'')+' Only';
}

function calcTotals(items: LineItem[], discountPercent: number) {
  let subtotal = 0, taxTotal = 0;
  items.forEach(it => {
    const lineAmt = it.qty * it.rate;
    const lineDisc = lineAmt * (it.discountPercent || 0) / 100;
    const afterDisc = lineAmt - lineDisc;
    subtotal += afterDisc;
    taxTotal += afterDisc * (it.taxPercent || 0) / 100;
  });
  const discount = subtotal * discountPercent / 100;
  return { subtotal, discount, taxTotal, total: subtotal - discount + taxTotal };
}

function createEl(type: ElType, x: number, y: number, zIndex: number, overrides?: Partial<DocEl>): DocEl {
  const meta = BLOCK_LIBRARY.flatMap(g => g.items).find(b => b.type === type);
  const w = overrides?.width ?? meta?.w ?? 200;
  const h = overrides?.height ?? meta?.h ?? 80;
  const name = type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  // Destructure so style/content are merged with defaults, not replaced
  const { style: styleOverride, content: contentOverride, ...restOverrides } = overrides || {};
  return {
    id: uid(), type, name, x, y, width: w, height: h, rotation: 0,
    zIndex, locked: false, visible: true,
    style: { ...cloneDeep(DEFAULT_ELEMENT_STYLE[type] || {}), ...(styleOverride || {}) },
    content: { ...cloneDeep(DEFAULT_ELEMENT_CONTENT[type] || {}), ...(contentOverride || {}) },
    ...restOverrides,
  };
}

/* ─────────────────────────── SNAP LINES ────────────────────── */
function computeSnap(
  draggingIds: string[],
  allEls: DocEl[],
  starts: Record<string, { x: number; y: number }>,
  rawDx: number,
  rawDy: number,
  zoom: number,
): { dx: number; dy: number; lines: SnapLine[] } {
  const SNAP = 7 / zoom;
  const others = allEls.filter(e => !draggingIds.includes(e.id) && e.visible);
  const primary = allEls.find(e => draggingIds.includes(e.id));
  if (!primary || !starts[primary.id]) return { dx: rawDx, dy: rawDy, lines: [] };

  const px = starts[primary.id].x + rawDx;
  const py = starts[primary.id].y + rawDy;
  const pcx = px + primary.width / 2;
  const pcy = py + primary.height / 2;
  const pr = px + primary.width;
  const pb = py + primary.height;

  const xCands: number[] = [0, CANVAS_W / 2, CANVAS_W];
  const yCands: number[] = [0, PAGE_H / 2, PAGE_H];
  others.forEach(e => {
    xCands.push(e.x, e.x + e.width / 2, e.x + e.width);
    yCands.push(e.y, e.y + e.height / 2, e.y + e.height);
  });

  let adjDx = rawDx, adjDy = rawDy;
  const lines: SnapLine[] = [];

  for (const cx of xCands) {
    const d1 = Math.abs(px - cx), d2 = Math.abs(pcx - cx), d3 = Math.abs(pr - cx);
    const dmin = Math.min(d1, d2, d3);
    if (dmin < SNAP) {
      adjDx = d1 <= d2 && d1 <= d3 ? rawDx - (px - cx) : d2 <= d3 ? rawDx - (pcx - cx) : rawDx - (pr - cx);
      lines.push({ axis: 'x', value: cx }); break;
    }
  }
  for (const cy of yCands) {
    const d1 = Math.abs(py - cy), d2 = Math.abs(pcy - cy), d3 = Math.abs(pb - cy);
    const dmin = Math.min(d1, d2, d3);
    if (dmin < SNAP) {
      adjDy = d1 <= d2 && d1 <= d3 ? rawDy - (py - cy) : d2 <= d3 ? rawDy - (pcy - cy) : rawDy - (pb - cy);
      lines.push({ axis: 'y', value: cy }); break;
    }
  }
  return { dx: adjDx, dy: adjDy, lines };
}

/* ─────────────────────────── DEFAULT TEMPLATE ──────────────── */
function buildDefaultTemplate(docType: DocType): DocEl[] {
  const badgeLabel = docType === 'invoice' ? 'Invoice' : docType === 'receipt' ? 'Receipt' : 'Quotation';
  return [
    createEl('logo',      20,  20, 1, { width: 130, height: 44 }),
    createEl('badge',    554,  16, 2, { width: 220, height: 96, content: { badgeText: badgeLabel, showDate: true, showValid: docType === 'quote' } }),
    createEl('from_info', 20, 132, 3, { width: 360, height: 96 }),
    createEl('billing',  394, 132, 4, { width: 360, height: 96 }),
    createEl('table',     20, 248, 5, { width: 754, height: 220 }),
    createEl('summary',  434, 488, 6, { width: 340, height: 148 }),
    createEl('kvtable',   20, 488, 7, { width: 280, height: 110 }),
    createEl('divider',   20, 656, 8, { width: 754, height: 20 }),
    createEl('signature', 20, 688, 9, { width: 754, height: 80 }),
  ];
}

/* ─────────────────────────── ADDITIONAL TEMPLATES ──────────── */
function buildModernTemplate(docType: DocType): DocEl[] {
  const lbl = docType === 'invoice' ? 'Invoice' : docType === 'receipt' ? 'Receipt' : 'Quotation';
  return [
    createEl('logo',      30,  24, 1, { width: 120, height: 40 }),
    createEl('badge',    530,  16, 2, { width: 244, height: 100, style: { bg: '#6366f1', color: '#fff', borderRadius: 12, padding: 14 }, content: { badgeText: lbl, showDate: true, showValid: docType === 'quote' } }),
    createEl('divider',   20, 132, 3, { width: 754, height: 4,   style: { bg: '#6366f1' } }),
    createEl('from_info', 20, 150, 4, { width: 360, height: 90,  style: { bg: 'transparent', borderWidth: 0 } }),
    createEl('billing',  394, 150, 5, { width: 360, height: 90,  style: { bg: '#eff0ff', borderRadius: 10, borderWidth: 0 } }),
    createEl('table',     20, 260, 6, { width: 754, height: 224, content: { showTax: true, altRows: true, accent: '#6366f1', headerBg: '#6366f1' } }),
    createEl('summary',  434, 502, 7, { width: 340, height: 148, content: { showWords: true, accent: '#6366f1' } }),
    createEl('kvtable',   20, 502, 8, { width: 280, height: 110 }),
    createEl('signature', 20, 668, 9, { width: 754, height: 80 }),
  ];
}

function buildCorporateTemplate(docType: DocType): DocEl[] {
  const lbl = docType === 'invoice' ? 'Invoice' : docType === 'receipt' ? 'Receipt' : 'Quotation';
  return [
    createEl('logo',      30,  28, 1, { width: 130, height: 44 }),
    createEl('badge',    530,  20, 2, { width: 244, height: 100, style: { bg: '#0284c7', color: '#fff', borderRadius: 4 }, content: { badgeText: lbl, showDate: true, showValid: docType === 'quote' } }),
    createEl('divider',   20, 136, 3, { width: 754, height: 2,   style: { bg: '#e2e8f0' } }),
    createEl('from_info', 20, 152, 4, { width: 360, height: 96,  style: { bg: '#f0f9ff', borderRadius: 4, borderWidth: 1, borderColor: '#bae6fd', borderStyle: 'solid' } }),
    createEl('billing',  394, 152, 5, { width: 360, height: 96,  style: { bg: '#f0f9ff', borderRadius: 4, borderWidth: 1, borderColor: '#bae6fd', borderStyle: 'solid' } }),
    createEl('table',     20, 268, 6, { width: 754, height: 240, content: { showTax: true, altRows: true, accent: '#0284c7', headerBg: '#0c4a6e' } }),
    createEl('summary',  434, 526, 7, { width: 340, height: 148, content: { showWords: true, accent: '#0284c7' } }),
    createEl('kvtable',   20, 526, 8, { width: 280, height: 110 }),
    createEl('divider',   20, 654, 9, { width: 754, height: 2,   style: { bg: '#e2e8f0' } }),
    createEl('signature', 20, 668, 10, { width: 754, height: 80 }),
  ];
}

function buildCreativeTemplate(docType: DocType): DocEl[] {
  const lbl = docType === 'invoice' ? 'Invoice' : docType === 'receipt' ? 'Receipt' : 'Quotation';
  return [
    createEl('rect',       0,   0, 1, { width: 794, height: 130, style: { bg: '#0f172a', borderRadius: 0 } }),
    createEl('logo',      30,  28, 2, { width: 130, height: 44,  style: { padding: 0 } }),
    createEl('badge',    530,  18, 3, { width: 244, height: 104, style: { bg: 'transparent', color: '#fff', borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderStyle: 'solid' }, content: { badgeText: lbl, showDate: true, showValid: docType === 'quote' } }),
    createEl('from_info', 20, 152, 4, { width: 360, height: 96,  style: { bg: '#f8fafc', borderRadius: 8, borderWidth: 0 } }),
    createEl('billing',  394, 152, 5, { width: 360, height: 96,  style: { bg: '#fef9c3', borderRadius: 8, borderWidth: 0 } }),
    createEl('table',     20, 268, 6, { width: 754, height: 224, content: { showTax: true, altRows: true, accent: '#ca8a04', headerBg: '#0f172a' } }),
    createEl('summary',  434, 510, 7, { width: 340, height: 148, content: { showWords: true, accent: '#ca8a04' } }),
    createEl('kvtable',   20, 510, 8, { width: 280, height: 110 }),
    createEl('divider',   20, 676, 9, { width: 754, height: 2,   style: { bg: '#e2e8f0' } }),
    createEl('signature', 20, 690, 10, { width: 754, height: 80 }),
  ];
}

function buildExecutiveTemplate(docType: DocType): DocEl[] {
  const lbl = docType === 'invoice' ? 'Invoice' : docType === 'receipt' ? 'Receipt' : 'Quotation';
  return [
    createEl('rect',       0,   0, 1, { width: 794, height: 8,   style: { bg: '#7c3aed', borderRadius: 0 } }),
    createEl('logo',      30,  28, 2, { width: 130, height: 44 }),
    createEl('badge',    530,  22, 3, { width: 244, height: 100, style: { bg: '#7c3aed', color: '#fff', borderRadius: 8 }, content: { badgeText: lbl, showDate: true, showValid: docType === 'quote' } }),
    createEl('rect',       0, 136, 4, { width: 794, height: 1,   style: { bg: '#ede9fe', borderRadius: 0 } }),
    createEl('from_info', 20, 150, 5, { width: 360, height: 96,  style: { bg: '#faf5ff', borderRadius: 8, borderWidth: 1, borderColor: '#ede9fe', borderStyle: 'solid' } }),
    createEl('billing',  394, 150, 6, { width: 360, height: 96,  style: { bg: '#faf5ff', borderRadius: 8, borderWidth: 1, borderColor: '#ede9fe', borderStyle: 'solid' } }),
    createEl('table',     20, 264, 7, { width: 754, height: 224, content: { showTax: true, altRows: true, accent: '#7c3aed', headerBg: '#4c1d95' } }),
    createEl('summary',  434, 506, 8, { width: 340, height: 148, content: { showWords: true, accent: '#7c3aed' } }),
    createEl('kvtable',   20, 506, 9, { width: 280, height: 110 }),
    createEl('rect',       0, 674, 10, { width: 794, height: 4,  style: { bg: '#7c3aed', borderRadius: 0 } }),
    createEl('signature', 20, 690, 11, { width: 754, height: 80, style: { bg: '#faf5ff', borderRadius: 6, borderWidth: 1, borderColor: '#ede9fe', borderStyle: 'solid' } }),
  ];
}

function buildMinimalTemplate(docType: DocType): DocEl[] {
  const lbl = docType === 'invoice' ? 'Invoice' : docType === 'receipt' ? 'Receipt' : 'Quotation';
  return [
    createEl('logo',       20,  24, 1, { width: 120, height: 40 }),
    createEl('heading',   300,  24, 2, { width: 474, height: 44, style: { fontSize: 28, fontWeight: '300', color: '#94a3b8', textAlign: 'right', padding: 0 }, content: { text: lbl.toUpperCase() } }),
    createEl('divider',    20,  80, 3, { width: 754, height: 1,   style: { bg: '#e2e8f0' } }),
    createEl('from_info',  20,  96, 4, { width: 360, height: 80,  style: { bg: 'transparent', borderWidth: 0, padding: 0 } }),
    createEl('billing',   394,  96, 5, { width: 360, height: 80,  style: { bg: 'transparent', borderWidth: 0, padding: 0 } }),
    createEl('badge',     570, 100, 6, { width: 204, height: 76,  style: { bg: '#f8fafc', borderRadius: 6, borderWidth: 1, borderColor: '#e2e8f0', borderStyle: 'solid', color: '#0f172a' }, content: { badgeText: lbl, showDate: true, showValid: docType === 'quote' } }),
    createEl('table',      20, 196, 7, { width: 754, height: 220, content: { showTax: true, altRows: false, accent: '#334155', headerBg: '#334155' } }),
    createEl('summary',   434, 434, 8, { width: 340, height: 140, content: { showWords: false, accent: '#334155' } }),
    createEl('kvtable',    20, 434, 9, { width: 280, height: 110 }),
    createEl('divider',    20, 594, 10, { width: 754, height: 1,  style: { bg: '#e2e8f0' } }),
    createEl('signature',  20, 606, 11, { width: 754, height: 80, style: { bg: 'transparent', borderWidth: 0, padding: 0 } }),
  ];
}

/* ─────────────────────────── TEMPLATE CONFIG ───────────────── */
export interface TemplateConfig {
  id: string;
  name: string;
  description: string;
  accentColor: string;
  bgColor: string;
  canvasBg: CanvasBg;
  headerBg: HeaderBg;
  build: (docType: DocType) => DocEl[];
}

export const TEMPLATES: TemplateConfig[] = [
  {
    id: 'classic',
    name: 'Classic Pro',
    description: 'Timeless dark header with structured layout',
    accentColor: '#2E7D6A',
    bgColor: '#ffffff',
    canvasBg: { type: 'solid', color: '#ffffff', color2: '#e2e8f0', angle: 135, imageUrl: '', imageFit: 'cover' },
    headerBg: { enabled: false, height: 128, type: 'solid', color: '#0f172a', color2: '#1e3a5f', angle: 135, imageUrl: '', imageFit: 'cover' },
    build: buildDefaultTemplate,
  },
  {
    id: 'modern',
    name: 'Modern Indigo',
    description: 'Bold indigo accents on a soft background',
    accentColor: '#6366f1',
    bgColor: '#f8fafc',
    canvasBg: { type: 'solid', color: '#f8fafc', color2: '#eff0ff', angle: 135, imageUrl: '', imageFit: 'cover' },
    headerBg: { enabled: false, height: 128, type: 'solid', color: '#6366f1', color2: '#4f46e5', angle: 135, imageUrl: '', imageFit: 'cover' },
    build: buildModernTemplate,
  },
  {
    id: 'corporate',
    name: 'Corporate Blue',
    description: 'Authoritative sky-blue with crisp borders',
    accentColor: '#0284c7',
    bgColor: '#ffffff',
    canvasBg: { type: 'solid', color: '#ffffff', color2: '#e0f2fe', angle: 135, imageUrl: '', imageFit: 'cover' },
    headerBg: { enabled: false, height: 128, type: 'gradient', color: '#0c4a6e', color2: '#0284c7', angle: 135, imageUrl: '', imageFit: 'cover' },
    build: buildCorporateTemplate,
  },
  {
    id: 'creative',
    name: 'Creative Dark',
    description: 'Dark header with warm gold accents',
    accentColor: '#ca8a04',
    bgColor: '#ffffff',
    canvasBg: { type: 'solid', color: '#ffffff', color2: '#fef9c3', angle: 135, imageUrl: '', imageFit: 'cover' },
    headerBg: { enabled: true, height: 130, type: 'solid', color: '#0f172a', color2: '#1e293b', angle: 135, imageUrl: '', imageFit: 'cover' },
    build: buildCreativeTemplate,
  },
  {
    id: 'executive',
    name: 'Executive Purple',
    description: 'Premium feel with violet accents and borders',
    accentColor: '#7c3aed',
    bgColor: '#ffffff',
    canvasBg: { type: 'solid', color: '#ffffff', color2: '#faf5ff', angle: 135, imageUrl: '', imageFit: 'cover' },
    headerBg: { enabled: false, height: 128, type: 'solid', color: '#7c3aed', color2: '#4c1d95', angle: 135, imageUrl: '', imageFit: 'cover' },
    build: buildExecutiveTemplate,
  },
  {
    id: 'minimal',
    name: 'Pure Minimal',
    description: 'Ultra-clean, typography-first design',
    accentColor: '#334155',
    bgColor: '#ffffff',
    canvasBg: { type: 'solid', color: '#ffffff', color2: '#f8fafc', angle: 135, imageUrl: '', imageFit: 'cover' },
    headerBg: { enabled: false, height: 128, type: 'solid', color: '#334155', color2: '#1e293b', angle: 135, imageUrl: '', imageFit: 'cover' },
    build: buildMinimalTemplate,
  },
];

/* ─────────────────────────── TEMPLATE GALLERY ──────────────── */
function TemplateThumbnail({ template, isSelected }: { template: TemplateConfig; isSelected: boolean }) {
  const accent = template.accentColor;
  const hasHeader = template.headerBg.enabled;
  const headerColor = template.headerBg.color;
  return (
    <div style={{ position: 'relative', width: '100%', paddingBottom: '130%', background: template.bgColor, borderRadius: 6, overflow: 'hidden', border: `2px solid ${isSelected ? accent : 'transparent'}`, boxShadow: isSelected ? `0 0 0 2px ${accent}40` : '0 2px 8px rgba(0,0,0,0.1)', transition: 'all 0.15s' }}>
      <div style={{ position: 'absolute', inset: 0 }}>
        {/* Header band or top bar */}
        {hasHeader
          ? <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '22%', background: headerColor }} />
          : <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: accent }} />
        }
        {/* Logo placeholder */}
        <div style={{ position: 'absolute', top: hasHeader ? '4%' : '6%', left: '5%', width: '22%', height: '5%', background: hasHeader ? 'rgba(255,255,255,0.3)' : '#e2e8f0', borderRadius: 2 }} />
        {/* Badge placeholder */}
        <div style={{ position: 'absolute', top: hasHeader ? '4%' : '5%', right: '5%', width: '28%', height: '14%', background: accent, borderRadius: 4, opacity: 0.9 }} />
        {/* From / Bill To blocks */}
        <div style={{ position: 'absolute', top: hasHeader ? '28%' : '24%', left: '5%', width: '42%', height: '12%', background: '#f1f5f9', borderRadius: 3 }} />
        <div style={{ position: 'absolute', top: hasHeader ? '28%' : '24%', right: '5%', width: '42%', height: '12%', background: '#f1f5f9', borderRadius: 3 }} />
        {/* Table header */}
        <div style={{ position: 'absolute', top: hasHeader ? '44%' : '40%', left: '5%', right: '5%', height: '6%', background: accent, borderRadius: '2px 2px 0 0', opacity: 0.85 }} />
        {/* Table rows */}
        {[0, 1, 2].map(i => (
          <div key={i} style={{ position: 'absolute', top: `${(hasHeader ? 44 : 40) + 6 + i * 5.5}%`, left: '5%', right: '5%', height: '4%', background: i % 2 === 0 ? '#f8fafc' : `${accent}12`, borderRadius: 1 }} />
        ))}
        {/* Summary block */}
        <div style={{ position: 'absolute', top: '66%', right: '5%', width: '38%', height: '14%', background: accent, borderRadius: 4, opacity: 0.9 }} />
        {/* Bank details */}
        <div style={{ position: 'absolute', top: '66%', left: '5%', width: '32%', height: '12%', background: '#f1f5f9', borderRadius: 3 }} />
        {/* Bottom bar */}
        <div style={{ position: 'absolute', bottom: '8%', left: '5%', right: '5%', height: '1px', background: '#e2e8f0' }} />
        {/* Signature */}
        <div style={{ position: 'absolute', bottom: '2%', left: '5%', right: '5%', height: '5%', background: '#f8fafc', borderRadius: 2 }} />
        {/* Selected checkmark */}
        {isSelected && (
          <div style={{ position: 'absolute', top: 6, left: 6, width: 18, height: 18, background: accent, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Check size={10} color="#fff" strokeWidth={3} />
          </div>
        )}
      </div>
    </div>
  );
}

function TemplateGallery({ docType, onSelect, onSkip }: { docType: DocType; onSelect: (t: TemplateConfig) => void; onSkip: () => void }) {
  const [selected, setSelected] = useState<string>('classic');
  const [customBg, setCustomBg] = useState<string>('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleCustomUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => {
      setCustomBg(ev.target?.result as string);
      setSelected('custom');
    };
    reader.readAsDataURL(f);
  };

  const handleUse = () => {
    if (selected === 'custom') {
      const bg: CanvasBg = { type: 'image', color: '#ffffff', color2: '#e2e8f0', angle: 135, imageUrl: customBg, imageFit: 'cover' };
      const customTemplate: TemplateConfig = {
        id: 'custom', name: 'Custom', description: 'Your uploaded background', accentColor: '#6366f1', bgColor: '#ffffff',
        canvasBg: bg, headerBg: DEFAULT_HEADER_BG, build: buildDefaultTemplate,
      };
      onSelect(customTemplate);
    } else {
      onSelect(TEMPLATES.find(t => t.id === selected) || TEMPLATES[0]);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(15,23,42,0.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(6px)', fontFamily: 'Inter,system-ui,sans-serif' }}>
      <div style={{ background: 'var(--bg-surface,#fff)', borderRadius: 18, boxShadow: '0 40px 100px rgba(0,0,0,0.45)', width: 'min(92vw,1040px)', maxHeight: '88vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Header */}
        <div style={{ padding: '22px 28px 18px', borderBottom: '1px solid var(--bg-border,#e2e8f0)', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 38, height: 38, background: 'linear-gradient(135deg,#6366f1,#0891b2)', borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <LayoutTemplate size={19} color="#fff" />
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary,#0f172a)' }}>Choose a Template</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary,#64748b)', marginTop: 1 }}>Pick a starting point — every element is fully editable after</div>
              </div>
            </div>
            <button onClick={onSkip} style={{ padding: '6px 16px', background: 'var(--bg-hover,#f1f5f9)', border: '1px solid var(--bg-border,#e2e8f0)', borderRadius: 8, cursor: 'pointer', fontSize: 12, color: 'var(--text-secondary,#64748b)', fontWeight: 500 }}>
              Start Blank
            </button>
          </div>
        </div>

        {/* Grid */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 28px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 18 }}>
            {TEMPLATES.map(t => (
              <div key={t.id} onClick={() => setSelected(t.id)} style={{ cursor: 'pointer' }}>
                <TemplateThumbnail template={t} isSelected={selected === t.id} />
                <div style={{ marginTop: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 9, height: 9, borderRadius: '50%', background: t.accentColor, flexShrink: 0 }} />
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary,#0f172a)' }}>{t.name}</div>
                    {selected === t.id && <Check size={11} color={t.accentColor} style={{ marginLeft: 'auto' }} />}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-secondary,#64748b)', marginTop: 2, paddingLeft: 15, lineHeight: 1.4 }}>{t.description}</div>
                </div>
              </div>
            ))}

            {/* Custom upload tile */}
            <div>
              <div
                onClick={() => fileRef.current?.click()}
                style={{ position: 'relative', width: '100%', paddingBottom: '130%', borderRadius: 8, overflow: 'hidden', border: `2px ${selected === 'custom' ? 'solid #6366f1' : 'dashed #cbd5e1'}`, cursor: 'pointer', background: customBg ? undefined : '#f8fafc', boxShadow: selected === 'custom' ? '0 0 0 2px #6366f140' : undefined, transition: 'all 0.15s' }}>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  {customBg
                    ? <img src={customBg} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                    : <>
                        <div style={{ width: 36, height: 36, background: '#eff0ff', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Upload size={16} color="#6366f1" />
                        </div>
                        <span style={{ fontSize: 10.5, color: '#64748b', fontWeight: 500, textAlign: 'center', lineHeight: 1.4, padding: '0 12px' }}>Upload your own background</span>
                      </>
                  }
                  {customBg && selected === 'custom' && (
                    <div style={{ position: 'absolute', top: 6, left: 6, width: 18, height: 18, background: '#6366f1', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Check size={10} color="#fff" strokeWidth={3} />
                    </div>
                  )}
                </div>
              </div>
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleCustomUpload} />
              <div style={{ marginTop: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 9, height: 9, borderRadius: '50%', background: '#6366f1', flexShrink: 0 }} />
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary,#0f172a)' }}>Custom Upload</div>
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--text-secondary,#64748b)', marginTop: 2, paddingLeft: 15, lineHeight: 1.4 }}>Use your own image as background</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 28px', borderTop: '1px solid var(--bg-border,#e2e8f0)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={13} color="#6366f1" />
            <span style={{ fontSize: 11.5, color: 'var(--text-secondary,#64748b)' }}>Ctrl+scroll to zoom · Space+drag to pan · All elements customizable</span>
          </div>
          <button onClick={handleUse} disabled={selected === 'custom' && !customBg}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 22px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 8, cursor: selected === 'custom' && !customBg ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 600, opacity: selected === 'custom' && !customBg ? 0.5 : 1 }}>
            Use Template <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────── EDITABLE TEXT ─────────────────── */
function Editable({ tag: Tag = 'div', value, onChange, placeholder = '…', style, multiline, rich, isEditing }: {
  tag?: any; value: string; onChange?: (v: string) => void; placeholder?: string;
  style?: React.CSSProperties; multiline?: boolean; rich?: boolean; isEditing: boolean;
}) {
  const ref = useRef<any>(null);
  const focused = useRef(false);

  useLayoutEffect(() => {
    if (!isEditing || !ref.current || focused.current) return;
    if (rich) { if (ref.current.innerHTML !== (value || '')) ref.current.innerHTML = value || ''; }
    else { if (ref.current.textContent !== (value || '')) ref.current.textContent = value || ''; }
  }, [value, rich, isEditing]);

  useEffect(() => {
    if (!isEditing || !ref.current) return;
    ref.current.focus();
    try {
      const range = document.createRange();
      range.selectNodeContents(ref.current);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    } catch (_) {}
  }, [isEditing]);

  if (!isEditing) {
    if (rich) {
      return <Tag style={{ minHeight: '1em', ...style }} dangerouslySetInnerHTML={{ __html: value || `<span style="opacity:0.3;font-style:italic">${placeholder}</span>` }} />;
    }
    return (
      <Tag style={{ minHeight: '1em', whiteSpace: 'pre-wrap', wordBreak: 'break-word', ...style }}>
        {value || <span style={{ opacity: 0.35, fontStyle: 'italic' }}>{placeholder}</span>}
      </Tag>
    );
  }

  return (
    <Tag ref={ref} contentEditable suppressContentEditableWarning
      onFocus={() => { focused.current = true; }}
      onBlur={() => { focused.current = false; onChange?.(rich ? ref.current?.innerHTML || '' : ref.current?.textContent || ''); }}
      onMouseDown={(e: any) => e.stopPropagation()}
      onKeyDown={(e: any) => { if (!multiline && e.key === 'Enter') { e.preventDefault(); ref.current?.blur(); } }}
      style={{ outline: 'none', cursor: 'text', minHeight: '1em', ...style }}
    />
  );
}

/* ─────────────────────────── COLOR SWATCH ──────────────────── */
function ColorSwatch({ value, onChange, size = 24 }: { value: string; onChange: (c: string) => void; size?: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  return (
    <div style={{ position: 'relative', display: 'inline-block' }} ref={ref}>
      <div onClick={() => setOpen(o => !o)} style={{ width: size, height: size, borderRadius: 5, background: value || '#ffffff', border: '2px solid var(--bg-border,#e2e8f0)', cursor: 'pointer', boxShadow: open ? '0 0 0 2px #6366f1' : undefined }} />
      {open && (
        <div style={{ position: 'absolute', zIndex: 9999, top: size + 4, left: 0, background: 'var(--bg-surface,#fff)', border: '1px solid var(--bg-border,#e2e8f0)', borderRadius: 10, padding: 10, boxShadow: '0 8px 30px rgba(0,0,0,0.15)', minWidth: 220 }}>
          <HexColorPicker color={value || '#ffffff'} onChange={onChange} style={{ width: '100%', height: 150 }} />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
            {COLORS_PALETTE.map(c => (
              <div key={c} onClick={() => { onChange(c); setOpen(false); }} style={{ width: 17, height: 17, borderRadius: 3, background: c, cursor: 'pointer', border: value === c ? '2px solid #6366f1' : '1px solid rgba(0,0,0,0.1)', boxSizing: 'border-box' }} />
            ))}
          </div>
          <input value={value} onChange={e => onChange(e.target.value)} style={{ width: '100%', marginTop: 8, padding: '3px 7px', fontSize: 11, border: '1px solid var(--bg-border,#e2e8f0)', borderRadius: 6, background: 'transparent', color: 'var(--text-primary,#0f172a)', outline: 'none', fontFamily: 'monospace', boxSizing: 'border-box' }} placeholder="#000000" />
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── ELEMENT RENDERERS ─────────────── */
function RenderText({ el, isEditing, onContentChange }: { el: DocEl; isEditing: boolean; onContentChange: (p: any) => void }) {
  const s = el.style;
  return (
    <div style={{ width: '100%', height: '100%', overflow: 'hidden', boxSizing: 'border-box', padding: s.padding ?? 8, background: s.bg || 'transparent', borderRadius: s.borderRadius, border: s.borderWidth ? `${s.borderWidth}px ${s.borderStyle||'solid'} ${s.borderColor}` : undefined, opacity: s.opacity ?? 1 }}>
      <Editable tag="div" value={el.content.text} onChange={v => onContentChange({ text: v })} placeholder="Type text…" multiline isEditing={isEditing}
        style={{ fontSize: s.fontSize||12, color: s.color||'#1e293b', fontFamily: s.fontFamily||'Inter', fontWeight: s.fontWeight||'400', fontStyle: s.fontStyle, textDecoration: s.textDecoration, textAlign: s.textAlign||'left', lineHeight: s.lineHeight||1.6, letterSpacing: s.letterSpacing ? `${s.letterSpacing}em` : undefined, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }} />
    </div>
  );
}

function RenderHeading({ el, isEditing, onContentChange }: { el: DocEl; isEditing: boolean; onContentChange: (p: any) => void }) {
  const s = el.style;
  return (
    <div style={{ width: '100%', height: '100%', overflow: 'hidden', boxSizing: 'border-box', padding: s.padding ?? 8, background: s.bg||'transparent', borderRadius: s.borderRadius, opacity: s.opacity??1 }}>
      <Editable tag="div" value={el.content.text} onChange={v => onContentChange({ text: v })} placeholder="Heading…" isEditing={isEditing}
        style={{ fontSize: s.fontSize||(el.type==='subheading'?16:22), color: s.color||'#0f172a', fontFamily: s.fontFamily||'Inter', fontWeight: s.fontWeight||'700', textAlign: s.textAlign||'left', lineHeight: s.lineHeight||1.2, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }} />
    </div>
  );
}

function RenderCallout({ el, isEditing, onContentChange }: { el: DocEl; isEditing: boolean; onContentChange: (p: any) => void }) {
  const s = el.style;
  const variants: Record<string, { bg: string; border: string; color: string }> = {
    info:    { bg: '#eff6ff', border: '#bfdbfe', color: '#1e40af' },
    warning: { bg: '#fffbeb', border: '#fde68a', color: '#92400e' },
    success: { bg: '#f0fdf4', border: '#bbf7d0', color: '#166534' },
    danger:  { bg: '#fff1f2', border: '#fecdd3', color: '#9f1239' },
  };
  const vt = variants[el.content.variant || 'info'];
  return (
    <div style={{ width:'100%', height:'100%', boxSizing:'border-box', padding:s.padding??12, background:s.bg||vt.bg, border:`1px solid ${s.borderColor||vt.border}`, borderRadius:s.borderRadius??8, display:'flex', alignItems:'center', gap:8, opacity:s.opacity??1 }}>
      <Editable tag="div" value={el.content.text} onChange={v => onContentChange({ text: v })} placeholder="Callout text…" isEditing={isEditing}
        style={{ fontSize:s.fontSize||11, color:s.color||vt.color, fontFamily:s.fontFamily||'Inter', fontWeight:s.fontWeight||'500', flex:1 }} />
    </div>
  );
}

function RenderShape({ el }: { el: DocEl }) {
  const s = el.style;
  const base: React.CSSProperties = { width:'100%', height:'100%', background:s.gradient?`linear-gradient(${s.gradient})`:(s.bg||'#e2e8f0'), border:s.borderWidth?`${s.borderWidth}px ${s.borderStyle||'solid'} ${s.borderColor||'#cbd5e1'}`:undefined, boxShadow:s.boxShadow, opacity:s.opacity??1 };
  if (el.type==='circle') return <div style={{ ...base, borderRadius:'50%' }} />;
  if (el.type==='triangle') return (
    <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center', opacity:s.opacity??1 }}>
      <svg viewBox="0 0 100 87" style={{ width:'100%', height:'100%' }}>
        <polygon points="50,0 100,87 0,87" fill={s.bg||'#e2e8f0'} stroke={s.borderColor||'none'} strokeWidth={s.borderWidth||0} />
      </svg>
    </div>
  );
  return <div style={{ ...base, borderRadius:s.borderRadius??0 }} />;
}

function RenderLine({ el }: { el: DocEl }) {
  const s = el.style;
  return <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', opacity:s.opacity??1 }}><div style={{ width:'100%', height:Math.max(el.height,2), background:s.bg||'#cbd5e1', borderRadius:2 }} /></div>;
}

function RenderDivider({ el }: { el: DocEl }) {
  const s = el.style;
  return (
    <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', gap:12, padding:'0 4px', boxSizing:'border-box', opacity:s.opacity??1 }}>
      <div style={{ flex:1, height:1, background:s.bg||'#e2e8f0' }} />
      {el.content.label && <span style={{ fontSize:9, color:'#94a3b8', fontWeight:600, letterSpacing:'0.1em', textTransform:'uppercase', whiteSpace:'nowrap' }}>{el.content.label}</span>}
      {el.content.label && <div style={{ flex:1, height:1, background:s.bg||'#e2e8f0' }} />}
    </div>
  );
}

function RenderSpacer({ el }: { el: DocEl }) {
  return <div style={{ width:'100%', height:'100%', background:'transparent', border:'1px dashed #e2e8f0', borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center' }}><ArrowUpDown size={12} color="#cbd5e1" /></div>;
}

function RenderImage({ el }: { el: DocEl }) {
  const s = el.style;
  if (!el.content.url) return (
    <div style={{ width:'100%', height:'100%', background:'#f8fafc', border:'2px dashed #e2e8f0', borderRadius:s.borderRadius??4, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:6, opacity:s.opacity??1 }}>
      <Image size={28} color="#cbd5e1" />
      <span style={{ fontSize:10, color:'#94a3b8' }}>Add image URL in properties</span>
    </div>
  );
  return (
    <div style={{ width:'100%', height:'100%', borderRadius:s.borderRadius??0, overflow:'hidden', border:s.borderWidth?`${s.borderWidth}px ${s.borderStyle||'solid'} ${s.borderColor}`:undefined, boxShadow:s.boxShadow, opacity:s.opacity??1 }}>
      <img src={el.content.url} alt={el.content.alt||''} style={{ width:'100%', height:'100%', objectFit:el.content.fit||'contain', display:'block' }} onError={e=>{(e.currentTarget as HTMLImageElement).style.display='none';}} />
    </div>
  );
}

function RenderLogo({ el, settings }: { el: DocEl; settings: any }) {
  const s = el.style;
  const logoSrc = el.content.url || settings?.logoUrl || '/logo-dark.svg';
  const justify = s.textAlign==='center' ? 'center' : s.textAlign==='right' ? 'flex-end' : 'flex-start';
  return (
    <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:justify, opacity:s.opacity??1 }}>
      <img src={logoSrc} alt="Logo" style={{ maxWidth:'100%', maxHeight:'100%', objectFit:'contain' }} onError={e=>{(e.currentTarget as HTMLImageElement).style.display='none';}} />
    </div>
  );
}

function RenderFromInfo({ el, settings }: { el: DocEl; settings: any }) {
  const s = el.style; const c = el.content;
  return (
    <div style={{ width:'100%', height:'100%', boxSizing:'border-box', padding:s.padding??16, background:s.bg||'transparent', border:s.borderWidth?`${s.borderWidth}px ${s.borderStyle||'solid'} ${s.borderColor||'#e2e8f0'}`:undefined, borderRadius:s.borderRadius??6, opacity:s.opacity??1 }}>
      <div style={{ fontSize:8, fontWeight:700, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'0.15em', marginBottom:6 }}>From</div>
      <div style={{ fontSize:13, fontWeight:700, color:'#0f172a', marginBottom:2 }}>{settings?.name||'Your Company'}</div>
      <div style={{ fontSize:9.5, color:'#64748b', lineHeight:1.7 }}>{[settings?.address,settings?.city,settings?.state].filter(Boolean).join(', ')}</div>
      {c.showGstin&&settings?.gstin&&<div style={{ fontSize:9, color:'#94a3b8', marginTop:2, fontFamily:'monospace' }}>GSTIN: {settings.gstin}</div>}
      {c.showPhone&&settings?.phone&&<div style={{ fontSize:9, color:'#94a3b8', marginTop:1 }}>{settings.phone}</div>}
    </div>
  );
}

function RenderBilling({ el, selectedCompany }: { el: DocEl; selectedCompany: any }) {
  const s = el.style; const c = el.content;
  return (
    <div style={{ width:'100%', height:'100%', boxSizing:'border-box', padding:s.padding??16, background:s.bg||'transparent', border:s.borderWidth?`${s.borderWidth}px ${s.borderStyle||'solid'} ${s.borderColor||'#e2e8f0'}`:undefined, borderRadius:s.borderRadius??6, opacity:s.opacity??1 }}>
      <div style={{ fontSize:8, fontWeight:700, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'0.15em', marginBottom:6 }}>Bill To</div>
      {selectedCompany ? (
        <div>
          <div style={{ fontSize:13, fontWeight:700, color:'#0f172a', marginBottom:2 }}>{selectedCompany.name}</div>
          <div style={{ fontSize:9.5, color:'#64748b', lineHeight:1.7 }}>{[selectedCompany.address,selectedCompany.city,selectedCompany.state].filter(Boolean).join(', ')}</div>
          {c.showGstin&&selectedCompany.gstin&&<div style={{ fontSize:9, color:'#94a3b8', marginTop:2, fontFamily:'monospace' }}>GSTIN: {selectedCompany.gstin}</div>}
        </div>
      ) : <div style={{ fontSize:10, color:'#cbd5e1', fontStyle:'italic' }}>Select a company from the toolbar…</div>}
    </div>
  );
}

function RenderBadge({ el, data, docType }: { el: DocEl; data: DocData; docType: DocType }) {
  const s = el.style; const c = el.content;
  const bg = s.bg||'#0f172a'; const tc = isLight(bg)?'#0f172a':'#ffffff';
  const sub = isLight(bg)?'rgba(0,0,0,0.5)':'rgba(255,255,255,0.6)';
  const bAlpha = isLight(bg)?'rgba(0,0,0,0.15)':'rgba(255,255,255,0.2)';
  const today = new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
  return (
    <div style={{ width:'100%', height:'100%', boxSizing:'border-box', padding:s.padding??14, background:bg, borderRadius:s.borderRadius??8, opacity:s.opacity??1, display:'flex', flexDirection:'column', justifyContent:'center' }}>
      <div style={{ display:'inline-flex', border:`1.5px solid ${bAlpha}`, borderRadius:4, padding:'2px 10px', marginBottom:8, alignSelf:'flex-end' }}>
        <span style={{ fontSize:8, fontWeight:700, color:tc, letterSpacing:'0.2em', textTransform:'uppercase' }}>{c.badgeText||'Quotation'}</span>
      </div>
      <div style={{ fontSize:18, fontWeight:800, color:tc, textAlign:'right', letterSpacing:'-0.02em' }}>{data.docNumber||'QUO-DRAFT'}</div>
      {c.showDate&&<div style={{ fontSize:9, color:sub, textAlign:'right', marginTop:4 }}>Date: <strong style={{ color:tc }}>{today}</strong></div>}
      {c.showValid&&data.validUntil&&<div style={{ fontSize:9, color:sub, textAlign:'right', marginTop:2 }}>Valid until: <strong style={{ color:tc }}>{fmtDate(data.validUntil)}</strong></div>}
      {c.showValid&&data.dueDate&&<div style={{ fontSize:9, color:sub, textAlign:'right', marginTop:2 }}>Due: <strong style={{ color:tc }}>{fmtDate(data.dueDate)}</strong></div>}
    </div>
  );
}

function RenderTable({ el, data }: { el: DocEl; data: DocData }) {
  const s = el.style; const c = el.content;
  const accent = c.accent||'#2E7D6A'; const headerBg = c.headerBg||'#0f172a';
  const thTc = isLight(headerBg)?'rgba(0,0,0,0.6)':'rgba(255,255,255,0.65)';
  const thS = (align='left'): React.CSSProperties => ({ padding:'8px 10px', textAlign:align as any, background:headerBg, color:thTc, fontSize:8, fontWeight:700, letterSpacing:'0.13em', textTransform:'uppercase' });
  return (
    <div style={{ width:'100%', height:'100%', overflow:'auto', background:s.bg||'#fff', opacity:s.opacity??1 }}>
      <table style={{ width:'100%', borderCollapse:'collapse' }}>
        <thead><tr>
          <th style={{ ...thS('center'), width:28, paddingLeft:20 }}>#</th>
          <th style={{ ...thS('left'), paddingLeft:16 }}>Item &amp; Description</th>
          {c.showHsn&&<th style={thS('left')}>HSN</th>}
          <th style={thS('right')}>Qty</th>
          <th style={{ ...thS('left'), width:40 }}>Unit</th>
          <th style={thS('right')}>Rate (₹)</th>
          {c.showDiscount&&<th style={thS('right')}>Disc%</th>}
          {c.showTax&&<th style={thS('right')}>Tax%</th>}
          <th style={{ ...thS('right'), paddingRight:14 }}>Amount</th>
        </tr></thead>
        <tbody>
          {data.items.map((item,i) => {
            const lineAmt=item.qty*item.rate, lineDisc=lineAmt*(item.discountPercent||0)/100;
            const afterDisc=lineAmt-lineDisc, lineTax=afterDisc*(item.taxPercent||0)/100;
            return (
              <tr key={item.id} style={{ background:c.altRows&&i%2===1?`${accent}0a`:'#fff', borderBottom:'1px solid #f8fafc' }}>
                <td style={{ padding:'7px 10px 7px 20px', color:'#cbd5e1', fontSize:10, textAlign:'center' }}>{String(i+1).padStart(2,'0')}</td>
                <td style={{ padding:'7px 10px 7px 16px', fontSize:11, fontWeight:600, color:'#1e293b' }}>{item.description||<span style={{ color:'#cbd5e1', fontStyle:'italic' }}>—</span>}</td>
                {c.showHsn&&<td style={{ padding:'7px 10px', fontSize:9, color:'#94a3b8', fontFamily:'monospace' }}>{item.hsn}</td>}
                <td style={{ padding:'7px 10px', textAlign:'right', fontSize:11, color:'#334155' }}>{item.qty}</td>
                <td style={{ padding:'7px 10px', fontSize:9.5, color:'#64748b' }}>{item.unit}</td>
                <td style={{ padding:'7px 10px', textAlign:'right', fontSize:11, color:'#334155' }}>₹{inr(item.rate)}</td>
                {c.showDiscount&&<td style={{ padding:'7px 10px', textAlign:'right', fontSize:10, color:'#64748b' }}>{item.discountPercent||0}%</td>}
                {c.showTax&&<td style={{ padding:'7px 10px', textAlign:'right', fontSize:10, color:'#64748b' }}>{item.taxPercent}%</td>}
                <td style={{ padding:'7px 14px 7px 10px', textAlign:'right', fontSize:11, fontWeight:600, color:'#0f172a' }}>₹{inr(afterDisc+lineTax)}</td>
              </tr>
            );
          })}
          {data.items.length===0&&<tr><td colSpan={10} style={{ padding:'20px', textAlign:'center', color:'#cbd5e1', fontSize:11, fontStyle:'italic' }}>Add items from the Data tab</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function RenderSummary({ el, data }: { el: DocEl; data: DocData }) {
  const s = el.style; const c = el.content;
  const accent = c.accent||'#2E7D6A';
  const accentBg = isLight(accent)?'#0f172a':accent;
  const { subtotal, discount, taxTotal, total } = calcTotals(data.items, data.discountPercent);
  return (
    <div style={{ width:'100%', height:'100%', background:s.bg||'#fff', borderRadius:s.borderRadius??8, overflow:'hidden', opacity:s.opacity??1, border:s.borderWidth?`${s.borderWidth}px ${s.borderStyle||'solid'} ${s.borderColor}`:undefined, boxShadow:s.boxShadow }}>
      <div style={{ padding:'10px 18px', borderBottom:'1px solid #f1f5f9' }}>
        {[{ label:'Subtotal', val:subtotal }, ...(discount>0?[{ label:`Discount (${data.discountPercent}%)`, val:-discount }]:[]), { label:'Tax', val:taxTotal }].map(({ label,val }) => (
          <div key={label} style={{ display:'flex', justifyContent:'space-between', padding:'3px 0', fontSize:11, color:'#475569' }}>
            <span>{label}</span>
            <span style={{ fontWeight:500, color:val<0?'#16a34a':'#0f172a' }}>{val<0?'-':''}₹{inr(Math.abs(val))}</span>
          </div>
        ))}
      </div>
      <div style={{ padding:'10px 18px', background:accentBg, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <div>
          <div style={{ fontSize:8, fontWeight:700, color:isLight(accentBg)?'rgba(0,0,0,0.5)':'rgba(255,255,255,0.6)', letterSpacing:'0.2em', textTransform:'uppercase', marginBottom:2 }}>Total Due</div>
          {c.showWords&&<div style={{ fontSize:7.5, color:isLight(accentBg)?'rgba(0,0,0,0.4)':'rgba(255,255,255,0.45)', maxWidth:180 }}>{numberToWords(total)}</div>}
        </div>
        <div style={{ fontSize:20, fontWeight:800, color:isLight(accentBg)?'#0f172a':'#fff' }}>₹{inr(total)}</div>
      </div>
    </div>
  );
}

function RenderSignature({ el }: { el: DocEl }) {
  const s = el.style; const c = el.content;
  const cols = c.cols||2; const labels: string[] = c.labels||['Authorised Signatory','Client Acceptance'];
  return (
    <div style={{ width:'100%', height:'100%', boxSizing:'border-box', padding:s.padding??16, background:s.bg||'transparent', border:s.borderWidth?`${s.borderWidth}px ${s.borderStyle||'solid'} ${s.borderColor||'#e2e8f0'}`:undefined, borderRadius:s.borderRadius??6, display:'grid', gridTemplateColumns:`repeat(${cols},1fr)`, gap:16, opacity:s.opacity??1 }}>
      {labels.slice(0,cols).map((label,i) => (
        <div key={i} style={{ textAlign:'center' }}>
          <div style={{ height:40, borderBottom:'1px solid #e2e8f0', marginBottom:8 }} />
          <div style={{ fontSize:9, fontWeight:600, color:'#64748b', textTransform:'uppercase', letterSpacing:'0.1em' }}>{label}</div>
        </div>
      ))}
    </div>
  );
}

function RenderKVTable({ el }: { el: DocEl }) {
  const s = el.style; const c = el.content;
  return (
    <div style={{ width:'100%', height:'100%', boxSizing:'border-box', padding:s.padding??12, background:s.bg||'#f8fafc', border:s.borderWidth?`${s.borderWidth}px ${s.borderStyle||'solid'} ${s.borderColor||'#e2e8f0'}`:undefined, borderRadius:s.borderRadius??6, opacity:s.opacity??1 }}>
      {c.title&&<div style={{ fontSize:9, fontWeight:700, color:'#64748b', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:8 }}>{c.title}</div>}
      {(c.rows||[]).map((row:{ k:string;v:string },i:number) => (
        <div key={i} style={{ display:'flex', justifyContent:'space-between', padding:'3px 0', borderBottom:i<c.rows.length-1?'1px solid #f1f5f9':'none' }}>
          <span style={{ fontSize:9.5, color:'#64748b' }}>{row.k}</span>
          <span style={{ fontSize:9.5, fontWeight:600, color:'#0f172a', fontFamily:'monospace' }}>{row.v||'—'}</span>
        </div>
      ))}
    </div>
  );
}

function RenderStamp({ el }: { el: DocEl }) {
  const s = el.style; const c = el.content;
  const color = c.color||'#16a34a'; const isRound = c.shape!=='square';
  return (
    <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center', opacity:s.opacity??0.85 }}>
      <div style={{ border:`3px solid ${color}`, borderRadius:isRound?'50%':8, width:'90%', height:'90%', display:'flex', alignItems:'center', justifyContent:'center', transform:'rotate(-15deg)' }}>
        <span style={{ fontSize:11, fontWeight:800, color, letterSpacing:'0.1em', textTransform:'uppercase', textAlign:'center', padding:4 }}>{c.text||'APPROVED'}</span>
      </div>
    </div>
  );
}

function ElementRenderer({ el, data, settings, selectedCompany, docType, editingId, onUpdateEl }: {
  el: DocEl; data: DocData; settings: any; selectedCompany: any; docType: DocType;
  editingId?: string | null; onUpdateEl?: (id: string, patch: Partial<DocEl>) => void;
}) {
  const isEditing = editingId === el.id;
  const onContentChange = useCallback((patch: any) => {
    onUpdateEl?.(el.id, { content: { ...el.content, ...patch } });
  }, [el, onUpdateEl]);

  switch (el.type) {
    case 'text': case 'richtext': return <RenderText el={el} isEditing={isEditing} onContentChange={onContentChange} />;
    case 'heading': case 'subheading': return <RenderHeading el={el} isEditing={isEditing} onContentChange={onContentChange} />;
    case 'callout':   return <RenderCallout el={el} isEditing={isEditing} onContentChange={onContentChange} />;
    case 'rect': case 'circle': case 'triangle': return <RenderShape el={el} />;
    case 'line':      return <RenderLine el={el} />;
    case 'divider':   return <RenderDivider el={el} />;
    case 'spacer':    return <RenderSpacer el={el} />;
    case 'image':     return <RenderImage el={el} />;
    case 'logo':      return <RenderLogo el={el} settings={settings} />;
    case 'from_info': return <RenderFromInfo el={el} settings={settings} />;
    case 'billing':   return <RenderBilling el={el} selectedCompany={selectedCompany} />;
    case 'badge':     return <RenderBadge el={el} data={data} docType={docType} />;
    case 'table':     return <RenderTable el={el} data={data} />;
    case 'summary':   return <RenderSummary el={el} data={data} />;
    case 'signature': return <RenderSignature el={el} />;
    case 'kvtable':   return <RenderKVTable el={el} />;
    case 'stamp':     return <RenderStamp el={el} />;
    default: return <div style={{ width:'100%', height:'100%', background:'#f1f5f9', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, color:'#94a3b8' }}>{el.type}</div>;
  }
}

/* ─────────────────────────── RESIZE HANDLES ────────────────── */
const HANDLES = ['nw','n','ne','e','se','s','sw','w'] as const;
type Handle = typeof HANDLES[number];

function getHandleStyle(h: Handle): React.CSSProperties {
  const base: React.CSSProperties = { position:'absolute', width:9, height:9, background:'#fff', border:'2px solid #6366f1', borderRadius:2, zIndex:10 };
  const pos: Record<Handle, React.CSSProperties> = {
    nw:{ top:-5,left:-5,cursor:'nw-resize' }, n:{ top:-5,left:'50%',transform:'translateX(-50%)',cursor:'n-resize' },
    ne:{ top:-5,right:-5,cursor:'ne-resize' }, e:{ top:'50%',right:-5,transform:'translateY(-50%)',cursor:'e-resize' },
    se:{ bottom:-5,right:-5,cursor:'se-resize' }, s:{ bottom:-5,left:'50%',transform:'translateX(-50%)',cursor:'s-resize' },
    sw:{ bottom:-5,left:-5,cursor:'sw-resize' }, w:{ top:'50%',left:-5,transform:'translateY(-50%)',cursor:'w-resize' },
  };
  return { ...base, ...pos[h] };
}

/* ─────────────────────────── CANVAS ELEMENT ────────────────── */
function CanvasElement({ el, isSelected, isMulti, zoom, onSelect, onDragStart, onResizeStart, onDoubleClick, editingId, data, settings, selectedCompany, docType, onUpdateEl }: {
  el: DocEl; isSelected: boolean; isMulti: boolean; zoom: number;
  onSelect: (id: string, shift: boolean) => void;
  onDragStart: (e: React.MouseEvent, id: string) => void;
  onResizeStart: (e: React.MouseEvent, id: string, handle: Handle) => void;
  onDoubleClick: (id: string) => void;
  editingId: string | null;
  data: DocData; settings: any; selectedCompany: any; docType: DocType;
  onUpdateEl: (id: string, patch: Partial<DocEl>) => void;
}) {
  if (!el.visible) return null;
  const isEditingThis = editingId === el.id;
  return (
    <div
      style={{ position:'absolute', left:el.x, top:el.y, width:el.width, height:el.height, zIndex:el.zIndex, transform:el.rotation?`rotate(${el.rotation}deg)`:undefined, transformOrigin:'center center', boxSizing:'border-box', userSelect:'none' }}
      onMouseDown={e => { if (e.button!==0) return; if (!el.locked && !isEditingThis) onDragStart(e, el.id); onSelect(el.id, e.shiftKey); }}
    >
      <ElementRenderer el={el} data={data} settings={settings} selectedCompany={selectedCompany} docType={docType} editingId={editingId} onUpdateEl={onUpdateEl} />

      {/* Selection border */}
      {isSelected && <div style={{ position:'absolute', inset:-2, border:`2px solid ${isEditingThis?'#22c55e':'#6366f1'}`, borderRadius:2, pointerEvents:'none', zIndex:8 }} />}
      {isMulti && !isSelected && <div style={{ position:'absolute', inset:-1, border:'1.5px dashed #6366f1', borderRadius:2, pointerEvents:'none', zIndex:8 }} />}

      {/* Resize handles */}
      {isSelected && !el.locked && !isEditingThis && HANDLES.map(h=>(
        <div key={h} style={getHandleStyle(h)} onMouseDown={e=>{ e.stopPropagation(); onResizeStart(e,el.id,h); }} />
      ))}

      {/* Locked badge */}
      {el.locked && isSelected && <div style={{ position:'absolute', top:-20, left:'50%', transform:'translateX(-50%)', background:'#f59e0b', color:'#fff', fontSize:9, padding:'2px 6px', borderRadius:4, fontWeight:600, pointerEvents:'none', whiteSpace:'nowrap', display:'flex', alignItems:'center', gap:3 }}><Lock size={9}/> Locked</div>}

      {/* Edit mode indicator */}
      {isEditingThis && <div style={{ position:'absolute', top:-20, left:'50%', transform:'translateX(-50%)', background:'#22c55e', color:'#fff', fontSize:9, padding:'2px 8px', borderRadius:4, fontWeight:600, pointerEvents:'none', whiteSpace:'nowrap' }}>Editing — click outside to exit</div>}

      {/* Transparent overlay: blocks editing until double-click */}
      {!isEditingThis && isTextEl(el.type) && !el.locked && (
        <div
          style={{ position:'absolute', inset:0, zIndex:6, cursor: isSelected ? 'move' : 'pointer' }}
          onDoubleClick={e => { e.stopPropagation(); onDoubleClick(el.id); }}
          onMouseDown={e => { if (e.button!==0) return; onDragStart(e, el.id); onSelect(el.id, e.shiftKey); }}
        />
      )}
    </div>
  );
}

/* ─────────────────────────── RUBBER BAND ───────────────────── */
function RubberBand({ band }: { band: { x:number;y:number;w:number;h:number }|null }) {
  if (!band) return null;
  const left=band.w<0?band.x+band.w:band.x, top=band.h<0?band.y+band.h:band.y;
  return <div style={{ position:'absolute', left, top, width:Math.abs(band.w), height:Math.abs(band.h), border:'1.5px dashed #6366f1', background:'rgba(99,102,241,0.05)', pointerEvents:'none', zIndex:9998 }} />;
}

/* ─────────────────────────── SNAP LINE RENDERER ────────────── */
function SnapLines({ lines, canvasH }: { lines: SnapLine[]; canvasH: number }) {
  return (
    <>
      {lines.map((line, i) =>
        line.axis === 'x'
          ? <div key={i} style={{ position:'absolute', left:line.value-0.5, top:0, width:1, height:canvasH, background:'#ef4444', opacity:0.75, pointerEvents:'none', zIndex:9999 }} />
          : <div key={i} style={{ position:'absolute', top:line.value-0.5, left:0, height:1, width:CANVAS_W, background:'#ef4444', opacity:0.75, pointerEvents:'none', zIndex:9999 }} />
      )}
    </>
  );
}

/* ─────────────────────────── PROP HELPERS ──────────────────── */
function PropRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:8, padding:'3px 0' }}>
      <span style={{ fontSize:10, color:'var(--text-secondary,#64748b)', width:76, flexShrink:0 }}>{label}</span>
      <div style={{ flex:1 }}>{children}</div>
    </div>
  );
}
function PropSection({ title, children, defaultOpen=true }: { title:string;children:React.ReactNode;defaultOpen?:boolean }) {
  const [open,setOpen]=useState(defaultOpen);
  return (
    <div style={{ borderBottom:'1px solid var(--bg-border,#e2e8f0)', paddingBottom:open?10:0 }}>
      <button onClick={()=>setOpen(o=>!o)} style={{ width:'100%', display:'flex', justifyContent:'space-between', alignItems:'center', padding:'7px 0', background:'none', border:'none', cursor:'pointer', color:'var(--text-primary,#0f172a)', fontSize:10, fontWeight:700, letterSpacing:'0.07em', textTransform:'uppercase' }}>
        {title}<ChevronDown size={12} style={{ opacity:0.5, transform:open?undefined:'rotate(-90deg)', transition:'transform 0.15s' }} />
      </button>
      {open&&<div style={{ display:'flex', flexDirection:'column', gap:4 }}>{children}</div>}
    </div>
  );
}
function SI({ value, onChange, type='text', min, max, step, placeholder }: any) {
  return <input type={type} value={value} min={min} max={max} step={step} placeholder={placeholder} onChange={e=>onChange(type==='number'?parseFloat(e.target.value)||0:e.target.value)} style={{ width:'100%', padding:'3px 7px', fontSize:11, border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:5, background:'transparent', color:'var(--text-primary,#0f172a)', outline:'none', boxSizing:'border-box' }} />;
}
function SS({ value, onChange, options }: { value:string;onChange:(v:string)=>void;options:{value:string;label:string}[] }) {
  return <select value={value} onChange={e=>onChange(e.target.value)} style={{ width:'100%', padding:'3px 7px', fontSize:11, border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:5, background:'var(--bg-surface,#fff)', color:'var(--text-primary,#0f172a)', outline:'none', cursor:'pointer' }}>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>;
}
const sBtnS: React.CSSProperties = { padding:'3px 7px', background:'var(--bg-hover,#f1f5f9)', border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:5, cursor:'pointer', fontSize:10, color:'var(--text-primary,#0f172a)', textAlign:'center' as const };
const bBtnS: React.CSSProperties = { display:'block', width:'100%', padding:'6px 10px', background:'var(--bg-hover,#f1f5f9)', border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:6, cursor:'pointer', fontSize:11, color:'var(--text-primary,#0f172a)', textAlign:'left' as const };

/* ─────────────────────────── CANVAS SETTINGS PANEL ─────────── */
function CanvasSettingsPanel({ canvasBg, setCanvasBg, headerBg, setHeaderBg }: {
  canvasBg: CanvasBg; setCanvasBg: (bg: CanvasBg) => void;
  headerBg: HeaderBg; setHeaderBg: (bg: HeaderBg) => void;
}) {
  const bgFileRef = useRef<HTMLInputElement>(null);
  const hbgFileRef = useRef<HTMLInputElement>(null);

  const handleBgImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => setCanvasBg({ ...canvasBg, type: 'image', imageUrl: ev.target?.result as string });
    reader.readAsDataURL(f);
  };
  const handleHBgImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => setHeaderBg({ ...headerBg, type: 'image', imageUrl: ev.target?.result as string });
    reader.readAsDataURL(f);
  };

  return (
    <div style={{ padding:12, display:'flex', flexDirection:'column', gap:2, overflowY:'auto', height:'100%', boxSizing:'border-box' }}>
      <div style={{ marginBottom:10 }}>
        <div style={{ fontSize:11, fontWeight:700, color:'var(--text-primary,#0f172a)', marginBottom:4 }}>Canvas Background</div>
        <div style={{ fontSize:9, color:'var(--text-secondary,#64748b)' }}>Set the document background style</div>
      </div>

      {/* Type tabs */}
      <div style={{ display:'flex', background:'var(--bg-hover,#f1f5f9)', borderRadius:7, padding:2, gap:1, marginBottom:8 }}>
        {(['solid','gradient','image'] as const).map(t=>(
          <button key={t} onClick={()=>setCanvasBg({ ...canvasBg, type:t })}
            style={{ flex:1, padding:'4px 0', border:'none', borderRadius:5, cursor:'pointer', fontSize:10, fontWeight:600, background:canvasBg.type===t?'#fff':undefined, color:canvasBg.type===t?'#6366f1':'var(--text-secondary,#64748b)', boxShadow:canvasBg.type===t?'0 1px 4px rgba(0,0,0,0.08)':undefined, transition:'all 0.1s', textTransform:'capitalize' }}>
            {t}
          </button>
        ))}
      </div>

      {canvasBg.type === 'solid' && (
        <div>
          <PropSection title="Color">
            <PropRow label="Color"><ColorSwatch value={canvasBg.color} onChange={c=>setCanvasBg({ ...canvasBg, color:c })} size={28} /></PropRow>
          </PropSection>
          <PropSection title="Presets" defaultOpen={true}>
            <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
              {BG_SOLID_PRESETS.map(c=>(
                <div key={c} onClick={()=>setCanvasBg({ ...canvasBg, color:c, type:'solid' })}
                  style={{ width:28, height:28, borderRadius:6, background:c, cursor:'pointer', border:canvasBg.color===c?'2px solid #6366f1':'1px solid #e2e8f0', boxSizing:'border-box' }} />
              ))}
            </div>
          </PropSection>
        </div>
      )}

      {canvasBg.type === 'gradient' && (
        <div>
          <PropSection title="Gradient">
            <PropRow label="Color 1"><ColorSwatch value={canvasBg.color} onChange={c=>setCanvasBg({ ...canvasBg, color:c })} /></PropRow>
            <PropRow label="Color 2"><ColorSwatch value={canvasBg.color2} onChange={c=>setCanvasBg({ ...canvasBg, color2:c })} /></PropRow>
            <PropRow label="Angle">
              <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                <input type="range" min={0} max={360} value={canvasBg.angle} onChange={e=>setCanvasBg({ ...canvasBg, angle:parseInt(e.target.value) })} style={{ flex:1 }} />
                <span style={{ fontSize:10, width:32, textAlign:'right' }}>{canvasBg.angle}°</span>
              </div>
            </PropRow>
          </PropSection>
          <PropSection title="Presets" defaultOpen={true}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:5 }}>
              {BG_GRADIENTS.map(g=>(
                <div key={g.label} onClick={()=>setCanvasBg({ ...canvasBg, type:'gradient', color:g.c1, color2:g.c2, angle:g.a })}
                  style={{ height:36, borderRadius:8, background:`linear-gradient(${g.a}deg, ${g.c1}, ${g.c2})`, cursor:'pointer', border:'1px solid rgba(0,0,0,0.08)', display:'flex', alignItems:'flex-end', padding:'4px 6px', boxSizing:'border-box' }}>
                  <span style={{ fontSize:8.5, fontWeight:700, color:'#fff', textShadow:'0 1px 3px rgba(0,0,0,0.4)' }}>{g.label}</span>
                </div>
              ))}
            </div>
          </PropSection>
        </div>
      )}

      {canvasBg.type === 'image' && (
        <PropSection title="Background Image">
          <input ref={bgFileRef} type="file" accept="image/*" style={{ display:'none' }} onChange={handleBgImageFile} />
          <button onClick={()=>bgFileRef.current?.click()} style={{ ...bBtnS, display:'flex', alignItems:'center', gap:6, color:'#6366f1', borderColor:'#6366f1', borderStyle:'dashed', marginBottom:6 }}>
            <Upload size={13}/> Upload Image
          </button>
          <PropRow label="URL"><SI value={canvasBg.imageUrl} onChange={(v:string)=>setCanvasBg({ ...canvasBg, imageUrl:v })} placeholder="https://…" /></PropRow>
          <PropRow label="Fit"><SS value={canvasBg.imageFit} onChange={v=>setCanvasBg({ ...canvasBg, imageFit:v as any })} options={[{value:'cover',label:'Cover'},{value:'contain',label:'Contain'},{value:'repeat',label:'Repeat'}]} /></PropRow>
          {canvasBg.imageUrl && (
            <button onClick={()=>setCanvasBg({ ...canvasBg, imageUrl:'' })} style={{ ...sBtnS, display:'flex', alignItems:'center', gap:4, marginTop:4, color:'#ef4444' }}>
              <X size={11}/> Remove image
            </button>
          )}
        </PropSection>
      )}

      <div style={{ marginTop:12, paddingTop:8, borderTop:'1px solid var(--bg-border,#e2e8f0)' }}>
        <button onClick={()=>setCanvasBg(DEFAULT_CANVAS_BG)} style={{ ...sBtnS, width:'100%', color:'#94a3b8', fontSize:10 }}>Reset to white</button>
      </div>

      {/* ── Header Background ── */}
      <div style={{ marginTop:16, paddingTop:12, borderTop:'2px solid var(--bg-border,#e2e8f0)' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
          <div>
            <div style={{ fontSize:11, fontWeight:700, color:'var(--text-primary,#0f172a)' }}>Header Background</div>
            <div style={{ fontSize:9, color:'var(--text-secondary,#64748b)', marginTop:2 }}>Colored band behind the header area</div>
          </div>
          <label style={{ display:'flex', alignItems:'center', gap:5, cursor:'pointer' }}>
            <div style={{ position:'relative', width:32, height:18 }}>
              <input type="checkbox" checked={headerBg.enabled} onChange={e=>setHeaderBg({ ...headerBg, enabled:e.target.checked })} style={{ opacity:0, width:0, height:0, position:'absolute' }} />
              <div style={{ position:'absolute', inset:0, borderRadius:9, background:headerBg.enabled?'#6366f1':'#cbd5e1', transition:'background 0.2s', cursor:'pointer' }} onClick={()=>setHeaderBg({ ...headerBg, enabled:!headerBg.enabled })} />
              <div style={{ position:'absolute', top:2, left:headerBg.enabled?14:2, width:14, height:14, borderRadius:'50%', background:'#fff', transition:'left 0.2s', boxShadow:'0 1px 3px rgba(0,0,0,0.2)', pointerEvents:'none' }} />
            </div>
          </label>
        </div>

        {headerBg.enabled && (
          <div>
            <PropRow label="Height">
              <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                <input type="range" min={60} max={220} value={headerBg.height} onChange={e=>setHeaderBg({ ...headerBg, height:parseInt(e.target.value) })} style={{ flex:1 }} />
                <span style={{ fontSize:10, width:36, textAlign:'right' }}>{headerBg.height}px</span>
              </div>
            </PropRow>

            <div style={{ display:'flex', background:'var(--bg-hover,#f1f5f9)', borderRadius:7, padding:2, gap:1, margin:'8px 0' }}>
              {(['solid','gradient','image'] as const).map(t=>(
                <button key={t} onClick={()=>setHeaderBg({ ...headerBg, type:t })}
                  style={{ flex:1, padding:'4px 0', border:'none', borderRadius:5, cursor:'pointer', fontSize:10, fontWeight:600, background:headerBg.type===t?'#fff':undefined, color:headerBg.type===t?'#6366f1':'var(--text-secondary,#64748b)', boxShadow:headerBg.type===t?'0 1px 4px rgba(0,0,0,0.08)':undefined, transition:'all 0.1s', textTransform:'capitalize' }}>
                  {t}
                </button>
              ))}
            </div>

            {headerBg.type === 'solid' && (
              <div>
                <PropRow label="Color"><ColorSwatch value={headerBg.color} onChange={c=>setHeaderBg({ ...headerBg, color:c })} size={28} /></PropRow>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:5, marginTop:6 }}>
                  {HEADER_BG_PRESETS.filter(p=>p.bg.type==='solid').map(p=>(
                    <div key={p.label} onClick={()=>setHeaderBg({ ...headerBg, ...p.bg })}
                      style={{ height:32, borderRadius:7, background:p.bg.color, cursor:'pointer', border: headerBg.color===p.bg.color&&headerBg.type==='solid'?'2px solid #6366f1':'1px solid rgba(0,0,0,0.1)', display:'flex', alignItems:'flex-end', padding:'3px 5px', boxSizing:'border-box' }}>
                      <span style={{ fontSize:8, fontWeight:700, color:'#fff', textShadow:'0 1px 3px rgba(0,0,0,0.5)' }}>{p.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {headerBg.type === 'gradient' && (
              <div>
                <PropRow label="Color 1"><ColorSwatch value={headerBg.color} onChange={c=>setHeaderBg({ ...headerBg, color:c })} /></PropRow>
                <PropRow label="Color 2"><ColorSwatch value={headerBg.color2} onChange={c=>setHeaderBg({ ...headerBg, color2:c })} /></PropRow>
                <PropRow label="Angle">
                  <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                    <input type="range" min={0} max={360} value={headerBg.angle} onChange={e=>setHeaderBg({ ...headerBg, angle:parseInt(e.target.value) })} style={{ flex:1 }} />
                    <span style={{ fontSize:10, width:32, textAlign:'right' }}>{headerBg.angle}°</span>
                  </div>
                </PropRow>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:5, marginTop:6 }}>
                  {HEADER_BG_PRESETS.filter(p=>p.bg.type==='gradient').map(p=>(
                    <div key={p.label} onClick={()=>setHeaderBg({ ...headerBg, ...p.bg })}
                      style={{ height:32, borderRadius:7, background:`linear-gradient(${p.bg.angle||135}deg, ${p.bg.color}, ${p.bg.color2})`, cursor:'pointer', border:'1px solid rgba(0,0,0,0.08)', display:'flex', alignItems:'flex-end', padding:'3px 5px', boxSizing:'border-box' }}>
                      <span style={{ fontSize:8, fontWeight:700, color:'#fff', textShadow:'0 1px 3px rgba(0,0,0,0.5)' }}>{p.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {headerBg.type === 'image' && (
              <div>
                <input ref={hbgFileRef} type="file" accept="image/*" style={{ display:'none' }} onChange={handleHBgImageFile} />
                <button onClick={()=>hbgFileRef.current?.click()} style={{ ...bBtnS, display:'flex', alignItems:'center', gap:6, color:'#6366f1', borderColor:'#6366f1', borderStyle:'dashed', marginBottom:6 }}>
                  <Upload size={13}/> Upload Image
                </button>
                <PropRow label="URL"><SI value={headerBg.imageUrl} onChange={(v:string)=>setHeaderBg({ ...headerBg, imageUrl:v })} placeholder="https://…" /></PropRow>
                <PropRow label="Fit"><SS value={headerBg.imageFit} onChange={v=>setHeaderBg({ ...headerBg, imageFit:v as any })} options={[{value:'cover',label:'Cover'},{value:'contain',label:'Contain'},{value:'repeat',label:'Repeat'}]} /></PropRow>
                {headerBg.imageUrl && (
                  <button onClick={()=>setHeaderBg({ ...headerBg, imageUrl:'' })} style={{ ...sBtnS, display:'flex', alignItems:'center', gap:4, marginTop:4, color:'#ef4444' }}>
                    <X size={11}/> Remove image
                  </button>
                )}
              </div>
            )}

            <button onClick={()=>setHeaderBg(DEFAULT_HEADER_BG)} style={{ ...sBtnS, width:'100%', color:'#94a3b8', fontSize:10, marginTop:8 }}>Disable header bg</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────── RIGHT PANEL ───────────────────── */
function RightPanel({ selectedEls, elements, updateEl, updateStyle, data, setData, canvasBg, setCanvasBg, headerBg, setHeaderBg }: {
  selectedEls:DocEl[];elements:DocEl[];updateEl:(id:string,patch:Partial<DocEl>)=>void;
  updateStyle:(id:string,patch:Partial<ElStyle>)=>void;data:DocData;setData:(d:DocData)=>void;
  canvasBg: CanvasBg; setCanvasBg: (bg: CanvasBg) => void;
  headerBg: HeaderBg; setHeaderBg: (bg: HeaderBg) => void;
}) {
  const el = selectedEls.length===1 ? selectedEls[0] : null;
  const s = el?.style || {};

  // No selection → show canvas settings
  if (!el) return (
    <div style={{ height:'100%', display:'flex', flexDirection:'column' }}>
      <div style={{ padding:'10px 12px 6px', borderBottom:'1px solid var(--bg-border,#e2e8f0)', flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          <Palette size={14} color="#6366f1" />
          <span style={{ fontSize:11, fontWeight:700, color:'var(--text-primary,#0f172a)' }}>Canvas</span>
        </div>
        <div style={{ fontSize:9, color:'var(--text-secondary,#64748b)', marginTop:2 }}>Click an element to edit it, or set the canvas background here</div>
      </div>
      <div style={{ flex:1, overflow:'auto' }}>
        <CanvasSettingsPanel canvasBg={canvasBg} setCanvasBg={setCanvasBg} headerBg={headerBg} setHeaderBg={setHeaderBg} />
      </div>
    </div>
  );

  const uc = (patch: Record<string,any>) => updateEl(el.id, { content:{ ...el.content, ...patch } });

  return (
    <div style={{ padding:12, display:'flex', flexDirection:'column', gap:2, overflowY:'auto', height:'100%', boxSizing:'border-box' }}>
      <div style={{ marginBottom:8 }}>
        <div style={{ fontSize:9, color:'var(--text-secondary,#64748b)', marginBottom:3, textTransform:'uppercase', letterSpacing:'0.08em', fontWeight:700 }}>{el.type}</div>
        <SI value={el.name} onChange={(v:string)=>updateEl(el.id,{ name:v })} />
      </div>

      <PropSection title="Position & Size">
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:5 }}>
          {[{l:'X',k:'x'},{l:'Y',k:'y'},{l:'W',k:'width'},{l:'H',k:'height'}].map(({l,k})=>(
            <div key={k}><div style={{ fontSize:9, color:'var(--text-secondary,#64748b)', marginBottom:2 }}>{l}</div><SI type="number" value={Math.round((el as any)[k])} onChange={(v:number)=>updateEl(el.id,{[k]:v})} min={0} /></div>
          ))}
        </div>
        <PropRow label="Rotation">
          <div style={{ display:'flex', alignItems:'center', gap:6 }}>
            <input type="range" min={-180} max={180} value={el.rotation} onChange={e=>updateEl(el.id,{rotation:parseFloat(e.target.value)})} style={{ flex:1 }} />
            <span style={{ fontSize:10, color:'var(--text-primary,#0f172a)', width:32, textAlign:'right' }}>{el.rotation}°</span>
          </div>
        </PropRow>
        <PropRow label="Opacity">
          <div style={{ display:'flex', alignItems:'center', gap:6 }}>
            <input type="range" min={0.1} max={1} step={0.05} value={s.opacity??1} onChange={e=>updateStyle(el.id,{opacity:parseFloat(e.target.value)})} style={{ flex:1 }} />
            <span style={{ fontSize:10, color:'var(--text-primary,#0f172a)', width:32, textAlign:'right' }}>{Math.round((s.opacity??1)*100)}%</span>
          </div>
        </PropRow>
      </PropSection>

      <PropSection title="Layer">
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:5 }}>
          {[
            { label:'Bring Front', Icon:BringToFront, action:()=>updateEl(el.id,{zIndex:Math.max(...elements.map(e=>e.zIndex))+1}) },
            { label:'Send Back',   Icon:SendToBack,   action:()=>updateEl(el.id,{zIndex:Math.min(...elements.map(e=>e.zIndex))-1}) },
            { label:'Forward',     Icon:MoveUp,       action:()=>updateEl(el.id,{zIndex:el.zIndex+1}) },
            { label:'Backward',    Icon:MoveDown,     action:()=>updateEl(el.id,{zIndex:el.zIndex-1}) },
          ].map(({label,Icon:Ic,action})=>(
            <button key={label} onClick={action} style={{ ...sBtnS, display:'flex', alignItems:'center', justifyContent:'center', gap:4 }}><Ic size={11}/>{label}</button>
          ))}
        </div>
        <div style={{ display:'flex', gap:6, marginTop:4 }}>
          <button onClick={()=>updateEl(el.id,{locked:!el.locked})} style={{ ...sBtnS, flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:4, background:el.locked?'#fef3c7':undefined }}>
            {el.locked?<><Lock size={11}/> Locked</>:<><Unlock size={11}/> Lock</>}
          </button>
          <button onClick={()=>updateEl(el.id,{visible:!el.visible})} style={{ ...sBtnS, flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:4 }}>
            {el.visible?<><Eye size={11}/> Visible</>:<><EyeOff size={11}/> Hidden</>}
          </button>
        </div>
      </PropSection>

      {['text','heading','subheading','richtext','callout'].includes(el.type)&&(
        <PropSection title="Typography">
          <PropRow label="Font"><SS value={s.fontFamily||'Inter'} onChange={v=>updateStyle(el.id,{fontFamily:v})} options={FONTS.map(f=>({value:f,label:f}))} /></PropRow>
          <PropRow label="Size"><SI type="number" value={s.fontSize||12} onChange={(v:number)=>updateStyle(el.id,{fontSize:v})} min={6} max={120} /></PropRow>
          <PropRow label="Weight"><SS value={s.fontWeight||'400'} onChange={v=>updateStyle(el.id,{fontWeight:v})} options={[{value:'300',label:'Light'},{value:'400',label:'Normal'},{value:'500',label:'Medium'},{value:'600',label:'SemiBold'},{value:'700',label:'Bold'},{value:'800',label:'ExtraBold'}]} /></PropRow>
          <PropRow label="Align">
            <div style={{ display:'flex', gap:3 }}>
              {(['left','center','right','justify'] as const).map(a=>(
                <button key={a} onClick={()=>updateStyle(el.id,{textAlign:a})} style={{ ...sBtnS, flex:1, background:s.textAlign===a?'#6366f1':undefined, color:s.textAlign===a?'#fff':undefined, padding:'3px 4px' }}>
                  {a==='left'?<AlignLeft size={12}/>:a==='center'?<AlignCenter size={12}/>:a==='right'?<AlignRight size={12}/>:<AlignJustify size={12}/>}
                </button>
              ))}
            </div>
          </PropRow>
          <PropRow label="Color"><ColorSwatch value={s.color||'#1e293b'} onChange={v=>updateStyle(el.id,{color:v})} /></PropRow>
          <PropRow label="Line H"><SI type="number" value={s.lineHeight||1.6} onChange={(v:number)=>updateStyle(el.id,{lineHeight:v})} min={0.8} max={3} step={0.1} /></PropRow>
          <div style={{ display:'flex', gap:4 }}>
            {[
              {Icon:Bold,      key:'fontWeight',    on:s.fontWeight==='700'||s.fontWeight==='800', toggle:()=>updateStyle(el.id,{fontWeight:s.fontWeight==='700'?'400':'700'})},
              {Icon:Italic,    key:'fontStyle',     on:s.fontStyle==='italic',                    toggle:()=>updateStyle(el.id,{fontStyle:s.fontStyle==='italic'?'normal':'italic'})},
              {Icon:Underline, key:'textDecoration1',on:s.textDecoration==='underline',            toggle:()=>updateStyle(el.id,{textDecoration:s.textDecoration==='underline'?'none':'underline'})},
              {Icon:Strikethrough,key:'textDecoration2',on:s.textDecoration==='line-through',      toggle:()=>updateStyle(el.id,{textDecoration:s.textDecoration==='line-through'?'none':'line-through'})},
            ].map(({Icon:Ic,key,on,toggle})=>(
              <button key={key} onClick={toggle} style={{ ...sBtnS, flex:1, background:on?'#6366f1':undefined, color:on?'#fff':undefined, padding:'3px 0', display:'flex', alignItems:'center', justifyContent:'center' }}><Ic size={12}/></button>
            ))}
          </div>
        </PropSection>
      )}

      <PropSection title="Fill">
        <PropRow label="Background">
          <div style={{ display:'flex', gap:6, alignItems:'center' }}>
            <ColorSwatch value={s.bg||'#ffffff'} onChange={v=>updateStyle(el.id,{bg:v})} />
            <button onClick={()=>updateStyle(el.id,{bg:'transparent'})} style={sBtnS}>None</button>
          </div>
        </PropRow>
        <PropRow label="Padding"><SI type="number" value={s.padding??0} onChange={(v:number)=>updateStyle(el.id,{padding:v})} min={0} max={80} /></PropRow>
      </PropSection>

      <PropSection title="Border" defaultOpen={false}>
        <PropRow label="Width"><SI type="number" value={s.borderWidth??0} onChange={(v:number)=>updateStyle(el.id,{borderWidth:v})} min={0} max={20} /></PropRow>
        <PropRow label="Style"><SS value={s.borderStyle||'solid'} onChange={v=>updateStyle(el.id,{borderStyle:v as any})} options={[{value:'solid',label:'Solid'},{value:'dashed',label:'Dashed'},{value:'dotted',label:'Dotted'},{value:'none',label:'None'}]} /></PropRow>
        <PropRow label="Color"><ColorSwatch value={s.borderColor||'#e2e8f0'} onChange={v=>updateStyle(el.id,{borderColor:v})} /></PropRow>
        <PropRow label="Radius"><SI type="number" value={s.borderRadius??0} onChange={(v:number)=>updateStyle(el.id,{borderRadius:v})} min={0} max={100} /></PropRow>
      </PropSection>

      <PropSection title="Shadow" defaultOpen={false}>
        <PropRow label="Preset"><SS value={s.boxShadow||'none'} onChange={v=>updateStyle(el.id,{boxShadow:v})} options={SHADOWS.map(sh=>({value:sh.value,label:sh.label}))} /></PropRow>
      </PropSection>

      {el.type==='table'&&(
        <PropSection title="Table Options">
          {[{l:'Alt Rows',k:'altRows'},{l:'Show HSN',k:'showHsn'},{l:'Show Discount',k:'showDiscount'},{l:'Show Tax',k:'showTax'}].map(({l,k})=>(
            <PropRow key={k} label={l}><input type="checkbox" checked={!!el.content[k]} onChange={e=>uc({[k]:e.target.checked})} /></PropRow>
          ))}
          <PropRow label="Accent"><ColorSwatch value={el.content.accent||'#2E7D6A'} onChange={v=>uc({accent:v})} /></PropRow>
          <PropRow label="Header BG"><ColorSwatch value={el.content.headerBg||'#0f172a'} onChange={v=>uc({headerBg:v})} /></PropRow>
        </PropSection>
      )}
      {el.type==='summary'&&(
        <PropSection title="Summary Options">
          <PropRow label="Show Words"><input type="checkbox" checked={!!el.content.showWords} onChange={e=>uc({showWords:e.target.checked})} /></PropRow>
          <PropRow label="Accent BG"><ColorSwatch value={el.content.accent||'#2E7D6A'} onChange={v=>uc({accent:v})} /></PropRow>
        </PropSection>
      )}
      {el.type==='badge'&&(
        <PropSection title="Badge Options">
          <PropRow label="Label"><SI value={el.content.badgeText||''} onChange={(v:string)=>uc({badgeText:v})} /></PropRow>
          <PropRow label="Show Date"><input type="checkbox" checked={!!el.content.showDate} onChange={e=>uc({showDate:e.target.checked})} /></PropRow>
          <PropRow label="Show Valid"><input type="checkbox" checked={!!el.content.showValid} onChange={e=>uc({showValid:e.target.checked})} /></PropRow>
        </PropSection>
      )}
      {el.type==='image'&&(
        <PropSection title="Image">
          <PropRow label="URL"><SI value={el.content.url||''} onChange={(v:string)=>uc({url:v})} placeholder="https://…" /></PropRow>
          <PropRow label="Fit"><SS value={el.content.fit||'contain'} onChange={v=>uc({fit:v})} options={[{value:'contain',label:'Contain'},{value:'cover',label:'Cover'},{value:'fill',label:'Fill'}]} /></PropRow>
          <div style={{ marginTop:4 }}>
            <label style={{ display:'flex', alignItems:'center', gap:6, padding:'5px 8px', background:'var(--bg-hover,#f1f5f9)', border:'1px dashed #6366f1', borderRadius:6, cursor:'pointer', fontSize:10, color:'#6366f1', fontWeight:600 }}>
              <Upload size={12}/> Upload from device
              <input type="file" accept="image/*" style={{ display:'none' }} onChange={e=>{ const f=e.target.files?.[0]; if(!f) return; const r=new FileReader(); r.onload=ev=>uc({url:ev.target?.result as string}); r.readAsDataURL(f); }} />
            </label>
          </div>
        </PropSection>
      )}
      {el.type==='logo'&&(
        <PropSection title="Logo">
          <PropRow label="URL"><SI value={el.content.url||''} onChange={(v:string)=>uc({url:v})} placeholder="https://…" /></PropRow>
          <div style={{ marginTop:4 }}>
            <label style={{ display:'flex', alignItems:'center', gap:6, padding:'5px 8px', background:'var(--bg-hover,#f1f5f9)', border:'1px dashed #6366f1', borderRadius:6, cursor:'pointer', fontSize:10, color:'#6366f1', fontWeight:600 }}>
              <Upload size={12}/> Upload logo
              <input type="file" accept="image/*" style={{ display:'none' }} onChange={e=>{ const f=e.target.files?.[0]; if(!f) return; const r=new FileReader(); r.onload=ev=>uc({url:ev.target?.result as string}); r.readAsDataURL(f); }} />
            </label>
          </div>
        </PropSection>
      )}
      {el.type==='callout'&&(
        <PropSection title="Callout"><PropRow label="Variant"><SS value={el.content.variant||'info'} onChange={v=>uc({variant:v})} options={[{value:'info',label:'Info'},{value:'warning',label:'Warning'},{value:'success',label:'Success'},{value:'danger',label:'Danger'}]} /></PropRow></PropSection>
      )}
      {el.type==='stamp'&&(
        <PropSection title="Stamp">
          <PropRow label="Text"><SI value={el.content.text||''} onChange={(v:string)=>uc({text:v})} /></PropRow>
          <PropRow label="Color"><ColorSwatch value={el.content.color||'#16a34a'} onChange={v=>uc({color:v})} /></PropRow>
          <PropRow label="Shape"><SS value={el.content.shape||'round'} onChange={v=>uc({shape:v})} options={[{value:'round',label:'Round'},{value:'square',label:'Square'}]} /></PropRow>
        </PropSection>
      )}
      {el.type==='kvtable'&&(
        <PropSection title="KV Rows">
          <PropRow label="Title"><SI value={el.content.title||''} onChange={(v:string)=>uc({title:v})} /></PropRow>
          {(el.content.rows||[]).map((row:{ k:string;v:string },i:number)=>(
            <div key={i} style={{ display:'flex', gap:3 }}>
              <SI value={row.k} onChange={(v:string)=>{ const rows=[...el.content.rows]; rows[i]={...rows[i],k:v}; uc({rows}); }} placeholder="Key" />
              <SI value={row.v} onChange={(v:string)=>{ const rows=[...el.content.rows]; rows[i]={...rows[i],v}; uc({rows}); }} placeholder="Value" />
              <button onClick={()=>uc({rows:el.content.rows.filter((_:any,idx:number)=>idx!==i)})} style={{ ...sBtnS, width:24, padding:0, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}><X size={11}/></button>
            </div>
          ))}
          <button onClick={()=>uc({rows:[...(el.content.rows||[]),{k:'',v:''}]})} style={{ ...bBtnS, marginTop:3, display:'flex', alignItems:'center', gap:4, justifyContent:'center', color:'#6366f1', borderStyle:'dashed', borderColor:'#6366f1' }}><Plus size={12}/>Add Row</button>
        </PropSection>
      )}
      {el.type==='signature'&&(
        <PropSection title="Signature">
          <PropRow label="Columns"><SI type="number" value={el.content.cols||2} onChange={(v:number)=>uc({cols:v})} min={1} max={4} /></PropRow>
          {Array.from({length:el.content.cols||2}).map((_,i)=>(
            <PropRow key={i} label={`Label ${i+1}`}><SI value={(el.content.labels||[])[i]||''} onChange={(v:string)=>{ const labels=[...(el.content.labels||[])]; labels[i]=v; uc({labels}); }} /></PropRow>
          ))}
        </PropSection>
      )}
    </div>
  );
}

/* ─────────────────────────── LEFT PANEL ───────────────────── */
function LeftPanel({ activeTab, setActiveTab, elements, selectedIds, setSelectedIds, updateEl, docType, data, setData, onAddBlock }: {
  activeTab:string;setActiveTab:(t:string)=>void;elements:DocEl[];selectedIds:string[];
  setSelectedIds:(ids:string[])=>void;updateEl:(id:string,patch:Partial<DocEl>)=>void;
  docType:DocType;data:DocData;setData:(d:DocData)=>void;onAddBlock:(type:ElType)=>void;
}) {
  const sorted=[...elements].sort((a,b)=>b.zIndex-a.zIndex);
  const uid2=()=>Math.random().toString(36).slice(2,9);
  const TABS=[{id:'blocks',Icon:LayoutGrid,title:'Blocks'},{id:'layers',Icon:Layers,title:'Layers'},{id:'data',Icon:BarChart3,title:'Data'}];

  return (
    <div style={{ display:'flex', height:'100%' }}>
      <div style={{ width:42, borderRight:'1px solid var(--bg-border,#e2e8f0)', display:'flex', flexDirection:'column', paddingTop:8, gap:2, background:'var(--bg-surface,#fff)', flexShrink:0 }}>
        {TABS.map(t=>(
          <button key={t.id} onClick={()=>setActiveTab(t.id)} title={t.title} style={{ width:42, height:42, border:'none', background:'transparent', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', borderRight:activeTab===t.id?'2px solid #6366f1':'2px solid transparent', color:activeTab===t.id?'#6366f1':'var(--text-secondary,#64748b)' }}>
            <t.Icon size={18} />
          </button>
        ))}
      </div>
      <div style={{ flex:1, overflowY:'auto', padding:8, minWidth:0 }}>
        {activeTab==='blocks'&&(
          <div>
            <div style={{ fontSize:10, fontWeight:700, color:'var(--text-secondary,#64748b)', marginBottom:8, textTransform:'uppercase', letterSpacing:'0.08em' }}>Add Blocks</div>
            <div style={{ fontSize:9, color:'#94a3b8', marginBottom:8 }}>Click to add · Double-click canvas to add text</div>
            {BLOCK_LIBRARY.map(group=>(
              <div key={group.group} style={{ marginBottom:12 }}>
                <div style={{ fontSize:9, fontWeight:700, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:4 }}>{group.group}</div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:4 }}>
                  {group.items.map(item=>(
                    <button key={item.type} onClick={()=>onAddBlock(item.type)}
                      style={{ padding:'8px 6px', background:'var(--bg-hover,#f8fafc)', border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:7, cursor:'pointer', display:'flex', flexDirection:'column', alignItems:'center', gap:4, transition:'all 0.1s' }}
                      onMouseEnter={e=>{(e.currentTarget as HTMLButtonElement).style.borderColor='#6366f1';(e.currentTarget as HTMLButtonElement).style.background='#eff0ff';}}
                      onMouseLeave={e=>{(e.currentTarget as HTMLButtonElement).style.borderColor='var(--bg-border,#e2e8f0)';(e.currentTarget as HTMLButtonElement).style.background='var(--bg-hover,#f8fafc)';}}>
                      <item.Icon size={18} color={item.color} />
                      <span style={{ fontSize:9, color:'var(--text-secondary,#64748b)', fontWeight:500, textAlign:'center' }}>{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab==='layers'&&(
          <div>
            <div style={{ fontSize:10, fontWeight:700, color:'var(--text-secondary,#64748b)', marginBottom:8, textTransform:'uppercase', letterSpacing:'0.08em' }}>Layers ({elements.length})</div>
            {sorted.length===0&&<div style={{ fontSize:10, color:'#94a3b8', padding:'20px 8px', textAlign:'center', fontStyle:'italic' }}>No elements. Add blocks from the Blocks tab.</div>}
            {sorted.map(el=>{
              const isSel=selectedIds.includes(el.id);
              const blockDef=BLOCK_LIBRARY.flatMap(g=>g.items).find(b=>b.type===el.type);
              return (
                <div key={el.id} onClick={()=>setSelectedIds([el.id])}
                  style={{ display:'flex', alignItems:'center', gap:5, padding:'5px 6px', borderRadius:6, marginBottom:2, background:isSel?'rgba(99,102,241,0.08)':'transparent', border:isSel?'1px solid #6366f1':'1px solid transparent', cursor:'pointer', userSelect:'none' }}>
                  {blockDef?<blockDef.Icon size={13} color={isSel?'#6366f1':'#94a3b8'}/>:<Move size={13} color="#94a3b8"/>}
                  <span style={{ flex:1, fontSize:11, color:'var(--text-primary,#0f172a)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', opacity:el.visible?1:0.4 }}>{el.name}</span>
                  <button onClick={e=>{e.stopPropagation();updateEl(el.id,{visible:!el.visible});}} style={{ background:'transparent', border:'none', cursor:'pointer', padding:2, color:'#94a3b8', display:'flex' }}>{el.visible?<Eye size={12}/>:<EyeOff size={12}/>}</button>
                  <button onClick={e=>{e.stopPropagation();updateEl(el.id,{locked:!el.locked});}} style={{ background:'transparent', border:'none', cursor:'pointer', padding:2, color:'#94a3b8', display:'flex' }}>{el.locked?<Lock size={12}/>:<Unlock size={12}/>}</button>
                </div>
              );
            })}
          </div>
        )}

        {activeTab==='data'&&(
          <div>
            <div style={{ fontSize:10, fontWeight:700, color:'var(--text-secondary,#64748b)', marginBottom:8, textTransform:'uppercase', letterSpacing:'0.08em' }}>Document Data</div>
            <div style={{ marginBottom:12 }}>
              <div style={{ fontSize:9, fontWeight:700, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:6 }}>Line Items ({data.items.length})</div>
              {data.items.map((item,i)=>(
                <div key={item.id} style={{ background:'var(--bg-hover,#f8fafc)', border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:6, padding:8, marginBottom:6 }}>
                  <div style={{ display:'flex', gap:4, marginBottom:4 }}>
                    <input value={item.description} onChange={e=>{const it=[...data.items];it[i]={...it[i],description:e.target.value};setData({...data,items:it});}} placeholder="Description" style={{ flex:1, padding:'3px 6px', fontSize:10, border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:4, background:'transparent', color:'var(--text-primary,#0f172a)', outline:'none' }} />
                    <button onClick={()=>setData({...data,items:data.items.filter((_,idx)=>idx!==i)})} style={{ background:'transparent', border:'none', cursor:'pointer', color:'#ef4444', display:'flex', alignItems:'center' }}><X size={14}/></button>
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr 1fr', gap:4 }}>
                    {[{key:'qty',label:'Qty'},{key:'rate',label:'Rate'},{key:'taxPercent',label:'Tax%'},{key:'discountPercent',label:'Disc%'}].map(({key,label})=>(
                      <div key={key}><div style={{ fontSize:8, color:'#94a3b8', marginBottom:2 }}>{label}</div>
                        <input type="number" value={(item as any)[key]} onChange={e=>{const it=[...data.items];it[i]={...it[i],[key]:parseFloat(e.target.value)||0};setData({...data,items:it});}} style={{ width:'100%', padding:'3px 4px', fontSize:10, border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:4, background:'transparent', color:'var(--text-primary,#0f172a)', outline:'none', boxSizing:'border-box' as const }} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <button onClick={()=>setData({...data,items:[...data.items,{id:uid2(),description:'',hsn:'',qty:1,unit:'Nos',rate:0,taxPercent:18,discountPercent:0}]})}
                style={{ ...bBtnS, display:'flex', alignItems:'center', gap:4, justifyContent:'center', color:'#6366f1', borderStyle:'dashed', borderColor:'#6366f1' }}><Plus size={12}/>Add Line Item</button>
            </div>
            <div style={{ marginBottom:8 }}>
              <div style={{ fontSize:9, fontWeight:700, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:4 }}>Notes</div>
              <textarea value={data.notes} onChange={e=>setData({...data,notes:e.target.value})} rows={3} style={{ width:'100%', padding:'6px 8px', fontSize:10, border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:6, background:'transparent', color:'var(--text-primary,#0f172a)', outline:'none', resize:'vertical', boxSizing:'border-box' as const }} placeholder="Notes…" />
            </div>
            <div>
              <div style={{ fontSize:9, fontWeight:700, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:4 }}>Terms</div>
              <textarea value={data.terms} onChange={e=>setData({...data,terms:e.target.value})} rows={3} style={{ width:'100%', padding:'6px 8px', fontSize:10, border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:6, background:'transparent', color:'var(--text-primary,#0f172a)', outline:'none', resize:'vertical', boxSizing:'border-box' as const }} placeholder="Terms & Conditions…" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────── EXPORT MODAL ──────────────────── */
type ExportFormat = 'pdf-a4'|'pdf-a3'|'pdf-letter'|'png-2x'|'png-3x'|'png-4x'|'jpg-hq'|'jpg-web'|'svg'|'print';

interface ExportOption {
  id: ExportFormat;
  group: string;
  Icon: React.ElementType;
  label: string;
  sub: string;
  badge?: string;
  badgeColor?: string;
}

const EXPORT_OPTIONS: ExportOption[] = [
  { id:'pdf-a4',    group:'PDF',   Icon:FileText,  label:'PDF — A4',           sub:'210×297 mm · print-ready',   badge:'Popular', badgeColor:'#6366f1' },
  { id:'pdf-a3',    group:'PDF',   Icon:FileText,  label:'PDF — A3',           sub:'297×420 mm · large format'   },
  { id:'pdf-letter',group:'PDF',   Icon:FileText,  label:'PDF — Letter',       sub:'8.5×11 in · US standard'     },
  { id:'png-2x',    group:'Image', Icon:ImageDown, label:'PNG — Standard',     sub:'2× scale · transparent bg'  },
  { id:'png-3x',    group:'Image', Icon:ImageDown, label:'PNG — High-res',     sub:'3× scale · crisp @300 dpi',  badge:'Best for print', badgeColor:'#0891b2' },
  { id:'png-4x',    group:'Image', Icon:ImageDown, label:'PNG — Ultra',        sub:'4× scale · max quality'      },
  { id:'jpg-hq',    group:'Image', Icon:FileImage, label:'JPEG — High Quality',sub:'2× · 95% quality'            },
  { id:'jpg-web',   group:'Image', Icon:FileImage, label:'JPEG — Web',         sub:'2× · 78% · smaller file',   badge:'Smallest', badgeColor:'#16a34a' },
  { id:'print',     group:'Other', Icon:Printer,   label:'Print',              sub:'Opens browser print dialog'  },
];

function ExportModal({ onClose, onExport, isExporting, docTitle, elements, data, settings, selectedCompany, docType, canvasBg, headerBg }: {
  onClose: ()=>void;
  onExport: (fmt: ExportFormat) => Promise<void>;
  isExporting: boolean;
  docTitle: string;
  elements: DocEl[]; data: DocData; settings: any; selectedCompany: any;
  docType: DocType; canvasBg: CanvasBg; headerBg: HeaderBg;
}) {
  const [selected, setSelected] = useState<ExportFormat>('pdf-a4');
  const [busy, setBusy]         = useState(false);
  const groups = ['PDF','Image','Other'];

  const handleExport = async () => {
    setBusy(true);
    await onExport(selected);
    setBusy(false);
    onClose();
  };

  const canvasH = Math.max(PAGE_H, elements.length>0 ? Math.max(...elements.map(e=>e.y+e.height+60)) : PAGE_H);
  const previewScale = 260 / CANVAS_W; // fixed preview width = 260px

  const sel = EXPORT_OPTIONS.find(o=>o.id===selected)!;

  return (
    <div style={{ position:'fixed', inset:0, zIndex:9998, background:'rgba(15,23,42,0.82)', display:'flex', alignItems:'center', justifyContent:'center', backdropFilter:'blur(5px)', fontFamily:'Inter,system-ui,sans-serif' }}
      onMouseDown={e=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div style={{ background:'var(--bg-surface,#fff)', borderRadius:18, boxShadow:'0 40px 100px rgba(0,0,0,0.4)', width:'min(94vw,920px)', maxHeight:'90vh', display:'flex', flexDirection:'column', overflow:'hidden' }}>

        {/* Header */}
        <div style={{ padding:'20px 24px 16px', borderBottom:'1px solid var(--bg-border,#e2e8f0)', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:36, height:36, background:'linear-gradient(135deg,#1e293b,#334155)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Download size={17} color="#fff" />
            </div>
            <div>
              <div style={{ fontSize:15, fontWeight:700, color:'var(--text-primary,#0f172a)' }}>Export Document</div>
              <div style={{ fontSize:11, color:'var(--text-secondary,#64748b)', marginTop:1 }}>Choose format · preview shows exact output</div>
            </div>
          </div>
          <button onClick={onClose} style={{ width:30, height:30, border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:7, cursor:'pointer', background:'transparent', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--text-secondary,#64748b)' }}>
            <X size={15}/>
          </button>
        </div>

        {/* Body */}
        <div style={{ flex:1, display:'flex', overflow:'hidden', minHeight:0 }}>

          {/* Left — format picker */}
          <div style={{ width:280, borderRight:'1px solid var(--bg-border,#e2e8f0)', overflowY:'auto', padding:'12px 0', flexShrink:0 }}>
            {groups.map(group=>{
              const opts = EXPORT_OPTIONS.filter(o=>o.group===group);
              return (
                <div key={group}>
                  <div style={{ padding:'6px 16px 4px', fontSize:9, fontWeight:700, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'0.1em' }}>{group}</div>
                  {opts.map(opt=>{
                    const isSel = selected===opt.id;
                    return (
                      <button key={opt.id} onClick={()=>setSelected(opt.id)}
                        style={{ width:'100%', display:'flex', alignItems:'center', gap:10, padding:'9px 16px', background:isSel?'rgba(99,102,241,0.08)':'transparent', border:'none', cursor:'pointer', textAlign:'left', borderLeft:`3px solid ${isSel?'#6366f1':'transparent'}`, transition:'all 0.1s' }}>
                        <div style={{ width:30, height:30, background:isSel?'rgba(99,102,241,0.12)':'var(--bg-hover,#f1f5f9)', borderRadius:7, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                          <opt.Icon size={15} color={isSel?'#6366f1':'#64748b'}/>
                        </div>
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ display:'flex', alignItems:'center', gap:5 }}>
                            <span style={{ fontSize:12, fontWeight:isSel?700:500, color:isSel?'#6366f1':'var(--text-primary,#0f172a)' }}>{opt.label}</span>
                            {opt.badge&&<span style={{ fontSize:8.5, fontWeight:700, color:opt.badgeColor||'#6366f1', background:`${opt.badgeColor||'#6366f1'}18`, padding:'1px 5px', borderRadius:10, whiteSpace:'nowrap' }}>{opt.badge}</span>}
                          </div>
                          <div style={{ fontSize:10, color:'#94a3b8', marginTop:1 }}>{opt.sub}</div>
                        </div>
                        {isSel&&<Check size={13} color="#6366f1"/>}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Right — live preview + info */}
          <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
            {/* Preview area */}
            <div style={{ flex:1, overflow:'auto', background:'var(--bg-muted,#e9ecef)', display:'flex', alignItems:'flex-start', justifyContent:'center', padding:'24px', boxSizing:'border-box', minWidth:'fit-content' }}>
              <div>
                <div style={{ fontSize:10, fontWeight:600, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:10, textAlign:'center' }}>Preview · Exact output</div>
                <div style={{ boxShadow:'0 8px 40px rgba(0,0,0,0.25)', borderRadius:4, overflow:'hidden', width:CANVAS_W*previewScale, height:canvasH*previewScale, flexShrink:0 }}>
                  <div style={{ transform:`scale(${previewScale})`, transformOrigin:'top left', width:CANVAS_W, height:canvasH }}>
                    <DocumentPreview
                      elements={elements} data={data} settings={settings}
                      selectedCompany={selectedCompany} docType={docType}
                      canvasBg={canvasBg} headerBg={headerBg}
                    />
                  </div>
                </div>
                <div style={{ marginTop:8, textAlign:'center', fontSize:10, color:'#94a3b8' }}>{docTitle||'Untitled'} · {elements.length} elements</div>
              </div>
            </div>

            {/* Format info strip */}
            <div style={{ padding:'12px 20px', borderTop:'1px solid var(--bg-border,#e2e8f0)', background:'var(--bg-surface,#fff)', flexShrink:0 }}>
              <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                <sel.Icon size={14} color="#6366f1"/>
                <span style={{ fontSize:13, fontWeight:700, color:'var(--text-primary,#0f172a)' }}>{sel.label}</span>
                {sel.badge&&<span style={{ fontSize:9, fontWeight:700, color:sel.badgeColor, background:`${sel.badgeColor}18`, padding:'2px 6px', borderRadius:10 }}>{sel.badge}</span>}
              </div>
              <div style={{ display:'flex', gap:16, flexWrap:'wrap' }}>
                {[
                  ['Format', sel.group],
                  ['Size',   sel.id.startsWith('pdf') ? sel.id==='pdf-a4'?'210×297mm':sel.id==='pdf-a3'?'297×420mm':'8.5×11in' : sel.id.includes('4x')?`${CANVAS_W*4}×${PAGE_H*4}px`:sel.id.includes('3x')?`${CANVAS_W*3}×${PAGE_H*3}px`:`${CANVAS_W*2}×${PAGE_H*2}px`],
                  ['Color',  sel.id.startsWith('png')?'RGBA (transparent)':'RGB'],
                  ['DPI',    sel.id.includes('4x')?'≈400':sel.id.includes('3x')?'≈300':sel.id.includes('jpg-web')?'≈150':'≈200'],
                ].map(([k,v])=>(
                  <div key={k} style={{ display:'flex', flexDirection:'column', gap:1 }}>
                    <span style={{ fontSize:9, color:'#94a3b8', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.06em' }}>{k}</span>
                    <span style={{ fontSize:11, color:'var(--text-primary,#0f172a)', fontWeight:600 }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding:'14px 20px', borderTop:'1px solid var(--bg-border,#e2e8f0)', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
          <div style={{ fontSize:11, color:'var(--text-secondary,#64748b)' }}>
            Template design is preserved exactly in all formats
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button onClick={onClose} style={{ padding:'7px 16px', border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:8, background:'transparent', cursor:'pointer', fontSize:12, fontWeight:500, color:'var(--text-secondary,#64748b)' }}>
              Cancel
            </button>
            <button onClick={handleExport} disabled={busy||isExporting}
              style={{ display:'flex', alignItems:'center', gap:7, padding:'8px 22px', background:busy||isExporting?'#94a3b8':'#1e293b', color:'#fff', border:'none', borderRadius:8, cursor:busy||isExporting?'wait':'pointer', fontSize:13, fontWeight:700, transition:'background 0.15s' }}>
              {busy||isExporting
                ? <><div style={{ width:13,height:13,border:'2px solid rgba(255,255,255,0.3)',borderTop:'2px solid #fff',borderRadius:'50%',animation:'spin 0.8s linear infinite' }}/> Exporting…</>
                : <><Download size={14}/> Export {sel.label}</>
              }
            </button>
          </div>
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

function ExportMenu({ onOpenModal, isExporting }: { onOpenModal:()=>void; isExporting:boolean }) {
  return (
    <button onClick={onOpenModal} disabled={isExporting}
      style={{ display:'flex', alignItems:'center', gap:6, padding:'6px 14px', background:'#1e293b', color:'#fff', border:'none', borderRadius:7, cursor:isExporting?'wait':'pointer', fontSize:12, fontWeight:600, opacity:isExporting?0.7:1, flexShrink:0 }}>
      <Download size={14}/> Export <ChevronDown size={11} style={{ opacity:0.7 }}/>
    </button>
  );
}

/* ─────────────────────────── TOOLBAR ───────────────────────── */
const tbBtn: React.CSSProperties = { width:30, height:30, display:'flex', alignItems:'center', justifyContent:'center', background:'transparent', border:'1px solid transparent', borderRadius:6, cursor:'pointer', color:'var(--text-primary,#0f172a)', padding:0 };

function Toolbar({ docType,data,setData,companies,zoom,setZoom,canUndo,canRedo,onUndo,onRedo,onDelete,onDuplicate,onCopy,onPaste,selectedCount,onSave,isSaving,gridVisible,setGridVisible,onAlignLeft,onAlignCenter,onAlignRight,onAlignTop,onAlignMiddle,onAlignBottom,onDistributeH,onDistributeV,editId,onOpenExport,isExporting,showLeftPanel,setShowLeftPanel,showRightPanel,setShowRightPanel,onShowTemplates }: any) {
  const ZOOM_LEVELS=[0.4,0.5,0.6,0.75,0.9,1.0,1.1,1.25,1.5,2.0];
  const docLabel={quote:'Quote',invoice:'Invoice',receipt:'Receipt'}[docType as DocType];
  return (
    <div style={{ height:52, borderBottom:'1px solid var(--bg-border,#e2e8f0)', display:'flex', alignItems:'center', padding:'0 10px', gap:6, background:'var(--bg-surface,#fff)', flexShrink:0, overflowX:'auto' }}>
      {/* Panel toggles */}
      <button onClick={()=>setShowLeftPanel((v:boolean)=>!v)} title={showLeftPanel?'Hide left panel':'Show left panel'} style={{ ...tbBtn, background:showLeftPanel?'var(--bg-hover,#f1f5f9)':'transparent', color:showLeftPanel?'#6366f1':'var(--text-secondary,#64748b)', flexShrink:0 }}>
        {showLeftPanel?<PanelLeftClose size={16}/>:<PanelLeftOpen size={16}/>}
      </button>
      <Link href={`/${docType}s${editId?'/'+editId:''}`} style={{ display:'flex', alignItems:'center', gap:5, padding:'5px 10px', borderRadius:7, background:'var(--bg-hover,#f1f5f9)', color:'var(--text-primary,#0f172a)', textDecoration:'none', fontSize:12, fontWeight:500, flexShrink:0 }}>
        <ArrowLeft size={14}/>{docLabel}
      </Link>
      <div style={{ width:1, height:24, background:'var(--bg-border,#e2e8f0)', flexShrink:0 }}/>
      <input value={data.title} onChange={e=>setData({...data,title:e.target.value})} placeholder={`${docLabel} Title`}
        style={{ width:150, padding:'4px 8px', fontSize:12, fontWeight:600, border:'1px solid transparent', borderRadius:6, background:'transparent', color:'var(--text-primary,#0f172a)', outline:'none', flexShrink:0 }}
        onFocus={e=>(e.currentTarget.style.borderColor='#6366f1')} onBlur={e=>(e.currentTarget.style.borderColor='transparent')} />
      <select value={data.companyId} onChange={e=>setData({...data,companyId:e.target.value})}
        style={{ padding:'4px 8px', fontSize:11, border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:6, background:'var(--bg-surface,#fff)', color:'var(--text-primary,#0f172a)', outline:'none', maxWidth:150, flexShrink:0 }}>
        <option value="">Select company…</option>
        {(companies||[]).map((c:any)=><option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <div style={{ width:1, height:24, background:'var(--bg-border,#e2e8f0)', flexShrink:0 }}/>
      <div style={{ display:'flex', gap:1, flexShrink:0 }}>
        <button onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)" style={{ ...tbBtn, opacity:canUndo?1:0.3 }}><Undo2 size={15}/></button>
        <button onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Y)" style={{ ...tbBtn, opacity:canRedo?1:0.3 }}><Redo2 size={15}/></button>
      </div>
      <div style={{ width:1, height:24, background:'var(--bg-border,#e2e8f0)', flexShrink:0 }}/>
      <div style={{ display:'flex', gap:1, flexShrink:0 }}>
        <button onClick={onCopy}      disabled={selectedCount===0} title="Copy (Ctrl+C)"      style={{ ...tbBtn, opacity:selectedCount>0?1:0.3 }}><Copy size={15}/></button>
        <button onClick={onPaste}     title="Paste (Ctrl+V)"                                   style={tbBtn}><Clipboard size={15}/></button>
        <button onClick={onDuplicate} disabled={selectedCount===0} title="Duplicate (Ctrl+D)" style={{ ...tbBtn, opacity:selectedCount>0?1:0.3 }}><CopyPlus size={15}/></button>
        <button onClick={onDelete}    disabled={selectedCount===0} title="Delete (Del)"        style={{ ...tbBtn, color:selectedCount>0?'#ef4444':'#94a3b8', opacity:selectedCount>0?1:0.3 }}><Trash2 size={15}/></button>
      </div>
      <div style={{ width:1, height:24, background:'var(--bg-border,#e2e8f0)', flexShrink:0 }}/>
      <div style={{ display:'flex', gap:1, flexShrink:0 }}>
        {[
          {Icon:AlignStartVertical,           label:'Align Left',       action:onAlignLeft},
          {Icon:AlignCenterVertical,          label:'Align Center H',   action:onAlignCenter},
          {Icon:AlignEndVertical,             label:'Align Right',      action:onAlignRight},
          {Icon:AlignLeft,                    label:'Align Top',        action:onAlignTop},
          {Icon:AlignCenter,                  label:'Align Middle V',   action:onAlignMiddle},
          {Icon:AlignRight,                   label:'Align Bottom',     action:onAlignBottom},
        ].map(({Icon:Ic,label,action})=>(
          <button key={label} onClick={action} title={label} style={{ ...tbBtn, opacity:selectedCount>0?1:0.3 }}><Ic size={15}/></button>
        ))}
        <button onClick={onDistributeH} title="Distribute H" style={{ ...tbBtn, opacity:selectedCount>1?1:0.3 }}><AlignHorizontalDistributeCenter size={15}/></button>
        <button onClick={onDistributeV} title="Distribute V" style={{ ...tbBtn, opacity:selectedCount>1?1:0.3 }}><AlignVerticalDistributeCenter size={15}/></button>
      </div>
      <div style={{ width:1, height:24, background:'var(--bg-border,#e2e8f0)', flexShrink:0 }}/>
      <button onClick={()=>setGridVisible((v:boolean)=>!v)} title="Toggle Grid" style={{ ...tbBtn, background:gridVisible?'#eff0ff':undefined, color:gridVisible?'#6366f1':undefined }}><Grid3X3 size={15}/></button>
      <div style={{ flex:1 }}/>
      <div style={{ display:'flex', alignItems:'center', gap:2, flexShrink:0 }}>
        <button onClick={()=>setZoom((z:number)=>+(Math.max(0.2,z-0.1).toFixed(1)))} style={tbBtn} title="Zoom out (Ctrl+-)"><ZoomOut size={15}/></button>
        <select value={zoom} onChange={e=>setZoom(parseFloat(e.target.value))} style={{ padding:'3px 5px', fontSize:11, border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:6, background:'var(--bg-surface,#fff)', color:'var(--text-primary,#0f172a)', outline:'none', cursor:'pointer', minWidth:60 }}>
          {[0.2,0.25,0.33,0.5,0.67,0.75,0.9,1,1.25,1.5,2,2.5].map(z=><option key={z} value={z}>{Math.round(z*100)}%</option>)}
        </select>
        <button onClick={()=>setZoom((z:number)=>+(Math.min(2.5,z+0.1).toFixed(1)))} style={tbBtn} title="Zoom in (Ctrl++)"><ZoomIn size={15}/></button>
        <button onClick={()=>setZoom(1)} title="Reset to 100% (Ctrl+0)" style={{ ...tbBtn, fontSize:9, fontWeight:700, color:'var(--text-secondary,#64748b)', width:'auto', padding:'0 5px' }}>1:1</button>
      </div>
      <div style={{ width:1, height:24, background:'var(--bg-border,#e2e8f0)', flexShrink:0 }}/>
      <ExportMenu onOpenModal={onOpenExport} isExporting={isExporting}/>
      <div style={{ width:1, height:24, background:'var(--bg-border,#e2e8f0)', flexShrink:0 }}/>
      <button onClick={onShowTemplates} title="Template Gallery" style={{ ...tbBtn, flexShrink:0, color:'#6366f1' }}><LayoutTemplate size={15}/></button>
      <Link href="/help/editor" target="_blank" title="Editor Guide" style={{ ...tbBtn, display:'flex', alignItems:'center', justifyContent:'center', textDecoration:'none', color:'var(--text-secondary,#64748b)', fontSize:15, flexShrink:0 }}>
        ?
      </Link>
      <div style={{ width:1, height:24, background:'var(--bg-border,#e2e8f0)', flexShrink:0 }}/>
      <button onClick={onSave} disabled={isSaving} style={{ padding:'6px 14px', background:'#6366f1', color:'#fff', border:'none', borderRadius:7, cursor:isSaving?'wait':'pointer', fontSize:12, fontWeight:600, flexShrink:0, opacity:isSaving?0.7:1 }}>
        {isSaving?'Saving…':'Save'}
      </button>
      <div style={{ width:1, height:24, background:'var(--bg-border,#e2e8f0)', flexShrink:0 }}/>
      <button onClick={()=>setShowRightPanel((v:boolean)=>!v)} title={showRightPanel?'Hide right panel':'Show right panel'} style={{ ...tbBtn, background:showRightPanel?'var(--bg-hover,#f1f5f9)':'transparent', color:showRightPanel?'#6366f1':'var(--text-secondary,#64748b)', flexShrink:0 }}>
        {showRightPanel?<PanelRightClose size={16}/>:<PanelRightOpen size={16}/>}
      </button>
    </div>
  );
}

/* ─────────────────────────── CANVAS AREA ───────────────────── */
function CanvasArea({ elements, selectedIds, zoom, setZoom, gridVisible, canvasRef, onCanvasMouseDown, onElementSelect, onDragStart, onResizeStart, onDoubleClick, editingId, data, settings, selectedCompany, docType, canvasBg, headerBg, canvasH, snapLines, onUpdateEl, rubberBand, isPanning }: any) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const panRef    = useRef<{ startX:number; startY:number; scrollX:number; scrollY:number }|null>(null);

  /* ── Ctrl/Cmd + wheel  →  zoom ─────────────────────────────── */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      // zoom toward cursor position in the scroll container
      const rect = el.getBoundingClientRect();
      const cursorX = e.clientX - rect.left + el.scrollLeft;
      const cursorY = e.clientY - rect.top  + el.scrollTop;
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      setZoom((z: number) => {
        const next = +(Math.min(2.5, Math.max(0.2, z * factor)).toFixed(2));
        // After zoom, re-anchor scroll so the cursor stays on the same canvas point
        requestAnimationFrame(() => {
          if (!el) return;
          el.scrollLeft = cursorX * (next / z) - (e.clientX - rect.left);
          el.scrollTop  = cursorY * (next / z) - (e.clientY - rect.top);
        });
        return next;
      });
    };
    el.addEventListener('wheel', handler, { passive: false });
    return () => el.removeEventListener('wheel', handler);
  }, [setZoom]);

  /* ── Middle-mouse + Space+drag  →  pan ─────────────────────── */
  const startPan = useCallback((e: React.MouseEvent) => {
    if (e.button !== 1 && !isPanning) return;
    e.preventDefault();
    const el = scrollRef.current!;
    panRef.current = { startX: e.clientX, startY: e.clientY, scrollX: el.scrollLeft, scrollY: el.scrollTop };
  }, [isPanning]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!panRef.current) return;
      const p = panRef.current;
      scrollRef.current!.scrollLeft = p.scrollX - (e.clientX - p.startX);
      scrollRef.current!.scrollTop  = p.scrollY - (e.clientY - p.startY);
    };
    const onUp = () => { panRef.current = null; };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup',   onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, []);

  const bgStyle  = getCanvasBgCSS(canvasBg);
  const hBgStyle = headerBg?.enabled ? getCanvasBgCSS(headerBg) : null;
  const outerCursor = isPanning ? 'grab' : 'default';
  const innerCursor = isPanning ? 'grab' : 'crosshair';

  const GRID = 'linear-gradient(rgba(99,102,241,0.07) 1px,transparent 1px),linear-gradient(90deg,rgba(99,102,241,0.07) 1px,transparent 1px)';
  const baseBgImg = bgStyle.backgroundImage && bgStyle.backgroundImage !== 'none' ? bgStyle.backgroundImage : '';
  const canvasStyle: React.CSSProperties = {
    position:'absolute', top:0, left:0,
    width:CANVAS_W, height:canvasH,
    ...bgStyle,
    boxShadow:'0 8px 48px rgba(0,0,0,0.22)',
    transform:`scale(${zoom})`,
    transformOrigin:'top left',
    cursor:innerCursor,
    userSelect:'none',
    backgroundImage: gridVisible ? (baseBgImg ? `${baseBgImg},${GRID}` : GRID) : (bgStyle.backgroundImage||'none'),
    backgroundSize:  gridVisible ? (bgStyle.backgroundSize&&bgStyle.backgroundSize!=='auto' ? `${bgStyle.backgroundSize},32px 32px` : '32px 32px') : (bgStyle.backgroundSize||'auto'),
    backgroundRepeat:gridVisible ? (bgStyle.backgroundRepeat&&bgStyle.backgroundRepeat!=='no-repeat' ? `${bgStyle.backgroundRepeat},repeat` : 'repeat') : (bgStyle.backgroundRepeat||'no-repeat'),
  };

  return (
    /* Scroll container — fills parent absolutely so flex layout controls size */
    <div ref={scrollRef} onMouseDown={startPan}
      style={{ position:'absolute', inset:0, overflow:'auto', background:'var(--bg-muted,#e9ecef)', cursor:outerCursor }}>

      {/* minWidth:fit-content is the canonical fix: flex centering works AND horizontal scroll works */}
      <div style={{ display:'flex', justifyContent:'center', alignItems:'flex-start', minWidth:'fit-content', padding:'48px', boxSizing:'border-box' }}>

        <div style={{ position:'relative', width:CANVAS_W*zoom, height:canvasH*zoom, flexShrink:0 }}>

          {/* The actual A4 canvas — scaled via transform */}
          <div ref={canvasRef} onMouseDown={onCanvasMouseDown} style={canvasStyle}>
            {hBgStyle && (
              <div style={{ position:'absolute', top:0, left:0, width:'100%', height:headerBg.height, zIndex:0, pointerEvents:'none', ...hBgStyle }} />
            )}
            {[...elements].sort((a,b)=>a.zIndex-b.zIndex).map(el=>(
              <CanvasElement key={el.id} el={el}
                isSelected={selectedIds.includes(el.id)}
                isMulti={selectedIds.length>1&&selectedIds.includes(el.id)}
                zoom={zoom} onSelect={onElementSelect}
                onDragStart={onDragStart} onResizeStart={onResizeStart}
                onDoubleClick={onDoubleClick} editingId={editingId}
                data={data} settings={settings} selectedCompany={selectedCompany} docType={docType}
                onUpdateEl={onUpdateEl}
              />
            ))}
            <SnapLines lines={snapLines} canvasH={canvasH} />
            {/* Rubber band lives inside the scaled canvas for correct coordinate mapping */}
            <RubberBand band={rubberBand} />
          </div>

        </div>
      </div>

      {/* Zoom hint — bottom right of scroll area */}
      <div style={{ position:'sticky', bottom:10, left:0, right:0, display:'flex', justifyContent:'center', pointerEvents:'none', zIndex:10 }}>
        <div style={{ background:'rgba(15,23,42,0.55)', backdropFilter:'blur(8px)', borderRadius:20, padding:'4px 12px', fontSize:10, color:'#fff', fontWeight:600, letterSpacing:'0.05em' }}>
          {Math.round(zoom*100)}% · Ctrl+scroll to zoom · Space+drag or middle-click to pan
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────── DOCUMENT PREVIEW ──────────────── */
export function DocumentPreview({ elements, data, settings, selectedCompany, docType, canvasBg, headerBg }: {
  elements: DocEl[]; data: DocData; settings: any; selectedCompany: any; docType: DocType; canvasBg?: CanvasBg; headerBg?: HeaderBg;
}) {
  const canvasH = Math.max(PAGE_H, elements.length > 0 ? Math.max(...elements.map(e => e.y + e.height + 60)) : PAGE_H);
  const bgStyle = canvasBg ? getCanvasBgCSS(canvasBg) : { backgroundColor: '#ffffff', backgroundImage: 'none' as const };
  const hBgStyle = headerBg?.enabled ? getCanvasBgCSS(headerBg) : null;
  return (
    <div style={{ position:'relative', width:CANVAS_W, height:canvasH, ...bgStyle, fontFamily:'Inter,system-ui,sans-serif', overflow:'hidden' }}>
      {hBgStyle && (
        <div style={{ position:'absolute', top:0, left:0, width:'100%', height:headerBg!.height, zIndex:0, ...hBgStyle }} />
      )}
      {[...elements].filter(el=>el.visible).sort((a,b)=>a.zIndex-b.zIndex).map(el=>(
        <div key={el.id} style={{ position:'absolute', left:el.x, top:el.y, width:el.width, height:el.height, zIndex:el.zIndex, transform:el.rotation?`rotate(${el.rotation}deg)`:undefined, transformOrigin:'center center' }}>
          <ElementRenderer el={el} data={data} settings={settings} selectedCompany={selectedCompany} docType={docType} editingId={null} onUpdateEl={() => {}} />
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────────── MAIN EDITOR ───────────────────── */
export default function DocumentEditor({ docType, initialElements, initialData, initialCanvasBg, initialHeaderBg, onSave, isSaving, editId }: DocumentEditorProps) {
  const isNew = !initialElements || initialElements.length === 0;
  const [showTemplateGallery, setShowTemplateGallery] = useState(isNew);
  const [showLeftPanel, setShowLeftPanel]   = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [isPanning, setIsPanning] = useState(false);

  const [elements, setElements] = useState<DocEl[]>(
    initialElements && initialElements.length > 0 ? initialElements : buildDefaultTemplate(docType)
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(0.9);
  const [gridVisible, setGridVisible] = useState(false);
  const [leftTab, setLeftTab] = useState('blocks');
  const [canvasBg, setCanvasBg] = useState<CanvasBg>(initialCanvasBg || DEFAULT_CANVAS_BG);
  const [headerBg, setHeaderBg] = useState<HeaderBg>(initialHeaderBg || DEFAULT_HEADER_BG);
  const [history, setHistory] = useState<{elements:DocEl[];data:DocData}[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [clipboard, setClipboard] = useState<DocEl[]>([]);
  const [isExporting, setIsExporting]   = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [snapLines, setSnapLines] = useState<SnapLine[]>([]);
  const [rubberBand, setRubberBand] = useState<{x:number;y:number;w:number;h:number}|null>(null);
  const [data, setData] = useState<DocData>({
    title:'', companyId:'', dealId:'', validUntil:'', dueDate:'',
    notes:'', terms:'', items:[], discountPercent:0, taxPercent:18,
    ...initialData,
  });

  // Responsive: auto-collapse panels on small screens
  useEffect(() => {
    const handle = () => {
      const w = window.innerWidth;
      setShowLeftPanel(w >= 1100);
      setShowRightPanel(w >= 1300);
      if (w < 900) setZoom(0.5);
      else if (w < 1200) setZoom(0.7);
    };
    handle();
    window.addEventListener('resize', handle);
    return () => window.removeEventListener('resize', handle);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply template selection
  const handleTemplateSelect = useCallback((t: TemplateConfig) => {
    setElements(t.build(docType));
    setCanvasBg(t.canvasBg);
    setHeaderBg(t.headerBg);
    setShowTemplateGallery(false);
  }, [docType]);

  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{active:boolean;startX:number;startY:number;starts:Record<string,{x:number;y:number}>}|null>(null);
  const resizeRef = useRef<{active:boolean;startX:number;startY:number;handle:Handle;elId:string;orig:{x:number;y:number;width:number;height:number};aspectRatio:number}|null>(null);
  const rubberRef = useRef<{active:boolean;startX:number;startY:number}|null>(null);
  // Keep a ref so the window mousemove/mouseup effect can access latest elements without re-binding
  const elementsRef = useRef(elements);
  useEffect(() => { elementsRef.current = elements; }, [elements]);
  const selectedIdsRef = useRef(selectedIds);
  useEffect(() => { selectedIdsRef.current = selectedIds; }, [selectedIds]);

  const { data: companies } = useQuery({ queryKey:['companies-select'], queryFn:async()=>{ const {data}=await api.get('/companies'); return data.data; } });
  const { data: settings }  = useQuery({ queryKey:['settings'],          queryFn:async()=>{ const {data}=await api.get('/settings');   return data.data; } });
  const selectedCompany = useMemo(()=>companies?.find((c:any)=>c.id===data.companyId)||null,[companies,data.companyId]);

  const pushHistory = useCallback((els:DocEl[], d:DocData) => {
    setHistory(prev => {
      const sliced = prev.slice(0, histIdx + 1);
      const next = [...sliced, { elements: cloneDeep(els), data: cloneDeep(d) }].slice(-50);
      setHistIdx(next.length - 1);
      return next;
    });
  }, [histIdx]);

  const undo = useCallback(() => { if(histIdx<=0)return; const s=history[histIdx-1]; setElements(s.elements); setData(s.data); setHistIdx(histIdx-1); },[history,histIdx]);
  const redo = useCallback(() => { if(histIdx>=history.length-1)return; const s=history[histIdx+1]; setElements(s.elements); setData(s.data); setHistIdx(histIdx+1); },[history,histIdx]);

  const updateEl    = useCallback((id:string,patch:Partial<DocEl>)=>setElements(prev=>prev.map(el=>el.id===id?{...el,...patch}:el)),[]);
  const updateStyle = useCallback((id:string,patch:Partial<ElStyle>)=>setElements(prev=>prev.map(el=>el.id===id?{...el,style:{...el.style,...patch}}:el)),[]);
  const commitHistory = useCallback(()=>setElements(prev=>{ pushHistory(prev,data); return prev; }),[data,pushHistory]);

  const handleAddBlock = useCallback((type:ElType) => {
    const maxZ = elements.length>0 ? Math.max(...elements.map(e=>e.zIndex)) : 0;
    const nextY = elements.length>0 ? Math.max(...elements.map(e=>e.y+e.height))+16 : 20;
    const el = createEl(type, 20, nextY, maxZ+1);
    setElements(prev=>{ const next=[...prev,el]; pushHistory(next,data); return next; });
    setSelectedIds([el.id]);
    if (isTextEl(type)) setEditingId(el.id);
  },[elements,data,pushHistory]);

  const deleteSelected = useCallback(()=>{
    setElements(prev=>{ const next=prev.filter(e=>!selectedIdsRef.current.includes(e.id)); pushHistory(next,data); return next; });
    setSelectedIds([]); setEditingId(null);
  },[data,pushHistory]);

  const duplicate = useCallback(()=>{
    const toDup = elementsRef.current.filter(e=>selectedIdsRef.current.includes(e.id));
    const maxZ  = elementsRef.current.length>0 ? Math.max(...elementsRef.current.map(e=>e.zIndex)) : 0;
    const newEls = toDup.map((el,i)=>({...cloneDeep(el),id:uid(),x:el.x+20,y:el.y+20,zIndex:maxZ+1+i,name:el.name+' copy'}));
    setElements(prev=>{ const next=[...prev,...newEls]; pushHistory(next,data); return next; });
    setSelectedIds(newEls.map(e=>e.id));
  },[data,pushHistory]);

  const copy  = useCallback(()=>setClipboard(elementsRef.current.filter(e=>selectedIdsRef.current.includes(e.id)).map(e=>cloneDeep(e))),[]);
  const paste = useCallback(()=>{
    if(!clipboard.length)return;
    const maxZ = elementsRef.current.length>0 ? Math.max(...elementsRef.current.map(e=>e.zIndex)) : 0;
    const newEls = clipboard.map((el,i)=>({...cloneDeep(el),id:uid(),x:el.x+20,y:el.y+20,zIndex:maxZ+1+i}));
    setElements(prev=>{ const next=[...prev,...newEls]; pushHistory(next,data); return next; });
    setSelectedIds(newEls.map(e=>e.id));
  },[clipboard,data,pushHistory]);

  const handleElementSelect = useCallback((id:string,shift:boolean)=>{
    setEditingId(null);
    if(shift) setSelectedIds(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
    else      setSelectedIds(prev=>prev.includes(id)&&prev.length===1?prev:[id]);
  },[]);

  const handleDoubleClick = useCallback((id:string)=>{
    setSelectedIds([id]);
    setEditingId(id);
  },[]);

  const handleDragStart = useCallback((e:React.MouseEvent,id:string)=>{
    e.preventDefault();
    const els = elementsRef.current;
    dragRef.current = {
      active:true, startX:e.clientX, startY:e.clientY,
      starts: els.reduce((acc,el)=>{ acc[el.id]={x:el.x,y:el.y}; return acc; },{} as Record<string,{x:number;y:number}>),
    };
  },[]);

  const handleResizeStart = useCallback((e:React.MouseEvent,id:string,handle:Handle)=>{
    e.preventDefault(); e.stopPropagation();
    const el = elementsRef.current.find(x=>x.id===id)!;
    resizeRef.current = {
      active:true, startX:e.clientX, startY:e.clientY, handle, elId:id,
      orig:{ x:el.x, y:el.y, width:el.width, height:el.height },
      aspectRatio: el.width / el.height,
    };
  },[]);

  const handleCanvasMouseDown = useCallback((e:React.MouseEvent)=>{
    if(e.target !== canvasRef.current) return;
    // Exit text edit mode
    setEditingId(null);
    setSelectedIds([]);

    const rect = canvasRef.current!.getBoundingClientRect();
    const x = (e.clientX-rect.left)/zoom, y = (e.clientY-rect.top)/zoom;

    // Double-click on empty canvas = add text box
    if (e.detail === 2) {
      const maxZ = elementsRef.current.length>0 ? Math.max(...elementsRef.current.map(el=>el.zIndex)) : 0;
      const el = createEl('text', Math.max(0,x-100), Math.max(0,y-20), maxZ+1, { width:200, height:50 });
      setElements(prev => { const next=[...prev,el]; pushHistory(next,data); return next; });
      setSelectedIds([el.id]);
      setEditingId(el.id);
      return;
    }

    rubberRef.current = { active:true, startX:x, startY:y };
    setRubberBand({x,y,w:0,h:0});
  },[zoom,data,pushHistory]);

  // Mouse move/up on window
  useEffect(()=>{
    const onMove = (e:MouseEvent) => {
      if(dragRef.current?.active){
        const rawDx = (e.clientX-dragRef.current.startX)/zoom;
        const rawDy = (e.clientY-dragRef.current.startY)/zoom;
        const ids = selectedIdsRef.current;
        const { dx, dy, lines } = computeSnap(ids, elementsRef.current, dragRef.current.starts, rawDx, rawDy, zoom);
        setSnapLines(lines);
        setElements(prev=>prev.map(el=>{
          if(!ids.includes(el.id)||el.locked) return el;
          const s = dragRef.current!.starts[el.id];
          if(!s) return el;
          return {...el, x:Math.max(0,Math.min(CANVAS_W-el.width,s.x+dx)), y:Math.max(0,s.y+dy)};
        }));
        return;
      }
      if(resizeRef.current?.active){
        const r = resizeRef.current;
        const rawDx = (e.clientX-r.startX)/zoom, rawDy = (e.clientY-r.startY)/zoom;
        const lockAspect = e.shiftKey;
        let {x,y,width,height} = r.orig;
        if(r.handle.includes('e')) width  = Math.max(20, r.orig.width+rawDx);
        if(r.handle.includes('s')) height = Math.max(10, r.orig.height+rawDy);
        if(r.handle.includes('w')){ const dw=Math.min(rawDx,r.orig.width-20); x=r.orig.x+dw; width=r.orig.width-dw; }
        if(r.handle.includes('n')){ const dh=Math.min(rawDy,r.orig.height-10); y=r.orig.y+dh; height=r.orig.height-dh; }
        if(lockAspect){
          // Maintain aspect ratio based on dominant axis of handle
          if(r.handle==='se'||r.handle==='e'||r.handle==='s') height=width/r.aspectRatio;
          else if(r.handle==='nw'||r.handle==='sw'||r.handle==='w') height=width/r.aspectRatio;
          else if(r.handle==='ne'||r.handle==='n') { width=height*r.aspectRatio; }
        }
        setElements(prev=>prev.map(el=>el.id===r.elId?{...el,x,y,width:Math.max(10,width),height:Math.max(10,height)}:el));
        return;
      }
      if(rubberRef.current?.active&&canvasRef.current){
        const rect = canvasRef.current.getBoundingClientRect();
        const cx=(e.clientX-rect.left)/zoom, cy=(e.clientY-rect.top)/zoom;
        setRubberBand({ x:rubberRef.current.startX, y:rubberRef.current.startY, w:cx-rubberRef.current.startX, h:cy-rubberRef.current.startY });
      }
    };
    const onUp = () => {
      if(dragRef.current?.active){ dragRef.current=null; setSnapLines([]); commitHistory(); }
      if(resizeRef.current?.active){ resizeRef.current=null; commitHistory(); }
      if(rubberRef.current?.active){
        rubberRef.current=null;
        setRubberBand(band=>{
          if(!band) return null;
          const left=band.w<0?band.x+band.w:band.x, top=band.h<0?band.y+band.h:band.y;
          const right=left+Math.abs(band.w), bottom=top+Math.abs(band.h);
          if(Math.abs(band.w)>5&&Math.abs(band.h)>5){
            setElements(prev=>{
              setSelectedIds(prev.filter(el=>el.visible&&!el.locked&&el.x<right&&el.x+el.width>left&&el.y<bottom&&el.y+el.height>top).map(el=>el.id));
              return prev;
            });
          }
          return null;
        });
      }
    };
    window.addEventListener('mousemove',onMove);
    window.addEventListener('mouseup',onUp);
    return ()=>{ window.removeEventListener('mousemove',onMove); window.removeEventListener('mouseup',onUp); };
  },[zoom,commitHistory]);

  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      const tag=(e.target as HTMLElement).tagName;
      const isEditable=['INPUT','TEXTAREA'].includes(tag)||(e.target as HTMLElement).isContentEditable;

      // Spacebar → toggle pan mode (works even in editable only for space outside editable)
      if(e.key===' '&&!isEditable){ e.preventDefault(); setIsPanning(true); return; }

      if(isEditable) return;
      if(e.key==='Delete'||e.key==='Backspace') deleteSelected();
      if(e.key==='Escape'){ setEditingId(null); setSelectedIds([]); }
      if(e.ctrlKey||e.metaKey){
        if(e.key==='z'){e.preventDefault();undo();}
        if(e.key==='y'){e.preventDefault();redo();}
        if(e.key==='c'){e.preventDefault();copy();}
        if(e.key==='v'){e.preventDefault();paste();}
        if(e.key==='d'){e.preventDefault();duplicate();}
        if(e.key==='a'){e.preventDefault();setSelectedIds(elementsRef.current.map(el=>el.id));}
        if(e.key==='0'){e.preventDefault();setZoom(1);}
        if(e.key==='='||e.key==='+'){e.preventDefault();setZoom((z:number)=>Math.min(2.5,+(z+0.1).toFixed(1)));}
        if(e.key==='-'){e.preventDefault();setZoom((z:number)=>Math.max(0.2,+(z-0.1).toFixed(1)));}
      }
      const nudge=e.shiftKey?10:1;
      const moves:Record<string,{x:number;y:number}>={ArrowLeft:{x:-nudge,y:0},ArrowRight:{x:nudge,y:0},ArrowUp:{x:0,y:-nudge},ArrowDown:{x:0,y:nudge}};
      if(moves[e.key]&&selectedIdsRef.current.length>0){
        e.preventDefault();
        const {x:dx,y:dy}=moves[e.key];
        setElements(prev=>prev.map(el=>selectedIdsRef.current.includes(el.id)&&!el.locked?{...el,x:Math.max(0,el.x+dx),y:Math.max(0,el.y+dy)}:el));
      }
    };
    const onKeyUp=(e:KeyboardEvent)=>{ if(e.key===' ') setIsPanning(false); };
    window.addEventListener('keydown',onKey);
    window.addEventListener('keyup',onKeyUp);
    return ()=>{ window.removeEventListener('keydown',onKey); window.removeEventListener('keyup',onKeyUp); };
  },[deleteSelected,undo,redo,copy,paste,duplicate,setZoom]);

  const selectedEls = elements.filter(e=>selectedIds.includes(e.id));
  const alignLeft   = ()=>{ if(!selectedEls.length)return; const minX=Math.min(...selectedEls.map(e=>e.x)); setElements(prev=>prev.map(e=>selectedIds.includes(e.id)?{...e,x:minX}:e)); };
  const alignCenter = ()=>setElements(prev=>prev.map(e=>selectedIds.includes(e.id)?{...e,x:(CANVAS_W-e.width)/2}:e));
  const alignRight  = ()=>{ if(!selectedEls.length)return; const maxR=Math.max(...selectedEls.map(e=>e.x+e.width)); setElements(prev=>prev.map(e=>selectedIds.includes(e.id)?{...e,x:maxR-e.width}:e)); };
  const alignTop    = ()=>{ if(!selectedEls.length)return; const minY=Math.min(...selectedEls.map(e=>e.y)); setElements(prev=>prev.map(e=>selectedIds.includes(e.id)?{...e,y:minY}:e)); };
  const alignMiddle = ()=>{ const h=canvasRef.current?.offsetHeight||PAGE_H; setElements(prev=>prev.map(e=>selectedIds.includes(e.id)?{...e,y:(h-e.height)/2}:e)); };
  const alignBottom = ()=>{ if(!selectedEls.length)return; const maxB=Math.max(...selectedEls.map(e=>e.y+e.height)); setElements(prev=>prev.map(e=>selectedIds.includes(e.id)?{...e,y:maxB-e.height}:e)); };
  const distributeH = ()=>{ if(selectedEls.length<3)return; const sorted=[...selectedEls].sort((a,b)=>a.x-b.x); const totalW=sorted.reduce((s,e)=>s+e.width,0); const space=(sorted[sorted.length-1].x+sorted[sorted.length-1].width-sorted[0].x-totalW)/(sorted.length-1); let cx=sorted[0].x+sorted[0].width; const pos:Record<string,number>={}; for(let i=1;i<sorted.length-1;i++){pos[sorted[i].id]=cx+space;cx+=space+sorted[i].width;} setElements(prev=>prev.map(e=>pos[e.id]!==undefined?{...e,x:pos[e.id]}:e)); };
  const distributeV = ()=>{ if(selectedEls.length<3)return; const sorted=[...selectedEls].sort((a,b)=>a.y-b.y); const totalH=sorted.reduce((s,e)=>s+e.height,0); const space=(sorted[sorted.length-1].y+sorted[sorted.length-1].height-sorted[0].y-totalH)/(sorted.length-1); let cy=sorted[0].y+sorted[0].height; const pos:Record<string,number>={}; for(let i=1;i<sorted.length-1;i++){pos[sorted[i].id]=cy+space;cy+=space+sorted[i].height;} setElements(prev=>prev.map(e=>pos[e.id]!==undefined?{...e,y:pos[e.id]}:e)); };

  const canvasH = Math.max(PAGE_H, elements.length>0 ? Math.max(...elements.map(e=>e.y+e.height+60)) : PAGE_H);

  // ── Export ──────────────────────────────────────────────────
  const captureCanvas = async (scale=2): Promise<HTMLCanvasElement|null> => {
    if(typeof window==='undefined'||!canvasRef.current) return null;
    const el = canvasRef.current;
    const prevT=el.style.transform, prevS=el.style.boxShadow, prevP=el.style.position;
    el.style.transform='none'; el.style.boxShadow='none'; el.style.position='relative';
    setSelectedIds([]); setEditingId(null);
    await new Promise(r=>setTimeout(r,150));
    try{
      const h2c = (await import('html2canvas')).default;
      return await h2c(el,{
        scale, useCORS:true, logging:false, allowTaint:true,
        scrollX:0, scrollY:0, width:CANVAS_W, height:el.scrollHeight||el.offsetHeight,
        backgroundColor: canvasBg.type==='solid' ? canvasBg.color : null,
      });
    }finally{
      el.style.transform=prevT; el.style.boxShadow=prevS; el.style.position=prevP;
    }
  };

  const saveBlobAs = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download=name; a.click();
    setTimeout(()=>URL.revokeObjectURL(url), 2000);
  };

  const handleExport = async (fmt: ExportFormat) => {
    setIsExporting(true);
    const base = data.title || 'document';
    const tid = toast.loading(`Exporting ${fmt.toUpperCase().split('-')[0]}…`);
    try {
      // ── Print ────────────────────────────────────────────────
      if (fmt === 'print') {
        const shot = await captureCanvas(2);
        if (!shot) throw new Error('capture failed');
        const win = window.open('','_blank');
        if (!win) { toast.error('Allow popups to print'); return; }
        const imgW = 210, imgH = (shot.height/shot.width)*210;
        win.document.write(`<!DOCTYPE html><html><head><title>${base}</title><style>
          *{margin:0;padding:0;box-sizing:border-box}
          body{background:#fff;display:flex;flex-direction:column;align-items:center}
          @page{margin:0;size:A4 portrait}
          .page{width:210mm;display:block;page-break-after:always}
          .noPrint{position:fixed;top:12px;right:12px;display:flex;gap:8px;z-index:9999}
          .noPrint button{padding:7px 16px;background:#1e293b;color:#fff;border:none;border-radius:7px;cursor:pointer;font-size:13px;font-weight:600}
          @media print{.noPrint{display:none}}
        </style></head><body>
        <div class="noPrint">
          <button onclick="window.print()">🖨 Print</button>
          <button onclick="window.close()">✕ Close</button>
        </div>
        <img class="page" src="${shot.toDataURL('image/png')}" style="width:${imgW}mm;height:${imgH}mm" />
        </body></html>`);
        win.document.close();
        toast.dismiss(tid); toast.success('Print dialog ready!');
        return;
      }

      // ── PDF ──────────────────────────────────────────────────
      if (fmt.startsWith('pdf')) {
        const scale = fmt==='pdf-a3' ? 3 : 2;
        const shot = await captureCanvas(scale);
        if (!shot) throw new Error('capture failed');
        const { jsPDF } = await import('jspdf');
        const size = fmt==='pdf-a3' ? 'a3' : fmt==='pdf-letter' ? 'letter' : 'a4';
        const pdf = new jsPDF({ orientation:'portrait', unit:'mm', format:size });
        const pdfW = pdf.internal.pageSize.getWidth();
        const pdfH = pdf.internal.pageSize.getHeight();
        const pxPerMm = shot.width / pdfW;
        const pageHPx = pdfH * pxPerMm;
        // Multi-page slicing
        let offsetY = 0, page = 0;
        while (offsetY < shot.height) {
          if (page>0) pdf.addPage(size,'portrait');
          const sliceH = Math.min(pageHPx, shot.height-offsetY);
          const tmp = document.createElement('canvas');
          tmp.width=shot.width; tmp.height=sliceH;
          tmp.getContext('2d')!.drawImage(shot,0,offsetY,shot.width,sliceH,0,0,shot.width,sliceH);
          const renderedH = (sliceH/shot.width)*pdfW;
          pdf.addImage(tmp.toDataURL('image/jpeg',0.97),'JPEG',0,0,pdfW,renderedH);
          offsetY+=sliceH; page++;
        }
        pdf.save(`${base}.pdf`);
        toast.dismiss(tid); toast.success(`PDF exported (${page} page${page>1?'s':''})!`);
        return;
      }

      // ── PNG ──────────────────────────────────────────────────
      if (fmt.startsWith('png')) {
        const scale = fmt==='png-4x' ? 4 : fmt==='png-3x' ? 3 : 2;
        const shot = await captureCanvas(scale);
        if (!shot) throw new Error('capture failed');
        shot.toBlob(blob => { if(blob) saveBlobAs(blob,`${base}.png`); },'image/png');
        toast.dismiss(tid); toast.success('PNG exported!');
        return;
      }

      // ── JPEG ─────────────────────────────────────────────────
      if (fmt.startsWith('jpg')) {
        const quality = fmt==='jpg-web' ? 0.78 : 0.95;
        const shot = await captureCanvas(2);
        if (!shot) throw new Error('capture failed');
        shot.toBlob(blob => { if(blob) saveBlobAs(blob,`${base}.jpg`); },'image/jpeg',quality);
        toast.dismiss(tid); toast.success('JPEG exported!');
        return;
      }

    } catch(e) {
      console.error(e);
      toast.dismiss(tid);
      toast.error('Export failed — try a smaller scale or zoom out first');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100vh', width:'100vw', overflow:'hidden', fontFamily:'Inter,system-ui,sans-serif', position:'fixed', top:0, left:0, zIndex:50, background:'var(--bg-surface,#fff)' }}>

      {/* Template Gallery Modal */}
      {showTemplateGallery && (
        <TemplateGallery
          docType={docType}
          onSelect={handleTemplateSelect}
          onSkip={() => setShowTemplateGallery(false)}
        />
      )}

      {showExportModal && (
        <ExportModal
          onClose={() => setShowExportModal(false)}
          onExport={handleExport}
          isExporting={isExporting}
          docTitle={data.title}
          elements={elements} data={data} settings={settings}
          selectedCompany={selectedCompany} docType={docType}
          canvasBg={canvasBg} headerBg={headerBg}
        />
      )}

      <Toolbar
        docType={docType} data={data} setData={setData} companies={companies} zoom={zoom} setZoom={setZoom}
        canUndo={histIdx>0} canRedo={histIdx<history.length-1} onUndo={undo} onRedo={redo}
        onDelete={deleteSelected} onDuplicate={duplicate} onCopy={copy} onPaste={paste}
        selectedCount={selectedIds.length}
        onSave={async()=>await onSave(elements,data,canvasBg,headerBg)} isSaving={isSaving}
        gridVisible={gridVisible} setGridVisible={setGridVisible}
        onAlignLeft={alignLeft} onAlignCenter={alignCenter} onAlignRight={alignRight}
        onAlignTop={alignTop} onAlignMiddle={alignMiddle} onAlignBottom={alignBottom}
        onDistributeH={distributeH} onDistributeV={distributeV} editId={editId}
        onOpenExport={()=>setShowExportModal(true)} isExporting={isExporting}
        showLeftPanel={showLeftPanel} setShowLeftPanel={setShowLeftPanel}
        showRightPanel={showRightPanel} setShowRightPanel={setShowRightPanel}
        onShowTemplates={() => setShowTemplateGallery(true)}
      />

      <div style={{ flex:1, display:'flex', overflow:'hidden' }}>
        {/* Left panel — collapsible */}
        <div style={{
          width: showLeftPanel ? 238 : 0,
          minWidth: 0,
          borderRight: showLeftPanel ? '1px solid var(--bg-border,#e2e8f0)' : 'none',
          background:'var(--bg-surface,#fff)',
          display:'flex', flexDirection:'column',
          flexShrink:0,
          overflow:'hidden',
          transition:'width 0.2s ease',
        }}>
          {showLeftPanel && (
            <LeftPanel activeTab={leftTab} setActiveTab={setLeftTab} elements={elements} selectedIds={selectedIds} setSelectedIds={setSelectedIds} updateEl={updateEl} docType={docType} data={data} setData={setData} onAddBlock={handleAddBlock} />
          )}
        </div>

        {/* Canvas — position:relative so CanvasArea (position:absolute,inset:0) fills it */}
        <div style={{ flex:1, position:'relative', minWidth:0 }}>
          <CanvasArea
            elements={elements} selectedIds={selectedIds} zoom={zoom} setZoom={setZoom} gridVisible={gridVisible}
            canvasRef={canvasRef} onCanvasMouseDown={handleCanvasMouseDown}
            onElementSelect={handleElementSelect} onDragStart={handleDragStart} onResizeStart={handleResizeStart}
            onDoubleClick={handleDoubleClick} editingId={editingId}
            data={data} settings={settings} selectedCompany={selectedCompany} docType={docType}
            canvasBg={canvasBg} headerBg={headerBg} canvasH={canvasH} snapLines={snapLines}
            onUpdateEl={updateEl} rubberBand={rubberBand} isPanning={isPanning}
          />
          {/* Floating panel-open buttons when panels are hidden */}
          {!showLeftPanel && (
            <button onClick={()=>setShowLeftPanel(true)} title="Show blocks panel"
              style={{ position:'absolute', left:8, top:'50%', transform:'translateY(-50%)', width:28, height:64, background:'var(--bg-surface,#fff)', border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:8, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', boxShadow:'0 2px 8px rgba(0,0,0,0.1)', zIndex:20 }}>
              <PanelLeftOpen size={15} color="#6366f1" />
            </button>
          )}
          {!showRightPanel && (
            <button onClick={()=>setShowRightPanel(true)} title="Show properties panel"
              style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', width:28, height:64, background:'var(--bg-surface,#fff)', border:'1px solid var(--bg-border,#e2e8f0)', borderRadius:8, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', boxShadow:'0 2px 8px rgba(0,0,0,0.1)', zIndex:20 }}>
              <PanelRightOpen size={15} color="#6366f1" />
            </button>
          )}
        </div>

        {/* Right panel — collapsible */}
        <div style={{
          width: showRightPanel ? 252 : 0,
          minWidth: 0,
          borderLeft: showRightPanel ? '1px solid var(--bg-border,#e2e8f0)' : 'none',
          background:'var(--bg-surface,#fff)',
          display:'flex', flexDirection:'column',
          flexShrink:0,
          overflow:'hidden',
          transition:'width 0.2s ease',
        }}>
          {showRightPanel && (
            <RightPanel selectedEls={selectedEls} elements={elements} updateEl={updateEl} updateStyle={updateStyle} data={data} setData={setData} canvasBg={canvasBg} setCanvasBg={setCanvasBg} headerBg={headerBg} setHeaderBg={setHeaderBg} />
          )}
        </div>
      </div>

      {/* Status bar */}
      <div style={{ height:24, borderTop:'1px solid var(--bg-border,#e2e8f0)', background:'var(--bg-surface,#fff)', display:'flex', alignItems:'center', padding:'0 14px', gap:16, fontSize:10, color:'var(--text-secondary,#64748b)', flexShrink:0, overflowX:'auto' }}>
        <span>{elements.length} elements</span>
        {selectedIds.length>0&&<span style={{ color:'#6366f1' }}>{selectedIds.length} selected</span>}
        {editingId&&<span style={{ color:'#22c55e', fontWeight:600 }}>✏ text edit mode</span>}
        <span style={{ marginLeft:'auto', whiteSpace:'nowrap' }}>A4 · {CANVAS_W}×{canvasH}px · {Math.round(zoom*100)}%</span>
        <span style={{ whiteSpace:'nowrap' }}>Dbl-click=edit · Shift+resize=lock ratio · Ctrl+Z undo · Del delete</span>
      </div>
    </div>
  );
}
