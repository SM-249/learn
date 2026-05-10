'use client';

import React, { useRef, useLayoutEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api, { downloadPdf } from '@/lib/api';
import { ArrowLeft, Download, Send, RotateCcw, CheckCircle, Edit2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import toast from 'react-hot-toast';
import { DocumentPreview, DEFAULT_CANVAS_BG } from '@/components/editor/DocumentEditor';

/* ─── Helpers ────────────────────────────────────────────────── */
function numberToWords(n: number): string {
  const ones = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  function conv(x: number): string {
    if (!x) return '';
    if (x < 20) return ones[x];
    if (x < 100) return tens[~~(x/10)] + (x%10 ? ' '+ones[x%10] : '');
    if (x < 1e3) return ones[~~(x/100)]+' Hundred'+(x%100?' '+conv(x%100):'');
    if (x < 1e5) return conv(~~(x/1e3))+' Thousand'+(x%1e3?' '+conv(x%1e3):'');
    if (x < 1e7) return conv(~~(x/1e5))+' Lakh'+(x%1e5?' '+conv(x%1e5):'');
    return conv(~~(x/1e7))+' Crore'+(x%1e7?' '+conv(x%1e7):'');
  }
  if (!n) return 'Zero Rupees Only';
  const i=Math.floor(n), d=Math.round((n-i)*100);
  return 'Rupees '+conv(i)+(d?' and '+conv(d)+' Paise':'')+' Only';
}

function isLight(hex: string) {
  if (!hex||!hex.startsWith('#')||hex.length<7) return false;
  const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
  return (r*299+g*587+b*114)/1000>145;
}
const inr = (n: number) => Number(n).toLocaleString('en-IN',{minimumFractionDigits:2});
const fmtDate = (d: any) => d ? new Date(d).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}) : '';

const STATUS_STYLES: Record<string,{bg:string;color:string}> = {
  DRAFT:    {bg:'#fef3c7',color:'#92400e'},
  SENT:     {bg:'#dbeafe',color:'#1e40af'},
  ACCEPTED: {bg:'#dcfce7',color:'#166534'},
  EXPIRED:  {bg:'#fee2e2',color:'#991b1b'},
};

/* ─── Default builder state (matches new/page.tsx defaults) ── */
const DEFAULT_DS = { accent:'#2E7D6A', headerBg:'#2E7D6A', tableHead:'#0f172a', font:'Inter' };
const DEFAULT_SECTIONS = [
  { id:'hdr', type:'header',  visible:true, config:{ showAddress:true, showGstin:true, logoAlign:'left', gradient:false } },
  { id:'bil', type:'billing', visible:true, config:{ showGstin:true } },
  { id:'itm', type:'items',   visible:true, config:{ altRows:true, showHsn:false, showDiscount:false, showTax:true } },
  { id:'sum', type:'summary', visible:true, config:{ showWords:true } },
  { id:'ftr', type:'footer',  visible:true, config:{ showSig:true, showContact:true } },
];

/* ═══════════════════════════════════════════════════════════════
   SECTION RENDERERS — exact same styles as the builder canvas
═══════════════════════════════════════════════════════════════ */

function SecHeader({ cfg, ds, quote, settings }: any) {
  const bg = ds.headerBg;
  const light = isLight(bg);
  const tc = light ? '#0f172a' : '#fff';
  const sc = light ? '#475569' : 'rgba(255,255,255,0.65)';
  const logo = light ? '/logo-light.svg' : '/logo-dark.svg';
  const logoSrc = settings?.logo || logo;
  const gradBg = cfg.gradient
    ? `linear-gradient(135deg, ${bg} 0%, ${bg}cc 60%, ${bg}88 100%)`
    : bg;
  const today = fmtDate(quote.createdAt);
  const badgeText = cfg.badgeText || 'Quotation';
  return (
    <div style={{ background:gradBg, padding:'26px 32px', position:'relative', overflow:'hidden', fontFamily:ds.font }}>
      <div style={{ position:'absolute',top:-50,right:-50,width:200,height:200,borderRadius:'50%',background:'rgba(255,255,255,0.06)',pointerEvents:'none' }}/>
      <div style={{ position:'absolute',bottom:-40,right:80,width:100,height:100,borderRadius:'50%',background:'rgba(255,255,255,0.04)',pointerEvents:'none' }}/>
      <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:16,position:'relative',flexDirection:cfg.logoAlign==='right'?'row-reverse':'row' }}>
        <div style={{ flex:1 }}>
          <img src={logoSrc} style={{ height:32,width:'auto',maxWidth:220,display:'block',marginBottom:10 }} alt="logo" onError={e=>{(e.currentTarget as any).style.display='none';}}/>
          {cfg.showAddress && (
            <div style={{ fontSize:9.5,color:sc,lineHeight:1.9,letterSpacing:'0.01em' }}>
              {[settings?.address,settings?.city,settings?.state,settings?.pincode].filter(Boolean).join(' · ')}
              {cfg.showGstin && settings?.gstin && <div>GSTIN: {settings.gstin}</div>}
              {settings?.phone && <div>{settings.phone}</div>}
            </div>
          )}
        </div>
        <div style={{ textAlign:'right',flexShrink:0 }}>
          <div style={{ display:'inline-block',border:`1.5px solid rgba(${light?'0,0,0':'255,255,255'},0.2)`,borderRadius:6,padding:'3px 12px',marginBottom:10 }}>
            <span style={{ fontSize:8.5,fontWeight:700,color:tc,letterSpacing:'0.2em',textTransform:'uppercase' }}>{badgeText}</span>
          </div>
          <div style={{ fontSize:20,fontWeight:800,color:tc,letterSpacing:'-0.03em',lineHeight:1.1 }}>{quote.quoteNumber}</div>
          <div style={{ marginTop:10 }}>
            <div style={{ fontSize:9,color:sc,display:'flex',gap:8,justifyContent:'flex-end' }}>
              <span style={{ opacity:0.6 }}>Date</span><span style={{ fontWeight:600 }}>{today}</span>
            </div>
            {quote.validUntil && (
              <div style={{ fontSize:9,color:sc,display:'flex',gap:8,justifyContent:'flex-end',marginTop:3 }}>
                <span style={{ opacity:0.6 }}>Valid until</span><span style={{ fontWeight:600 }}>{fmtDate(quote.validUntil)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SecBilling({ cfg, ds, quote, settings }: any) {
  const accent = ds.accent;
  const company = quote.company;
  const addr = (o: any) => [o?.address,o?.city,o?.state].filter(Boolean).join(', ');
  return (
    <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',fontFamily:ds.font }}>
      <div style={{ padding:'16px 28px', background:`${accent}1a`, borderTop:`3px solid ${accent}`, borderRight:'1px solid #f1f5f9' }}>
        <div style={{ fontSize:8,fontWeight:700,color:accent,textTransform:'uppercase',letterSpacing:'0.16em',marginBottom:7 }}>From</div>
        <div style={{ fontSize:13,fontWeight:700,color:'#0f172a',marginBottom:3 }}>{settings?.name||'Your Company'}</div>
        <div style={{ color:'#64748b',fontSize:9.5,lineHeight:1.75 }}>{addr(settings)}</div>
        {cfg.showGstin && settings?.gstin && <div style={{ color:'#94a3b8',fontSize:9,marginTop:2,fontFamily:'monospace' }}>GSTIN: {settings.gstin}</div>}
      </div>
      <div style={{ padding:'16px 28px', borderTop:'3px solid #f1f5f9' }}>
        <div style={{ fontSize:8,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'0.16em',marginBottom:7 }}>Bill To</div>
        {company ? (
          <div>
            <div style={{ fontSize:13,fontWeight:700,color:'#0f172a',marginBottom:3 }}>{company.name||'—'}</div>
            <div style={{ color:'#64748b',fontSize:9.5,lineHeight:1.75 }}>{addr(company)}</div>
            {cfg.showGstin && company.gstin && <div style={{ color:'#94a3b8',fontSize:9,marginTop:2,fontFamily:'monospace' }}>GSTIN: {company.gstin}</div>}
          </div>
        ) : <div style={{ color:'#cbd5e1',fontStyle:'italic',fontSize:10 }}>No client on file</div>}
      </div>
    </div>
  );
}

function SecItems({ cfg, ds, quote }: any) {
  const th = ds.tableHead;
  const thLight = isLight(th);
  const accent = ds.accent;
  const thC = thLight ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.65)';
  const thStyle = (align='left'): React.CSSProperties => ({ padding:'10px 10px',textAlign:align as any,background:th,color:thC,fontSize:8,fontWeight:700,letterSpacing:'0.13em',textTransform:'uppercase' });
  const { showHsn, showDiscount, showTax, altRows } = cfg;
  return (
    <div style={{ borderTop:'1px solid #f1f5f9',fontFamily:ds.font }}>
      <table style={{ width:'100%',borderCollapse:'collapse' }}>
        <thead>
          <tr>
            <th style={{ ...thStyle('center'),paddingLeft:20,width:28 }}>#</th>
            <th style={{ ...thStyle('left'),paddingLeft:16 }}>Item &amp; Description</th>
            {showHsn && <th style={thStyle('left')}>HSN</th>}
            <th style={thStyle('right')}>Qty</th>
            <th style={{ ...thStyle('center'),width:40 }}>Unit</th>
            <th style={thStyle('right')}>Rate (₹)</th>
            {showDiscount && <th style={thStyle('right')}>Disc%</th>}
            {showTax      && <th style={thStyle('right')}>Tax%</th>}
            <th style={{ ...thStyle('right'),paddingRight:12 }}>Amount</th>
          </tr>
        </thead>
        <tbody>
          {(quote.items||[]).map((item: any,i: number) => {
            const lineAmt      = item.qty * item.rate;
            const lineDisc     = lineAmt * (item.discountPercent||0) / 100;
            const lineAfterD   = lineAmt - lineDisc;
            const lineTax      = lineAfterD * (item.taxPercent||0) / 100;
            const lineTotal    = (showDiscount||showTax) ? lineAfterD+lineTax : lineAmt;
            return (
              <tr key={item.id||i} style={{ background:altRows&&i%2===1?`${accent}0a`:'#fff',borderBottom:'1px solid #f8fafc' }}>
                <td style={{ padding:'8px 10px 8px 20px',color:'#cbd5e1',fontSize:10,fontWeight:500,textAlign:'center' }}>{String(i+1).padStart(2,'0')}</td>
                <td style={{ padding:'8px 10px 8px 16px' }}>
                  <div style={{ fontWeight:600,color:'#1e293b',fontSize:11 }}>{item.description}</div>
                  {showHsn && item.hsn && <div style={{ fontSize:8.5,color:'#94a3b8',marginTop:1,fontFamily:'monospace' }}>{item.hsn}</div>}
                </td>
                {showHsn && <td style={{ padding:'8px 10px',color:'#94a3b8',fontSize:9,fontFamily:'monospace' }}>{item.hsn||''}</td>}
                <td style={{ padding:'8px 10px',textAlign:'right',fontSize:10.5,fontWeight:500,color:'#64748b' }}>{item.qty}</td>
                <td style={{ padding:'8px 4px',textAlign:'center',fontSize:9,color:'#94a3b8' }}>{item.unit||'Nos'}</td>
                <td style={{ padding:'8px 10px',textAlign:'right',fontSize:10.5,color:'#64748b' }}>₹{inr(item.rate)}</td>
                {showDiscount && <td style={{ padding:'8px 10px',textAlign:'right',fontSize:10,color:'#f59e0b' }}>{item.discountPercent||0}%</td>}
                {showTax      && <td style={{ padding:'8px 10px',textAlign:'right',fontSize:10,color:'#64748b' }}>{item.taxPercent||0}%</td>}
                <td style={{ padding:'8px 12px 8px 10px',textAlign:'right',fontWeight:700,color:accent,fontSize:11 }}>₹{inr(lineTotal)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SecSummary({ ds, quote, extraCharges }: any) {
  const subtotal   = Number(quote.subtotal);
  const discAmt    = Number(quote.discountAmount);
  const taxAmt     = Number(quote.taxAmount);
  const base       = subtotal - discAmt + taxAmt;
  const extrasTotal = (extraCharges||[]).reduce((s: number,c: any) => s+Number(c.amount), 0);
  const grandTotal = base + extrasTotal;
  const rows = [
    { label:'Subtotal', val:subtotal, red:false },
    ...(quote.discountPercent>0 ? [{label:`Discount (${quote.discountPercent}%)`,val:-discAmt,red:true}] : []),
    ...(quote.taxPercent>0      ? [{label:`GST (${quote.taxPercent}%)`,val:taxAmt,red:false}]             : []),
    ...(extraCharges||[]).map((c: any) => ({label:c.label,val:c.amount,red:false,extra:true})),
  ];
  return (
    <div style={{ display:'grid',gridTemplateColumns:'1fr 240px',borderTop:'1px solid #f1f5f9',fontFamily:ds.font }}>
      <div style={{ padding:'20px 28px',borderRight:'1px solid #f1f5f9' }}>
        <div style={{ fontSize:9,color:'#64748b',fontStyle:'italic',lineHeight:1.8,borderLeft:`3px solid ${ds.accent}`,padding:'8px 12px',borderRadius:'0 6px 6px 0',background:`${ds.accent}08` }}>
          {numberToWords(grandTotal)}
        </div>
      </div>
      <div style={{ padding:'20px 20px' }}>
        {rows.map((r: any,i: number) => (
          <div key={i} style={{ display:'flex',justifyContent:'space-between',padding:'5px 0',borderBottom:'1px solid #f8fafc' }}>
            <span style={{ fontSize:10,color:'#64748b',fontWeight:500 }}>{r.label}</span>
            <span style={{ fontSize:10,fontWeight:600,color:r.red?'#ef4444':r.extra?ds.accent:'#334155' }}>{r.red?'−':''}₹{inr(Math.abs(r.val))}</span>
          </div>
        ))}
        <div style={{ marginTop:14,borderRadius:10,overflow:'hidden' }}>
          <div style={{ background:'#0f172a',padding:'9px 14px',display:'flex',justifyContent:'space-between',alignItems:'center' }}>
            <span style={{ fontSize:8.5,fontWeight:700,color:'rgba(255,255,255,0.45)',textTransform:'uppercase',letterSpacing:'0.14em' }}>Total Due</span>
            <span style={{ fontSize:8,color:'rgba(255,255,255,0.3)',fontWeight:500 }}>INR</span>
          </div>
          <div style={{ background:ds.accent,padding:'12px 14px',display:'flex',justifyContent:'space-between',alignItems:'center' }}>
            <span style={{ fontSize:11,fontWeight:600,color:'rgba(255,255,255,0.7)' }}>₹</span>
            <span style={{ fontSize:20,fontWeight:800,color:'#fff',letterSpacing:'-0.03em' }}>{inr(grandTotal)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SecTerms({ ds, quote }: any) {
  if (!quote.terms) return null;
  return (
    <div style={{ padding:'20px 28px',borderTop:'1px solid #f1f5f9',fontFamily:ds.font }}>
      <div style={{ fontSize:8,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'0.16em',marginBottom:8 }}>Terms &amp; Conditions</div>
      <div style={{ fontSize:9.5,color:'#64748b',lineHeight:1.9 }} dangerouslySetInnerHTML={{ __html: quote.terms }}/>
    </div>
  );
}

function SecNotes({ ds, quote }: any) {
  if (!quote.notes) return null;
  return (
    <div style={{ padding:'16px 28px',borderTop:'1px solid #f1f5f9',fontFamily:ds.font }}>
      <div style={{ fontSize:8,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'0.16em',marginBottom:7 }}>Notes</div>
      <div style={{ fontSize:9.5,color:'#64748b',lineHeight:1.85 }} dangerouslySetInnerHTML={{ __html: quote.notes }}/>
    </div>
  );
}

function SecFooter({ cfg, ds, settings }: any) {
  return (
    <div style={{ borderTop:'1px solid #f1f5f9',padding:'16px 28px',display:'flex',justifyContent:'space-between',alignItems:'flex-end',background:'#f8fafc',fontFamily:ds.font }}>
      <div>
        {settings?.footerNote && <div style={{ fontSize:9.5,color:'#64748b',fontStyle:'italic',marginBottom:5 }}>{settings.footerNote}</div>}
        {cfg.showContact && (
          <div style={{ display:'flex',gap:14,fontSize:9,color:'#94a3b8',flexWrap:'wrap' }}>
            {settings?.email   && <span>{settings.email}</span>}
            {settings?.website && <span>{settings.website}</span>}
            {settings?.phone   && <span>{settings.phone}</span>}
          </div>
        )}
      </div>
      {cfg.showSig && (
        <div style={{ textAlign:'right' }}>
          {settings?.signature
            ? <img src={settings.signature} style={{ height:32,width:'auto',maxWidth:110,display:'block',marginLeft:'auto',marginBottom:5 }} alt="sig"/>
            : <div style={{ width:110,borderBottom:'1.5px solid #cbd5e1',marginBottom:5,marginLeft:'auto',paddingTop:28 }}/>
          }
          <div style={{ fontSize:8.5,color:'#94a3b8',fontWeight:700,textTransform:'uppercase',letterSpacing:'0.12em' }}>Authorised Signatory</div>
        </div>
      )}
    </div>
  );
}

function SecDivider({ cfg, ds }: any) {
  const color = cfg.color==='accent'?ds.accent:cfg.color==='dark'?ds.tableHead:'#e2e8f0';
  return <div style={{ height:cfg.thickness||1,background:color }}/>;
}

function SecBanner({ cfg, ds }: any) {
  const bg = cfg.bg==='accent'?ds.accent:cfg.bg==='dark'?ds.tableHead:(cfg.customBg||ds.accent);
  const light = isLight(bg);
  return (
    <div style={{ background:bg,padding:'14px 28px',fontFamily:ds.font }}>
      <div style={{ fontSize:12,fontWeight:600,color:light?'#0f172a':'#fff' }} dangerouslySetInnerHTML={{ __html: cfg.text||'' }}/>
    </div>
  );
}

function SecHeading({ cfg, ds }: any) {
  const sizes: Record<string,number> = {sm:14,md:18,lg:24,xl:30};
  const ml = cfg.align==='right'||cfg.align==='center'?'auto':0;
  const mr = cfg.align==='center'?'auto':0;
  return (
    <div style={{ padding:'20px 28px',borderTop:'1px solid #f1f5f9',fontFamily:ds.font }}>
      <div style={{ fontSize:sizes[cfg.size]||24,fontWeight:700,color:'#0f172a',textAlign:cfg.align||'left',letterSpacing:'-0.02em',lineHeight:1.2 }} dangerouslySetInnerHTML={{ __html: cfg.text||'' }}/>
      <div style={{ width:40,height:3,background:ds.accent,borderRadius:2,marginTop:8,marginLeft:ml,marginRight:mr }}/>
    </div>
  );
}

function SecTextBlock({ cfg, ds }: any) {
  return (
    <div style={{ padding:'16px 28px',borderTop:'1px solid #f1f5f9',fontFamily:ds.font }}>
      <div style={{ fontSize:10.5,color:'#475569',lineHeight:1.9,textAlign:cfg.align||'left' }} dangerouslySetInnerHTML={{ __html: cfg.text||'' }}/>
    </div>
  );
}

function SecCallout({ cfg, ds }: any) {
  const styles: Record<string,any> = {
    info:    {bg:'#eff6ff',border:'#3b82f6',icon:'ℹ',color:'#1d4ed8'},
    success: {bg:'#f0fdf4',border:'#22c55e',icon:'✓',color:'#15803d'},
    warning: {bg:'#fffbeb',border:'#f59e0b',icon:'⚠',color:'#b45309'},
    accent:  {bg:`${ds.accent}10`,border:ds.accent,icon:'★',color:ds.accent},
  };
  const st = styles[cfg.style]||styles.info;
  return (
    <div style={{ margin:'8px 20px',padding:'10px 14px',background:st.bg,borderLeft:`4px solid ${st.border}`,borderRadius:'0 8px 8px 0',fontFamily:ds.font }}>
      <div style={{ display:'flex',alignItems:'flex-start',gap:8 }}>
        <span style={{ fontSize:13,color:st.color,flexShrink:0,marginTop:1 }}>{st.icon}</span>
        <div style={{ fontSize:10,color:st.color,lineHeight:1.7,flex:1,fontWeight:500 }} dangerouslySetInnerHTML={{ __html: cfg.text||'' }}/>
      </div>
    </div>
  );
}

function SecSpacer({ cfg }: any) {
  return <div style={{ height:cfg.height||24 }}/>;
}

function SecImage({ cfg }: any) {
  if (!cfg.url) return null;
  return (
    <div style={{ padding:'16px 28px',borderTop:'1px solid #f1f5f9',textAlign:cfg.align||'center' }}>
      <img src={cfg.url} style={{ maxWidth:cfg.maxWidth||400,width:'100%',borderRadius:8,display:'inline-block' }} alt=""/>
      {cfg.caption && <div style={{ fontSize:9,color:'#94a3b8',marginTop:5,fontStyle:'italic' }}>{cfg.caption}</div>}
    </div>
  );
}

function SecKVTable({ cfg, ds }: any) {
  const rows: {k:string;v:string}[] = cfg.rows||[];
  return (
    <div style={{ padding:'16px 28px',borderTop:'1px solid #f1f5f9',fontFamily:ds.font }}>
      {cfg.title && <div style={{ fontSize:8,fontWeight:700,color:ds.accent,textTransform:'uppercase',letterSpacing:'0.16em',marginBottom:8 }}>{cfg.title}</div>}
      <table style={{ width:'100%',borderCollapse:'collapse',tableLayout:'fixed' as any }}>
        <tbody>
          {rows.map((r,i) => (
            <tr key={i} style={{ borderBottom:'1px solid #f1f5f9' }}>
              <td style={{ padding:'6px 10px 6px 0',width:'40%',fontSize:9.5,fontWeight:600,color:'#475569',verticalAlign:'middle' }}>{r.k}</td>
              <td style={{ padding:'6px 0',fontSize:9.5,color:'#0f172a',verticalAlign:'middle' }}>{r.v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SecSignature({ cfg, ds }: any) {
  const labels: string[] = cfg.labels||['Authorised Signatory'];
  const count = Math.min(labels.length, 3);
  return (
    <div style={{ borderTop:'1px solid #f1f5f9',padding:'24px 28px',fontFamily:ds.font }}>
      <div style={{ display:'grid',gridTemplateColumns:`repeat(${count},1fr)`,gap:24 }}>
        {labels.map((label: string,i: number) => (
          <div key={i} style={{ textAlign:'center' }}>
            <div style={{ height:56,borderBottom:'1.5px solid #cbd5e1',marginBottom:8 }}/>
            <div style={{ fontSize:8.5,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'0.12em',marginBottom:3 }}>{label}</div>
            <div style={{ fontSize:8,color:'#cbd5e1' }}>Date: _______________</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Section dispatcher ─────────────────────────────────────── */
function renderSection(section: any, ds: any, quote: any, settings: any, extraCharges: any[]) {
  if (!section.visible) return null;
  const cfg = section.config || {};
  const wrapStyle: React.CSSProperties = cfg.customBgOn ? { background: cfg.customBgColor } : {};
  let content: React.ReactNode = null;
  switch (section.type) {
    case 'header':    content = <SecHeader    cfg={cfg} ds={ds} quote={quote} settings={settings}/>; break;
    case 'billing':   content = <SecBilling   cfg={cfg} ds={ds} quote={quote} settings={settings}/>; break;
    case 'items':     content = <SecItems     cfg={cfg} ds={ds} quote={quote}/>; break;
    case 'summary':   content = <SecSummary   ds={ds} quote={quote} extraCharges={extraCharges}/>; break;
    case 'terms':     content = <SecTerms     ds={ds} quote={quote}/>; break;
    case 'notes':     content = <SecNotes     ds={ds} quote={quote}/>; break;
    case 'footer':    content = <SecFooter    cfg={cfg} ds={ds} settings={settings}/>; break;
    case 'divider':   content = <SecDivider   cfg={cfg} ds={ds}/>; break;
    case 'banner':    content = <SecBanner    cfg={cfg} ds={ds}/>; break;
    case 'heading':   content = <SecHeading   cfg={cfg} ds={ds}/>; break;
    case 'textblock': content = <SecTextBlock cfg={cfg} ds={ds}/>; break;
    case 'callout':   content = <SecCallout   cfg={cfg} ds={ds}/>; break;
    case 'spacer':    content = <SecSpacer    cfg={cfg}/>; break;
    case 'image':     content = <SecImage     cfg={cfg}/>; break;
    case 'kvtable':   content = <SecKVTable   cfg={cfg} ds={ds}/>; break;
    case 'signature': content = <SecSignature cfg={cfg} ds={ds}/>; break;
    default: return null;
  }
  return (
    <div key={section.id} style={wrapStyle}>
      {content}
    </div>
  );
}

/* ─── QuoteDocument ──────────────────────────────────────────── */
function QuoteDocument({ quote, settings }: { quote: any; settings: any }) {
  const bs = quote.builderState || {};

  // Version 2: Canva-style free-form canvas elements
  if (bs.version === 2 && Array.isArray(bs.elements) && bs.elements.length > 0) {
    const data = {
      title: quote.title || '',
      companyId: quote.companyId || '',
      dealId: quote.dealId || '',
      validUntil: quote.validUntil?.slice(0, 10) || '',
      dueDate: quote.dueDate?.slice(0, 10) || '',
      notes: quote.notes || '',
      terms: quote.terms || '',
      docNumber: quote.quoteNumber,
      discountPercent: quote.discountPercent || 0,
      taxPercent: quote.taxPercent || 18,
      items: (quote.items || []).map((it: any) => ({
        id: it.id, description: it.description, hsn: it.hsn || '',
        qty: it.qty, unit: it.unit || 'Nos', rate: it.rate,
        taxPercent: it.taxPercent || 0, discountPercent: it.discountPercent || 0,
      })),
      ...(bs.data || {}),
    };
    return (
      <div style={{ maxWidth: 794, margin: '0 auto', boxShadow: '0 0 0 1px rgba(0,0,0,0.06),0 8px 24px -4px rgba(0,0,0,0.1)', borderRadius: 12, overflow: 'hidden' }}>
        <DocumentPreview elements={bs.elements} data={data} settings={settings} selectedCompany={quote.company} docType="quote" canvasBg={bs.canvasBg || DEFAULT_CANVAS_BG} />
      </div>
    );
  }

  // Legacy version: section-based renderer
  const sections: any[] = bs.sections || DEFAULT_SECTIONS;
  const ds: any          = { ...DEFAULT_DS, ...(bs.docStyle || {}) };
  const extraCharges: any[] = bs.extraCharges || [];

  return (
    <div style={{ background:'#fff', borderRadius:16, overflow:'hidden', boxShadow:'0 0 0 1px rgba(0,0,0,0.06),0 8px 24px -4px rgba(0,0,0,0.1)', fontFamily:ds.font }}>
      {sections.map((sec: any) => (
        <React.Fragment key={sec.id}>
          {renderSection(sec, ds, quote, settings, extraCharges)}
        </React.Fragment>
      ))}
    </div>
  );
}

/* ─── Page ───────────────────────────────────────────────────── */
export default function QuoteDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const invalidId = !id || id === 'undefined';
  useEffect(() => { if (invalidId) router.replace('/quotes'); }, [invalidId, router]);

  const { data: quote, isLoading } = useQuery({
    queryKey: ['quote', id],
    queryFn: async () => { const { data } = await api.get(`/quotes/${id}`); return data.data; },
    enabled: !invalidId,
  });
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => { const { data } = await api.get('/settings'); return data.data; },
  });

  const sendMutation = useMutation({
    mutationFn: () => api.post(`/quotes/${id}/send`, {}),
    onSuccess: () => { toast.success('Quote sent to client'); queryClient.invalidateQueries({ queryKey: ['quote', id] }); queryClient.invalidateQueries({ queryKey: ['quotes'] }); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to send quote'),
  });

  const convertMutation = useMutation({
    mutationFn: () => api.post(`/quotes/${id}/convert-to-invoice`, {}),
    onSuccess: (res) => { toast.success('Converted to invoice!'); queryClient.invalidateQueries({ queryKey: ['quotes'] }); router.push(`/invoices/${res.data.data.invoiceNumber}`); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to convert'),
  });

  const handleDownload = async () => {
    try { await downloadPdf(`/quotes/${id}/pdf`, `${quote?.quoteNumber || 'quote'}.pdf`); }
    catch { toast.error('Failed to download PDF'); }
  };

  if (isLoading) return <div style={{ display:'flex',justifyContent:'center',padding:80 }}><div className="spinner"/></div>;
  if (!quote) return <div className="empty-state"><p>Quote not found.</p></div>;

  const statusStyle = STATUS_STYLES[quote.status] || { bg:'#f3f4f6', color:'#374151' };

  return (
    <div>
      {/* Page header */}
      <div className="page-header">
        <div style={{ display:'flex',alignItems:'center',gap:12 }}>
          <Link href="/quotes"><button className="btn btn-icon btn-secondary"><ArrowLeft size={16}/></button></Link>
          <div>
            <div style={{ display:'flex',alignItems:'center',gap:10,marginBottom:2 }}>
              <h1 className="page-title">{quote.quoteNumber}</h1>
              <span style={{ padding:'3px 12px',borderRadius:20,fontSize:11,fontWeight:800,background:statusStyle.bg,color:statusStyle.color,textTransform:'uppercase' as const }}>
                {quote.status}
              </span>
            </div>
            <p className="page-subtitle">{quote.title} · {quote.company?.name || 'No company'}</p>
          </div>
        </div>
        <div style={{ display:'flex',gap:8,alignItems:'center' }}>
          <button className="btn btn-secondary" onClick={handleDownload}><Download size={15}/> Download PDF</button>
          {quote.status === 'DRAFT' && (
            <button className="btn btn-secondary" onClick={() => sendMutation.mutate()} disabled={sendMutation.isPending}>
              <Send size={15}/> {sendMutation.isPending ? 'Sending…' : 'Send to Client'}
            </button>
          )}
          {!quote.invoice && (
            <button className="btn btn-primary" onClick={() => convertMutation.mutate()} disabled={convertMutation.isPending}>
              <RotateCcw size={15}/> {convertMutation.isPending ? 'Converting…' : 'Convert to Invoice'}
            </button>
          )}
          {quote.invoice && (
            <Link href={`/invoices/${quote.invoice.invoiceNumber}`}>
              <button className="btn btn-primary"><CheckCircle size={15}/> View Invoice</button>
            </Link>
          )}
        </div>
      </div>

      {/* Fonts */}
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Poppins:wght@400;500;600;700;800&family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@400;600;700&display=swap');`}</style>

      {/* Quote document */}
      <QuoteDocument quote={quote} settings={settings}/>
    </div>
  );
}
