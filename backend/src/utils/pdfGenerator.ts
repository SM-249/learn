import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { logger } from './logger';

/* ─── Brand assets ─────────────────────────────────────────────── */
const LOGO_DARK_PATH  = path.join(__dirname, '../../../frontend/public/logo-dark.svg');
const LOGO_LIGHT_PATH = path.join(__dirname, '../../../frontend/public/logo-light.svg');
const LOGO_DARK_B64  = (() => { try { return `data:image/svg+xml;base64,${fs.readFileSync(LOGO_DARK_PATH).toString('base64')}`; } catch { return ''; } })();
const LOGO_LIGHT_B64 = (() => { try { return `data:image/svg+xml;base64,${fs.readFileSync(LOGO_LIGHT_PATH).toString('base64')}`; } catch { return ''; } })();

/* ─── Puppeteer PDF ─────────────────────────────────────────────── */
export async function generatePDF(html: string): Promise<Buffer> {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-setuid-sandbox','--disable-gpu'] });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    await page.emulateMediaType('screen');
    const pdf = await page.pdf({ format: 'A4', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

/* ─── Helpers ───────────────────────────────────────────────────── */
function isLight(hex: string): boolean {
  if (!hex || !hex.startsWith('#') || hex.length < 7) return false;
  const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
  return (r*299 + g*587 + b*114) / 1000 > 145;
}
const inr  = (n: number) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2 });
const esc  = (s: string) => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const fmtDate = (d: any) => d ? new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '';

function numberToWords(n: number): string {
  const ones = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  function conv(x: number): string {
    if (!x) return '';
    if (x < 20) return ones[x];
    if (x < 100) return tens[~~(x/10)] + (x%10 ? ' '+ones[x%10] : '');
    if (x < 1e3) return ones[~~(x/100)]+' Hundred'+(x%100 ? ' '+conv(x%100) : '');
    if (x < 1e5) return conv(~~(x/1e3))+' Thousand'+(x%1e3 ? ' '+conv(x%1e3) : '');
    if (x < 1e7) return conv(~~(x/1e5))+' Lakh'+(x%1e5 ? ' '+conv(x%1e5) : '');
    return conv(~~(x/1e7))+' Crore'+(x%1e7 ? ' '+conv(x%1e7) : '');
  }
  if (!n) return 'Zero Rupees Only';
  const i = Math.floor(n), d = Math.round((n-i)*100);
  return 'Rupees '+conv(i)+(d ? ' and '+conv(d)+' Paise' : '')+' Only';
}

/* ═══════════════════════════════════════════════════════════════
   SECTION HTML GENERATORS — mirrors the React canvas exactly
═══════════════════════════════════════════════════════════════ */

function htmlHeader(cfg: any, ds: any, quote: any, settings: any): string {
  const bg = ds.headerBg;
  const light = isLight(bg);
  const tc = light ? '#0f172a' : '#fff';
  const sc = light ? '#475569' : 'rgba(255,255,255,0.65)';
  const logoSrc = settings?.logo || (light ? LOGO_LIGHT_B64 : LOGO_DARK_B64);
  const gradBg = cfg.gradient
    ? `background:linear-gradient(135deg,${bg} 0%,${bg}cc 60%,${bg}88 100%);`
    : `background:${bg};`;
  const addr = [settings?.address, settings?.city, settings?.state, settings?.pincode].filter(Boolean).join(' · ');
  const today = fmtDate(quote.createdAt);
  const badgeText = esc(cfg.badgeText || 'Quotation');
  const logoDir = cfg.logoAlign === 'right' ? 'row-reverse' : 'row';

  return `
<div style="${gradBg}padding:26px 32px;position:relative;overflow:hidden;font-family:${ds.font};">
  <div style="position:absolute;top:-50px;right:-50px;width:200px;height:200px;border-radius:50%;background:rgba(255,255,255,0.06);pointer-events:none;"></div>
  <div style="position:absolute;bottom:-40px;right:80px;width:100px;height:100px;border-radius:50%;background:rgba(255,255,255,0.04);pointer-events:none;"></div>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;position:relative;flex-direction:${logoDir};">
    <div style="flex:1;">
      ${logoSrc ? `<img src="${logoSrc}" style="height:32px;width:auto;max-width:220px;display:block;margin-bottom:10px;" alt="logo"/>` : ''}
      ${cfg.showAddress ? `<div style="font-size:9.5px;color:${sc};line-height:1.9;letter-spacing:0.01em;">
        ${addr}
        ${cfg.showGstin && settings?.gstin ? `<br/>GSTIN: ${esc(settings.gstin)}` : ''}
        ${settings?.phone ? `<br/>${esc(settings.phone)}` : ''}
      </div>` : ''}
    </div>
    <div style="text-align:right;flex-shrink:0;">
      <div style="display:inline-block;border:1.5px solid rgba(${light?'0,0,0':'255,255,255'},0.2);border-radius:6px;padding:3px 12px;margin-bottom:10px;">
        <span style="font-size:8.5px;font-weight:700;color:${tc};letter-spacing:0.2em;text-transform:uppercase;">${badgeText}</span>
      </div>
      <div style="font-size:20px;font-weight:800;color:${tc};letter-spacing:-0.03em;line-height:1.1;">${esc(quote.quoteNumber)}</div>
      <div style="margin-top:10px;">
        <div style="font-size:9px;color:${sc};display:flex;gap:8px;justify-content:flex-end;">
          <span style="opacity:0.6;">Date</span><span style="font-weight:600;">${today}</span>
        </div>
        ${quote.validUntil ? `<div style="font-size:9px;color:${sc};display:flex;gap:8px;justify-content:flex-end;margin-top:3px;">
          <span style="opacity:0.6;">Valid until</span><span style="font-weight:600;">${fmtDate(quote.validUntil)}</span>
        </div>` : ''}
      </div>
    </div>
  </div>
</div>`;
}

function htmlBilling(cfg: any, ds: any, quote: any, settings: any): string {
  const accent = ds.accent;
  const company = quote.company;
  const addr = (o: any) => [o?.address, o?.city, o?.state].filter(Boolean).join(', ');
  return `
<div style="display:grid;grid-template-columns:1fr 1fr;font-family:${ds.font};">
  <div style="padding:16px 28px;background:${accent}1a;border-top:3px solid ${accent};border-right:1px solid #f1f5f9;">
    <div style="font-size:8px;font-weight:700;color:${accent};text-transform:uppercase;letter-spacing:0.16em;margin-bottom:7px;">From</div>
    <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:3px;">${esc(settings?.name||'Your Company')}</div>
    <div style="color:#64748b;font-size:9.5px;line-height:1.75;">${esc(addr(settings))}</div>
    ${cfg.showGstin && settings?.gstin ? `<div style="color:#94a3b8;font-size:9px;margin-top:2px;font-family:monospace;">GSTIN: ${esc(settings.gstin)}</div>` : ''}
  </div>
  <div style="padding:16px 28px;border-top:3px solid #f1f5f9;">
    <div style="font-size:8px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.16em;margin-bottom:7px;">Bill To</div>
    ${company ? `
    <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:3px;">${esc(company.name||'')}</div>
    <div style="color:#64748b;font-size:9.5px;line-height:1.75;">${esc(addr(company))}</div>
    ${cfg.showGstin && company.gstin ? `<div style="color:#94a3b8;font-size:9px;margin-top:2px;font-family:monospace;">GSTIN: ${esc(company.gstin)}</div>` : ''}
    ` : `<div style="color:#cbd5e1;font-style:italic;font-size:10px;">No client on file</div>`}
  </div>
</div>`;
}

function htmlItems(cfg: any, ds: any, quote: any): string {
  const th = ds.tableHead;
  const thLight = isLight(th);
  const accent = ds.accent;
  const thC = thLight ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.65)';
  const thStyle = (align='left') => `padding:10px 10px;text-align:${align};background:${th};color:${thC};font-size:8px;font-weight:700;letter-spacing:0.13em;text-transform:uppercase;`;

  const showHsn  = cfg.showHsn;
  const showDisc = cfg.showDiscount;
  const showTax  = cfg.showTax;

  const rows = (quote.items||[]).map((item: any, i: number) => {
    const lineAmt = item.qty * item.rate;
    const lineDisc = lineAmt * (item.discountPercent||0) / 100;
    const lineAfterDisc = lineAmt - lineDisc;
    const lineTax = lineAfterDisc * (item.taxPercent||0) / 100;
    const lineTotal = (showDisc || showTax) ? lineAfterDisc + lineTax : lineAmt;
    const rowBg = cfg.altRows && i%2===1 ? `${accent}0a` : '#fff';
    return `<tr style="background:${rowBg};border-bottom:1px solid #f8fafc;">
      <td style="padding:8px 10px 8px 20px;color:#cbd5e1;font-size:10px;font-weight:500;text-align:center;">${String(i+1).padStart(2,'0')}</td>
      <td style="padding:8px 10px 8px 16px;">
        <div style="font-weight:600;color:#1e293b;font-size:11px;">${esc(item.description)}</div>
        ${showHsn && item.hsn ? `<div style="font-size:8.5px;color:#94a3b8;margin-top:1px;font-family:monospace;">${esc(item.hsn)}</div>` : ''}
      </td>
      ${showHsn ? `<td style="padding:8px 10px;color:#94a3b8;font-size:9px;font-family:monospace;">${esc(item.hsn||'')}</td>` : ''}
      <td style="padding:8px 10px;text-align:right;font-size:10.5px;font-weight:500;color:#64748b;">${item.qty}</td>
      <td style="padding:8px 4px;text-align:center;font-size:9px;color:#94a3b8;">${esc(item.unit||'Nos')}</td>
      <td style="padding:8px 10px;text-align:right;font-size:10.5px;color:#64748b;">&#8377;${inr(item.rate)}</td>
      ${showDisc ? `<td style="padding:8px 10px;text-align:right;font-size:10px;color:#f59e0b;">${item.discountPercent||0}%</td>` : ''}
      ${showTax  ? `<td style="padding:8px 10px;text-align:right;font-size:10px;color:#64748b;">${item.taxPercent||0}%</td>` : ''}
      <td style="padding:8px 12px 8px 10px;text-align:right;font-weight:700;color:${accent};font-size:11px;">&#8377;${inr(lineTotal)}</td>
    </tr>`;
  }).join('');

  return `
<div style="border-top:1px solid #f1f5f9;font-family:${ds.font};">
  <table style="width:100%;border-collapse:collapse;">
    <thead><tr>
      <th style="${thStyle('center')}padding-left:20px;width:28px;">#</th>
      <th style="${thStyle('left')}padding-left:16px;">Item &amp; Description</th>
      ${showHsn ? `<th style="${thStyle('left')}">HSN</th>` : ''}
      <th style="${thStyle('right')}">Qty</th>
      <th style="${thStyle('center')}width:40px;">Unit</th>
      <th style="${thStyle('right')}">Rate (&#8377;)</th>
      ${showDisc ? `<th style="${thStyle('right')}">Disc%</th>` : ''}
      ${showTax  ? `<th style="${thStyle('right')}">Tax%</th>`  : ''}
      <th style="${thStyle('right')}padding-right:12px;">Amount</th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>
</div>`;
}

function htmlSummary(cfg: any, ds: any, quote: any, extraCharges: any[]): string {
  const subtotal    = Number(quote.subtotal);
  const discAmt     = Number(quote.discountAmount);
  const taxAmt      = Number(quote.taxAmount);
  const base        = subtotal - discAmt + taxAmt;
  const extrasTotal = (extraCharges||[]).reduce((s: number, c: any) => s + Number(c.amount), 0);
  const grandTotal  = base + extrasTotal;

  const rows = [
    { label:`Subtotal`, val:subtotal, red:false },
    ...(quote.discountPercent>0 ? [{label:`Discount (${quote.discountPercent}%)`,val:-discAmt,red:true}] : []),
    ...(quote.taxPercent>0      ? [{label:`GST (${quote.taxPercent}%)`,val:taxAmt,red:false}]             : []),
    ...(extraCharges||[]).map((c: any)=>({label:c.label,val:c.amount,red:false,extra:true})),
  ];

  const rowsHtml = rows.map((r: any) => `
    <div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid #f8fafc;">
      <span style="font-size:10px;color:#64748b;font-weight:500;">${esc(r.label)}</span>
      <span style="font-size:10px;font-weight:600;color:${r.red?'#ef4444':r.extra?ds.accent:'#334155'};">${r.red?'−':''}&#8377;${inr(Math.abs(r.val))}</span>
    </div>`).join('');

  return `
<div style="display:grid;grid-template-columns:1fr 240px;border-top:1px solid #f1f5f9;font-family:${ds.font};">
  <div style="padding:20px 28px;border-right:1px solid #f1f5f9;">
    <div style="font-size:9px;color:#64748b;font-style:italic;line-height:1.8;border-left:3px solid ${ds.accent};padding:8px 12px;border-radius:0 6px 6px 0;background:${ds.accent}08;">
      ${esc(numberToWords(grandTotal))}
    </div>
  </div>
  <div style="padding:20px 20px;">
    ${rowsHtml}
    <div style="margin-top:14px;border-radius:10px;overflow:hidden;">
      <div style="background:#0f172a;padding:9px 14px;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:8.5px;font-weight:700;color:rgba(255,255,255,0.45);text-transform:uppercase;letter-spacing:0.14em;">Total Due</span>
        <span style="font-size:8px;color:rgba(255,255,255,0.3);font-weight:500;">INR</span>
      </div>
      <div style="background:${ds.accent};padding:12px 14px;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:11px;font-weight:600;color:rgba(255,255,255,0.7);">&#8377;</span>
        <span style="font-size:20px;font-weight:800;color:#fff;letter-spacing:-0.03em;">${inr(grandTotal)}</span>
      </div>
    </div>
  </div>
</div>`;
}

function htmlTerms(quote: any, ds: any): string {
  if (!quote.terms) return '';
  return `
<div style="padding:20px 28px;border-top:1px solid #f1f5f9;font-family:${ds.font};">
  <div style="font-size:8px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.16em;margin-bottom:8px;">Terms &amp; Conditions</div>
  <div style="font-size:9.5px;color:#64748b;line-height:1.9;">${esc(quote.terms)}</div>
</div>`;
}

function htmlNotes(quote: any, ds: any): string {
  if (!quote.notes) return '';
  return `
<div style="padding:16px 28px;border-top:1px solid #f1f5f9;font-family:${ds.font};">
  <div style="font-size:8px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.16em;margin-bottom:7px;">Notes</div>
  <div style="font-size:9.5px;color:#64748b;line-height:1.85;">${esc(quote.notes)}</div>
</div>`;
}

function htmlFooter(cfg: any, ds: any, settings: any): string {
  const sigHtml = settings?.signature
    ? `<img src="${settings.signature}" style="height:32px;width:auto;max-width:110px;display:block;margin-left:auto;margin-bottom:5px;" alt="sig"/>`
    : `<div style="width:110px;border-bottom:1.5px solid #cbd5e1;margin-bottom:5px;margin-left:auto;padding-top:28px;"></div>`;
  return `
<div style="border-top:1px solid #f1f5f9;padding:16px 28px;display:flex;justify-content:space-between;align-items:flex-end;background:#f8fafc;font-family:${ds.font};">
  <div>
    ${settings?.footerNote ? `<div style="font-size:9.5px;color:#64748b;font-style:italic;margin-bottom:5px;">${esc(settings.footerNote)}</div>` : ''}
    ${cfg.showContact ? `<div style="display:flex;gap:14px;font-size:9px;color:#94a3b8;flex-wrap:wrap;">
      ${settings?.email   ? `<span>${esc(settings.email)}</span>`   : ''}
      ${settings?.website ? `<span>${esc(settings.website)}</span>` : ''}
      ${settings?.phone   ? `<span>${esc(settings.phone)}</span>`   : ''}
    </div>` : ''}
  </div>
  ${cfg.showSig ? `<div style="text-align:right;">
    ${sigHtml}
    <div style="font-size:8.5px;color:#94a3b8;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;">Authorised Signatory</div>
  </div>` : ''}
</div>`;
}

function htmlDivider(cfg: any, ds: any): string {
  const color = cfg.color==='accent' ? ds.accent : cfg.color==='dark' ? ds.tableHead : '#e2e8f0';
  return `<div style="height:${cfg.thickness||1}px;background:${color};border-style:${cfg.style||'solid'};border-color:${color};"></div>`;
}

function htmlBanner(cfg: any, ds: any): string {
  const bg = cfg.bg==='accent' ? ds.accent : cfg.bg==='dark' ? ds.tableHead : (cfg.customBg||ds.accent);
  const light = isLight(bg);
  return `<div style="background:${bg};padding:14px 28px;font-family:${ds.font};">
    <div style="font-size:12px;font-weight:600;color:${light?'#0f172a':'#fff'};">${esc(cfg.text||'')}</div>
  </div>`;
}

function htmlHeading(cfg: any, ds: any): string {
  const sizes: Record<string,string> = { sm:'14px', md:'18px', lg:'24px', xl:'30px' };
  const sz = sizes[cfg.size]||'24px';
  const ml = cfg.align==='center'||cfg.align==='right' ? 'auto' : '0';
  const mr = cfg.align==='center' ? 'auto' : '0';
  return `<div style="padding:20px 28px;border-top:1px solid #f1f5f9;font-family:${ds.font};">
    <div style="font-size:${sz};font-weight:700;color:#0f172a;text-align:${cfg.align||'left'};letter-spacing:-0.02em;line-height:1.2;">${esc(cfg.text||'')}</div>
    <div style="width:40px;height:3px;background:${ds.accent};border-radius:2px;margin-top:8px;margin-left:${ml};margin-right:${mr};"></div>
  </div>`;
}

function htmlTextBlock(cfg: any, ds: any): string {
  return `<div style="padding:16px 28px;border-top:1px solid #f1f5f9;font-family:${ds.font};">
    <div style="font-size:10.5px;color:#475569;line-height:1.9;text-align:${cfg.align||'left'};">${esc(cfg.text||'')}</div>
  </div>`;
}

function htmlCallout(cfg: any, ds: any): string {
  const styles: Record<string,any> = {
    info:    { bg:'#eff6ff', border:'#3b82f6', icon:'ℹ', color:'#1d4ed8' },
    success: { bg:'#f0fdf4', border:'#22c55e', icon:'✓', color:'#15803d' },
    warning: { bg:'#fffbeb', border:'#f59e0b', icon:'⚠', color:'#b45309' },
    accent:  { bg:`${ds.accent}10`, border:ds.accent, icon:'★', color:ds.accent },
  };
  const st = styles[cfg.style]||styles.info;
  return `<div style="margin:8px 20px;padding:10px 14px;background:${st.bg};border-left:4px solid ${st.border};border-radius:0 8px 8px 0;font-family:${ds.font};">
    <div style="display:flex;align-items:flex-start;gap:8px;">
      <span style="font-size:13px;color:${st.color};flex-shrink:0;margin-top:1px;">${st.icon}</span>
      <div style="font-size:10px;color:${st.color};line-height:1.7;font-weight:500;">${esc(cfg.text||'')}</div>
    </div>
  </div>`;
}

function htmlSpacer(cfg: any): string {
  return `<div style="height:${cfg.height||24}px;"></div>`;
}

function htmlImage(cfg: any, ds: any): string {
  if (!cfg.url) return '';
  return `<div style="padding:16px 28px;border-top:1px solid #f1f5f9;text-align:${cfg.align||'center'};font-family:${ds.font};">
    <img src="${esc(cfg.url)}" style="max-width:${cfg.maxWidth||400}px;width:100%;border-radius:8px;display:inline-block;" alt=""/>
    ${cfg.caption ? `<div style="font-size:9px;color:#94a3b8;margin-top:5px;font-style:italic;">${esc(cfg.caption)}</div>` : ''}
  </div>`;
}

function htmlKVTable(cfg: any, ds: any): string {
  const rows = (cfg.rows||[]).map((r: any) => `
    <tr style="border-bottom:1px solid #f1f5f9;">
      <td style="padding:6px 10px 6px 0;width:40%;font-size:9.5px;font-weight:600;color:#475569;vertical-align:middle;">${esc(r.k)}</td>
      <td style="padding:6px 0;font-size:9.5px;color:#0f172a;vertical-align:middle;">${esc(r.v)}</td>
    </tr>`).join('');
  return `<div style="padding:16px 28px;border-top:1px solid #f1f5f9;font-family:${ds.font};">
    ${cfg.title ? `<div style="font-size:8px;font-weight:700;color:${ds.accent};text-transform:uppercase;letter-spacing:0.16em;margin-bottom:8px;">${esc(cfg.title)}</div>` : ''}
    <table style="width:100%;border-collapse:collapse;table-layout:fixed;"><tbody>${rows}</tbody></table>
  </div>`;
}

function htmlSignature(cfg: any, ds: any): string {
  const labels: string[] = cfg.labels || ['Authorised Signatory'];
  const pct = Math.round(100 / Math.min(labels.length, 3));
  const cols = labels.map((label: string) => `
    <td style="text-align:center;padding:0 12px;width:${pct}%;vertical-align:top;">
      <div style="height:56px;border-bottom:1.5px solid #cbd5e1;margin-bottom:8px;"></div>
      <div style="font-size:8.5px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.12em;margin-bottom:3px;">${esc(label)}</div>
      <div style="font-size:8px;color:#cbd5e1;">Date: _______________</div>
    </td>`).join('');
  return `<div style="border-top:1px solid #f1f5f9;padding:24px 28px;font-family:${ds.font};">
    <table style="width:100%;border-collapse:collapse;"><tbody><tr>${cols}</tr></tbody></table>
  </div>`;
}

/* ─── Section dispatcher ──────────────────────────────────────── */
function renderSectionHTML(section: any, ds: any, quote: any, settings: any, extraCharges: any[]): string {
  if (!section.visible) return '';
  const cfg = section.config || {};
  const wrapBg = cfg.customBgOn && cfg.customBgColor ? `background:${cfg.customBgColor};` : '';
  let inner = '';
  switch (section.type) {
    case 'header':    inner = htmlHeader(cfg, ds, quote, settings); break;
    case 'billing':   inner = htmlBilling(cfg, ds, quote, settings); break;
    case 'items':     inner = htmlItems(cfg, ds, quote); break;
    case 'summary':   inner = htmlSummary(cfg, ds, quote, extraCharges); break;
    case 'terms':     inner = htmlTerms(quote, ds); break;
    case 'notes':     inner = htmlNotes(quote, ds); break;
    case 'footer':    inner = htmlFooter(cfg, ds, settings); break;
    case 'divider':   inner = htmlDivider(cfg, ds); break;
    case 'banner':    inner = htmlBanner(cfg, ds); break;
    case 'heading':   inner = htmlHeading(cfg, ds); break;
    case 'textblock': inner = htmlTextBlock(cfg, ds); break;
    case 'callout':   inner = htmlCallout(cfg, ds); break;
    case 'spacer':    inner = htmlSpacer(cfg); break;
    case 'image':     inner = htmlImage(cfg, ds); break;
    case 'kvtable':   inner = htmlKVTable(cfg, ds); break;
    case 'signature': inner = htmlSignature(cfg, ds); break;
    default: return '';
  }
  return wrapBg ? `<div style="${wrapBg}">${inner}</div>` : inner;
}

/* ─── DEFAULT sections / style (fallback when no builderState) ── */
const DEFAULT_DS = { accent:'#2E7D6A', headerBg:'#2E7D6A', tableHead:'#0f172a', font:'Inter,sans-serif' };
const DEFAULT_SECTIONS = [
  { id:'hdr', type:'header',  visible:true, config:{ showAddress:true, showGstin:true, logoAlign:'left', gradient:false } },
  { id:'bil', type:'billing', visible:true, config:{ showGstin:true } },
  { id:'itm', type:'items',   visible:true, config:{ altRows:true, showHsn:false, showDiscount:false, showTax:true } },
  { id:'sum', type:'summary', visible:true, config:{ showWords:true } },
  { id:'ftr', type:'footer',  visible:true, config:{ showSig:true, showContact:true } },
];

/* ─── Invoice HTML builder ───────────────────────────────────── */
export function buildInvoiceHTML(invoice: any, company: any, settings: any): string {
  const accentColor = '#6366f1';
  const logoSrc = settings?.logo || LOGO_DARK_B64;
  const addr = [settings?.address, settings?.city, settings?.state, settings?.pincode].filter(Boolean).join(', ');
  const compAddr = [company?.address, company?.city, company?.state, company?.pincode].filter(Boolean).join(', ');
  const statusColor: Record<string, string> = {
    UNPAID: '#ef4444', PARTIALLY_PAID: '#f59e0b', PAID: '#22c55e', OVERDUE: '#ef4444',
  };
  const sc = statusColor[invoice.status] || '#94a3b8';

  const itemRows = (invoice.items || []).map((item: any) => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;font-size:11px;">${esc(item.description)}${item.hsn ? `<br/><span style="color:#94a3b8;font-size:9px;">HSN: ${esc(item.hsn)}</span>` : ''}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:center;font-size:11px;">${item.qty} ${esc(item.unit || '')}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:right;font-size:11px;">₹${inr(item.rate)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:center;font-size:11px;">${item.taxPercent}%</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:right;font-size:11px;">₹${inr(item.total)}</td>
    </tr>`).join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet"/>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    body { font-family:'Inter',sans-serif; background:#fff; color:#1e293b; font-size:12px; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    table { border-collapse:collapse; width:100%; }
    @page { size:A4; margin:0; }
  </style>
</head>
<body>
<div style="max-width:794px;margin:0 auto;background:#fff;min-height:1123px;padding:0 0 32px;">
  <!-- Header -->
  <div style="background:${accentColor};padding:28px 36px;display:flex;justify-content:space-between;align-items:flex-start;">
    <div>
      ${logoSrc ? `<img src="${logoSrc}" style="height:32px;width:auto;max-width:200px;margin-bottom:10px;" alt="logo"/>` : ''}
      <div style="color:rgba(255,255,255,0.75);font-size:9.5px;line-height:1.8;">${esc(settings?.name || '')}</div>
      ${addr ? `<div style="color:rgba(255,255,255,0.65);font-size:9px;line-height:1.8;">${esc(addr)}</div>` : ''}
      ${settings?.gstin ? `<div style="color:rgba(255,255,255,0.65);font-size:9px;">GSTIN: ${esc(settings.gstin)}</div>` : ''}
    </div>
    <div style="text-align:right;">
      <div style="color:#fff;font-size:22px;font-weight:700;letter-spacing:-0.5px;">INVOICE</div>
      <div style="color:rgba(255,255,255,0.9);font-size:13px;font-weight:600;margin-top:4px;">${esc(invoice.invoiceNumber)}</div>
      <div style="margin-top:8px;display:inline-block;background:${sc};color:#fff;font-size:9px;font-weight:600;padding:3px 10px;border-radius:20px;letter-spacing:0.5px;">${invoice.status.replace('_',' ')}</div>
    </div>
  </div>
  <!-- Bill To & Info -->
  <div style="display:flex;justify-content:space-between;padding:24px 36px 16px;gap:32px;">
    <div style="flex:1;">
      <div style="font-size:9px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:6px;">Bill To</div>
      <div style="font-size:13px;font-weight:600;color:#0f172a;">${esc(company?.name || '')}</div>
      ${company?.gstin ? `<div style="font-size:10px;color:#64748b;margin-top:2px;">GSTIN: ${esc(company.gstin)}</div>` : ''}
      ${compAddr ? `<div style="font-size:10px;color:#64748b;margin-top:2px;">${esc(compAddr)}</div>` : ''}
      ${company?.email ? `<div style="font-size:10px;color:#64748b;margin-top:2px;">${esc(company.email)}</div>` : ''}
    </div>
    <div style="min-width:190px;">
      <table style="width:100%;">
        <tr><td style="font-size:10px;color:#94a3b8;padding:3px 0;">Invoice Date</td><td style="font-size:10px;font-weight:500;text-align:right;">${fmtDate(invoice.createdAt)}</td></tr>
        ${invoice.dueDate ? `<tr><td style="font-size:10px;color:#94a3b8;padding:3px 0;">Due Date</td><td style="font-size:10px;font-weight:500;text-align:right;">${fmtDate(invoice.dueDate)}</td></tr>` : ''}
        ${invoice.title ? `<tr><td style="font-size:10px;color:#94a3b8;padding:3px 0;">Subject</td><td style="font-size:10px;font-weight:500;text-align:right;">${esc(invoice.title)}</td></tr>` : ''}
      </table>
    </div>
  </div>
  <!-- Items Table -->
  <div style="padding:0 36px;">
    <table>
      <thead>
        <tr style="background:#f8fafc;">
          <th style="padding:10px 12px;text-align:left;font-size:10px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;border-bottom:2px solid #e2e8f0;">Description</th>
          <th style="padding:10px 12px;text-align:center;font-size:10px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;border-bottom:2px solid #e2e8f0;">Qty</th>
          <th style="padding:10px 12px;text-align:right;font-size:10px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;border-bottom:2px solid #e2e8f0;">Rate</th>
          <th style="padding:10px 12px;text-align:center;font-size:10px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;border-bottom:2px solid #e2e8f0;">GST</th>
          <th style="padding:10px 12px;text-align:right;font-size:10px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;border-bottom:2px solid #e2e8f0;">Amount</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>
  </div>
  <!-- Totals -->
  <div style="display:flex;justify-content:flex-end;padding:16px 36px 0;">
    <div style="min-width:260px;">
      <div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid #f1f5f9;"><span style="font-size:11px;color:#64748b;">Subtotal</span><span style="font-size:11px;">₹${inr(invoice.subtotal)}</span></div>
      ${invoice.discountAmount > 0 ? `<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid #f1f5f9;"><span style="font-size:11px;color:#64748b;">Discount (${invoice.discountPercent}%)</span><span style="font-size:11px;color:#22c55e;">-₹${inr(invoice.discountAmount)}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid #f1f5f9;"><span style="font-size:11px;color:#64748b;">GST (${invoice.taxPercent}%)</span><span style="font-size:11px;">₹${inr(invoice.taxAmount)}</span></div>
      <div style="display:flex;justify-content:space-between;padding:10px 0;background:#f8fafc;border-radius:6px;padding:10px 12px;margin-top:8px;"><span style="font-size:13px;font-weight:700;">Total</span><span style="font-size:13px;font-weight:700;color:${accentColor};">₹${inr(invoice.total)}</span></div>
      ${invoice.amountPaid > 0 ? `
      <div style="display:flex;justify-content:space-between;padding:5px 0 0;"><span style="font-size:11px;color:#22c55e;">Amount Paid</span><span style="font-size:11px;color:#22c55e;">₹${inr(invoice.amountPaid)}</span></div>
      <div style="display:flex;justify-content:space-between;padding:5px 0;"><span style="font-size:12px;font-weight:600;">Balance Due</span><span style="font-size:12px;font-weight:600;color:#ef4444;">₹${inr(invoice.balanceDue)}</span></div>` : ''}
    </div>
  </div>
  <!-- Amount in Words -->
  <div style="margin:16px 36px 0;padding:10px 14px;background:#f8fafc;border-left:3px solid ${accentColor};border-radius:4px;">
    <span style="font-size:9.5px;color:#64748b;font-style:italic;">${numberToWords(invoice.total)}</span>
  </div>
  <!-- Bank Details -->
  ${settings?.bankName ? `
  <div style="margin:20px 36px 0;">
    <div style="font-size:9px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:8px;">Bank Details</div>
    <div style="display:flex;gap:32px;flex-wrap:wrap;">
      ${settings.bankName ? `<div><div style="font-size:9px;color:#94a3b8;">Bank</div><div style="font-size:10px;font-weight:500;">${esc(settings.bankName)}</div></div>` : ''}
      ${settings.bankAccount ? `<div><div style="font-size:9px;color:#94a3b8;">Account No.</div><div style="font-size:10px;font-weight:500;">${esc(settings.bankAccount)}</div></div>` : ''}
      ${settings.bankIfsc ? `<div><div style="font-size:9px;color:#94a3b8;">IFSC</div><div style="font-size:10px;font-weight:500;">${esc(settings.bankIfsc)}</div></div>` : ''}
      ${settings.upiId ? `<div><div style="font-size:9px;color:#94a3b8;">UPI</div><div style="font-size:10px;font-weight:500;">${esc(settings.upiId)}</div></div>` : ''}
    </div>
  </div>` : ''}
  <!-- Notes & Terms -->
  ${invoice.notes || invoice.terms ? `
  <div style="display:flex;gap:24px;margin:20px 36px 0;">
    ${invoice.notes ? `<div style="flex:1;"><div style="font-size:9px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:4px;">Notes</div><div style="font-size:10px;color:#475569;line-height:1.6;">${esc(invoice.notes)}</div></div>` : ''}
    ${invoice.terms ? `<div style="flex:1;"><div style="font-size:9px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:4px;">Terms & Conditions</div><div style="font-size:10px;color:#475569;line-height:1.6;">${esc(invoice.terms)}</div></div>` : ''}
  </div>` : ''}
  <!-- Footer -->
  <div style="margin-top:32px;padding:16px 36px;border-top:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:center;">
    <div style="font-size:9px;color:#94a3b8;">${esc(settings?.name || '')} · ${esc(settings?.phone || '')} · ${esc(settings?.email || '')}</div>
    <div style="font-size:9px;color:#94a3b8;">Thank you for your business</div>
  </div>
</div>
</body>
</html>`;
}

/* ─── Receipt HTML builder ───────────────────────────────────── */
export function buildReceiptHTML(receipt: any, invoice: any, company: any, settings: any): string {
  const accentColor = '#22c55e';
  const logoSrc = settings?.logo || LOGO_DARK_B64;
  const addr = [settings?.address, settings?.city, settings?.state, settings?.pincode].filter(Boolean).join(', ');
  const pmLabels: Record<string, string> = {
    UPI: 'UPI', NEFT: 'NEFT / IMPS', CASH: 'Cash', CARD: 'Card', CHEQUE: 'Cheque', BANK_TRANSFER: 'Bank Transfer',
  };

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet"/>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    body { font-family:'Inter',sans-serif; background:#fff; color:#1e293b; font-size:12px; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    table { border-collapse:collapse; width:100%; }
    @page { size:A4; margin:0; }
  </style>
</head>
<body>
<div style="max-width:794px;margin:0 auto;background:#fff;min-height:1123px;padding:0 0 32px;">
  <!-- Header -->
  <div style="background:${accentColor};padding:28px 36px;display:flex;justify-content:space-between;align-items:flex-start;">
    <div>
      ${logoSrc ? `<img src="${logoSrc}" style="height:32px;width:auto;max-width:200px;margin-bottom:10px;" alt="logo"/>` : ''}
      <div style="color:rgba(255,255,255,0.85);font-size:10px;font-weight:500;">${esc(settings?.name || '')}</div>
      ${addr ? `<div style="color:rgba(255,255,255,0.65);font-size:9px;line-height:1.8;margin-top:2px;">${esc(addr)}</div>` : ''}
      ${settings?.gstin ? `<div style="color:rgba(255,255,255,0.65);font-size:9px;">GSTIN: ${esc(settings.gstin)}</div>` : ''}
    </div>
    <div style="text-align:right;">
      <div style="color:#fff;font-size:22px;font-weight:700;letter-spacing:-0.5px;">RECEIPT</div>
      <div style="color:rgba(255,255,255,0.9);font-size:13px;font-weight:600;margin-top:4px;">${esc(receipt.receiptNumber)}</div>
      <div style="margin-top:8px;display:inline-block;background:rgba(255,255,255,0.25);color:#fff;font-size:9px;font-weight:600;padding:3px 10px;border-radius:20px;letter-spacing:0.5px;">PAYMENT RECEIVED</div>
    </div>
  </div>
  <!-- Received From & Details -->
  <div style="display:flex;justify-content:space-between;padding:24px 36px 16px;gap:32px;">
    <div style="flex:1;">
      <div style="font-size:9px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:6px;">Received From</div>
      <div style="font-size:13px;font-weight:600;color:#0f172a;">${esc(company?.name || '')}</div>
      ${company?.gstin ? `<div style="font-size:10px;color:#64748b;margin-top:2px;">GSTIN: ${esc(company.gstin)}</div>` : ''}
      ${company?.email ? `<div style="font-size:10px;color:#64748b;margin-top:2px;">${esc(company.email)}</div>` : ''}
      ${company?.phone ? `<div style="font-size:10px;color:#64748b;margin-top:2px;">${esc(company.phone)}</div>` : ''}
    </div>
    <div style="min-width:200px;">
      <table style="width:100%;">
        <tr><td style="font-size:10px;color:#94a3b8;padding:3px 0;">Payment Date</td><td style="font-size:10px;font-weight:500;text-align:right;">${fmtDate(receipt.paymentDate)}</td></tr>
        <tr><td style="font-size:10px;color:#94a3b8;padding:3px 0;">Payment Method</td><td style="font-size:10px;font-weight:500;text-align:right;">${pmLabels[receipt.paymentMethod] || receipt.paymentMethod}</td></tr>
        ${invoice ? `<tr><td style="font-size:10px;color:#94a3b8;padding:3px 0;">Invoice No.</td><td style="font-size:10px;font-weight:500;text-align:right;">${esc(invoice.invoiceNumber)}</td></tr>` : ''}
        ${receipt.transactionRef ? `<tr><td style="font-size:10px;color:#94a3b8;padding:3px 0;">Ref / UTR</td><td style="font-size:10px;font-weight:500;text-align:right;">${esc(receipt.transactionRef)}</td></tr>` : ''}
      </table>
    </div>
  </div>
  <!-- Amount Box -->
  <div style="margin:8px 36px;padding:28px;background:linear-gradient(135deg,${accentColor}15,${accentColor}08);border:2px solid ${accentColor}30;border-radius:12px;text-align:center;">
    <div style="font-size:10px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Amount Received</div>
    <div style="font-size:36px;font-weight:800;color:${accentColor};letter-spacing:-1px;">₹${inr(receipt.amount)}</div>
    <div style="font-size:10px;color:#94a3b8;font-style:italic;margin-top:8px;">${numberToWords(receipt.amount)}</div>
  </div>
  <!-- Invoice Summary (if available) -->
  ${invoice ? `
  <div style="margin:20px 36px 0;">
    <div style="font-size:9px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:10px;">Invoice Summary</div>
    <table style="width:260px;margin-left:auto;">
      <tr><td style="font-size:11px;color:#64748b;padding:4px 0;">Invoice Total</td><td style="font-size:11px;text-align:right;">₹${inr(invoice.total)}</td></tr>
      <tr><td style="font-size:11px;color:#64748b;padding:4px 0;">Amount Paid</td><td style="font-size:11px;text-align:right;color:#22c55e;">₹${inr(invoice.amountPaid)}</td></tr>
      <tr style="border-top:1px solid #e2e8f0;"><td style="font-size:11px;font-weight:600;padding:6px 0;">Balance Due</td><td style="font-size:11px;font-weight:600;text-align:right;color:${invoice.balanceDue <= 0 ? '#22c55e' : '#ef4444'};">₹${inr(Math.max(0, invoice.balanceDue))}</td></tr>
    </table>
  </div>` : ''}
  <!-- Notes -->
  ${receipt.notes ? `
  <div style="margin:20px 36px 0;">
    <div style="font-size:9px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:4px;">Notes</div>
    <div style="font-size:10px;color:#475569;line-height:1.6;">${esc(receipt.notes)}</div>
  </div>` : ''}
  <!-- Verified Stamp -->
  ${receipt.verifiedByStaff ? `
  <div style="margin:24px 36px 0;display:flex;justify-content:flex-end;">
    <div style="border:2px solid ${accentColor};border-radius:8px;padding:10px 20px;text-align:center;opacity:0.85;">
      <div style="font-size:11px;font-weight:700;color:${accentColor};text-transform:uppercase;letter-spacing:1px;">Verified</div>
      ${receipt.verifiedAt ? `<div style="font-size:9px;color:#94a3b8;margin-top:2px;">${fmtDate(receipt.verifiedAt)}</div>` : ''}
    </div>
  </div>` : ''}
  <!-- Footer -->
  <div style="margin-top:32px;padding:16px 36px;border-top:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:center;">
    <div style="font-size:9px;color:#94a3b8;">${esc(settings?.name || '')} · ${esc(settings?.phone || '')} · ${esc(settings?.email || '')}</div>
    <div style="font-size:9px;color:#94a3b8;">This is a computer-generated receipt</div>
  </div>
</div>
</body>
</html>`;
}

/* ─── Main HTML builder ──────────────────────────────────────── */
export function buildQuoteHTML(quote: any, company: any, settings: any): string {
  const bs: any  = quote.builderState || {};
  const sections: any[] = bs.sections || DEFAULT_SECTIONS;
  const ds: any  = { ...DEFAULT_DS, ...(bs.docStyle || {}) };
  const extraCharges: any[] = bs.extraCharges || [];

  // Ensure font value has fallback
  if (ds.font && !ds.font.includes('sans-serif') && !ds.font.includes('serif')) {
    ds.font = ds.font + ',sans-serif';
  }

  // Google Fonts to embed
  const fontNames = ['Inter','Poppins','DM+Sans','Playfair+Display'];
  const googleFonts = `https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Poppins:wght@400;500;600;700;800&family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@400;600;700&display=swap`;

  const bodyHTML = sections.map((sec: any) =>
    renderSectionHTML(sec, ds, { ...quote, company }, settings, extraCharges)
  ).join('\n');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link href="${googleFonts}" rel="stylesheet"/>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    body { font-family:${ds.font}; background:#fff; color:#1e293b; font-size:12px; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    table { border-collapse:collapse; }
    @page { size:A4; margin:0; }
  </style>
</head>
<body>
<div style="max-width:794px;margin:0 auto;background:#fff;min-height:1123px;">
${bodyHTML}
</div>
</body>
</html>`;
}
