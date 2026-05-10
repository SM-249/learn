'use client';

import React, { useState, useEffect, useCallback, useRef, createContext, useContext } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Plus, Trash2, ChevronUp, ChevronDown, Eye, Save, X,
  Monitor, Smartphone, AlignLeft, AlignCenter, AlignRight, Type,
  Columns2, Minus, BarChart2, LayoutGrid, Quote, Megaphone,
  MousePointer2, PanelBottom, Landmark, Sparkles, Search, Image,
  Bell, Copy, Code2, Zap, ChevronDown as ChevronDownIcon, Settings2,
  Star, Clock, Globe, Check, Layers, Mail, Undo2, Redo2, Tag,
  Share2, PlayCircle, Pen, CreditCard, ListChecks,
  Table2, CircleHelp, Ticket, Award, ChevronRight, Hash,
  TrendingUp, LayoutDashboard, Workflow, PanelLeft, Upload,
  Users, Calendar, MapPin, Download, Timer,
} from 'lucide-react';

/* ─── Brand ─── */
const BRAND = {
  name: 'Haftusaar',
  tagline: 'Boost Your Online Visibility with Complete Web Development and Digital Marketing Services',
  taglineShort: 'Web Development & Digital Marketing',
  email: 'info@haftusaar.com', phone: '+91 6382008564',
  address: '2nd Floor, Elumalai St, West Tambaram, Chennai, Tamil Nadu 600045',
  website: 'https://haftusaar.com',
  facebook: 'https://www.facebook.com/haftusaarpage/',
  instagram: 'https://www.instagram.com/haftusaar/',
  linkedin: 'https://www.linkedin.com/company/haftusaar/',
  twitter: 'https://x.com/haftusaar',
  rating: '4.1', reviews: '142',
  dark: '#080f2c', orange: '#ffa42f', red: '#fd3246', green: '#07c07e',
  logo: 'https://haftusaar.com/assets/img/logo/logo.png',
  logoW: 'https://haftusaar.com/assets/img/logo/white-logo.png',
};

const SERVICES = [
  { icon: 'monitor', title: 'Web Design (Static)',  desc: 'HTML · CSS · JS · Responsive' },
  { icon: 'code',    title: 'Web Development',      desc: 'React · Node · PHP · Dynamic' },
  { icon: 'bag',     title: 'CMS & Ecommerce',      desc: 'WordPress · Shopify · WooCommerce' },
  { icon: 'star',    title: 'Branding Design',      desc: 'Logo · Cards · Brand Identity' },
  { icon: 'chart',   title: 'Digital Marketing',    desc: 'SEO · SMM · PPC · Analytics' },
];

/* ─── Element-selection context (Elementor-style) ─── */
interface ECtxT { isSel: boolean; activeEl: string|null; onEl: (id: string) => void; }
const ECtx = createContext<ECtxT>({ isSel:false, activeEl:null, onEl:()=>{} });
const useECtx = () => useContext(ECtx);

/** Wraps a sub-element of a block. When block is selected, clicking highlights only this element. */
function EZone({ id, label, style, children }: { id:string; label:string; style?:React.CSSProperties; children:React.ReactNode }) {
  const { isSel, activeEl, onEl } = useECtx();
  const isActive = isSel && activeEl === id;

  if (!isSel) return <div style={style}>{children}</div>;

  return (
    <div
      onClick={e => { e.stopPropagation(); onEl(id); }}
      onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.outline = '1.5px dashed rgba(255,164,47,0.6)'; }}
      onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.outline = 'none'; }}
      style={{ position:'relative', cursor:'pointer', borderRadius:4,
        outline: isActive ? '2px solid #ffa42f' : 'none',
        outlineOffset: 1, transition:'outline 0.1s', ...style }}>
      {isActive && (
        <div style={{ position:'absolute', top:0, left:0, background:'#ffa42f', color:'#080f2c', fontSize:8, fontWeight:800, padding:'2px 8px', borderRadius:'0 0 6px 0', zIndex:20, letterSpacing:'0.06em', textTransform:'uppercase', userSelect:'none', pointerEvents:'none', whiteSpace:'nowrap' }}>
          {label}
        </div>
      )}
      {children}
    </div>
  );
}

/* ─── Types ─── */
type BT ='header'|'hero'|'text'|'button'|'divider'|'spacer'|'services'|'stats'|'footer'|'two-col'|'image'|'callout'|'testimonial'|'cta-section'|'pricing'|'icon-features'|'social'|'signature'|'video'|'list'|'faq'|'timeline'|'table'|'coupon'|'badge-row'|'announcement'|'counter'|'img-banner'|'feature-split'|'card-grid'|'steps'|'product-card'|'comparison'|'gallery'|'rating-strip'|'alert-box'|'pull-quote'|'countdown'|'team-cards'|'app-download'|'event-card'|'newsletter-cta'|'map-card';
type Device = 'desktop'|'mobile';
interface Block { id: string; type: BT; props: Record<string,any>; }
function uid() { return Math.random().toString(36).slice(2,9); }

/* ─── Block defaults ─── */
const DEF: Record<BT, Record<string,any>> = {
  header:      { showTagline: true },
  hero:        { title: 'Dear {{client_name}},', subtitle: 'Thank you for choosing Haftusaar - we\'re excited to partner with you.', pill: 'Message', bg: 'dark' },
  text:        { html: '<p>Your message here. Use <strong>bold</strong> or <em>italic</em> for emphasis. Variables like <strong>{{client_name}}</strong> are replaced automatically.</p>', align: 'left', size: 14, color: '#374151' },
  button:      { label: 'Get Started', url: '{{action_url}}', variant: 'primary', align: 'left' },
  divider:     { color: '#e2e8f0', margin: 16 },
  spacer:      { height: 24 },
  services:    { title: 'Our Services', showTitle: true, items: [{icon:'monitor',title:'Web Design (Static)',desc:'HTML · CSS · JS · Responsive'},{icon:'code',title:'Web Development',desc:'React · Node · PHP · Dynamic'},{icon:'bag',title:'CMS & Ecommerce',desc:'WordPress · Shopify · WooCommerce'},{icon:'star',title:'Branding Design',desc:'Logo · Cards · Brand Identity'},{icon:'chart',title:'Digital Marketing',desc:'SEO · SMM · PPC · Analytics'}] },
  stats:       { bg: '#ffa42f', textColor: '#080f2c', items: ['No Hidden Fees','On-Time Delivery','24/7 Support','500+ Projects'] },
  footer:      { bg:'#080f2c', accentColor:'#ffa42f', companyName:'Haftusaar', companyTagline:'Digital Agency', logoUrl:'', logoH:28, showSocials:true, socialPlatforms:[{id:'facebook',url:'https://www.facebook.com/haftusaarpage/'},{id:'instagram',url:'https://www.instagram.com/haftusaar/'},{id:'linkedin',url:'https://www.linkedin.com/company/haftusaar/'},{id:'twitter',url:'https://x.com/haftusaar'}], showColumns:true, col1Title:'Services', col1Items:'Web Design\nDevelopment\nE-Commerce\nBranding\nSEO & SMM\nPPC Ads', col2Title:'Contact', col3Title:'Rating', phone:'+91 6382008564', email:'info@haftusaar.com', address:'2nd Floor, Elumalai St, West Tambaram, Chennai, Tamil Nadu 600045', rating:'4.1', reviews:'142', websiteLabel:'Visit Website', websiteUrl:'https://haftusaar.com', copyright:'© {year} Haftusaar. All rights reserved.', showUnsubscribe:true },
  'two-col':   { left: '<p>Left column content here. Great for listing features or benefits side by side.</p>', right: '<p>Right column content here. Keep both sides concise for best readability.</p>', bg:'#ffffff', dividerColor:'#e2e8f0', textColor:'#374151', fontSize:13 },
  image:       { url: '', alt: 'Image', align: 'center', radius: 8, caption: '' },
  callout:     { icon: 'check', title: 'Important Note', text: 'Add your callout message here. Use this for important notices, deadlines, or highlights.', bg: '#fff7ed', accent: '#ffa42f', titleColor: '#080f2c', textColor: '#6b7280' },
  testimonial: { quote: 'Working with Haftusaar has been an absolute game-changer for our business. Professional, on-time, and results-driven.', name: 'John Smith', role: 'CEO, Acme Corp', avatarColor: '#7c3aed', bg: '#f8fafc', cardBg:'#ffffff', quoteMarkColor:'#e2e8f0', quoteColor:'#374151', nameColor:'#0f0f1a', roleColor:'#94a3b8', borderColor:'#e2e8f0', accentColor:'#ffa42f' },
  'cta-section': { title: 'Ready to Transform Your Business?', subtitle: 'Join 500+ businesses who trust Haftusaar for their digital growth.', pill: 'Limited Spots Available', btnLabel: 'Schedule a Free Call', url: '{{action_url}}', bg: 'linear-gradient(135deg,#080f2c 0%,#1a1060 60%,#2a1575 100%)', titleColor: '#ffffff', subtitleColor: 'rgba(255,255,255,0.65)', btnBg: '#ffa42f', btnColor: '#080f2c' },
  pricing:        { title: 'Simple, Transparent Pricing', subtitle: '15% off for startups · No hidden fees', plan1Name: 'Startup', plan1Price: '₹8,499', plan1Orig: '₹15,499', plan1Features: '4 Pages\nFree Domain 1 Year\nFree Hosting 1 Year\nBasic SEO\nMobile Responsive\n2 Business Mail\n1 Month Free Support', plan2Name: 'Business', plan2Price: '₹15,999', plan2Orig: '₹25,999', plan2Features: '5–10 Pages\nFree Domain 1 Year\nFree Hosting 1 Year\nAdvanced SEO\nMobile Responsive\n5 Business Mail\n3 Month Free Support', highlight: 'plan2', bg: '#f8fafc', accentColor:'#ffa42f', titleColor:'#080f2c', plan1BtnLabel:'', plan1BtnUrl:'', plan2BtnLabel:'', plan2BtnUrl:'', highlightCardBg:'linear-gradient(135deg,#080f2c,#1a1060)', normalCardBg:'#ffffff' },
  'icon-features':{ title: 'Why Choose Us', items: [{ icon:'shield', heading:'Transparent', desc:'Zero hidden costs, what you see is what you pay.' },{ icon:'zap', heading:'Fast Delivery', desc:'On-time delivery, always.' },{ icon:'star', heading:'4.1★ Rated', desc:'Trusted by 142+ happy clients.' }], bg:'#ffffff', titleColor:'#080f2c', accentColor:'#ffa42f', descColor:'#6b7280' },
  social:         { heading: 'Follow us on social media', bg: '#080f2c', textColor:'#ffffff', platforms:[{id:'facebook',label:'Facebook',url:'https://www.facebook.com/haftusaarpage/'},{id:'instagram',label:'Instagram',url:'https://www.instagram.com/haftusaar/'},{id:'linkedin',label:'LinkedIn',url:'https://www.linkedin.com/company/haftusaar/'},{id:'twitter',label:'X (Twitter)',url:'https://x.com/haftusaar'}] },
  signature:      { senderName: '{{sender_name}}', senderRole: 'Digital Growth Specialist', senderEmail: 'info@haftusaar.com', senderPhone: '+91 6382008564', showAvatar: true, avatarColor: '#ffa42f', showSocials: true, socialPlatforms:[{id:'facebook',url:'https://www.facebook.com/haftusaarpage/'},{id:'instagram',url:'https://www.instagram.com/haftusaar/'},{id:'linkedin',url:'https://www.linkedin.com/company/haftusaar/'},{id:'twitter',url:'https://x.com/haftusaar'}], cardBg:'#f8fafc', cardBorder:'#e2e8f0', nameColor:'#080f2c', roleColor:'#ffa42f', contactColor:'#6b7280', companyLabel:'· Haftusaar' },
  video:          { thumbnailUrl: '', videoUrl: '{{video_url}}', title: 'Watch Our Introduction', duration: '2:30', bg: '#080f2c', titleColor:'#ffffff', overlayOpacity:0.35 },
  list:           { style: 'bullet', items: 'Free Domain Registration\nFree SSL Certificate\nMobile Responsive Design\n24/7 Customer Support\nNo Hidden Charges', color: '#374151', accentColor: '#ffa42f', bg:'#ffffff', paddingV:16, paddingH:36 },
  faq:            { heading: 'Frequently Asked Questions', headingColor: '#080f2c', bg: '#f8fafc', accentColor: '#ffa42f', cardBg:'#ffffff', answerColor:'#6b7280', questionColor:'#080f2c', items: [{ q: 'What is included in the package?', a: 'Our packages include website design, development, hosting setup, and 1 month of free support.' }, { q: 'How long does delivery take?', a: 'Delivery typically takes 7–14 business days depending on project complexity.' }, { q: 'Do you offer revisions?', a: 'Yes, we offer unlimited revisions until you are 100% satisfied.' }] },
  timeline:       { heading: 'Our Process', headingColor: '#080f2c', accentColor: '#ffa42f', bg: '#ffffff', descColor:'#6b7280', lineColor:'#e2e8f0', stepNumColor:'#080f2c', items: [{ step: '01', title: 'Discovery Call', desc: 'We understand your brand, goals, and project requirements.' }, { step: '02', title: 'Design & Mockup', desc: 'Our designers create stunning mockups for your approval.' }, { step: '03', title: 'Development', desc: 'We build your project with clean, optimized code.' }, { step: '04', title: 'Launch & Support', desc: 'We deploy your project and provide training & ongoing support.' }] },
  table:          { heading: 'Project Summary', headerBg: '#080f2c', headerColor: '#ffffff', accentColor: '#ffa42f', stripeColor: '#f8fafc', borderColor: '#e2e8f0', headingColor:'#080f2c', cellTextColor:'#374151', headers: 'Service\tPackage\tAmount\tDelivery', rows: '{{project_name}}\t{{plan_name}}\t{{budget}}\t{{timeline}}' },
  coupon:         { headline: 'Exclusive Offer', subtitle: 'Use this code at checkout to save big', code: 'LAUNCH20', discount: '20% OFF', validUntil: 'Valid until {{date}}', accentColor: '#ffa42f', bg: '#fffbeb', textColor: '#080f2c', codeColor: '#080f2c', codeBg: '#fff', offerBadgeText:'Exclusive Offer', copyBtnText:'COPY' },
  'badge-row':    { heading: 'Trusted & Certified', bg: '#f8fafc', badges: ['Google Partner', 'Meta Business', 'Shopify Expert', 'WordPress Pro', '500+ Projects', '4.1★ Rated'], accentColor: '#ffa42f', textColor: '#374151', badgeBg:'#ffffff', badgeBorderColor:'#e2e8f0' },
  announcement:   { text: '🎉 Limited time offer — Get 20% off your first project!', linkText: 'Claim Now', linkUrl: '{{action_url}}', bg: 'linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%)', textColor: '#ffffff', fontSize:13, padding:11 },
  counter:        { heading: 'Results That Speak', bg: 'linear-gradient(135deg,#0f172a 0%,#1e293b 100%)', accentColor: '#ffa42f', headingColor:'#ffffff', labelColor:'rgba(255,255,255,0.45)', items: [{ num:'500+', label:'Projects Done' },{ num:'4.1★', label:'Google Rating' },{ num:'48h', label:'Avg Turnaround' },{ num:'100%', label:'Client Satisfaction' }] },
  'img-banner':   { imageUrl: '', overlayColor: 'linear-gradient(135deg,rgba(8,15,44,0.55) 0%,rgba(99,102,241,0.35) 100%)', pill: 'New Offer', headline: 'Transform Your Digital Presence', subheadline: 'Award-winning web design and marketing that converts visitors into customers.', btnLabel: 'Get Free Consultation', btnUrl: '{{action_url}}', btnBg: '#ffa42f', btnColor: '#080f2c', height: 280, textAlign: 'left' },
  'feature-split':{ imageUrl: '', imageAlt: '', imagePos: 'left', eyebrow: 'Why Choose Us', heading: 'We Build Brands That Grow', subheading: 'More than just a website — a complete digital growth engine powered by strategy, design, and technology.', points: ['✓ Custom-designed for your brand & goals','✓ Mobile-first, SEO-ready from day one','✓ On-time delivery, guaranteed','✓ Dedicated support after launch'], btnLabel: 'See Our Work', btnUrl: '{{action_url}}', accentColor: '#7c3aed', headingColor: '#080f2c', textColor: '#374151', bg: '#f8fafc' },
  'card-grid':    { eyebrow: 'What We Do', heading: 'Everything You Need to Grow', columns: 3, cardStyle: 'elevated', accentColor: '#6366f1', bg: '#ffffff', cards: [{ icon:'zap', heading:'Lightning Fast', desc:'Blazing-fast websites that score 95+ on PageSpeed and keep visitors engaged.' },{ icon:'star', heading:'Premium Design', desc:'Award-worthy interfaces built to convert visitors into paying customers.' },{ icon:'check', heading:'Always On Time', desc:'We deliver on schedule, every time. No excuses, no delays.' },{ icon:'globe', heading:'SEO Optimized', desc:'Built for search engines from the ground up to drive organic traffic.' },{ icon:'shield', heading:'Secure & Reliable', desc:'Enterprise-grade security and 99.9% uptime SLA included in every plan.' },{ icon:'clock', heading:'24/7 Support', desc:'Our team is always available to help you grow and resolve issues fast.' }] },
  steps:          { heading: 'How It Works', accentColor: '#6366f1', bg: '#f8fafc', items: [{ num:'01', title:'Discovery', desc:'We dive deep into your brand and goals' },{ num:'02', title:'Design', desc:'Stunning mockups crafted to convert' },{ num:'03', title:'Build', desc:'Clean, fast, optimized code' },{ num:'04', title:'Launch', desc:'Go live with confidence' }] },
  'product-card':  { imageUrl: '', badge: 'Best Seller', name: '{{plan_name}} Package', price: '{{budget}}', originalPrice: '', desc: 'Complete website design with SEO optimization, mobile-first approach, and 1 month free support included.', features: 'Free Domain\nFree Hosting\nMobile Responsive\nSEO Optimized\n1 Month Support', btnLabel: 'Get This Package', btnUrl: '{{action_url}}', accentColor: '#6366f1', bg: '#f8fafc' },
  comparison:      { heading: 'Why We\'re Different', accentColor: '#6366f1', headerBg: '#080f2c', checkColor: '#07c07e', crossColor: '#fd3246', bg: '#ffffff', cols: ['Feature', 'Haftusaar', 'Others'], rows: [['Custom Design','✓','✗'],['SEO Optimized','✓','✗'],['Mobile Responsive','✓','✓'],['Free Hosting 1yr','✓','✗'],['24/7 Support','✓','✗'],['No Hidden Fees','✓','✗']] },
  gallery:         { heading: '', layout: '3-col', images: ['','',''], captions: ['','',''], radius: 8, gap: 6, bg: '#ffffff' },
  'rating-strip':  { rating: '4.1', maxRating: 5, reviewCount: '142', platform: 'Google', platformColor: '#4285f4', headline: 'Trusted by 500+ Businesses Across India', subtext: 'Read our verified reviews', bg: 'linear-gradient(135deg,#0f172a,#1e293b)', textColor: '#ffffff' },
  'alert-box':     { type: 'info', title: 'Important Notice', text: 'Your project kickoff meeting is scheduled. Please check your email for the invite link and agenda details.', showIcon: true },
  'pull-quote':    { quote: '"Working with Haftusaar was the best business decision we made this year. Our revenue doubled within 3 months."', author: '— Rajesh Kumar, CEO of TechStartup India', accentColor: '#6366f1', bg: '#f8fafc', quoteColor: '#080f2c', authorColor: '#6b7280', size: 'large' },
  countdown:       { heading: 'Offer Ends In', subheading: 'Don\'t miss out — limited time deal!', deadline: '', accentColor: '#6366f1', bg: 'linear-gradient(135deg,#0f172a 0%,#1e293b 100%)', textColor: '#ffffff', promoText: '20% OFF All Packages', btnLabel: 'Claim Offer Now', btnUrl: '{{action_url}}', btnBg: '#ffa42f', btnColor: '#080f2c' },
  'team-cards':    { eyebrow: 'Meet the Team', heading: 'The Experts Behind Your Growth', bg: '#f8fafc', accentColor: '#6366f1', columns: 3, members: [{ name: 'Ravi Kumar', role: 'Lead Developer', bio: 'Full-stack expert with 8+ years building scalable web apps.', avatarColor: '#6366f1' }, { name: 'Priya Sharma', role: 'UX Designer', bio: 'Creates intuitive, beautiful designs that convert visitors.', avatarColor: '#ec4899' }, { name: 'Arjun Patel', role: 'SEO Strategist', bio: 'Drives organic growth through data-driven SEO strategies.', avatarColor: '#14b8a6' }] },
  'app-download':  { heading: 'Download Our App', subheading: 'Get the full experience on your phone. Available on iOS and Android.', iosUrl: '{{ios_url}}', androidUrl: '{{android_url}}', bg: 'linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%)', textColor: '#ffffff', accentColor: '#ffa42f', mockupImageUrl: '' },
  'event-card':    { title: '{{event_name}}', date: '{{date}}', time: '10:00 AM – 12:00 PM IST', venue: 'Haftusaar HQ', address: '2nd Floor, Elumalai St, West Tambaram, Chennai', description: 'Join us for an exclusive webinar on digital marketing strategies that drive real results for Indian businesses.', accentColor: '#7c3aed', bg: '#ffffff', btnLabel: 'RSVP Now', btnUrl: '{{action_url}}', badge: 'LIVE EVENT' },
  'newsletter-cta':{ eyebrow: 'Stay in the Loop', heading: 'Get Growth Tips in Your Inbox', subheading: 'Join 2,000+ business owners who get our weekly marketing insights. No spam, ever.', placeholder: 'Enter your email address', btnLabel: 'Subscribe Free', bg: 'linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%)', accentColor: '#ffa42f', perks: 'Weekly marketing tips\nExclusive case studies\nEarly access to offers' },
  'map-card':      { heading: 'Visit Our Office', address: '2nd Floor, Elumalai St', city: 'West Tambaram, Chennai – 600045', country: 'Tamil Nadu, India', phone: '+91 6382008564', email: 'info@haftusaar.com', mapImageUrl: '', accentColor: '#6366f1', bg: '#ffffff', showContact: true },
};

/* ─── Block library config (Elementor-style) ─── */
interface LibItem { type: BT; label: string; desc: string; Icon: any; iconBg: string; iconColor: string; }
interface LibGroup { group: string; items: LibItem[]; }

const LIBRARY: LibGroup[] = [
  { group: 'Brand', items: [
    { type:'header',        label:'Header',        desc:'Logo + tagline',        Icon:Landmark,    iconBg:'#fff7ed', iconColor:'#ffa42f' },
    { type:'hero',          label:'Hero Banner',   desc:'Bold gradient hero',    Icon:Sparkles,    iconBg:'#f5f3ff', iconColor:'#7c3aed' },
    { type:'stats',         label:'Stats Bar',     desc:'Feature strip',         Icon:BarChart2,   iconBg:'#fff7ed', iconColor:'#ffa42f' },
    { type:'services',      label:'Services',      desc:'5-card service grid',   Icon:LayoutGrid,  iconBg:'#f0fdf4', iconColor:'#16a34a' },
    { type:'pricing',       label:'Pricing',       desc:'Plan comparison table', Icon:CreditCard,  iconBg:'#f0fdf4', iconColor:'#16a34a' },
    { type:'social',        label:'Social Links',  desc:'Follow us bar',         Icon:Share2,      iconBg:'#f5f3ff', iconColor:'#7c3aed' },
    { type:'signature',     label:'Signature',     desc:'Sender sign-off card',  Icon:Pen,         iconBg:'#fff7ed', iconColor:'#ea580c' },
    { type:'footer',        label:'Footer',        desc:'Auto brand footer',     Icon:PanelBottom, iconBg:'#f1f5f9', iconColor:'#475569' },
  ]},
  { group: 'Content', items: [
    { type:'text',          label:'Text',          desc:'Rich paragraph',        Icon:Type,        iconBg:'#eff6ff', iconColor:'#3b82f6' },
    { type:'button',        label:'Button',        desc:'CTA / link button',     Icon:MousePointer2,iconBg:'#fef3c7',iconColor:'#d97706'},
    { type:'image',         label:'Image',         desc:'Photo or graphic',      Icon:Image,       iconBg:'#f0fdf4', iconColor:'#16a34a' },
    { type:'callout',       label:'Callout',       desc:'Highlight box',         Icon:Bell,        iconBg:'#fff7ed', iconColor:'#ea580c' },
    { type:'testimonial',   label:'Testimonial',   desc:'Client quote card',     Icon:Quote,       iconBg:'#f5f3ff', iconColor:'#7c3aed' },
    { type:'cta-section',   label:'CTA Section',   desc:'Full-width CTA',        Icon:Megaphone,   iconBg:'#fdf4ff', iconColor:'#9333ea' },
    { type:'two-col',       label:'Two Columns',   desc:'Side-by-side text',     Icon:Columns2,    iconBg:'#eff6ff', iconColor:'#3b82f6' },
    { type:'icon-features', label:'Icon Features', desc:'Icon + text feature row',Icon:Tag,        iconBg:'#eff6ff', iconColor:'#2563eb' },
    { type:'list',          label:'List',          desc:'Bullet or numbered list',Icon:ListChecks, iconBg:'#f0fdfa', iconColor:'#0d9488' },
    { type:'video',         label:'Video',         desc:'Thumbnail + play button',Icon:PlayCircle, iconBg:'#fff1f2', iconColor:'#dc2626' },
    { type:'faq',           label:'FAQ',           desc:'Q&A accordion block',    Icon:CircleHelp, iconBg:'#eff6ff', iconColor:'#3b82f6' },
    { type:'timeline',      label:'Timeline',      desc:'Numbered process steps', Icon:ChevronRight,iconBg:'#f0fdf4', iconColor:'#16a34a' },
    { type:'table',         label:'Table',         desc:'Data / summary table',   Icon:Table2,     iconBg:'#f5f3ff', iconColor:'#7c3aed' },
    { type:'coupon',        label:'Coupon',        desc:'Promo code / offer',     Icon:Ticket,     iconBg:'#fefce8', iconColor:'#ca8a04' },
    { type:'badge-row',     label:'Badge Row',     desc:'Trust / partner badges', Icon:Award,      iconBg:'#fff1f2', iconColor:'#e11d48' },
  ]},
  { group: 'Marketing', items: [
    { type:'announcement',  label:'Announcement',  desc:'Colorful top banner strip',   Icon:Megaphone,       iconBg:'#fdf4ff', iconColor:'#9333ea' },
    { type:'counter',       label:'Counter Stats', desc:'Big number impact stats',      Icon:TrendingUp,      iconBg:'#fff7ed', iconColor:'#ea580c' },
    { type:'img-banner',    label:'Image Banner',  desc:'Photo + overlay + CTA',        Icon:PanelLeft,       iconBg:'#f0fdf4', iconColor:'#16a34a' },
    { type:'feature-split', label:'Feature Split', desc:'Image + text side by side',    Icon:Columns2,        iconBg:'#eff6ff', iconColor:'#3b82f6' },
    { type:'card-grid',     label:'Card Grid',     desc:'2–3 col feature cards',         Icon:LayoutDashboard, iconBg:'#fdf4ff', iconColor:'#7c3aed' },
    { type:'steps',         label:'Steps',         desc:'Horizontal process steps',      Icon:Workflow,        iconBg:'#f0fdfa', iconColor:'#0d9488' },
    { type:'product-card',  label:'Product Card',  desc:'Service/package showcase',      Icon:CreditCard,      iconBg:'#fdf4ff', iconColor:'#9333ea' },
    { type:'comparison',    label:'Comparison',    desc:'Feature comparison table',      Icon:Table2,          iconBg:'#f0fdf4', iconColor:'#16a34a' },
    { type:'gallery',       label:'Gallery',       desc:'2–4 image photo grid',          Icon:LayoutGrid,      iconBg:'#eff6ff', iconColor:'#3b82f6' },
    { type:'rating-strip',  label:'Rating Strip',  desc:'Star rating + review count',    Icon:Star,            iconBg:'#fff7ed', iconColor:'#f59e0b' },
    { type:'alert-box',     label:'Alert Box',     desc:'Info / warning / success box',  Icon:Bell,            iconBg:'#eff6ff', iconColor:'#6366f1' },
    { type:'pull-quote',    label:'Pull Quote',    desc:'Big decorative quote block',    Icon:Quote,           iconBg:'#f5f3ff', iconColor:'#7c3aed' },
    { type:'countdown',     label:'Countdown',     desc:'Deadline timer with CTA',        Icon:Timer,           iconBg:'#fdf4ff', iconColor:'#9333ea' },
    { type:'team-cards',    label:'Team Cards',    desc:'Staff / team member profiles',   Icon:Users,           iconBg:'#eff6ff', iconColor:'#3b82f6' },
    { type:'app-download',  label:'App Download',  desc:'iOS & Android download badges',  Icon:Download,        iconBg:'#f0fdfa', iconColor:'#0d9488' },
    { type:'event-card',    label:'Event Card',    desc:'Date, time, venue & RSVP',       Icon:Calendar,        iconBg:'#fff7ed', iconColor:'#ea580c' },
    { type:'newsletter-cta',label:'Newsletter CTA',desc:'Email sign-up visual block',     Icon:Mail,            iconBg:'#f5f3ff', iconColor:'#6366f1' },
    { type:'map-card',      label:'Map Card',      desc:'Office address + location',      Icon:MapPin,          iconBg:'#fff1f2', iconColor:'#e11d48' },
  ]},
  { group: 'Layout', items: [
    { type:'divider',       label:'Divider',       desc:'Horizontal line',       Icon:Minus,       iconBg:'#f8fafc', iconColor:'#64748b' },
    { type:'spacer',        label:'Spacer',        desc:'Blank vertical gap',    Icon:Layers,      iconBg:'#f8fafc', iconColor:'#64748b' },
  ]},
];

/* ─── Starter templates ─── */
const STARTERS = [
  {
    id: 'welcome', label: 'Welcome Email', desc: 'Greet new clients warmly', Icon: Sparkles, color: '#7c3aed',
    blocks: (): Block[] => [
      { id:uid(), type:'header',  props:{ ...DEF.header } },
      { id:uid(), type:'hero',    props:{ ...DEF.hero, bg:'dark', title:'Welcome to Haftusaar!', subtitle:'We\'re thrilled to have you on board. Let\'s build something great together.' } },
      { id:uid(), type:'text',    props:{ ...DEF.text, html:'<p>Dear <strong>{{client_name}}</strong>,</p><br/><p>Thank you for choosing Haftusaar for your digital journey. Our team is ready to deliver exceptional results tailored to your business goals.</p>' } },
      { id:uid(), type:'callout', props:{ ...DEF.callout, title:'What happens next?', text:'Our team will reach out within 24 hours to schedule your onboarding call and gather project requirements.' } },
      { id:uid(), type:'button',  props:{ ...DEF.button, label:'Schedule Onboarding Call', align:'center' } },
      { id:uid(), type:'footer',  props:{} },
    ],
  },
  {
    id: 'proposal', label: 'Proposal', desc: 'Send a polished project proposal', Icon: Zap, color: '#ffa42f',
    blocks: (): Block[] => [
      { id:uid(), type:'header',     props:{ ...DEF.header } },
      { id:uid(), type:'hero',       props:{ ...DEF.hero, bg:'dark', pill:'Project Proposal', title:'Your Custom Proposal', subtitle:'Tailored exclusively for {{client_name}} · {{reference_number}}' } },
      { id:uid(), type:'text',       props:{ ...DEF.text, html:'<p>We\'ve prepared this proposal based on your requirements. Below you\'ll find our proposed approach, timeline, and investment details for your project.</p>' } },
      { id:uid(), type:'callout',    props:{ ...DEF.callout, icon:'clock', title:'Project Timeline', text:'Estimated delivery: <strong>{{timeline}}</strong> · Budget: <strong>{{budget}}</strong>' } },
      { id:uid(), type:'services',   props:{ ...DEF.services, title:'What\'s Included' } },
      { id:uid(), type:'stats',      props:{ ...DEF.stats } },
      { id:uid(), type:'cta-section',props:{ ...DEF['cta-section'], title:'Ready to Move Forward?', subtitle:'Accept this proposal and we\'ll get started immediately.', btnLabel:'Accept Proposal' } },
      { id:uid(), type:'footer',     props:{} },
    ],
  },
  {
    id: 'followup', label: 'Follow-Up', desc: 'Nurture leads and stay top of mind', Icon: Mail, color: '#16a34a',
    blocks: (): Block[] => [
      { id:uid(), type:'header',      props:{ ...DEF.header } },
      { id:uid(), type:'hero',        props:{ ...DEF.hero, bg:'green', pill:'Following Up', title:'Just Checking In, {{client_name}}', subtitle:'We wanted to follow up on our last conversation.' } },
      { id:uid(), type:'text',        props:{ ...DEF.text, html:'<p>Hi <strong>{{client_name}}</strong>,</p><br/><p>We hope everything is going well! We\'d love to revisit how Haftusaar can help accelerate your business goals this quarter.</p>' } },
      { id:uid(), type:'testimonial', props:{ ...DEF.testimonial } },
      { id:uid(), type:'button',      props:{ ...DEF.button, label:'Let\'s Reconnect', variant:'secondary', align:'center' } },
      { id:uid(), type:'footer',      props:{} },
    ],
  },
  {
    id: 'invoice', label: 'Invoice / Payment', desc: 'Professional payment request', Icon: Star, color: '#ea580c',
    blocks: (): Block[] => [
      { id:uid(), type:'header',   props:{ ...DEF.header } },
      { id:uid(), type:'hero',     props:{ ...DEF.hero, bg:'orange', pill:'Invoice', title:'Invoice {{reference_number}}', subtitle:'Payment request for {{client_name}} · Due: {{date}}' } },
      { id:uid(), type:'callout',  props:{ ...DEF.callout, icon:'zap', title:'Payment Details', text:'Amount due: <strong>{{budget}}</strong> · Project: <strong>{{project_name}}</strong>', accent:'#ea580c', bg:'#fff7ed' } },
      { id:uid(), type:'text',     props:{ ...DEF.text, html:'<p>Please find your invoice attached. To complete your payment, click the button below. If you have any questions, reply to this email or call us directly.</p>' } },
      { id:uid(), type:'button',   props:{ ...DEF.button, label:'Pay Invoice Now', url:'{{action_url}}', variant:'primary', align:'center' } },
      { id:uid(), type:'footer',   props:{} },
    ],
  },
];

/* ─── Icon Library (100+ open-source icons) ─── */
type IconDef = { p: string; l: string; c: string };
const ICON_MAP: Record<string, IconDef> = {
  /* ── General ── */
  'check':          { p:'<polyline points="20 6 9 17 4 12"/>',                                                                                              l:'Check',        c:'general' },
  'x':              { p:'<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',                                                     l:'X / Close',    c:'general' },
  'plus':           { p:'<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',                                                    l:'Plus',         c:'general' },
  'minus':          { p:'<line x1="5" y1="12" x2="19" y2="12"/>',                                                                                          l:'Minus',        c:'general' },
  'star':           { p:'<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',              l:'Star',         c:'general' },
  'heart':          { p:'<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',l:'Heart',c:'general' },
  'eye':            { p:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',                                         l:'Eye',          c:'general' },
  'search':         { p:'<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',                                                    l:'Search',       c:'general' },
  'bookmark':       { p:'<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',                                                                  l:'Bookmark',     c:'general' },
  'flag':           { p:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',                   l:'Flag',         c:'general' },
  'tag':            { p:'<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',l:'Tag',        c:'general' },
  'layers':         { p:'<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',            l:'Layers',       c:'general' },
  'filter':         { p:'<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',                                                                  l:'Filter',       c:'general' },
  'info':           { p:'<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',                l:'Info',         c:'general' },
  'alert':          { p:'<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',l:'Alert',c:'general' },
  'help':           { p:'<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',    l:'Help',         c:'general' },
  'list':           { p:'<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',l:'List',c:'general' },
  'grid':           { p:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',l:'Grid',c:'general' },
  'copy':           { p:'<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',   l:'Copy',         c:'general' },
  'edit':           { p:'<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',l:'Edit',c:'general' },
  'trash':          { p:'<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',l:'Trash',c:'general' },
  'refresh':        { p:'<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',l:'Refresh',c:'general' },
  /* ── Business ── */
  'briefcase':      { p:'<rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',                 l:'Briefcase',    c:'business' },
  'dollar':         { p:'<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',                          l:'Dollar',       c:'business' },
  'rupee':          { p:'<path d="M6 3h12"/><path d="M6 8h12"/><path d="M6 13l8.5 8L20 13"/><path d="M6 8a5 5 0 0 1 0 5h8"/>',                           l:'Rupee ₹',      c:'business' },
  'chart':          { p:'<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',                                           l:'Line Chart',   c:'business' },
  'chart-bar':      { p:'<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>',l:'Bar Chart',c:'business' },
  'pie-chart':      { p:'<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',                                            l:'Pie Chart',    c:'business' },
  'percent':        { p:'<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',                 l:'Percent',      c:'business' },
  'award':          { p:'<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',                                     l:'Award',        c:'business' },
  'trophy':         { p:'<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="18" width="12" height="4"/>',l:'Trophy',c:'business' },
  'bag':            { p:'<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',l:'Shopping Bag',c:'business' },
  'shopping-cart':  { p:'<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>',l:'Cart',c:'business' },
  'package':        { p:'<line x1="16.5" y1="9.4" x2="7.5" y2="4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',l:'Package',c:'business' },
  'gift':           { p:'<polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',l:'Gift',c:'business' },
  'credit-card':    { p:'<rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/>',                                 l:'Credit Card',  c:'business' },
  'target':         { p:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',                                 l:'Target',       c:'business' },
  'trending-up':    { p:'<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',                                           l:'Trending Up',  c:'business' },
  'handshake':      { p:'<path d="M20.42 4.58a5.4 5.4 0 0 0-7.65 0l-.77.78-.77-.78a5.4 5.4 0 0 0-7.65 0C1.46 6.7 1.33 10.28 4 13l8 8 8-8c2.67-2.72 2.54-6.3.42-8.42z"/>',l:'Handshake',c:'business' },
  'rocket':         { p:'<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',l:'Rocket',c:'business' },
  /* ── Communication ── */
  'mail':           { p:'<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',  l:'Mail',         c:'communication' },
  'phone':          { p:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.41 2 2 0 0 1 3.6 1.24h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9a16 16 0 0 0 6.08 6.08l1.87-1.87a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',l:'Phone',c:'communication' },
  'message':        { p:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',                                                     l:'Message',      c:'communication' },
  'message-circle': { p:'<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',l:'Chat',c:'communication' },
  'bell':           { p:'<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',                                l:'Bell',         c:'communication' },
  'megaphone':      { p:'<path d="M3 11l18-5v12L3 13"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',                                                        l:'Megaphone',    c:'communication' },
  'share':          { p:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',l:'Share',c:'communication' },
  'send':           { p:'<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',                                            l:'Send',         c:'communication' },
  'rss':            { p:'<path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/>',                               l:'RSS',          c:'communication' },
  'at-sign':        { p:'<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"/>',                                     l:'At Sign',      c:'communication' },
  'inbox':          { p:'<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',l:'Inbox',c:'communication' },
  /* ── Tech ── */
  'code':           { p:'<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',                                                          l:'Code',         c:'tech' },
  'monitor':        { p:'<rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',l:'Monitor',c:'tech' },
  'smartphone':     { p:'<rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',                             l:'Smartphone',   c:'tech' },
  'tablet':         { p:'<rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',                             l:'Tablet',       c:'tech' },
  'laptop':         { p:'<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',    l:'Laptop',       c:'tech' },
  'wifi':           { p:'<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',l:'WiFi',c:'tech' },
  'database':       { p:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',l:'Database',c:'tech' },
  'cloud':          { p:'<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',                                                                      l:'Cloud',        c:'tech' },
  'cloud-upload':   { p:'<polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/>',l:'Cloud Upload',c:'tech' },
  'lock':           { p:'<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',                                  l:'Lock',         c:'tech' },
  'unlock':         { p:'<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',                                   l:'Unlock',       c:'tech' },
  'shield':         { p:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',                                                                        l:'Shield',       c:'tech' },
  'cpu':            { p:'<rect x="4" y="4" width="16" height="16" rx="2" ry="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>',l:'CPU',c:'tech' },
  'settings':       { p:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',l:'Settings',c:'tech' },
  'tool':           { p:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',l:'Tool',c:'tech' },
  'zap':            { p:'<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',                                                                       l:'Zap / Energy', c:'tech' },
  'server':         { p:'<rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/>',l:'Server',c:'tech' },
  'terminal':       { p:'<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',                                                     l:'Terminal',     c:'tech' },
  'api':            { p:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',l:'Link / API',c:'tech' },
  /* ── People ── */
  'user':           { p:'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',                                           l:'User',         c:'people' },
  'users':          { p:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',l:'Team',c:'people' },
  'user-check':     { p:'<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/>',     l:'User Check',   c:'people' },
  'smile':          { p:'<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>',l:'Smile',c:'people' },
  'thumbs-up':      { p:'<path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>',l:'Thumbs Up',c:'people' },
  'contact':        { p:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 11l-4 4-4-4"/>',                 l:'Contact',      c:'people' },
  /* ── Time ── */
  'clock':          { p:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',                                                           l:'Clock',        c:'time' },
  'calendar':       { p:'<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',l:'Calendar',c:'time' },
  'timer':          { p:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/>',                               l:'Timer',        c:'time' },
  'hourglass':      { p:'<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',l:'Hourglass',c:'time' },
  'alarm':          { p:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/><path d="M6.38 18.7 4 21"/><path d="M17.64 18.67 20 21"/>',l:'Alarm',c:'time' },
  /* ── Location ── */
  'map-pin':        { p:'<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',                                     l:'Map Pin',      c:'location' },
  'home':           { p:'<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',                          l:'Home',         c:'location' },
  'building':       { p:'<rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><path d="M9 22V12h6v10"/><path d="M8 7h.01"/><path d="M16 7h.01"/><path d="M8 11h.01"/><path d="M16 11h.01"/>',l:'Building',c:'location' },
  'globe':          { p:'<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',l:'Globe',c:'location' },
  'compass':        { p:'<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',                     l:'Compass',      c:'location' },
  'navigation':     { p:'<polygon points="3 11 22 2 13 21 11 13 3 11"/>',                                                                                  l:'Navigation',   c:'location' },
  /* ── Media / Creative ── */
  'image':          { p:'<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',l:'Image',       c:'media' },
  'video':          { p:'<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>',                               l:'Video',        c:'media' },
  'play':           { p:'<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',                                                       l:'Play',         c:'media' },
  'camera':         { p:'<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',l:'Camera',      c:'media' },
  'mic':            { p:'<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>',l:'Mic',c:'media' },
  'headphones':     { p:'<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',l:'Headphones',c:'media' },
  'music':          { p:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',                                       l:'Music',        c:'media' },
  'pen':            { p:'<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',                                        l:'Pen',          c:'media' },
  'palette':        { p:'<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8z"/>',l:'Palette',c:'media' },
  'film':           { p:'<rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/>',l:'Film',c:'media' },
  'scissors':       { p:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/>',l:'Scissors',c:'media' },
  /* ── Navigation / Actions ── */
  'arrow-right':    { p:'<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',                                                    l:'Arrow Right',  c:'navigation' },
  'arrow-left':     { p:'<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',                                                     l:'Arrow Left',   c:'navigation' },
  'arrow-up':       { p:'<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',                                                     l:'Arrow Up',     c:'navigation' },
  'arrow-down':     { p:'<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',                                                    l:'Arrow Down',   c:'navigation' },
  'download':       { p:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',l:'Download',  c:'navigation' },
  'upload':         { p:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',l:'Upload',      c:'navigation' },
  'external-link':  { p:'<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',l:'External Link',c:'navigation' },
  'link':           { p:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',l:'Link',c:'navigation' },
  'menu':           { p:'<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',             l:'Menu',         c:'navigation' },
  'chevron-right':  { p:'<polyline points="9 18 15 12 9 6"/>',                                                                                             l:'Chevron Right',c:'navigation' },
  'chevron-down':   { p:'<polyline points="6 9 12 15 18 9"/>',                                                                                             l:'Chevron Down', c:'navigation' },
  'log-out':        { p:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',l:'Log Out',    c:'navigation' },
};

const ICON_CATS = ['all','general','business','communication','tech','people','time','location','media','navigation'];

function ico(type: string, clr = '#ffa42f', sz = 20): string {
  const icon = ICON_MAP[type];
  const paths = icon?.p || '<rect x="3" y="3" width="18" height="18" rx="3"/>';
  const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="${clr}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  const b64 = typeof btoa !== 'undefined' ? btoa(svgStr) : Buffer.from(svgStr).toString('base64');
  return `<img src="data:image/svg+xml;base64,${b64}" width="${sz}" height="${sz}" alt="" style="display:inline-block;vertical-align:middle;" />`;
}

function icoSvg(type: string, clr = '#ffa42f', sz = 20): string {
  const icon = ICON_MAP[type];
  const paths = icon?.p || '<rect x="3" y="3" width="18" height="18" rx="3"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="${clr}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

/**
 * Email-safe inline SVG icon — no external URLs, no data: URIs.
 * Inline SVG renders in Gmail, Yahoo Mail, Apple Mail, Outlook.com (2019+).
 * Works regardless of whether the backend is local or deployed.
 */
function icoEmail(type: string, clr = '#ffa42f', sz = 15): string {
  const paths = ICON_MAP[type]?.p || '<rect x="3" y="3" width="18" height="18" rx="3"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="${clr}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;">${paths}</svg>`;
}

/** Email-safe social badge with inline SVG icon — no external URLs needed */
function socialBadgeEmail(plt: { id: string; url?: string; label?: string }): string {
  const sp = getSP(plt.id);
  const bg = sp.bg.startsWith('linear') ? '#c13584' : sp.bg;
  const href = plt.url || '#';
  const socialIconMap: Record<string, string> = {
    facebook:'globe', twitter:'send', instagram:'camera', linkedin:'briefcase',
    youtube:'video', tiktok:'play', pinterest:'image', snapchat:'smile',
    whatsapp:'message-circle', telegram:'send', github:'code', dribbble:'palette',
    behance:'pen', medium:'edit', reddit:'message', discord:'message-circle',
    website:'globe', email:'mail', phone:'phone',
  };
  const iconKey = socialIconMap[plt.id] || 'globe';
  const paths = ICON_MAP[iconKey]?.p || '<circle cx="12" cy="12" r="10"/>';
  return `<a href="${href}" style="display:inline-block;text-decoration:none;margin:0 3px;"><table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr><td style="width:28px;height:28px;background:${bg};border-radius:6px;text-align:center;vertical-align:middle;"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:7px auto;">${paths}</svg></td></tr></table></a>`;
}

/* ─── Email HTML helpers ─── */
const CSS = `*{margin:0;padding:0;box-sizing:border-box;}body{background:#f1f3f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;}table{border-collapse:collapse;}`;

function wrap(rows: string): string {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><style>${CSS}</style></head><body>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f1f3f8;min-height:100vh;">
<tr><td align="center" style="padding:32px 16px;">
<table cellpadding="0" cellspacing="0" border="0" width="600" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 32px rgba(0,0,0,0.08);">
${rows}</table></td></tr></table></body></html>`;
}

function bMark(dark = false): string {
  const hBg = dark ? '#ffa42f' : '#080f2c';
  const hC  = dark ? '#080f2c' : '#fff';
  const nC  = dark ? '#fff' : '#080f2c';
  const sC  = dark ? 'rgba(255,255,255,0.4)' : '#94a3b8';
  return `<table cellpadding="0" cellspacing="0" border="0" style="display:inline-table;"><tr>
    <td><div style="width:32px;height:32px;background:${hBg};border-radius:6px;text-align:center;line-height:32px;font-size:16px;font-weight:900;color:${hC};font-family:Georgia,serif;">H</div></td>
    <td style="padding-left:8px;vertical-align:middle;">
      <div style="font-size:15px;font-weight:900;color:${nC};font-family:Arial,sans-serif;line-height:1.1;">Haftusaar</div>
      <div style="font-size:9px;color:${sC};font-family:Arial,sans-serif;">Digital Agency</div>
    </td></tr></table>`;
}

const _FB=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12" height="12" fill="white"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>`;
const _IG=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12" height="12" fill="white"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>`;
const _LI=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12" height="12" fill="white"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>`;
const _X =`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12" height="12" fill="white"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`;
const _YT=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12" height="12" fill="white"><path d="M23.495 6.205a3.007 3.007 0 00-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 00.527 6.205a31.247 31.247 0 00-.522 5.805 31.247 31.247 0 00.522 5.783 3.007 3.007 0 002.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 002.088-2.088 31.247 31.247 0 00.5-5.783 31.247 31.247 0 00-.5-5.805zM9.609 15.601V8.408l6.264 3.602z"/></svg>`;
const _WA=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12" height="12" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>`;
const _TT=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12" height="12" fill="white"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>`;
const _PT=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12" height="12" fill="white"><path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 01.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12.017 24c6.624 0 11.99-5.367 11.99-11.987C24.007 5.367 18.641.029 12.017.029z"/></svg>`;
const _TG=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12" height="12" fill="white"><path d="M11.944 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0a12 12 0 00-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 01.171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>`;
const _SC=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12" height="12" fill="white"><path d="M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.498 4.591l.002.029c.016.251.024.508.024.772 0 .625-.086 1.225-.243 1.79.08.053.166.103.261.149.433.213.995.454 1.5.657.3.12.6.24.888.373.993.474 1.523 1.119 1.523 1.869v.039c0 1.023-.963 1.839-2.148 1.839-.066 0-.147-.006-.294-.018-.473-.042-.978-.124-1.451-.208a25.95 25.95 0 00-.41-.067c-.05.25-.107.5-.17.75-.083.34-.194.67-.334.99-.14.32-.3.63-.48.93-.18.3-.38.59-.59.87-.21.28-.44.55-.69.8-.25.25-.52.48-.81.69-.29.21-.6.4-.92.57-.33.17-.67.32-1.03.44-.36.13-.73.23-1.11.3-.38.07-.77.11-1.17.11h-.03c-.39 0-.78-.04-1.16-.11-.38-.07-.75-.17-1.11-.3-.36-.12-.7-.27-1.03-.44-.32-.17-.63-.36-.92-.57-.29-.21-.56-.44-.81-.69-.25-.25-.48-.52-.69-.8-.21-.28-.41-.57-.59-.87-.18-.3-.34-.61-.48-.93-.14-.32-.25-.65-.334-.99-.062-.25-.12-.5-.17-.75l-.41.067c-.474.084-.979.166-1.451.208-.147.012-.228.018-.294.018-1.185 0-2.148-.816-2.148-1.839v-.039c0-.749.529-1.395 1.524-1.869.288-.133.588-.253.888-.373.505-.203 1.067-.444 1.5-.657.096-.046.181-.096.261-.149a6.43 6.43 0 01-.243-1.79c0-.264.008-.521.024-.772l.002-.029c.095-1.372-.031-3.398.498-4.591C7.859 1.07 11.216.793 12.206.793z"/></svg>`;

/* ─── Social platform registry ─── */
interface SocialPlatform { id: string; label: string; svg: string; bg: string; }
const SOCIAL_PLATFORMS: SocialPlatform[] = [
  { id:'facebook',  label:'Facebook',    svg:_FB, bg:'#1877f2' },
  { id:'instagram', label:'Instagram',   svg:_IG, bg:'linear-gradient(135deg,#f09433,#dc2743,#bc1888)' },
  { id:'linkedin',  label:'LinkedIn',    svg:_LI, bg:'#0a66c2' },
  { id:'twitter',   label:'X (Twitter)', svg:_X,  bg:'#111111' },
  { id:'youtube',   label:'YouTube',     svg:_YT, bg:'#ff0000' },
  { id:'whatsapp',  label:'WhatsApp',    svg:_WA, bg:'#25d366' },
  { id:'tiktok',    label:'TikTok',      svg:_TT, bg:'#010101' },
  { id:'pinterest', label:'Pinterest',   svg:_PT, bg:'#e60023' },
  { id:'telegram',  label:'Telegram',    svg:_TG, bg:'#26a5e4' },
  { id:'snapchat',  label:'Snapchat',    svg:_SC, bg:'#fffc00' },
];
function getSP(id: string): SocialPlatform {
  return SOCIAL_PLATFORMS.find(x=>x.id===id) || SOCIAL_PLATFORMS[0];
}

function footerHtml(p?: Record<string,any>): string {
  const yr = new Date().getFullYear();
  const bg = p?.bg || '#080f2c';
  const acc = p?.accentColor || '#ffa42f';
  const cName = p?.companyName || 'Haftusaar';
  const cTag = p?.companyTagline || 'Digital Agency';
  const logoUrl = p?.logoUrl || '';
  const logoH = p?.logoH || 28;
  const showSocials = p?.showSocials !== false;
  const showColumns = p?.showColumns !== false;
  const col1Title = p?.col1Title || 'Services';
  const col1Items = (p?.col1Items || 'Web Design\nDevelopment\nE-Commerce\nBranding\nSEO & SMM\nPPC Ads').split('\n').filter(Boolean);
  const col2Title = p?.col2Title || 'Contact';
  const col3Title = p?.col3Title || 'Rating';
  const phone = p?.phone || BRAND.phone;
  const email = p?.email || BRAND.email;
  const address = p?.address || BRAND.address;
  const rating = p?.rating || BRAND.rating;
  const reviews = p?.reviews || BRAND.reviews;
  const websiteLabel = p?.websiteLabel || 'Visit Website';
  const websiteUrl = p?.websiteUrl || BRAND.website;
  const copyright = (p?.copyright || `© {year} ${cName}. All rights reserved.`).replace('{year}', String(yr));
  const showUnsubscribe = p?.showUnsubscribe !== false;

  const logoHtml = logoUrl
    ? `<img src="${logoUrl}" alt="${cName}" height="${logoH}" style="display:block;height:${logoH}px;width:auto;border:0;"/>`
    : `<table cellpadding="0" cellspacing="0" border="0"><tr><td style="width:26px;height:26px;background:${acc};border-radius:5px;text-align:center;line-height:26px;font-size:12px;font-weight:900;color:#080f2c;font-family:Georgia,serif;">${cName.charAt(0)}</td><td style="padding-left:7px;vertical-align:middle;"><div style="font-size:12px;font-weight:900;color:#fff;font-family:Arial,sans-serif;">${cName}</div><div style="font-size:8px;color:rgba(255,255,255,0.35);font-family:Arial,sans-serif;">${cTag}</div></td></tr></table>`;

  const rawSocial: any[] = Array.isArray(p?.socialPlatforms) ? p.socialPlatforms : [];
  const socialLinks = rawSocial.map((plt: any) => { const sp = getSP(plt.id); return { url: plt.url||'#', s: sp.svg, bg: sp.bg }; });

  return `<table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${bg};">
  <tr><td style="padding:26px 36px 20px;border-bottom:1px solid rgba(255,255,255,0.07);">
    <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      <td style="vertical-align:middle;">${logoHtml}</td>
      ${showSocials && rawSocial.length ? `<td style="text-align:right;vertical-align:middle;">${rawSocial.map((plt:any)=>socialBadgeEmail(plt)).join('')}</td>` : ''}
    </tr></table>
  </td></tr>
  ${showColumns ? `<tr><td style="padding:16px 36px;">
    <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      <td style="vertical-align:top;width:34%;padding-right:12px;">
        <div style="font-size:8px;font-weight:700;color:${acc};text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:6px;">${col1Title}</div>
        ${col1Items.map((s:string)=>`<div style="font-size:10px;color:rgba(255,255,255,0.28);padding:1.5px 0;font-family:Arial,sans-serif;">${s}</div>`).join('')}
      </td>
      <td style="vertical-align:top;width:34%;padding-right:12px;">
        <div style="font-size:8px;font-weight:700;color:${acc};text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:6px;">${col2Title}</div>
        <div style="font-size:10px;color:rgba(255,255,255,0.28);line-height:2;font-family:Arial,sans-serif;">${phone}<br/>${email}<br/>${address}</div>
      </td>
      <td style="vertical-align:top;width:32%;text-align:center;">
        <div style="font-size:8px;font-weight:700;color:${acc};text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:6px;">${col3Title}</div>
        <div style="font-size:22px;font-weight:900;color:#fff;font-family:Arial,sans-serif;">${rating}</div>
        <div style="font-size:10px;color:rgba(255,255,255,0.22);font-family:Arial,sans-serif;">${reviews} reviews</div>
        <div style="margin-top:8px;"><a href="${websiteUrl}" style="display:inline-block;padding:6px 13px;background:${acc};border-radius:5px;font-size:10px;font-weight:700;color:#080f2c;text-decoration:none;font-family:Arial,sans-serif;">${websiteLabel} →</a></div>
      </td>
    </tr></table>
  </td></tr>` : ''}
  <tr><td style="padding:10px 36px;border-top:1px solid rgba(255,255,255,0.04);text-align:center;">
    <span style="font-size:9px;color:rgba(255,255,255,0.15);font-family:Arial,sans-serif;">${copyright}</span>
    ${showUnsubscribe ? `&nbsp;·&nbsp;<a href="#" style="font-size:9px;color:rgba(255,255,255,0.2);text-decoration:none;font-family:Arial,sans-serif;">Unsubscribe</a>` : ''}
  </td></tr></table>`;
}

/* ─── Block → Email HTML ─── */
function blockToHtml(b: Block): string {
  const p = b.props;
  const BGMAP: Record<string,string> = {
    dark:   'linear-gradient(135deg,#080f2c 0%,#1a1060 55%,#2a1575 100%)',
    orange: 'linear-gradient(135deg,#ffa42f 0%,#ff7a00 100%)',
    green:  'linear-gradient(135deg,#07c07e 0%,#059669 100%)',
    red:    'linear-gradient(135deg,#fd3246 0%,#c0152a 100%)',
  };
  const VMAP: Record<string,{bg:string;clr:string;border:string}> = {
    primary:   { bg:'#ffa42f',      clr:'#080f2c', border:'none' },
    secondary: { bg:'#080f2c',      clr:'#fff',    border:'none' },
    outline:   { bg:'transparent',  clr:'#080f2c', border:'2px solid #080f2c' },
  };
  const SBG  = ['#fff7ed','#f0fdf4','#eff6ff','#fdf4ff','#fff1f2','#f0fdfa'];
  const SCLR = ['#ea580c','#16a34a','#2563eb','#9333ea','#dc2626','#0d9488'];
  const ICONS= ['check','clock','zap','globe'];

  switch(b.type) {
    case 'header': {
      const hLogoH  = p.logoH || 28;
      const hLogoW  = p.logoUrl ? 'auto' : 140;
      const hBorderColor = p.borderColor || '#ffa42f';
      const hBorderW = p.borderW || 2;
      const logoHtml = p.logoUrl
        ? `<img src="${p.logoUrl}" alt="${BRAND.name}" height="${hLogoH}" style="display:block;height:${hLogoH}px;width:auto;border:0;" />`
        : bMark(false);
      const tagline = p.customTagline || BRAND.tagline;
      const taglineColor = p.taglineColor || '#94a3b8';
      const taglineSize = p.taglineSize || 9;
      return `<tr><td style="padding:16px 36px;background:${p.headerBg||'#fff'};border-bottom:${hBorderW}px solid ${hBorderColor};">
        <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
          <td style="vertical-align:middle;">${logoHtml}</td>
          ${p.showTagline?`<td style="text-align:right;font-size:${taglineSize}px;color:${taglineColor};font-family:Arial,sans-serif;max-width:220px;">${tagline}</td>`:''}
        </tr></table></td></tr>`;
    }

    case 'hero': {
      const isDark = p.bg==='dark';
      const tc = isDark ? '#fff' : (p.bg==='orange' ? '#080f2c' : '#fff');
      const sc = isDark ? 'rgba(255,255,255,0.55)' : (p.bg==='orange' ? 'rgba(8,15,44,0.65)' : 'rgba(255,255,255,0.75)');
      return `<tr><td style="background:${BGMAP[p.bg]||BGMAP.dark};padding:48px 36px;">
        ${p.pill?`<div style="display:inline-block;padding:4px 14px;background:rgba(255,255,255,0.13);border:1px solid rgba(255,255,255,0.22);border-radius:20px;font-size:9px;font-weight:700;color:${tc};letter-spacing:0.14em;text-transform:uppercase;font-family:Arial,sans-serif;margin-bottom:16px;">${p.pill}</div><br/>`:''}
        <div style="font-size:30px;font-weight:900;color:${tc};line-height:1.2;letter-spacing:-0.5px;font-family:Arial,sans-serif;margin-bottom:12px;">${p.title||''}</div>
        <div style="font-size:14px;color:${sc};line-height:1.8;font-family:Arial,sans-serif;">${p.subtitle||''}</div>
      </td></tr>`;
    }

    case 'text': return `<tr><td style="padding:${p.paddingV||24}px ${p.paddingH||36}px;">
      <div style="font-size:${p.size||14}px;color:${p.color||'#374151'};line-height:${p.lineHeight||1.9};font-weight:${p.fontWeight||400};font-family:Arial,sans-serif;text-align:${p.align||'left'};">${p.html||''}</div>
    </td></tr>`;

    case 'button': {
      const isCustom = p.variant==='custom';
      const v = isCustom ? { bg: p.customBg||'#ffa42f', clr: p.customColor||'#080f2c', border:'none' } : (VMAP[p.variant||'primary'] || VMAP.primary);
      const radius = p.radius ?? 9;
      const fSize = p.fontSize || 14;
      const label = `${p.label||'Get Started'}${p.showArrow!==false?' →':''}`;
      const shadow = p.shadow && p.shadow!=='none' ? `;box-shadow:${p.shadow}` : '';
      const displayStyle = p.fullWidth ? 'display:block;text-align:center;' : `display:inline-block;`;
      return `<tr><td style="padding:4px 36px 24px;text-align:${p.align||'left'};">
        <a href="${p.url||'#'}" style="${displayStyle}padding:14px 34px;background:${v.bg};color:${v.clr};border:${v.border};text-decoration:none;border-radius:${radius}px;font-size:${fSize}px;font-weight:800;font-family:Arial,sans-serif;letter-spacing:-0.01em${shadow};">${label}</a>
      </td></tr>`;
    }

    case 'divider': return `<tr><td style="padding:${p.margin||16}px 36px;"><div style="height:1px;background:${p.color||'#e2e8f0'};"></div></td></tr>`;
    case 'spacer':  return `<tr><td style="height:${p.height||24}px;line-height:${p.height||24}px;font-size:1px;">&nbsp;</td></tr>`;

    case 'services': {
      const svcItems = (Array.isArray(p.items) && p.items.length) ? p.items : SERVICES;
      return `<tr><td style="padding:32px 36px;background:#f8fafc;">
      ${p.showTitle!==false?`<div style="text-align:center;font-size:9px;font-weight:700;color:#ffa42f;text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:5px;">What We Offer</div>
      <div style="text-align:center;font-size:21px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:18px;">${p.title||'Our Services'}</div>`:''}
      <table cellpadding="0" cellspacing="0" border="0" width="100%">
        ${[0,3].map(start=>`<tr>${svcItems.slice(start,start+3).map((s:any,i:number)=>{
          const idx=start+i;
          return `<td width="33%" style="padding:4px;vertical-align:top;">
            <div style="background:#fff;border-radius:10px;padding:14px 12px;border:1px solid #e2e8f0;border-top:3px solid ${SCLR[idx]};">
              <div style="width:32px;height:32px;background:${SBG[idx]};border-radius:7px;margin-bottom:8px;text-align:center;line-height:32px;">${icoEmail(s.icon,SCLR[idx],15)}</div>
              <div style="font-size:11px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:2px;">${s.title}</div>
              <div style="font-size:10px;color:#94a3b8;font-family:Arial,sans-serif;">${s.desc}</div>
            </div></td>`;}).join('')}</tr>`).join('')}
      </table></td></tr>`;
    }

    case 'stats': {
      const items: string[] = Array.isArray(p.items)?p.items:(p.items?String(p.items).split('\n').filter(Boolean):['No Hidden Fees','On-Time Delivery','24/7 Support','500+ Projects']);
      return `<tr><td style="background:${p.bg||'#ffa42f'};padding:18px 36px;">
        <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
          ${items.map((item,i)=>`<td style="text-align:center;"><table cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr>
            <td style="padding-right:5px;">${icoEmail(ICONS[i%4],p.textColor||'#080f2c',12)}</td>
            <td style="font-size:11px;font-weight:700;color:${p.textColor||'#080f2c'};font-family:Arial,sans-serif;white-space:nowrap;">${item}</td>
          </tr></table></td>`).join('')}
        </tr></table></td></tr>`;
    }

    case 'two-col': return `<tr><td style="padding:24px 36px;background:${p.bg||'#ffffff'};">
      <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
        <td width="47%" style="vertical-align:top;padding-right:14px;border-right:1px solid ${p.dividerColor||'#e2e8f0'};">
          <div style="font-size:${p.fontSize||13}px;color:${p.textColor||'#374151'};line-height:1.85;font-family:Arial,sans-serif;">${p.left||''}</div>
        </td>
        <td width="6%"></td>
        <td width="47%" style="vertical-align:top;padding-left:14px;">
          <div style="font-size:${p.fontSize||13}px;color:${p.textColor||'#374151'};line-height:1.85;font-family:Arial,sans-serif;">${p.right||''}</div>
        </td>
      </tr></table></td></tr>`;

    case 'image': return `<tr><td style="padding:8px 36px 24px;text-align:${p.align||'center'};">
      ${p.url
        ? `<img src="${p.url}" alt="${p.alt||''}" style="max-width:100%;height:auto;border-radius:${p.radius||8}px;display:inline-block;"/>`
        : `<div style="width:100%;height:180px;background:linear-gradient(135deg,#f0f4f8,#e2e8f0);border-radius:${p.radius||8}px;display:flex;align-items:center;justify-content:center;border:1.5px dashed #cbd5e1;">
            <div style="text-align:center;color:#94a3b8;font-family:Arial,sans-serif;">
              <div style="font-size:28px;margin-bottom:8px;">📷</div>
              <div style="font-size:11px;font-weight:600;">Add image URL in Properties</div>
            </div>
          </div>`
      }
      ${p.caption?`<div style="font-size:11px;color:#94a3b8;text-align:center;margin-top:8px;font-family:Arial,sans-serif;">${p.caption}</div>`:''}
    </td></tr>`;

    case 'callout': {
      const iconSvg = icoEmail(p.icon||'check', '#fff', 16);
      return `<tr><td style="padding:8px 36px 20px;">
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${p.bg||'#fff7ed'};border-left:4px solid ${p.accent||'#ffa42f'};border-radius:0 10px 10px 0;">
          <tr>
            <td width="52" style="padding:18px 0 18px 18px;vertical-align:top;">
              <div style="width:34px;height:34px;background:${p.accent||'#ffa42f'};border-radius:8px;display:flex;align-items:center;justify-content:center;">${iconSvg}</div>
            </td>
            <td style="padding:18px 18px 18px 12px;vertical-align:top;">
              ${p.title?`<div style="font-size:14px;font-weight:700;color:${p.titleColor||'#080f2c'};margin-bottom:6px;font-family:Arial,sans-serif;">${p.title}</div>`:''}
              <div style="font-size:13px;color:${p.textColor||'#6b7280'};line-height:1.75;font-family:Arial,sans-serif;">${p.text||''}</div>
            </td>
          </tr>
        </table>
      </td></tr>`;
    }

    case 'testimonial': {
      const name = p.name||'Client Name';
      const initials = name.split(' ').map((n: string)=>n[0]).join('').slice(0,2).toUpperCase();
      return `<tr><td style="padding:8px 36px 28px;background:${p.bg||'#f8fafc'};">
        <div style="background:${p.cardBg||'#ffffff'};border-radius:14px;padding:26px;border:1px solid ${p.borderColor||'#e2e8f0'};box-shadow:0 2px 12px rgba(0,0,0,0.04);">
          <div style="font-size:48px;color:${p.quoteMarkColor||'#e2e8f0'};line-height:1;font-family:Georgia,serif;">&ldquo;</div>
          <div style="font-size:14px;color:${p.quoteColor||'#374151'};line-height:1.9;font-style:italic;font-family:Arial,sans-serif;margin-top:-8px;">${p.quote||''}</div>
          <div style="margin-top:18px;display:flex;align-items:center;gap:12px;padding-top:16px;border-top:1px solid ${p.borderColor||'#e2e8f0'};">
            <div style="width:40px;height:40px;background:${p.avatarColor||'#7c3aed'};border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;color:#fff;font-family:Arial,sans-serif;flex-shrink:0;">${initials}</div>
            <div>
              <div style="font-size:13px;font-weight:700;color:${p.nameColor||'#0f0f1a'};font-family:Arial,sans-serif;">${name}</div>
              <div style="font-size:11px;color:${p.roleColor||'#94a3b8'};font-family:Arial,sans-serif;">${p.role||'Client'}</div>
            </div>
          </div>
        </div>
      </td></tr>`;
    }

    case 'cta-section': return `<tr><td style="padding:0;">
      <table cellpadding="0" cellspacing="0" border="0" width="100%">
        <tr><td style="background:${p.bg||'linear-gradient(135deg,#080f2c 0%,#1a1060 100%)'};padding:48px 36px;text-align:center;">
          ${p.pill?`<div style="display:inline-block;padding:4px 16px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.18);border-radius:20px;font-size:9px;font-weight:700;color:${p.titleColor||'#fff'};letter-spacing:0.14em;text-transform:uppercase;font-family:Arial,sans-serif;margin-bottom:16px;">${p.pill}</div><br/>`:''}
          <div style="font-size:26px;font-weight:900;color:${p.titleColor||'#fff'};line-height:1.2;letter-spacing:-0.5px;font-family:Arial,sans-serif;margin-bottom:12px;">${p.title||''}</div>
          <div style="font-size:13px;color:${p.subtitleColor||'rgba(255,255,255,0.65)'};line-height:1.8;font-family:Arial,sans-serif;margin-bottom:28px;">${p.subtitle||''}</div>
          <a href="${p.url||'{{action_url}}'}" style="display:inline-block;padding:15px 38px;background:${p.btnBg||'#ffa42f'};color:${p.btnColor||'#080f2c'};text-decoration:none;border-radius:9px;font-size:15px;font-weight:800;font-family:Arial,sans-serif;">${p.btnLabel||'Get Started'} →</a>
        </td></tr>
      </table>
    </td></tr>`;

    case 'pricing': {
      const p1f = (p.plan1Features||'').split('\n').filter(Boolean);
      const p2f = (p.plan2Features||'').split('\n').filter(Boolean);
      const isH1 = p.highlight==='plan1', isH2 = p.highlight==='plan2';
      const planCard = (name:string, price:string, orig:string, feats:string[], isH:boolean, btnLabel:string, btnUrl:string) =>
        `<div style="background:${isH?(p.highlightCardBg||'linear-gradient(135deg,#080f2c,#1a1060)'):(p.normalCardBg||'#ffffff')};border-radius:12px;padding:22px;border:${isH?'none':'1px solid #e2e8f0'};${isH?'box-shadow:0 8px 32px rgba(8,15,44,0.25);':''}">
          ${isH?`<div style="display:inline-block;padding:3px 10px;background:${p.accentColor||'#ffa42f'};border-radius:20px;font-size:9px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:8px;">Popular</div><br/>`:''}
          <div style="font-size:12px;font-weight:700;color:${isH?'rgba(255,255,255,0.55)':(p.titleColor||'#080f2c')};font-family:Arial,sans-serif;margin-bottom:6px;">${name}</div>
          <div style="font-size:28px;font-weight:900;color:${isH?(p.accentColor||'#ffa42f'):(p.titleColor||'#080f2c')};font-family:Arial,sans-serif;line-height:1;">${price}</div>
          ${orig?`<div style="font-size:11px;color:${isH?'rgba(255,255,255,0.35)':'#94a3b8'};text-decoration:line-through;margin-bottom:6px;font-family:Arial,sans-serif;">${orig}</div>`:''}
          <div style="height:1px;background:${isH?'rgba(255,255,255,0.1)':'#f1f5f9'};margin:12px 0;"></div>
          ${feats.map((f:string)=>`<div style="font-size:11px;color:${isH?'rgba(255,255,255,0.7)':'#374151'};padding:3px 0;font-family:Arial,sans-serif;">✓ ${f}</div>`).join('')}
          <div style="margin-top:16px;"><a href="${btnUrl||BRAND.website}" style="display:block;text-align:center;padding:11px;background:${isH?(p.accentColor||'#ffa42f'):'#080f2c'};color:${isH?'#080f2c':'#fff'};text-decoration:none;border-radius:8px;font-size:12px;font-weight:700;font-family:Arial,sans-serif;">${btnLabel||'Get '+name+' →'}</a></div>
        </div>`;
      return `<tr><td style="padding:28px 36px;background:${p.bg||'#f8fafc'};">
        <div style="text-align:center;font-size:9px;font-weight:700;color:${p.accentColor||'#ffa42f'};text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:6px;">Pricing</div>
        <div style="text-align:center;font-size:21px;font-weight:800;color:${p.titleColor||'#080f2c'};font-family:Arial,sans-serif;margin-bottom:4px;">${p.title||'Simple, Transparent Pricing'}</div>
        <div style="text-align:center;font-size:12px;color:#94a3b8;font-family:Arial,sans-serif;margin-bottom:22px;">${p.subtitle||''}</div>
        <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
          <td width="48%" style="vertical-align:top;">${planCard(p.plan1Name||'Startup',p.plan1Price||'₹8,499',p.plan1Orig||'',p1f,isH1,p.plan1BtnLabel||'',p.plan1BtnUrl||'')}</td>
          <td width="4%"></td>
          <td width="48%" style="vertical-align:top;">${planCard(p.plan2Name||'Business',p.plan2Price||'₹15,999',p.plan2Orig||'',p2f,isH2,p.plan2BtnLabel||'',p.plan2BtnUrl||'')}</td>
        </tr></table>
      </td></tr>`;
    }

    case 'icon-features': {
      const iItems = Array.isArray(p.items)?p.items:[{icon:'check',heading:'Transparent',desc:'Zero hidden costs.'}];
      const iColors=['#ffa42f','#7c3aed','#16a34a','#3b82f6','#dc2626','#0d9488'];
      const iBgs=['#fff7ed','#f5f3ff','#f0fdf4','#eff6ff','#fff1f2','#f0fdfa'];
      return `<tr><td style="padding:28px 36px;background:${p.bg||'#ffffff'};">
        <div style="text-align:center;font-size:20px;font-weight:800;color:${p.titleColor||'#080f2c'};font-family:Arial,sans-serif;margin-bottom:20px;">${p.title||'Why Choose Us'}</div>
        <table cellpadding="0" cellspacing="0" border="0" width="100%">
          ${iItems.map((item:any,i:number)=>`<tr>
            <td width="54" style="vertical-align:top;padding:0 14px 16px 0;">
              <div style="width:40px;height:40px;background:${iBgs[i%iBgs.length]};border-radius:10px;text-align:center;line-height:40px;">${icoEmail(item.icon||'check',item.iconColor||iColors[i%iColors.length],18)}</div>
            </td>
            <td style="vertical-align:top;padding-bottom:16px;">
              <div style="font-size:13px;font-weight:700;color:${p.titleColor||'#080f2c'};font-family:Arial,sans-serif;margin-bottom:3px;">${item.heading||''}</div>
              <div style="font-size:12px;color:${p.descColor||'#6b7280'};font-family:Arial,sans-serif;line-height:1.6;">${item.desc||''}</div>
            </td>
          </tr>`).join('')}
        </table>
      </td></tr>`;
    }

    case 'social': {
      const plats: any[] = Array.isArray(p.platforms) ? p.platforms : [];
      return `<tr><td style="background:${p.bg||'#080f2c'};padding:24px 36px;text-align:center;">
        <div style="font-size:13px;font-weight:700;color:${p.textColor||'#ffffff'};font-family:Arial,sans-serif;margin-bottom:16px;">${p.heading||'Follow us on social media'}</div>
        <table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr>
          ${plats.map(plt=>{const sp=getSP(plt.id);const bg=sp.bg.startsWith('linear')?'#c13584':sp.bg;return `<td style="padding:0 5px;"><a href="${plt.url||'#'}" style="display:inline-block;text-decoration:none;"><table cellpadding="0" cellspacing="0" border="0"><tr><td style="width:28px;height:28px;background:${bg};border-radius:6px;text-align:center;vertical-align:middle;font-size:14px;font-weight:900;color:#ffffff;font-family:Arial,sans-serif;line-height:28px;">${(sp.label||plt.id).charAt(0).toUpperCase()}</td><td style="padding-left:7px;vertical-align:middle;font-size:11px;font-weight:600;color:#fff;font-family:Arial,sans-serif;white-space:nowrap;">${plt.label||sp.label}</td></tr></table></a></td>`;}).join('')}
        </tr></table>
      </td></tr>`;
    }

    case 'signature': {
      const sigName = p.senderName||'{{sender_name}}';
      const sigInit = sigName.replace(/[{}]/g,'').trim().split(' ').map((n:string)=>n[0]||'').join('').slice(0,2).toUpperCase()||'HS';
      return `<tr><td style="padding:16px 36px 28px;">
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${p.cardBg||'#f8fafc'};border-radius:12px;border:1px solid ${p.cardBorder||'#e2e8f0'};">
          <tr>
            ${p.showAvatar!==false?`<td width="62" style="padding:18px 0 18px 18px;vertical-align:top;"><div style="width:44px;height:44px;background:${p.avatarColor||'#ffa42f'};border-radius:50%;text-align:center;line-height:44px;font-size:16px;font-weight:700;color:#fff;font-family:Arial,sans-serif;">${sigInit}</div></td>`:''}
            <td style="padding:18px;vertical-align:top;">
              <div style="font-size:14px;font-weight:700;color:${p.nameColor||'#080f2c'};font-family:Arial,sans-serif;">${sigName}</div>
              <div style="font-size:11px;color:${p.roleColor||'#ffa42f'};font-weight:600;font-family:Arial,sans-serif;margin-bottom:8px;">${p.senderRole||'Digital Growth Specialist'} ${p.companyLabel||'· Haftusaar'}</div>
              <div style="font-size:11px;color:${p.contactColor||'#6b7280'};font-family:Arial,sans-serif;line-height:1.9;">
                <a href="mailto:${p.senderEmail||BRAND.email}" style="color:${p.contactColor||'#6b7280'};text-decoration:none;">${p.senderEmail||BRAND.email}</a><br/>
                ${p.senderPhone||BRAND.phone}
              </div>
              ${p.showSocials&&Array.isArray(p.socialPlatforms)&&p.socialPlatforms.length?`<div style="margin-top:10px;border-top:1px solid ${p.cardBorder||'#e2e8f0'};padding-top:10px;">${p.socialPlatforms.map((plt:any)=>socialBadgeEmail(plt)).join('')}</div>`:''}
            </td>
          </tr>
        </table>
      </td></tr>`;
    }

    case 'video': return `<tr><td style="padding:8px 36px 24px;">
      <div style="position:relative;border-radius:12px;overflow:hidden;">
        ${p.thumbnailUrl?`<img src="${p.thumbnailUrl}" alt="Video" style="width:100%;display:block;height:220px;object-fit:cover;"/>`:`<div style="height:220px;background:linear-gradient(135deg,#080f2c,#1a1060);"></div>`}
        <div style="position:absolute;inset:0;background:rgba(0,0,0,${p.overlayOpacity||0.35});display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;">
          <a href="${p.videoUrl||'{{video_url}}'}" style="display:flex;flex-direction:column;align-items:center;gap:12px;text-decoration:none;">
            <div style="width:62px;height:62px;background:rgba(255,255,255,0.18);border:2px solid rgba(255,255,255,0.5);border-radius:50%;display:flex;align-items:center;justify-content:center;">
              <div style="width:0;height:0;border-top:12px solid transparent;border-bottom:12px solid transparent;border-left:20px solid #fff;margin-left:5px;"></div>
            </div>
            <div style="text-align:center;">
              <div style="font-size:15px;font-weight:700;color:${p.titleColor||'#ffffff'};font-family:Arial,sans-serif;">${p.title||'Watch Our Introduction'}</div>
              ${p.duration?`<div style="font-size:11px;color:rgba(255,255,255,0.6);font-family:Arial,sans-serif;margin-top:4px;">${p.duration}</div>`:''}
            </div>
          </a>
        </div>
      </div>
    </td></tr>`;

    case 'list': {
      const listItems = (p.items||'').split('\n').filter(Boolean);
      const isBullet = (p.style||'bullet')==='bullet';
      return `<tr><td style="padding:${p.paddingV||16}px ${p.paddingH||36}px 24px;background:${p.bg||'#ffffff'};">
        ${listItems.map((item:string,i:number)=>`<table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:9px;"><tr>
          <td width="26" style="vertical-align:top;padding-top:1px;">
            <div style="width:20px;height:20px;background:${p.accentColor||'#ffa42f'}22;border-radius:50%;text-align:center;line-height:20px;font-size:11px;font-weight:700;color:${p.accentColor||'#ffa42f'};font-family:Arial,sans-serif;">${isBullet?'•':i+1}</div>
          </td>
          <td style="padding-left:8px;font-size:13px;color:${p.color||'#374151'};font-family:Arial,sans-serif;line-height:1.7;">${item}</td>
        </tr></table>`).join('')}
      </td></tr>`;
    }

    case 'faq': {
      const faqItems = Array.isArray(p.items) ? p.items : [];
      return `<tr><td style="padding:28px 36px;background:${p.bg||'#f8fafc'};">
        <div style="text-align:center;font-size:9px;font-weight:700;color:${p.accentColor||'#ffa42f'};text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:6px;">FAQ</div>
        <div style="font-size:20px;font-weight:800;color:${p.headingColor||'#080f2c'};font-family:Arial,sans-serif;text-align:center;margin-bottom:22px;">${p.heading||'Frequently Asked Questions'}</div>
        ${faqItems.map((item:any,i:number)=>`
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:10px;">
          <tr><td style="background:${p.cardBg||'#ffffff'};border-radius:10px;border:1px solid #e2e8f0;${i===0?`border-top:3px solid ${p.accentColor||'#ffa42f'};`:''}overflow:hidden;">
            <div style="padding:14px 18px;font-size:13px;font-weight:700;color:${p.headingColor||'#080f2c'};font-family:Arial,sans-serif;display:flex;justify-content:space-between;align-items:center;">
              <span>${item.q||''}</span>
              <span style="color:${p.accentColor||'#ffa42f'};font-size:16px;font-weight:400;margin-left:12px;flex-shrink:0;">▾</span>
            </div>
            <div style="padding:0 18px 14px;font-size:12px;color:${p.answerColor||'#6b7280'};line-height:1.75;font-family:Arial,sans-serif;border-top:1px solid #f1f5f9;">${item.a||''}</div>
          </td></tr>
        </table>`).join('')}
      </td></tr>`;
    }

    case 'timeline': {
      const tlItems = Array.isArray(p.items) ? p.items : [];
      return `<tr><td style="padding:28px 36px;background:${p.bg||'#ffffff'};">
        <div style="font-size:20px;font-weight:800;color:${p.headingColor||'#080f2c'};font-family:Arial,sans-serif;text-align:center;margin-bottom:24px;">${p.heading||'Our Process'}</div>
        ${tlItems.map((item:any,i:number)=>`
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:14px;">
          <tr>
            <td width="52" style="vertical-align:top;padding-top:2px;">
              <div style="width:40px;height:40px;background:${p.accentColor||'#ffa42f'};border-radius:10px;text-align:center;line-height:40px;font-size:13px;font-weight:900;color:${p.stepNumColor||'#080f2c'};font-family:Arial,sans-serif;">${item.step||String(i+1).padStart(2,'0')}</div>
              ${i<tlItems.length-1?`<div style="width:2px;height:20px;background:${p.lineColor||'#e2e8f0'};margin:4px auto 0;border-radius:1px;"></div>`:''}
            </td>
            <td style="padding-left:14px;vertical-align:top;padding-top:8px;">
              <div style="font-size:13px;font-weight:700;color:${p.headingColor||'#080f2c'};font-family:Arial,sans-serif;margin-bottom:3px;">${item.title||''}</div>
              <div style="font-size:12px;color:${p.descColor||'#6b7280'};line-height:1.7;font-family:Arial,sans-serif;">${item.desc||''}</div>
            </td>
          </tr>
        </table>`).join('')}
      </td></tr>`;
    }

    case 'table': {
      const tHeaders = (p.headers||'').split('\t').filter(Boolean);
      const tRows = (p.rows||'').split('\n').filter(Boolean).map((r:string) => r.split('\t'));
      return `<tr><td style="padding:28px 36px;">
        ${p.heading?`<div style="font-size:14px;font-weight:700;color:${p.headingColor||'#080f2c'};font-family:Arial,sans-serif;margin-bottom:14px;">${p.heading}</div>`:''}
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-radius:10px;overflow:hidden;border:1px solid ${p.borderColor||'#e2e8f0'};">
          ${tHeaders.length?`<tr>${tHeaders.map((h:string,i:number)=>`<td style="background:${p.headerBg||'#080f2c'};padding:10px 14px;font-size:11px;font-weight:700;color:${p.headerColor||'#fff'};font-family:Arial,sans-serif;${i>0?'border-left:1px solid rgba(255,255,255,0.1);':''}">${h}</td>`).join('')}</tr>`:''}
          ${tRows.map((row:string[],ri:number)=>`<tr style="background:${ri%2===1?(p.stripeColor||'#f8fafc'):'#fff'};">${row.map((cell:string,ci:number)=>`<td style="padding:10px 14px;font-size:12px;color:${p.cellTextColor||'#374151'};font-family:Arial,sans-serif;border-top:1px solid ${p.borderColor||'#e2e8f0'};${ci>0?`border-left:1px solid ${p.borderColor||'#e2e8f0'};`:''}">${cell}</td>`).join('')}</tr>`).join('')}
        </table>
      </td></tr>`;
    }

    case 'coupon': return `<tr><td style="padding:24px 36px;background:${p.bg||'#fffbeb'};">
      <div style="border:2px dashed ${p.accentColor||'#ffa42f'};border-radius:16px;padding:28px 24px;text-align:center;background:#fff;position:relative;">
        <div style="display:inline-block;background:${p.accentColor||'#ffa42f'};border-radius:20px;padding:4px 16px;font-size:9px;font-weight:700;color:#080f2c;text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:12px;">${p.offerBadgeText||'Exclusive Offer'}</div>
        <div style="font-size:32px;font-weight:900;color:${p.accentColor||'#ffa42f'};font-family:Arial,sans-serif;line-height:1;margin-bottom:6px;">${p.discount||'20% OFF'}</div>
        <div style="font-size:13px;color:${p.textColor||'#080f2c'};font-weight:600;font-family:Arial,sans-serif;margin-bottom:4px;">${p.headline||'Exclusive Offer'}</div>
        <div style="font-size:11px;color:#94a3b8;font-family:Arial,sans-serif;margin-bottom:20px;">${p.subtitle||''}</div>
        <div style="display:inline-flex;align-items:center;gap:0;border-radius:10px;overflow:hidden;border:2px solid ${p.accentColor||'#ffa42f'};">
          <div style="padding:10px 20px;background:${p.codeBg||'#fff'};font-size:18px;font-weight:900;color:${p.codeColor||'#080f2c'};font-family:'Courier New',monospace;letter-spacing:0.15em;">${p.code||'CODE'}</div>
          <div style="padding:10px 16px;background:${p.accentColor||'#ffa42f'};font-size:11px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;">${p.copyBtnText||'COPY'}</div>
        </div>
        ${p.validUntil?`<div style="font-size:10px;color:#94a3b8;font-family:Arial,sans-serif;margin-top:14px;">${p.validUntil}</div>`:''}
      </div>
    </td></tr>`;

    case 'badge-row': {
      const badges: string[] = Array.isArray(p.badges) ? p.badges : (p.badges||'').toString().split('\n').filter(Boolean);
      return `<tr><td style="padding:24px 36px;background:${p.bg||'#f8fafc'};">
        ${p.heading?`<div style="text-align:center;font-size:12px;font-weight:700;color:${p.textColor||'#374151'};font-family:Arial,sans-serif;margin-bottom:14px;">${p.heading}</div>`:''}
        <table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr>
          ${badges.map((b:string)=>`<td style="padding:0 4px;"><div style="background:${p.badgeBg||'#ffffff'};border:1.5px solid ${p.badgeBorderColor||'#e2e8f0'};border-radius:8px;padding:8px 14px;white-space:nowrap;"><span style="font-size:11px;font-weight:700;color:${p.textColor||'#374151'};font-family:Arial,sans-serif;">✦ ${b}</span></div></td>`).join('')}
        </tr></table>
      </td></tr>`;
    }

    case 'announcement': return `<tr><td style="background:${p.bg||'linear-gradient(135deg,#6366f1,#8b5cf6)'};padding:${p.padding||11}px 36px;text-align:center;">
      <div style="font-size:${p.fontSize||13}px;font-weight:700;color:${p.textColor||'#fff'};font-family:Arial,sans-serif;">
        ${p.text||''}${p.linkText?`&nbsp;<a href="${p.linkUrl||'#'}" style="color:${p.textColor||'#fff'};font-weight:800;text-decoration:underline;font-family:Arial,sans-serif;">${p.linkText} →</a>`:''}
      </div></td></tr>`;

    case 'counter': {
      const cItems = Array.isArray(p.items) ? p.items : [];
      return `<tr><td style="background:${p.bg||'linear-gradient(135deg,#0f172a,#1e293b)'};padding:32px 36px;">
        ${p.heading?`<div style="text-align:center;font-size:18px;font-weight:800;color:${p.headingColor||'#ffffff'};font-family:Arial,sans-serif;margin-bottom:22px;">${p.heading}</div>`:''}
        <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
          ${cItems.map((item:any,i:number)=>`<td style="text-align:center;padding:0 6px;">
            ${i>0?'<div style="position:absolute;width:1px;height:40px;background:rgba(255,255,255,0.08);"></div>':''}
            <div style="font-size:30px;font-weight:900;color:${p.accentColor||'#ffa42f'};font-family:Arial,sans-serif;line-height:1;">${item.num||''}</div>
            <div style="font-size:9px;color:${p.labelColor||'rgba(255,255,255,0.45)'};font-family:Arial,sans-serif;margin-top:6px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;">${item.label||''}</div>
          </td>`).join('')}
        </tr></table>
      </td></tr>`;
    }

    case 'img-banner': {
      const bh = p.height || 280;
      return `<tr><td style="padding:0;">
        <div style="position:relative;min-height:${bh}px;overflow:hidden;background:${p.imageUrl?'transparent':'linear-gradient(135deg,#080f2c,#1a1060)'};">
          ${p.imageUrl?`<img src="${p.imageUrl}" alt="" style="width:100%;height:${bh}px;object-fit:cover;object-position:${p.imagePos||'center'};display:block;" />`:''}
          <div style="position:${p.imageUrl?'absolute':'relative'};inset:0;min-height:${bh}px;background:${p.overlayColor||'linear-gradient(135deg,rgba(8,15,44,0.55),rgba(99,102,241,0.35))'};padding:${Math.round(bh*0.13)}px 36px;text-align:${p.textAlign||'left'};">
            ${p.pill?`<div style="display:inline-block;padding:4px 14px;background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.25);border-radius:20px;font-size:9px;font-weight:700;color:#fff;text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:14px;">${p.pill}</div><br/>`:''}
            <div style="font-size:26px;font-weight:900;color:#fff;line-height:1.2;font-family:Arial,sans-serif;margin-bottom:10px;letter-spacing:-0.5px;">${p.headline||''}</div>
            ${p.subheadline?`<div style="font-size:13px;color:rgba(255,255,255,0.78);line-height:1.7;font-family:Arial,sans-serif;margin-bottom:22px;">${p.subheadline}</div>`:''}
            ${p.btnLabel?`<a href="${p.btnUrl||'#'}" style="display:inline-block;padding:12px 30px;background:${p.btnBg||'#ffa42f'};color:${p.btnColor||'#080f2c'};border-radius:9px;font-size:13px;font-weight:800;text-decoration:none;font-family:Arial,sans-serif;">${p.btnLabel} →</a>`:''}
          </div>
        </div>
      </td></tr>`;
    }

    case 'feature-split': {
      const imgL = p.imagePos !== 'right';
      const imgCell = `<td width="44%" style="vertical-align:middle;">
        ${p.imageUrl
          ? `<img src="${p.imageUrl}" alt="${p.imageAlt||''}" style="width:100%;height:auto;border-radius:14px;display:block;" />`
          : `<div style="height:220px;background:linear-gradient(135deg,#eff6ff,#e8d5ff);border-radius:14px;border:2px dashed #c4b5fd;display:flex;align-items:center;justify-content:center;"><div style="text-align:center;"><div style="font-size:36px;">🖼</div><div style="font-size:10px;color:#a78bfa;margin-top:6px;font-family:Arial,sans-serif;">Add image URL</div></div></div>`
        }
      </td>`;
      const txtCell = `<td width="52%" style="vertical-align:middle;padding:${imgL?'0 0 0 28px':'0 28px 0 0'};">
        ${p.eyebrow?`<div style="font-size:9px;font-weight:700;color:${p.accentColor||'#7c3aed'};text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:8px;">${p.eyebrow}</div>`:''}
        <div style="font-size:20px;font-weight:800;color:${p.headingColor||'#080f2c'};line-height:1.25;font-family:Arial,sans-serif;margin-bottom:10px;">${p.heading||''}</div>
        <div style="font-size:12px;color:#6b7280;line-height:1.75;font-family:Arial,sans-serif;margin-bottom:16px;">${p.subheading||''}</div>
        ${(Array.isArray(p.points)?p.points:[]).map((pt:string)=>`<div style="font-size:12px;color:${p.textColor||'#374151'};padding:3px 0;font-family:Arial,sans-serif;">${pt}</div>`).join('')}
        ${p.btnLabel?`<div style="margin-top:18px;"><a href="${p.btnUrl||'#'}" style="display:inline-block;padding:11px 24px;background:${p.accentColor||'#7c3aed'};color:#fff;border-radius:9px;font-size:12px;font-weight:700;text-decoration:none;font-family:Arial,sans-serif;">${p.btnLabel} →</a></div>`:''}
      </td>`;
      const gap = `<td width="4%"></td>`;
      return `<tr><td style="padding:28px 36px;background:${p.bg||'#f8fafc'};">
        <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
          ${imgL ? `${imgCell}${gap}${txtCell}` : `${txtCell}${gap}${imgCell}`}
        </tr></table>
      </td></tr>`;
    }

    case 'card-grid': {
      const cgCards = Array.isArray(p.cards) ? p.cards : [];
      const cgCols = p.columns || 3;
      const cgW = cgCols === 2 ? '48%' : '31%';
      const cgAcc = p.accentColor || '#6366f1';
      const cgStyle = p.cardStyle || 'elevated';
      const cgCardBorderTop = cgStyle === 'top-accent' ? `border-top:3px solid ${cgAcc};` : cgStyle === 'bordered' ? `border:2px solid ${cgAcc};` : 'border:1px solid #e2e8f0;';
      const cgShadow = cgStyle === 'elevated' ? 'box-shadow:0 4px 20px rgba(0,0,0,0.06);' : '';
      return `<tr><td style="padding:28px 36px;background:${p.bg||'#ffffff'};">
        ${p.eyebrow?`<div style="text-align:center;font-size:9px;font-weight:700;color:${cgAcc};text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:6px;">${p.eyebrow}</div>`:''}
        <div style="text-align:center;font-size:21px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:22px;">${p.heading||'Our Approach'}</div>
        <table cellpadding="0" cellspacing="0" border="0" width="100%">
          ${(() => {
            const rows = [];
            for (let r = 0; r < Math.ceil(cgCards.length / cgCols); r++) {
              const rowCards = cgCards.slice(r * cgCols, (r + 1) * cgCols);
              rows.push(`<tr>${rowCards.map((card:any)=>`<td width="${cgW}" style="vertical-align:top;padding:5px;">
                <div style="background:#fff;${cgCardBorderTop}border-radius:14px;padding:18px 14px;${cgShadow}">
                  <div style="width:38px;height:38px;background:${cgAcc}18;border-radius:10px;margin-bottom:10px;text-align:center;line-height:38px;">${icoEmail(card.icon||'check',cgAcc,17)}</div>
                  <div style="font-size:13px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:5px;">${card.heading||''}</div>
                  <div style="font-size:11px;color:#6b7280;line-height:1.65;font-family:Arial,sans-serif;">${card.desc||''}</div>
                </div>
              </td>`).join('')}</tr>`);
            }
            return rows.join('');
          })()}
        </table>
      </td></tr>`;
    }

    case 'steps': {
      const stItems = Array.isArray(p.items) ? p.items : [];
      const stAcc = p.accentColor || '#6366f1';
      return `<tr><td style="padding:28px 36px;background:${p.bg||'#f8fafc'};">
        ${p.heading?`<div style="text-align:center;font-size:20px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:24px;">${p.heading}</div>`:''}
        <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
          ${stItems.map((item:any,i:number)=>`
            <td style="text-align:center;vertical-align:top;padding:0 6px;">
              <div style="width:44px;height:44px;background:${stAcc};border-radius:12px;margin:0 auto 10px;line-height:44px;font-size:14px;font-weight:900;color:#fff;font-family:Arial,sans-serif;">${item.num||String(i+1).padStart(2,'0')}</div>
              <div style="font-size:12px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:4px;">${item.title||''}</div>
              <div style="font-size:10px;color:#6b7280;line-height:1.6;font-family:Arial,sans-serif;">${item.desc||''}</div>
            </td>
            ${i<stItems.length-1?`<td style="vertical-align:top;padding-top:16px;text-align:center;width:18px;"><div style="font-size:16px;color:${stAcc};opacity:0.35;">›</div></td>`:''}`
          ).join('')}
        </tr></table>
      </td></tr>`;
    }

    case 'product-card': {
      const pcFeats = (p.features||'').split('\n').filter(Boolean);
      return `<tr><td style="padding:24px 36px;background:${p.bg||'#f8fafc'};">
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
          ${p.imageUrl?`<tr><td style="padding:0;"><img src="${p.imageUrl}" alt="${p.name||''}" style="width:100%;height:200px;object-fit:cover;display:block;" /></td></tr>`:''}
          <tr><td style="padding:22px 24px;">
            ${p.badge?`<div style="display:inline-block;padding:3px 10px;background:${p.accentColor||'#6366f1'};border-radius:20px;font-size:9px;font-weight:700;color:#fff;font-family:Arial,sans-serif;margin-bottom:10px;">${p.badge}</div>`:''}
            <div style="font-size:18px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:6px;">${p.name||''}</div>
            <div style="font-size:12px;color:#6b7280;line-height:1.7;font-family:Arial,sans-serif;margin-bottom:14px;">${p.desc||''}</div>
            <div style="display:flex;align-items:baseline;gap:8px;margin-bottom:16px;">
              <div style="font-size:28px;font-weight:900;color:${p.accentColor||'#6366f1'};font-family:Arial,sans-serif;">${p.price||''}</div>
              ${p.originalPrice?`<div style="font-size:13px;color:#94a3b8;text-decoration:line-through;font-family:Arial,sans-serif;">${p.originalPrice}</div>`:''}
            </div>
            <div style="height:1px;background:#f1f5f9;margin-bottom:14px;"></div>
            ${pcFeats.map((f:string)=>`<div style="font-size:12px;color:#374151;padding:3px 0;font-family:Arial,sans-serif;">✓ ${f}</div>`).join('')}
            ${p.btnLabel?`<div style="margin-top:18px;"><a href="${p.btnUrl||'#'}" style="display:block;text-align:center;padding:13px;background:${p.accentColor||'#6366f1'};color:#fff;border-radius:9px;font-size:13px;font-weight:700;text-decoration:none;font-family:Arial,sans-serif;">${p.btnLabel} →</a></div>`:''}
          </td></tr>
        </table>
      </td></tr>`;
    }

    case 'comparison': {
      const cmpCols = Array.isArray(p.cols) ? p.cols : ['Feature','Haftusaar','Others'];
      const cmpRows = Array.isArray(p.rows) ? p.rows : [];
      return `<tr><td style="padding:28px 36px;background:${p.bg||'#ffffff'};">
        ${p.heading?`<div style="text-align:center;font-size:20px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:20px;">${p.heading}</div>`:''}
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>${cmpCols.map((col:string,i:number)=>`<td style="background:${p.headerBg||'#080f2c'};padding:11px 14px;font-size:11px;font-weight:700;color:${i===1?'#ffa42f':'rgba(255,255,255,0.7)'};font-family:Arial,sans-serif;text-align:${i===0?'left':'center'};${i>0?'border-left:1px solid rgba(255,255,255,0.08);':''}">${col}</td>`).join('')}</tr>
          ${cmpRows.map((row:string[],ri:number)=>`<tr style="background:${ri%2===1?'#f8fafc':'#fff'};">
            ${row.map((cell:string,ci:number)=>{
              const isCheck = cell==='✓'; const isCross = cell==='✗';
              const color = isCheck?(p.checkColor||'#07c07e'):isCross?(p.crossColor||'#fd3246'):'#374151';
              return `<td style="padding:10px 14px;font-size:${ci===0?12:16}px;font-weight:${ci===0?400:700};color:${color};font-family:Arial,sans-serif;text-align:${ci===0?'left':'center'};border-top:1px solid #e2e8f0;${ci>0?'border-left:1px solid #e2e8f0;':''}">${cell}</td>`;
            }).join('')}</tr>`).join('')}
        </table>
      </td></tr>`;
    }

    case 'gallery': {
      const galImgs: string[] = Array.isArray(p.images) ? p.images : ['','',''];
      const galCaps: string[] = Array.isArray(p.captions) ? p.captions : [];
      const galCols = p.layout==='2-col'?2:p.layout==='4-col'?4:3;
      const galW = `${Math.floor(100/galCols)}%`;
      const galR = p.radius ?? 8;
      const galG = p.gap ?? 6;
      return `<tr><td style="padding:16px 36px 24px;background:${p.bg||'#ffffff'};">
        ${p.heading?`<div style="font-size:14px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:10px;">${p.heading}</div>`:''}
        <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
          ${galImgs.slice(0,galCols).map((img:string,i:number)=>`<td width="${galW}" style="padding:${i>0?`0 0 0 ${galG}px`:'0'};vertical-align:top;">
            ${img
              ? `<img src="${img}" alt="${galCaps[i]||''}" style="width:100%;height:140px;object-fit:cover;border-radius:${galR}px;display:block;" />`
              : `<div style="width:100%;height:140px;background:linear-gradient(135deg,#f0f4f8,#e2e8f0);border-radius:${galR}px;border:2px dashed #cbd5e1;display:flex;align-items:center;justify-content:center;"><span style="font-size:22px;">📷</span></div>`
            }
            ${galCaps[i]?`<div style="font-size:10px;color:#94a3b8;text-align:center;margin-top:5px;font-family:Arial,sans-serif;">${galCaps[i]}</div>`:''}
          </td>`).join('')}
        </tr></table>
      </td></tr>`;
    }

    case 'rating-strip': {
      const rVal = parseFloat(p.rating||'4.1');
      const stars = Array.from({length:5},(_,i)=>i<Math.floor(rVal)?'★':'☆').join('');
      return `<tr><td style="background:${p.bg||'linear-gradient(135deg,#0f172a,#1e293b)'};padding:28px 36px;text-align:center;">
        <div style="font-size:36px;color:${p.platformColor||'#f59e0b'};font-family:Arial,sans-serif;letter-spacing:2px;margin-bottom:6px;">${stars}</div>
        <div style="font-size:32px;font-weight:900;color:${p.textColor||'#fff'};font-family:Arial,sans-serif;line-height:1;margin-bottom:4px;">${p.rating||'4.1'}<span style="font-size:14px;font-weight:400;opacity:0.45;"> / ${p.maxRating||5}</span></div>
        <div style="font-size:11px;color:rgba(255,255,255,0.45);font-family:Arial,sans-serif;margin-bottom:14px;">Based on ${p.reviewCount||'142'} verified reviews</div>
        ${p.headline?`<div style="font-size:16px;font-weight:700;color:${p.textColor||'#fff'};font-family:Arial,sans-serif;margin-bottom:4px;">${p.headline}</div>`:''}
        ${p.subtext?`<a href="#" style="font-size:11px;color:${p.platformColor||'#f59e0b'};font-family:Arial,sans-serif;text-decoration:none;">→ ${p.subtext}</a>`:''}
      </td></tr>`;
    }

    case 'alert-box': {
      const alertMap: Record<string,{bg:string;border:string;icon:string;iconBg:string}> = {
        info:    { bg:'#eff6ff', border:'#3b82f6', icon:'ℹ',  iconBg:'#3b82f6' },
        success: { bg:'#f0fdf4', border:'#16a34a', icon:'✓',  iconBg:'#16a34a' },
        warning: { bg:'#fffbeb', border:'#f59e0b', icon:'⚠',  iconBg:'#f59e0b' },
        error:   { bg:'#fff1f2', border:'#fd3246', icon:'✕',  iconBg:'#fd3246' },
      };
      const at = alertMap[p.type||'info'] || alertMap.info;
      return `<tr><td style="padding:12px 36px 20px;">
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${at.bg};border-left:4px solid ${at.border};border-radius:0 10px 10px 0;">
          <tr>
            ${p.showIcon!==false?`<td width="52" style="padding:16px 0 16px 16px;vertical-align:top;">
              <div style="width:30px;height:30px;background:${at.iconBg};border-radius:50%;text-align:center;line-height:30px;font-size:14px;color:#fff;font-family:Arial,sans-serif;">${at.icon}</div>
            </td>`:''}
            <td style="padding:16px 16px 16px ${p.showIcon!==false?'10px':'16px'};vertical-align:top;">
              ${p.title?`<div style="font-size:13px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:4px;">${p.title}</div>`:''}
              <div style="font-size:12px;color:#374151;line-height:1.7;font-family:Arial,sans-serif;">${p.text||''}</div>
            </td>
          </tr>
        </table>
      </td></tr>`;
    }

    case 'pull-quote': {
      const isLarge = p.size==='large';
      return `<tr><td style="padding:24px 36px;background:${p.bg||'#f8fafc'};">
        <div style="position:relative;padding:${isLarge?'32px 36px':'22px 28px'};border-radius:16px;background:#fff;border:1px solid #e2e8f0;box-shadow:0 4px 24px rgba(99,102,241,0.06);border-top:4px solid ${p.accentColor||'#6366f1'};">
          <div style="font-size:${isLarge?60:40}px;color:${p.accentColor||'#6366f1'};line-height:0.6;font-family:Georgia,serif;opacity:0.15;position:absolute;top:${isLarge?20:14}px;left:${isLarge?24:16}px;">&ldquo;</div>
          <div style="font-size:${isLarge?16:14}px;font-weight:600;color:${p.quoteColor||'#080f2c'};line-height:1.75;font-style:italic;font-family:Georgia,serif;text-align:center;padding:0 24px;">${p.quote||''}</div>
          ${p.author?`<div style="text-align:center;font-size:11px;color:${p.authorColor||'#6b7280'};margin-top:14px;font-family:Arial,sans-serif;font-weight:600;">${p.author}</div>`:''}
        </div>
      </td></tr>`;
    }

    case 'countdown': {
      const cdAcc = p.accentColor || '#6366f1';
      const cdBg  = p.bg || 'linear-gradient(135deg,#0f172a,#1e293b)';
      const cdTc  = p.textColor || '#ffffff';
      const units = [{ l:'Hours', n:'00' },{ l:'Minutes', n:'00' },{ l:'Seconds', n:'00' }];
      return `<tr><td style="background:${cdBg};padding:36px 36px 28px;text-align:center;">
        ${p.heading?`<div style="font-size:11px;font-weight:700;color:${cdAcc};text-transform:uppercase;letter-spacing:0.14em;font-family:Arial,sans-serif;margin-bottom:6px;">${p.heading}</div>`:''}
        ${p.subheading?`<div style="font-size:13px;color:${cdTc};opacity:0.6;font-family:Arial,sans-serif;margin-bottom:20px;">${p.subheading}</div>`:''}
        ${p.deadline?`<div style="font-size:10px;color:rgba(255,255,255,0.5);font-family:Arial,sans-serif;margin-bottom:12px;">Expires: ${p.deadline}</div>`:''}
        <table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 20px;"><tr>
          ${units.map((u,i)=>`
            <td style="text-align:center;padding:0 6px;">
              <div style="width:72px;height:72px;background:rgba(255,255,255,0.1);border-radius:14px;border:1px solid rgba(255,255,255,0.12);line-height:72px;font-size:30px;font-weight:900;color:${cdTc};font-family:Arial,sans-serif;">${u.n}</div>
              <div style="font-size:9px;font-weight:700;color:${cdAcc};text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-top:6px;">${u.l}</div>
            </td>
            ${i<2?`<td style="vertical-align:top;padding-top:18px;font-size:26px;font-weight:900;color:${cdTc};opacity:0.3;font-family:Arial,sans-serif;">:</td>`:''}`
          ).join('')}
        </tr></table>
        ${p.promoText?`<div style="display:inline-block;padding:5px 18px;background:${cdAcc};border-radius:20px;font-size:13px;font-weight:800;color:#fff;font-family:Arial,sans-serif;margin-bottom:20px;">${p.promoText}</div><br/>`:''}
        ${p.btnLabel?`<a href="${p.btnUrl||'#'}" style="display:inline-block;padding:13px 32px;background:${p.btnBg||'#ffa42f'};color:${p.btnColor||'#080f2c'};border-radius:9px;font-size:14px;font-weight:800;text-decoration:none;font-family:Arial,sans-serif;">${p.btnLabel} →</a>`:''}
      </td></tr>`;
    }

    case 'team-cards': {
      const tcAcc  = p.accentColor || '#6366f1';
      const tcBg   = p.bg || '#f8fafc';
      const members = Array.isArray(p.members) ? p.members : [];
      const tcCols  = Math.min(p.columns || 3, members.length);
      const tcW     = tcCols === 2 ? '47%' : '30%';
      return `<tr><td style="padding:28px 36px;background:${tcBg};">
        ${p.eyebrow?`<div style="text-align:center;font-size:9px;font-weight:700;color:${tcAcc};text-transform:uppercase;letter-spacing:0.12em;font-family:Arial,sans-serif;margin-bottom:5px;">${p.eyebrow}</div>`:''}
        ${p.heading?`<div style="text-align:center;font-size:20px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:22px;">${p.heading}</div>`:''}
        <table cellpadding="0" cellspacing="0" border="0" width="100%">
          ${(() => {
            const rows = [];
            for (let r = 0; r < Math.ceil(members.length / tcCols); r++) {
              const rowMs = members.slice(r * tcCols, (r + 1) * tcCols);
              rows.push(`<tr>${rowMs.map((m:any)=>{
                const initials = (m.name||'?').split(' ').map((n:string)=>n[0]).join('').slice(0,2).toUpperCase();
                return `<td width="${tcW}" style="vertical-align:top;padding:6px;">
                  <div style="background:#fff;border-radius:14px;padding:18px 14px;text-align:center;border:1px solid #e2e8f0;box-shadow:0 2px 12px rgba(0,0,0,0.04);">
                    <div style="width:52px;height:52px;background:${m.avatarColor||tcAcc};border-radius:50%;margin:0 auto 12px;line-height:52px;font-size:18px;font-weight:800;color:#fff;font-family:Arial,sans-serif;">${m.avatarUrl?`<img src="${m.avatarUrl}" style="width:52px;height:52px;border-radius:50%;object-fit:cover;display:block;" />`:initials}</div>
                    <div style="font-size:13px;font-weight:700;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:3px;">${m.name||''}</div>
                    <div style="font-size:10px;font-weight:600;color:${tcAcc};font-family:Arial,sans-serif;margin-bottom:8px;">${m.role||''}</div>
                    ${m.bio?`<div style="font-size:10px;color:#6b7280;line-height:1.6;font-family:Arial,sans-serif;">${m.bio}</div>`:''}
                  </div>
                </td>`;}).join('')}</tr>`);
            }
            return rows.join('');
          })()}
        </table>
      </td></tr>`;
    }

    case 'app-download': {
      const adBg  = p.bg || 'linear-gradient(135deg,#6366f1,#8b5cf6)';
      const adTc  = p.textColor || '#ffffff';
      const adAcc = p.accentColor || '#ffa42f';
      const badge = (store:string, url:string) =>
        `<a href="${url||'#'}" style="display:inline-block;margin:4px;padding:11px 20px;background:rgba(255,255,255,0.13);border:1px solid rgba(255,255,255,0.22);border-radius:10px;text-decoration:none;">
          <div style="font-size:9px;color:rgba(255,255,255,0.6);font-family:Arial,sans-serif;margin-bottom:1px;">Download on the</div>
          <div style="font-size:14px;font-weight:800;color:#fff;font-family:Arial,sans-serif;">${store}</div>
        </a>`;
      return `<tr><td style="background:${adBg};padding:36px;text-align:center;">
        ${p.mockupImageUrl?`<img src="${p.mockupImageUrl}" alt="App" style="height:140px;width:auto;display:block;margin:0 auto 20px;" />`:''}
        ${p.heading?`<div style="font-size:22px;font-weight:900;color:${adTc};font-family:Arial,sans-serif;margin-bottom:8px;">${p.heading}</div>`:''}
        ${p.subheading?`<div style="font-size:13px;color:${adTc};opacity:0.65;font-family:Arial,sans-serif;margin-bottom:24px;line-height:1.7;">${p.subheading}</div>`:''}
        <div>
          ${badge('App Store', p.iosUrl||'#')}
          ${badge('Google Play', p.androidUrl||'#')}
        </div>
      </td></tr>`;
    }

    case 'event-card': {
      const evAcc = p.accentColor || '#7c3aed';
      return `<tr><td style="padding:24px 36px;background:${p.bg||'#ffffff'};">
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
          <tr><td style="background:${evAcc};padding:20px 24px;position:relative;">
            <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
              <td>
                ${p.badge?`<div style="display:inline-block;padding:3px 10px;background:rgba(255,255,255,0.18);border-radius:20px;font-size:9px;font-weight:700;color:#fff;font-family:Arial,sans-serif;margin-bottom:8px;">${p.badge}</div><br/>`:''}
                <div style="font-size:22px;font-weight:900;color:#fff;font-family:Arial,sans-serif;line-height:1.2;">${p.title||'Event Name'}</div>
              </td>
              <td style="text-align:right;vertical-align:top;">
                <div style="width:52px;height:52px;background:rgba(255,255,255,0.18);border-radius:12px;text-align:center;">
                  <div style="font-size:9px;font-weight:700;color:rgba(255,255,255,0.7);text-transform:uppercase;padding-top:6px;font-family:Arial,sans-serif;">DATE</div>
                  <div style="font-size:18px;font-weight:900;color:#fff;line-height:1;font-family:Arial,sans-serif;">📅</div>
                </div>
              </td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:20px 24px;background:#fff;">
            <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
              <td width="48%" style="vertical-align:top;">
                <div style="font-size:9px;font-weight:700;color:${evAcc};text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;margin-bottom:3px;">Date & Time</div>
                <div style="font-size:13px;font-weight:600;color:#080f2c;font-family:Arial,sans-serif;">${p.date||'{{date}}'}</div>
                <div style="font-size:11px;color:#6b7280;font-family:Arial,sans-serif;">${p.time||''}</div>
              </td>
              <td width="4%"></td>
              <td width="48%" style="vertical-align:top;">
                <div style="font-size:9px;font-weight:700;color:${evAcc};text-transform:uppercase;letter-spacing:0.1em;font-family:Arial,sans-serif;margin-bottom:3px;">Venue</div>
                <div style="font-size:13px;font-weight:600;color:#080f2c;font-family:Arial,sans-serif;">${p.venue||''}</div>
                <div style="font-size:11px;color:#6b7280;font-family:Arial,sans-serif;">${p.address||''}</div>
              </td>
            </tr></table>
            ${p.description?`<div style="font-size:12px;color:#6b7280;line-height:1.7;font-family:Arial,sans-serif;margin-top:14px;padding-top:14px;border-top:1px solid #f1f5f9;">${p.description}</div>`:''}
            ${p.btnLabel?`<div style="margin-top:16px;"><a href="${p.btnUrl||'#'}" style="display:inline-block;padding:11px 26px;background:${evAcc};color:#fff;border-radius:9px;font-size:13px;font-weight:700;text-decoration:none;font-family:Arial,sans-serif;">${p.btnLabel} →</a></div>`:''}
          </td></tr>
        </table>
      </td></tr>`;
    }

    case 'newsletter-cta': {
      const nlBg  = p.bg || 'linear-gradient(135deg,#6366f1,#8b5cf6)';
      const nlAcc = p.accentColor || '#ffa42f';
      const perks = (p.perks||'').split('\n').filter(Boolean);
      return `<tr><td style="background:${nlBg};padding:36px;">
        <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
          <td width="55%" style="vertical-align:middle;padding-right:20px;">
            ${p.eyebrow?`<div style="font-size:9px;font-weight:700;color:${nlAcc};text-transform:uppercase;letter-spacing:0.14em;font-family:Arial,sans-serif;margin-bottom:6px;">${p.eyebrow}</div>`:''}
            <div style="font-size:22px;font-weight:900;color:#fff;font-family:Arial,sans-serif;line-height:1.2;margin-bottom:8px;">${p.heading||'Join Our Newsletter'}</div>
            ${p.subheading?`<div style="font-size:12px;color:rgba(255,255,255,0.65);font-family:Arial,sans-serif;line-height:1.7;margin-bottom:14px;">${p.subheading}</div>`:''}
            ${perks.map((pk:string)=>`<div style="font-size:11px;color:rgba(255,255,255,0.8);font-family:Arial,sans-serif;padding:2px 0;">✓ ${pk}</div>`).join('')}
          </td>
          <td width="45%" style="vertical-align:middle;">
            <div style="background:rgba(255,255,255,0.12);border-radius:14px;padding:20px;border:1px solid rgba(255,255,255,0.18);">
              <div style="background:rgba(255,255,255,0.9);border-radius:8px;padding:11px 14px;font-size:12px;color:#94a3b8;font-family:Arial,sans-serif;margin-bottom:10px;">${p.placeholder||'Enter your email...'}</div>
              <div style="text-align:center;"><div style="display:inline-block;padding:12px 24px;background:${nlAcc};border-radius:8px;font-size:13px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;">${p.btnLabel||'Subscribe Free'} →</div></div>
              <div style="text-align:center;font-size:9px;color:rgba(255,255,255,0.35);font-family:Arial,sans-serif;margin-top:10px;">No spam. Unsubscribe anytime.</div>
            </div>
          </td>
        </tr></table>
      </td></tr>`;
    }

    case 'map-card': {
      const mpAcc = p.accentColor || '#6366f1';
      return `<tr><td style="padding:24px 36px;background:${p.bg||'#ffffff'};">
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 20px rgba(0,0,0,0.04);">
          <tr><td style="padding:0;">
            ${p.mapImageUrl
              ? `<img src="${p.mapImageUrl}" alt="Map" style="width:100%;height:180px;object-fit:cover;display:block;" />`
              : `<div style="width:100%;height:180px;background:linear-gradient(135deg,#e0e7ff,#c7d2fe);display:flex;align-items:center;justify-content:center;position:relative;">
                  <div style="text-align:center;">
                    <div style="font-size:36px;margin-bottom:8px;">📍</div>
                    <div style="font-size:12px;font-weight:700;color:${mpAcc};font-family:Arial,sans-serif;">${p.city||'City, Country'}</div>
                  </div>
                  <div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(99,102,241,0.04) 0,rgba(99,102,241,0.04) 1px,transparent 1px,transparent 32px),repeating-linear-gradient(90deg,rgba(99,102,241,0.04) 0,rgba(99,102,241,0.04) 1px,transparent 1px,transparent 32px);"></div>
                </div>`
            }
          </td></tr>
          <tr><td style="padding:20px 24px;background:#fff;">
            ${p.heading?`<div style="font-size:16px;font-weight:800;color:#080f2c;font-family:Arial,sans-serif;margin-bottom:14px;">${p.heading}</div>`:''}
            <table cellpadding="0" cellspacing="0" border="0" width="100%">
              <tr><td style="padding-bottom:10px;vertical-align:top;width:24px;">
                <div style="width:20px;height:20px;background:${mpAcc}18;border-radius:5px;text-align:center;line-height:20px;font-size:11px;">📍</div>
              </td><td style="padding-bottom:10px;padding-left:8px;vertical-align:top;">
                <div style="font-size:12px;font-weight:600;color:#080f2c;font-family:Arial,sans-serif;">${p.address||''}</div>
                <div style="font-size:11px;color:#6b7280;font-family:Arial,sans-serif;">${p.city||''}</div>
                <div style="font-size:11px;color:#6b7280;font-family:Arial,sans-serif;">${p.country||''}</div>
              </td></tr>
              ${p.showContact!==false && p.phone?`<tr><td style="padding-bottom:8px;vertical-align:middle;width:24px;">
                <div style="width:20px;height:20px;background:${mpAcc}18;border-radius:5px;text-align:center;line-height:20px;font-size:11px;">📞</div>
              </td><td style="padding-bottom:8px;padding-left:8px;vertical-align:middle;">
                <div style="font-size:12px;color:#374151;font-family:Arial,sans-serif;">${p.phone}</div>
              </td></tr>`:''}
              ${p.showContact!==false && p.email?`<tr><td style="vertical-align:middle;width:24px;">
                <div style="width:20px;height:20px;background:${mpAcc}18;border-radius:5px;text-align:center;line-height:20px;font-size:11px;">✉</div>
              </td><td style="padding-left:8px;vertical-align:middle;">
                <div style="font-size:12px;color:#374151;font-family:Arial,sans-serif;">${p.email}</div>
              </td></tr>`:''}
            </table>
          </td></tr>
        </table>
      </td></tr>`;
    }

    case 'footer': return `<tr><td>${footerHtml(p)}</td></tr>`;
    default: return '';
  }
}

function buildHtml(blocks: Block[]): string {
  return wrap(blocks.map(blockToHtml).join('\n'));
}

/* ══════════════════════════════════════════════════════════
   CANVAS BLOCK VIEWS (React)
══════════════════════════════════════════════════════════ */

function ImgWithFallback({ src, alt, style, fallbackStyle, fallback }: { src:string; alt?:string; style?:React.CSSProperties; fallbackStyle?:React.CSSProperties; fallback?: React.ReactNode }) {
  const [err, setErr] = useState(false);
  if (err) {
    if (fallback) return <>{fallback}</>;
    return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', background:'linear-gradient(135deg,#f0f4f8,#e2e8f0)', border:'1.5px dashed #cbd5e1', borderRadius:6, fontSize:10, color:'#94a3b8', fontWeight:600, gap:4, ...fallbackStyle }}><Image size={14} style={{ opacity:0.4 }} /> Image unavailable</div>;
  }
  return <img src={src} alt={alt||''} style={style} referrerPolicy="no-referrer" onError={()=>setErr(true)} />;
}

function CBHeader({ p }: { p: any }) {
  const logoH = p.logoH || 28;
  const borderW = p.borderW || 2;
  const borderColor = p.borderColor || '#ffa42f';
  return (
    <div style={{ padding:'12px 20px', background: p.headerBg||'#fff', borderBottom:`${borderW}px solid ${borderColor}`, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
      <EZone id="logo" label="Logo">
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          {p.logoUrl
            ? <ImgWithFallback src={p.logoUrl} alt="Logo" style={{ height:logoH, width:'auto', display:'block', maxWidth:200 }} fallbackStyle={{ height:logoH, width:140, fontSize:9 }}
                fallback={
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <div style={{ width:logoH, height:logoH, background:'#080f2c', borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:900, fontSize:Math.round(logoH*0.5), fontFamily:'Georgia,serif', flexShrink:0 }}>H</div>
                    <div>
                      <div style={{ fontSize:13, fontWeight:900, color:'#080f2c' }}>Haftusaar</div>
                      <div style={{ fontSize:9, color:'#94a3b8', display:'flex', alignItems:'center', gap:3 }}><span style={{ fontSize:8, color:'#f59e0b' }}>⚠</span>Image blocked by browser — will show in email</div>
                    </div>
                  </div>
                }
              />
            : <>
                <div style={{ width:logoH, height:logoH, background:'#080f2c', borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:900, fontSize:Math.round(logoH*0.5), fontFamily:'Georgia,serif', flexShrink:0 }}>H</div>
                <div>
                  <div style={{ fontSize:13, fontWeight:900, color:'#080f2c' }}>Haftusaar</div>
                  <div style={{ fontSize:9, color:'#94a3b8' }}>Digital Agency</div>
                </div>
              </>
          }
        </div>
      </EZone>
      {p.showTagline && (
        <EZone id="tagline" label="Tagline">
          <div style={{ fontSize:p.taglineSize||9, color:p.taglineColor||'#94a3b8', maxWidth:190, textAlign:'right', lineHeight:1.4 }}>
            {p.customTagline || BRAND.tagline}
          </div>
        </EZone>
      )}
    </div>
  );
}

function CBHero({ p }: { p: any }) {
  const bgMap: Record<string,string> = {
    dark:'linear-gradient(135deg,#080f2c 0%,#1a1060 55%,#2a1575 100%)',
    orange:'linear-gradient(135deg,#ffa42f 0%,#ff7a00 100%)',
    green:'linear-gradient(135deg,#07c07e 0%,#059669 100%)',
    red:'linear-gradient(135deg,#fd3246 0%,#c0152a 100%)',
  };
  const isDark = p.bg==='dark';
  const tc = isDark ? '#fff' : (p.bg==='orange' ? '#080f2c' : '#fff');
  const sc = isDark ? 'rgba(255,255,255,0.55)' : (p.bg==='orange' ? 'rgba(8,15,44,0.65)' : 'rgba(255,255,255,0.75)');
  return (
    <EZone id="background" label="Background" style={{ display:'block' }}>
      <div style={{ background:bgMap[p.bg]||bgMap.dark, padding:'36px 22px', position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', top:-40, right:-40, width:160, height:160, borderRadius:'50%', background:'rgba(255,255,255,0.04)' }} />
        <div style={{ position:'absolute', bottom:-20, left:-20, width:100, height:100, borderRadius:'50%', background:'rgba(255,255,255,0.03)' }} />
        {p.pill && (
          <EZone id="pill" label="Pill Badge" style={{ display:'inline-block', marginBottom:14 }}>
            <div style={{ padding:'3px 12px', background:'rgba(255,255,255,0.15)', borderRadius:20, fontSize:9, fontWeight:700, color:tc, letterSpacing:'0.12em', textTransform:'uppercase' }}>{p.pill}</div>
          </EZone>
        )}
        <EZone id="title" label="Title" style={{ display:'block', marginBottom:10 }}>
          <div style={{ fontSize:p.titleSize||22, fontWeight:900, color:tc, lineHeight:1.2, letterSpacing:'-0.5px' }}>{p.title||'Dear {{client_name}},'}</div>
        </EZone>
        <EZone id="subtitle" label="Subtitle" style={{ display:'block' }}>
          <div style={{ fontSize:p.subtitleSize||12, color:sc, lineHeight:1.8 }}>{p.subtitle||''}</div>
        </EZone>
      </div>
    </EZone>
  );
}

function CBText({ p }: { p: any }) {
  return (
    <EZone id="content" label="Text Content" style={{ padding:'18px 22px', display:'block' }}>
      <div style={{ fontSize:p.size||14, color:p.color||'#374151', lineHeight:1.85, textAlign:p.align||'left' }} dangerouslySetInnerHTML={{ __html:p.html||'' }} />
    </EZone>
  );
}

function CBButton({ p }: { p: any }) {
  const V: Record<string,{bg:string;clr:string;border:string}> = {
    primary:   { bg:'#ffa42f', clr:'#080f2c', border:'none' },
    secondary: { bg:'#080f2c', clr:'#fff',    border:'none' },
    outline:   { bg:'transparent', clr:'#080f2c', border:'2px solid #080f2c' },
  };
  const v = V[p.variant||'primary'];
  return (
    <div style={{ padding:'4px 22px 16px', textAlign:p.align||'left' }}>
      <EZone id="btn" label="Button" style={{ display:'inline-block' }}>
        <div style={{ padding:'11px 28px', background:v.bg, color:v.clr, border:v.border, borderRadius:9, fontSize:13, fontWeight:800, cursor:'default', letterSpacing:'-0.01em' }}>{p.label||'Get Started'} →</div>
      </EZone>
    </div>
  );
}

function CBDivider({ p }: { p: any }) {
  return <div style={{ padding:`${p.margin||12}px 22px` }}><div style={{ height:1, background:p.color||'#e2e8f0' }} /></div>;
}

function CBSpacer({ p }: { p: any }) {
  return (
    <div style={{ height:p.height||24, background:'repeating-linear-gradient(45deg,#f8fafc,#f8fafc 4px,#f1f5f9 4px,#f1f5f9 8px)', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <span style={{ fontSize:9, color:'#94a3b8', fontWeight:600 }}>{p.height||24}px</span>
    </div>
  );
}

function CBServices({ p }: { p: any }) {
  const SBG  = ['#fff7ed','#f0fdf4','#eff6ff','#fdf4ff','#fff1f2','#f0fdfa'];
  const SCLR = ['#ea580c','#16a34a','#2563eb','#9333ea','#dc2626','#0d9488'];
  return (
    <div style={{ padding:'20px 22px', background:'#f8fafc' }}>
      {p.showTitle!==false && <>
        <div style={{ textAlign:'center', fontSize:8, fontWeight:700, color:'#ffa42f', textTransform:'uppercase', letterSpacing:'0.12em', marginBottom:4 }}>What We Offer</div>
        <div style={{ textAlign:'center', fontSize:16, fontWeight:800, color:'#080f2c', marginBottom:12 }}>{p.title||'Our Services'}</div>
      </>}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:5 }}>
        {(Array.isArray(p.items) && p.items.length ? p.items : SERVICES).map((s:any,i:number) => (
          <EZone key={i} id={`item-${i}`} label={`Service ${i+1}`}>
            <div style={{ background:'#fff', borderRadius:8, padding:'11px 9px', border:'1px solid #e2e8f0', borderTop:`3px solid ${SCLR[i%SCLR.length]}` }}>
              <div style={{ width:26, height:26, background:SBG[i%SBG.length], borderRadius:6, marginBottom:6, display:'flex', alignItems:'center', justifyContent:'center' }}>
                <span dangerouslySetInnerHTML={{ __html:ico(s.icon,SCLR[i%SCLR.length],13) }} />
              </div>
              <div style={{ fontSize:10, fontWeight:700, color:'#080f2c' }}>{s.title}</div>
              <div style={{ fontSize:9, color:'#94a3b8' }}>{s.desc}</div>
            </div>
          </EZone>
        ))}
      </div>
    </div>
  );
}

function CBStats({ p }: { p: any }) {
  const ICONS = ['check','clock','zap','globe'];
  const items: string[] = Array.isArray(p.items)?p.items:(p.items?String(p.items).split('\n').filter(Boolean):['No Hidden Fees','On-Time Delivery','24/7 Support','500+ Projects']);
  return (
    <div style={{ background:p.bg||'#ffa42f', padding:'14px 22px', display:'flex', justifyContent:'space-around', alignItems:'center', flexWrap:'wrap', gap:6 }}>
      {items.map((item,i) => (
        <div key={i} style={{ display:'flex', alignItems:'center', gap:5 }}>
          <span dangerouslySetInnerHTML={{ __html:ico(ICONS[i%4],p.textColor||'#080f2c',11) }} />
          <span style={{ fontSize:10, fontWeight:700, color:p.textColor||'#080f2c' }}>{item}</span>
        </div>
      ))}
    </div>
  );
}

function CBTwoCol({ p }: { p: any }) {
  return (
    <div style={{ padding:'18px 22px', display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, background:p.bg||'#ffffff' }}>
      <div style={{ fontSize:p.fontSize||12, color:p.textColor||'#374151', lineHeight:1.8, borderRight:`1px solid ${p.dividerColor||'#e2e8f0'}`, paddingRight:14 }} dangerouslySetInnerHTML={{ __html:p.left||'Left column...' }} />
      <div style={{ fontSize:p.fontSize||12, color:p.textColor||'#374151', lineHeight:1.8 }} dangerouslySetInnerHTML={{ __html:p.right||'Right column...' }} />
    </div>
  );
}

function CBImage({ p }: { p: any }) {
  return (
    <div style={{ padding:'10px 22px 18px', textAlign:p.align||'center' }}>
      {p.url
        ? <ImgWithFallback src={p.url} alt={p.alt||''} style={{ maxWidth:'100%', height:'auto', borderRadius:p.radius||8, display:'inline-block' }} fallbackStyle={{ height:160, width:'100%', borderRadius:p.radius||8 }} />
        : <div style={{ height:160, background:'linear-gradient(135deg,#f0f4f8,#e2e8f0)', borderRadius:p.radius||8, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', border:'1.5px dashed #cbd5e1', gap:8 }}>
            <Image size={28} style={{ color:'#94a3b8', opacity:0.5 }} />
            <span style={{ fontSize:11, color:'#94a3b8', fontWeight:600 }}>Add image URL in Properties</span>
          </div>
      }
      {p.caption && <div style={{ fontSize:10, color:'#94a3b8', marginTop:6 }}>{p.caption}</div>}
    </div>
  );
}

function CBCallout({ p }: { p: any }) {
  return (
    <div style={{ padding:'8px 22px 18px' }}>
      <div style={{ background:p.bg||'#fff7ed', borderLeft:`4px solid ${p.accent||'#ffa42f'}`, borderRadius:'0 10px 10px 0', display:'flex', gap:12, padding:'16px' }}>
        <EZone id="icon-area" label="Icon" style={{ flexShrink:0 }}>
          <div style={{ width:34, height:34, background:p.accent||'#ffa42f', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <span dangerouslySetInnerHTML={{ __html: ico(p.icon||'check','#fff',16) }} />
          </div>
        </EZone>
        <div style={{ flex:1 }}>
          {p.title && (
            <EZone id="title" label="Title" style={{ display:'block', marginBottom:5 }}>
              <div style={{ fontSize:13, fontWeight:700, color:p.titleColor||'#080f2c' }}>{p.title}</div>
            </EZone>
          )}
          <EZone id="text" label="Message" style={{ display:'block' }}>
            <div style={{ fontSize:12, color:p.textColor||'#6b7280', lineHeight:1.75 }} dangerouslySetInnerHTML={{ __html:p.text||'' }} />
          </EZone>
        </div>
      </div>
    </div>
  );
}

function CBTestimonial({ p }: { p: any }) {
  const name = p.name||'Client Name';
  const initials = name.split(' ').map((n: string)=>n[0]).join('').slice(0,2).toUpperCase();
  return (
    <div style={{ padding:'10px 22px 22px', background:p.bg||'#f8fafc' }}>
      <div style={{ background:p.cardBg||'#ffffff', borderRadius:12, padding:'22px', border:`1px solid ${p.borderColor||'#e2e8f0'}`, boxShadow:'0 2px 12px rgba(0,0,0,0.04)' }}>
        <div style={{ fontSize:40, color:p.quoteMarkColor||'#e2e8f0', lineHeight:1, fontFamily:'Georgia,serif' }}>&ldquo;</div>
        <EZone id="quote" label="Quote" style={{ display:'block', marginTop:-4, marginBottom:16 }}>
          <div style={{ fontSize:13, color:p.quoteColor||'#374151', lineHeight:1.85, fontStyle:'italic' }}>{p.quote||'Client quote goes here...'}</div>
        </EZone>
        <div style={{ display:'flex', alignItems:'center', gap:10, paddingTop:14, borderTop:`1px solid ${p.borderColor||'#e2e8f0'}` }}>
          <EZone id="author" label="Author" style={{ display:'flex', alignItems:'center', gap:10, flex:1 }}>
            <div style={{ width:38, height:38, background:p.avatarColor||'#7c3aed', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:700, color:'#fff', flexShrink:0 }}>{initials}</div>
            <div>
              <div style={{ fontSize:12, fontWeight:700, color:p.nameColor||'#0f0f1a' }}>{name}</div>
              <div style={{ fontSize:10, color:p.roleColor||'#94a3b8' }}>{p.role||'Client'}</div>
            </div>
          </EZone>
        </div>
      </div>
    </div>
  );
}

function CBCtaSection({ p }: { p: any }) {
  const bgStyle = p.bg?.startsWith('linear') ? p.bg : (p.bg||'linear-gradient(135deg,#080f2c,#1a1060)');
  return (
    <EZone id="background" label="Background" style={{ display:'block' }}>
      <div style={{ background:bgStyle, padding:'40px 22px', textAlign:'center', position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', top:-30, right:-30, width:120, height:120, borderRadius:'50%', background:'rgba(255,255,255,0.04)' }} />
        {p.pill && (
          <EZone id="pill" label="Pill Badge" style={{ display:'inline-block', marginBottom:14 }}>
            <div style={{ padding:'3px 12px', background:'rgba(255,255,255,0.12)', border:'1px solid rgba(255,255,255,0.18)', borderRadius:20, fontSize:9, fontWeight:700, color:p.titleColor||'#fff', letterSpacing:'0.12em', textTransform:'uppercase' }}>{p.pill}</div>
          </EZone>
        )}
        <EZone id="title" label="Title" style={{ display:'block', marginBottom:10 }}>
          <div style={{ fontSize:20, fontWeight:900, color:p.titleColor||'#fff', lineHeight:1.25, letterSpacing:'-0.5px' }}>{p.title||'Ready to Get Started?'}</div>
        </EZone>
        <EZone id="subtitle" label="Subtitle" style={{ display:'block', marginBottom:22 }}>
          <div style={{ fontSize:12, color:p.subtitleColor||'rgba(255,255,255,0.65)', lineHeight:1.75 }}>{p.subtitle||''}</div>
        </EZone>
        <EZone id="btn" label="Button" style={{ display:'inline-block' }}>
          <div style={{ padding:'12px 30px', background:p.btnBg||'#ffa42f', color:p.btnColor||'#080f2c', borderRadius:9, fontSize:13, fontWeight:800 }}>{p.btnLabel||'Get Started'} →</div>
        </EZone>
      </div>
    </EZone>
  );
}

function CBFooter({ p }: { p: any }) {
  const bg = p?.bg || '#080f2c';
  const acc = p?.accentColor || '#ffa42f';
  const cName = p?.companyName || 'Haftusaar';
  const cTag = p?.companyTagline || 'Digital Agency';
  const col1Items = (p?.col1Items || 'Web Design\nDevelopment\nE-Commerce\nBranding').split('\n').filter(Boolean);
  const showColumns = p?.showColumns !== false;
  const showSocials = p?.showSocials !== false;
  const socialLinks: SocialPlatform[] = (Array.isArray(p?.socialPlatforms) ? p.socialPlatforms : []).map((plt: any) => getSP(plt.id));
  const yr = new Date().getFullYear();
  const copyright = (p?.copyright || `© {year} ${cName}. All rights reserved.`).replace('{year}', String(yr));
  return (
    <div style={{ background: bg, padding:'18px 22px' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', paddingBottom:12, marginBottom:12, borderBottom:'1px solid rgba(255,255,255,0.08)' }}>
        <EZone id="logo" label="Logo / Brand">
        <div style={{ display:'flex', alignItems:'center', gap:7 }}>
          {p?.logoUrl ? (
            <ImgWithFallback src={p.logoUrl} alt={cName} style={{ height: p.logoH||28, width:'auto', display:'block' }}
              fallback={
                <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                  <div style={{ width:26, height:26, background:acc, borderRadius:5, display:'flex', alignItems:'center', justifyContent:'center', color:'#080f2c', fontWeight:900, fontSize:12, fontFamily:'Georgia,serif' }}>{cName.charAt(0)}</div>
                  <div style={{ fontSize:9, fontWeight:600, color:acc }}>{cName}<span style={{ display:'block', fontSize:7, color:'rgba(255,255,255,0.3)', fontWeight:400 }}>img blocked in preview</span></div>
                </div>
              }
            />
          ) : (
            <>
              <div style={{ width:26, height:26, background:acc, borderRadius:5, display:'flex', alignItems:'center', justifyContent:'center', color:'#080f2c', fontWeight:900, fontSize:12, fontFamily:'Georgia,serif' }}>{cName.charAt(0)}</div>
              <div>
                <div style={{ fontSize:12, fontWeight:900, color:'#fff' }}>{cName}</div>
                <div style={{ fontSize:8, color:'rgba(255,255,255,0.35)' }}>{cTag}</div>
              </div>
            </>
          )}
        </div>
        </EZone>
        {showSocials && socialLinks.length > 0 && (
          <div style={{ display:'flex', gap:4 }}>
            {socialLinks.map((s,i) => <div key={i} style={{ width:22, height:22, borderRadius:5, background:s.bg, opacity:0.9 }} />)}
          </div>
        )}
      </div>
      {showColumns && (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8, marginBottom:10 }}>
          <div>
            <div style={{ fontSize:7, fontWeight:700, color:acc, textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:5 }}>{p?.col1Title||'Services'}</div>
            {col1Items.slice(0,4).map((s:string,i:number) => <div key={i} style={{ fontSize:9, color:'rgba(255,255,255,0.28)', padding:'1.5px 0' }}>{s}</div>)}
          </div>
          <div>
            <div style={{ fontSize:7, fontWeight:700, color:acc, textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:5 }}>{p?.col2Title||'Contact'}</div>
            {[70,55,80].map((w,i) => <div key={i} style={{ height:3, borderRadius:2, background:'rgba(255,255,255,0.15)', width:`${w}%`, marginBottom:3 }} />)}
          </div>
          <div style={{ textAlign:'center' }}>
            <div style={{ fontSize:7, fontWeight:700, color:acc, textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:5 }}>{p?.col3Title||'Rating'}</div>
            <div style={{ fontSize:18, fontWeight:900, color:'#fff' }}>{p?.rating||BRAND.rating}</div>
            <div style={{ fontSize:8, color:'rgba(255,255,255,0.22)' }}>{p?.reviews||BRAND.reviews} reviews</div>
          </div>
        </div>
      )}
      <div style={{ textAlign:'center', fontSize:8, color:'rgba(255,255,255,0.18)' }}>{copyright}</div>
    </div>
  );
}

function CBPricing({ p }: { p: any }) {
  const p1f = (p.plan1Features||'').split('\n').filter(Boolean);
  const p2f = (p.plan2Features||'').split('\n').filter(Boolean);
  const plans = [
    { name:p.plan1Name||'Startup', price:p.plan1Price||'₹8,499', orig:p.plan1Orig, feats:p1f, isH:p.highlight==='plan1' },
    { name:p.plan2Name||'Business', price:p.plan2Price||'₹15,999', orig:p.plan2Orig, feats:p2f, isH:p.highlight==='plan2' },
  ];
  return (
    <div style={{ padding:'20px 22px', background:p.bg||'#f8fafc' }}>
      <div style={{ textAlign:'center', fontSize:8, fontWeight:700, color:p.accentColor||'#ffa42f', textTransform:'uppercase', letterSpacing:'0.12em', marginBottom:4 }}>Pricing</div>
      <div style={{ textAlign:'center', fontSize:16, fontWeight:800, color:p.titleColor||'#080f2c', marginBottom:3 }}>{p.title||'Simple, Transparent Pricing'}</div>
      <div style={{ textAlign:'center', fontSize:10, color:'#94a3b8', marginBottom:16 }}>{p.subtitle||''}</div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
        {plans.map((plan,idx)=>(
          <EZone key={idx} id={`plan-${idx}`} label={`Plan: ${plan.name}`}>
          <div style={{ background:plan.isH?(p.highlightCardBg||'linear-gradient(135deg,#080f2c,#1a1060)'):(p.normalCardBg||'#ffffff'), borderRadius:10, padding:'14px', border:plan.isH?'none':'1px solid #e2e8f0', boxShadow:plan.isH?'0 6px 20px rgba(8,15,44,0.22)':'none' }}>
            {plan.isH && <div style={{ display:'inline-block', padding:'2px 8px', background:p.accentColor||'#ffa42f', borderRadius:20, fontSize:8, fontWeight:700, color:'#080f2c', marginBottom:6 }}>Popular</div>}
            <div style={{ fontSize:10, fontWeight:700, color:plan.isH?'rgba(255,255,255,0.55)':(p.titleColor||'#080f2c'), marginBottom:4 }}>{plan.name}</div>
            <div style={{ fontSize:20, fontWeight:900, color:plan.isH?(p.accentColor||'#ffa42f'):(p.titleColor||'#080f2c') }}>{plan.price}</div>
            {plan.orig && <div style={{ fontSize:9, color:plan.isH?'rgba(255,255,255,0.3)':'#94a3b8', textDecoration:'line-through', marginBottom:6 }}>{plan.orig}</div>}
            <div style={{ height:1, background:plan.isH?'rgba(255,255,255,0.1)':'#f1f5f9', margin:'9px 0' }} />
            {plan.feats.slice(0,4).map((f:string,i:number)=>(
              <div key={i} style={{ fontSize:9, color:plan.isH?'rgba(255,255,255,0.65)':'#374151', padding:'2px 0' }}>✓ {f}</div>
            ))}
            <div style={{ marginTop:10, padding:'7px', background:plan.isH?(p.accentColor||'#ffa42f'):'#080f2c', borderRadius:6, textAlign:'center', fontSize:10, fontWeight:700, color:plan.isH?'#080f2c':'#fff' }}>Get {plan.name} →</div>
          </div>
          </EZone>
        ))}
      </div>
    </div>
  );
}

function CBIconFeatures({ p }: { p: any }) {
  const items = Array.isArray(p.items)?p.items:[{icon:'shield',heading:'Transparent',desc:'Zero hidden costs.'},{icon:'zap',heading:'Fast Delivery',desc:'On-time, always.'},{icon:'star',heading:'4.1★ Rated',desc:'142+ happy clients.'}];
  const colors = ['#ffa42f','#7c3aed','#16a34a','#3b82f6','#dc2626','#0d9488'];
  const bgs    = ['#fff7ed','#f5f3ff','#f0fdf4','#eff6ff','#fff1f2','#f0fdfa'];
  return (
    <div style={{ padding:'18px 22px', background:p.bg||'#ffffff' }}>
      <div style={{ fontSize:15, fontWeight:800, color:p.titleColor||'#080f2c', textAlign:'center', marginBottom:14 }}>{p.title||'Why Choose Us'}</div>
      {items.map((item:any,i:number)=>(
        <EZone key={i} id={`item-${i}`} label={`Feature ${i+1}`} style={{ display:'block', marginBottom:12 }}>
        <div style={{ display:'flex', gap:12 }}>
          <div style={{ width:36, height:36, background:bgs[i%bgs.length], borderRadius:9, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <span dangerouslySetInnerHTML={{ __html:ico(item.icon||'check',item.iconColor||colors[i%colors.length],16) }} />
          </div>
          <div>
            <div style={{ fontSize:12, fontWeight:700, color:p.titleColor||'#080f2c', marginBottom:2 }}>{item.heading}</div>
            <div style={{ fontSize:11, color:p.descColor||'#6b7280', lineHeight:1.6 }}>{item.desc}</div>
          </div>
        </div>
        </EZone>
      ))}
    </div>
  );
}

function CBSocial({ p }: { p: any }) {
  const plats: any[] = Array.isArray(p.platforms) ? p.platforms : [];
  return (
    <div style={{ background:p.bg||'#080f2c', padding:'18px 22px', textAlign:'center' }}>
      <EZone id="heading" label="Heading" style={{ display:'block', marginBottom:12 }}>
        <div style={{ fontSize:12, fontWeight:700, color:p.textColor||'#fff' }}>{p.heading||'Follow us on social media'}</div>
      </EZone>
      <div style={{ display:'flex', gap:6, justifyContent:'center', flexWrap:'wrap' }}>
        {plats.map((plt,i)=>{ const sp=getSP(plt.id); return (
          <div key={i} style={{ display:'flex', alignItems:'center', gap:5, padding:'6px 10px', background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:7 }}>
            <div style={{ width:14, height:14, borderRadius:3, background:sp.bg, flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <span style={{ fontSize:0 }} dangerouslySetInnerHTML={{ __html: sp.svg }} />
            </div>
            <span style={{ fontSize:9, fontWeight:600, color:'#fff' }}>{plt.label||sp.label}</span>
          </div>
        );})}
      </div>
    </div>
  );
}

function CBSignature({ p }: { p: any }) {
  const name = p.senderName||'{{sender_name}}';
  const initials = name.replace(/[{}]/g,'').trim().split(' ').map((n:string)=>n[0]||'').join('').slice(0,2).toUpperCase()||'HS';
  return (
    <div style={{ padding:'12px 22px 18px' }}>
      <div style={{ background:p.cardBg||'#f8fafc', border:`1px solid ${p.cardBorder||'#e2e8f0'}`, borderRadius:10, padding:'14px', display:'flex', gap:10 }}>
        {p.showAvatar!==false && (
          <div style={{ width:40, height:40, background:p.avatarColor||'#ffa42f', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, fontWeight:700, color:'#fff', flexShrink:0 }}>{initials}</div>
        )}
        <div>
          <EZone id="identity" label="Identity">
          <div style={{ fontSize:13, fontWeight:700, color:p.nameColor||'#080f2c' }}>{name}</div>
          <div style={{ fontSize:10, color:p.roleColor||'#ffa42f', fontWeight:600, marginBottom:5 }}>{p.senderRole||'Digital Growth Specialist'} {p.companyLabel||'· Haftusaar'}</div>
          </EZone>
          <EZone id="contact" label="Contact">
          <div style={{ fontSize:10, color:p.contactColor||'#6b7280', lineHeight:1.7 }}>
            {p.senderEmail||BRAND.email}<br/>{p.senderPhone||BRAND.phone}
          </div>
          </EZone>
          {p.showSocials && Array.isArray(p.socialPlatforms) && p.socialPlatforms.length > 0 && (
            <div style={{ marginTop:8, paddingTop:8, borderTop:'1px solid #e2e8f0', display:'flex', gap:4 }}>
              {p.socialPlatforms.map((plt:any,i:number)=>{ const sp=getSP(plt.id); return (
                <div key={i} style={{ width:18, height:18, borderRadius:4, background:sp.bg, flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <span style={{ fontSize:0 }} dangerouslySetInnerHTML={{ __html: sp.svg }} />
                </div>
              );})}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CBVideo({ p }: { p: any }) {
  return (
    <div style={{ padding:'8px 22px 18px' }}>
      <div style={{ borderRadius:10, overflow:'hidden', background:p.bg||'#080f2c', position:'relative', height:160, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:10 }}>
        {p.thumbnailUrl && <img src={p.thumbnailUrl} alt="" style={{ position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover', opacity:p.overlayOpacity||0.45 } as React.CSSProperties} />}
        <div style={{ position:'relative', zIndex:1, width:52, height:52, borderRadius:'50%', background:'rgba(255,255,255,0.15)', border:'2px solid rgba(255,255,255,0.45)', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <PlayCircle size={22} style={{ color:'#fff' }} />
        </div>
        <div style={{ position:'relative', zIndex:1, textAlign:'center' }}>
          <div style={{ fontSize:13, fontWeight:700, color:p.titleColor||'#ffffff' }}>{p.title||'Watch Our Introduction'}</div>
          {p.duration && <div style={{ fontSize:10, color:'rgba(255,255,255,0.6)', marginTop:3 }}>{p.duration}</div>}
        </div>
      </div>
    </div>
  );
}

function CBList({ p }: { p: any }) {
  const items = (p.items||'').split('\n').filter(Boolean);
  const isBullet = (p.style||'bullet')==='bullet';
  return (
    <div style={{ padding:'14px 22px 20px', background:p.bg||'#ffffff' }}>
      {items.map((item:string,i:number)=>(
        <div key={i} style={{ display:'flex', gap:10, marginBottom:8, alignItems:'flex-start' }}>
          <div style={{ width:20, height:20, background:`${p.accentColor||'#ffa42f'}22`, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, fontSize:10, fontWeight:700, color:p.accentColor||'#ffa42f', lineHeight:'20px', textAlign:'center' }}>{isBullet?'•':i+1}</div>
          <div style={{ fontSize:12, color:p.color||'#374151', lineHeight:1.7, paddingTop:1 }}>{item}</div>
        </div>
      ))}
    </div>
  );
}

function CBFaq({ p }: { p: any }) {
  const items = Array.isArray(p.items) ? p.items : [];
  return (
    <div style={{ padding:'20px 22px', background: p.bg||'#f8fafc' }}>
      <div style={{ fontSize:8, fontWeight:700, color:p.accentColor||'#ffa42f', textTransform:'uppercase', letterSpacing:'0.12em', textAlign:'center', marginBottom:4 }}>FAQ</div>
      <div style={{ fontSize:16, fontWeight:800, color:p.headingColor||'#080f2c', textAlign:'center', marginBottom:16 }}>{p.heading||'Frequently Asked Questions'}</div>
      {items.map((item:any, i:number) => (
        <EZone key={i} id={`item-${i}`} label={`FAQ ${i+1}`} style={{ display:'block', marginBottom:8 }}>
        <div style={{ background:p.cardBg||'#ffffff', borderRadius:10, border:'1px solid #e2e8f0', borderTop: i===0 ? `3px solid ${p.accentColor||'#ffa42f'}` : '1px solid #e2e8f0', overflow:'hidden' }}>
          <div style={{ padding:'10px 14px', fontSize:11, fontWeight:700, color:p.headingColor||'#080f2c', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <span>{item.q||''}</span>
            <span style={{ color:p.accentColor||'#ffa42f', fontSize:14, marginLeft:8, flexShrink:0 }}>▾</span>
          </div>
          <div style={{ padding:'0 14px 10px', fontSize:10, color:p.answerColor||'#6b7280', lineHeight:1.7, borderTop:'1px solid #f1f5f9' }}>{item.a||''}</div>
        </div>
        </EZone>
      ))}
    </div>
  );
}

function CBTimeline({ p }: { p: any }) {
  const items = Array.isArray(p.items) ? p.items : [];
  return (
    <div style={{ padding:'20px 22px', background: p.bg||'#ffffff' }}>
      <div style={{ fontSize:16, fontWeight:800, color:p.headingColor||'#080f2c', textAlign:'center', marginBottom:18 }}>{p.heading||'Our Process'}</div>
      {items.map((item:any, i:number) => (
        <EZone key={i} id={`item-${i}`} label={`Step ${i+1}`} style={{ display:'block', marginBottom:12 }}>
        <div style={{ display:'flex', gap:12 }}>
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', flexShrink:0 }}>
            <div style={{ width:32, height:32, background:p.accentColor||'#ffa42f', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:900, color:p.stepNumColor||'#080f2c' }}>{item.step||String(i+1).padStart(2,'0')}</div>
            {i < items.length-1 && <div style={{ width:2, height:16, background:p.lineColor||'#e2e8f0', borderRadius:1, marginTop:3 }} />}
          </div>
          <div style={{ paddingTop:6 }}>
            <div style={{ fontSize:11, fontWeight:700, color:p.headingColor||'#080f2c', marginBottom:2 }}>{item.title||''}</div>
            <div style={{ fontSize:10, color:p.descColor||'#6b7280', lineHeight:1.6 }}>{item.desc||''}</div>
          </div>
        </div>
        </EZone>
      ))}
    </div>
  );
}

function CBTable({ p }: { p: any }) {
  const headers = (p.headers||'').split('\t').filter(Boolean);
  const rows = (p.rows||'').split('\n').filter(Boolean).map((r:string) => r.split('\t'));
  return (
    <div style={{ padding:'16px 22px' }}>
      {p.heading && <div style={{ fontSize:12, fontWeight:700, color:p.headingColor||'#080f2c', marginBottom:10 }}>{p.heading}</div>}
      <div style={{ borderRadius:8, overflow:'hidden', border:`1px solid ${p.borderColor||'#e2e8f0'}` }}>
        {headers.length > 0 && (
          <div style={{ display:'grid', gridTemplateColumns:`repeat(${headers.length},1fr)`, background:p.headerBg||'#080f2c' }}>
            {headers.map((h:string, i:number) => (
              <div key={i} style={{ padding:'8px 10px', fontSize:10, fontWeight:700, color:p.headerColor||'#fff', borderLeft: i>0?'1px solid rgba(255,255,255,0.1)':undefined }}>{h}</div>
            ))}
          </div>
        )}
        {rows.map((row:string[], ri:number) => (
          <div key={ri} style={{ display:'grid', gridTemplateColumns:`repeat(${headers.length||row.length},1fr)`, background:ri%2===1?(p.stripeColor||'#f8fafc'):'#fff', borderTop:`1px solid ${p.borderColor||'#e2e8f0'}` }}>
            {row.map((cell:string, ci:number) => (
              <div key={ci} style={{ padding:'8px 10px', fontSize:11, color:p.cellTextColor||'#374151', borderLeft: ci>0?`1px solid ${p.borderColor||'#e2e8f0'}`:undefined }}>{cell}</div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function CBCoupon({ p }: { p: any }) {
  const accent = p.accentColor || '#ffa42f';

  // zigzag SVG path for the tear edge
  const zigzag = () => {
    const h = 160, step = 10, amp = 6;
    let d = `M0,0`;
    for (let y = 0; y <= h; y += step) {
      const x = (Math.floor(y / step) % 2 === 0) ? amp : 0;
      d += ` L${x},${y}`;
    }
    d += ` L0,${h} L0,0 Z`;
    return d;
  };

  return (
    <div style={{ padding: '20px 24px', background: p.bg || '#f0eff5', fontFamily: 'Arial, Helvetica, sans-serif' }}>
      <div style={{
        borderRadius: 16,
        overflow: 'hidden',
        boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
        display: 'flex',
        minHeight: 160,
      }}>

        {/* LEFT — discount */}
        <div style={{
          background: accent,
          width: 150, flexShrink: 0,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          padding: '24px 16px', gap: 6,
          position: 'relative',
        }}>
          {/* Faint circle decoration */}
          <div style={{ position: 'absolute', width: 120, height: 120, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,0.15)', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', width: 80, height: 80, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,0.1)', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', pointerEvents: 'none' }} />

          <div style={{ fontSize: 8, fontWeight: 700, color: 'rgba(255,255,255,0.75)', textTransform: 'uppercase' as const, letterSpacing: '0.15em', zIndex: 1 }}>
            {p.offerBadgeText || 'Exclusive Offer'}
          </div>
          <div style={{ fontSize: 40, fontWeight: 900, color: '#fff', lineHeight: 1, textAlign: 'center' as const, zIndex: 1, letterSpacing: '-0.03em' }}>
            {p.discount || '20% OFF'}
          </div>
        </div>

        {/* Zigzag tear SVG */}
        <div style={{ width: 14, flexShrink: 0, background: '#fff', position: 'relative', overflow: 'hidden' }}>
          <svg width="14" height="100%" viewBox="0 0 14 160" preserveAspectRatio="none" style={{ position: 'absolute', top: 0, left: 0, height: '100%', width: '100%' }}>
            <rect width="14" height="160" fill="#fff" />
            {/* Left zigzag mask */}
            <polyline
              points={Array.from({ length: 17 }, (_, i) => `${i % 2 === 0 ? 0 : 8},${i * 10}`).join(' ')}
              fill="none" stroke={accent} strokeWidth="0" />
            {/* Dots for perforation */}
            {Array.from({ length: 14 }, (_, i) => (
              <circle key={i} cx="7" cy={i * 12 + 6} r="3" fill={p.bg || '#f0eff5'} />
            ))}
          </svg>
        </div>

        {/* RIGHT — details */}
        <div style={{
          flex: 1,
          background: '#fff',
          display: 'flex', flexDirection: 'column', justifyContent: 'center',
          padding: '20px 22px', gap: 4,
        }}>
          {/* Top label */}
          <div style={{ fontSize: 9, fontWeight: 700, color: accent, textTransform: 'uppercase' as const, letterSpacing: '0.12em', marginBottom: 2 }}>
            Promo Code
          </div>
          <div style={{ fontSize: 15, fontWeight: 800, color: '#111', lineHeight: 1.3 }}>
            {p.headline || 'Exclusive Offer'}
          </div>
          {p.subtitle && (
            <div style={{ fontSize: 10, color: '#999', lineHeight: 1.5 }}>{p.subtitle}</div>
          )}

          {/* Code box */}
          <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 0, width: 'fit-content' }}>
            <div style={{
              background: '#f7f7f7',
              border: `2px solid ${accent}`,
              borderRight: 'none',
              borderRadius: '8px 0 0 8px',
              padding: '8px 16px',
              fontSize: 16, fontWeight: 900,
              color: '#111',
              fontFamily: 'Courier New, Courier, monospace',
              letterSpacing: '0.2em',
              lineHeight: 1,
            }}>{p.code || 'CODE'}</div>
            <div style={{
              background: accent,
              border: `2px solid ${accent}`,
              borderRadius: '0 8px 8px 0',
              padding: '8px 14px',
              fontSize: 9, fontWeight: 800,
              color: '#fff',
              letterSpacing: '0.1em',
              textTransform: 'uppercase' as const,
              lineHeight: 1,
              whiteSpace: 'nowrap' as const,
            }}>{p.copyBtnText || 'COPY'}</div>
          </div>

          {p.validUntil && (
            <div style={{ fontSize: 9, color: '#bbb', marginTop: 8 }}>{p.validUntil}</div>
          )}
        </div>

      </div>
    </div>
  );
}

function CBBadgeRow({ p }: { p: any }) {
  const badges: string[] = Array.isArray(p.badges) ? p.badges : (p.badges||'').toString().split('\n').filter(Boolean);
  return (
    <div style={{ padding:'16px 22px', background:p.bg||'#f8fafc' }}>
      {p.heading && <div style={{ textAlign:'center', fontSize:11, fontWeight:700, color:p.textColor||'#374151', marginBottom:10 }}>{p.heading}</div>}
      <div style={{ display:'flex', flexWrap:'wrap', gap:6, justifyContent:'center' }}>
        {badges.map((b:string, i:number) => (
          <div key={i} style={{ background:p.badgeBg||'#ffffff', border:`1.5px solid ${p.badgeBorderColor||'#e2e8f0'}`, borderRadius:7, padding:'5px 10px', fontSize:10, fontWeight:700, color:p.textColor||'#374151', whiteSpace:'nowrap' }}>✦ {b}</div>
        ))}
      </div>
    </div>
  );
}

function CBAnnnouncement({ p }: { p: any }) {
  return (
    <div style={{ background: p.bg || 'linear-gradient(135deg,#6366f1,#8b5cf6)', padding: `${p.padding||10}px 22px`, textAlign: 'center' }}>
      <span style={{ fontSize: p.fontSize||13, fontWeight: 700, color: p.textColor || '#fff', fontFamily: 'inherit' }}>
        {p.text || ''}
        {p.linkText && (
          <span style={{ marginLeft: 8, fontWeight: 800, textDecoration: 'underline', cursor: 'pointer' }}>{p.linkText} →</span>
        )}
      </span>
    </div>
  );
}

function CBCounter({ p }: { p: any }) {
  const items = Array.isArray(p.items) ? p.items : [];
  return (
    <div style={{ background: p.bg || 'linear-gradient(135deg,#0f172a,#1e293b)', padding: '24px 22px' }}>
      {p.heading && <div style={{ textAlign: 'center', fontSize: 15, fontWeight: 800, color: p.headingColor||'#ffffff', marginBottom: 20, letterSpacing: '-0.3px' }}>{p.heading}</div>}
      <div style={{ display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap', gap: 12 }}>
        {items.map((item: any, i: number) => (
          <EZone key={i} id={`item-${i}`} label={`Counter ${i+1}`} style={{ flex:1, minWidth:0 }}>
          <div style={{ textAlign: 'center', minWidth: 70, padding: '4px 10px', borderLeft: i > 0 ? '1px solid rgba(255,255,255,0.08)' : undefined }}>
            <div style={{ fontSize: 26, fontWeight: 900, color: p.accentColor || '#ffa42f', lineHeight: 1, letterSpacing: '-0.5px' }}>{item.num || ''}</div>
            <div style={{ fontSize: 9, color: p.labelColor||'rgba(255,255,255,0.45)', marginTop: 5, fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: '0.1em' }}>{item.label || ''}</div>
          </div>
          </EZone>
        ))}
      </div>
    </div>
  );
}

function CBImgBanner({ p }: { p: any }) {
  const h = p.height || 280;
  // Detect if overlayColor still has the old opaque default (0.88) and auto-fix display
  const overlayBg = p.overlayColor || 'linear-gradient(135deg,rgba(8,15,44,0.55),rgba(99,102,241,0.35))';
  return (
    <div style={{ position: 'relative', minHeight: h, overflow: 'hidden' }}>
      {p.imageUrl
        ? <ImgWithFallback src={p.imageUrl} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: p.imagePos || 'center' } as React.CSSProperties} fallbackStyle={{ position:'absolute', inset:0, height:'100%' } as React.CSSProperties} />
        : <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg,#080f2c,#1a1060)' }} />
      }
      <div style={{ position: 'absolute', inset: 0, background: overlayBg }} />
      <div style={{ position: 'relative', zIndex: 1, padding: '36px 22px', textAlign: (p.textAlign || 'left') as 'left'|'center'|'right' }}>
        {p.pill && (
          <div style={{ display: 'inline-block', padding: '3px 12px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 20, fontSize: 9, fontWeight: 700, color: '#fff', textTransform: 'uppercase' as const, letterSpacing: '0.12em', marginBottom: 12 }}>{p.pill}</div>
        )}
        <div style={{ fontSize: 20, fontWeight: 900, color: '#fff', lineHeight: 1.2, marginBottom: 8, letterSpacing: '-0.5px' }}>{p.headline || 'Transform Your Business'}</div>
        {p.subheadline && <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.78)', lineHeight: 1.7, marginBottom: 18 }}>{p.subheadline}</div>}
        {p.btnLabel && (
          <div style={{ display: 'inline-block', padding: '10px 24px', background: p.btnBg || '#ffa42f', color: p.btnColor || '#080f2c', borderRadius: 9, fontSize: 12, fontWeight: 800, cursor: 'default' }}>{p.btnLabel} →</div>
        )}
      </div>
    </div>
  );
}

function CBFeatureSplit({ p }: { p: any }) {
  const imgLeft = p.imagePos !== 'right';
  const imgBlock = (
    <div style={{ flex: 1, minWidth: 0 }}>
      {p.imageUrl
        ? <img src={p.imageUrl} alt={p.imageAlt || ''} style={{ width: '100%', height: 210, objectFit: 'cover', borderRadius: 14, display: 'block' }} />
        : <div style={{ height: 210, background: 'linear-gradient(135deg,#eff6ff,#e8d5ff)', borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '2px dashed #c4b5fd', gap: 8 }}>
            <Image size={30} style={{ color: '#a78bfa', opacity: 0.5 }} />
            <span style={{ fontSize: 10, color: '#a78bfa' }}>Add image URL in Properties</span>
          </div>
      }
    </div>
  );
  const txtBlock = (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: imgLeft ? '0 0 0 18px' : '0 18px 0 0' }}>
      {p.eyebrow && <div style={{ fontSize: 9, fontWeight: 700, color: p.accentColor || '#7c3aed', textTransform: 'uppercase' as const, letterSpacing: '0.12em', marginBottom: 6 }}>{p.eyebrow}</div>}
      <div style={{ fontSize: 15, fontWeight: 800, color: p.headingColor || '#080f2c', lineHeight: 1.3, marginBottom: 8 }}>{p.heading || ''}</div>
      <div style={{ fontSize: 11, color: '#6b7280', lineHeight: 1.75, marginBottom: 12 }}>{p.subheading || ''}</div>
      {Array.isArray(p.points) && p.points.map((pt: string, i: number) => (
        <div key={i} style={{ fontSize: 11, color: p.textColor || '#374151', padding: '2px 0' }}>{pt}</div>
      ))}
      {p.btnLabel && (
        <div style={{ display: 'inline-block', marginTop: 14, padding: '9px 20px', background: p.accentColor || '#7c3aed', color: '#fff', borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: 'default', alignSelf: 'flex-start' }}>{p.btnLabel} →</div>
      )}
    </div>
  );
  return (
    <div style={{ padding: '18px 22px', background: p.bg || '#f8fafc', display: 'flex', gap: 0, alignItems: 'center' }}>
      {imgLeft ? <>{imgBlock}{txtBlock}</> : <>{txtBlock}{imgBlock}</>}
    </div>
  );
}

function CBCardGrid({ p }: { p: any }) {
  const cards = Array.isArray(p.cards) ? p.cards : [];
  const cols = p.columns || 3;
  const accentColor = p.accentColor || '#6366f1';
  const cardStyle = p.cardStyle || 'elevated';
  const getStyle = (): React.CSSProperties => {
    if (cardStyle === 'bordered')   return { background: '#fff', border: `2px solid ${accentColor}`, borderRadius: 12, padding: '14px' };
    if (cardStyle === 'glass')      return { background: 'rgba(255,255,255,0.65)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.6)', borderRadius: 12, padding: '14px', boxShadow: '0 4px 24px rgba(0,0,0,0.04)' };
    if (cardStyle === 'top-accent') return { background: '#fff', border: '1px solid #e2e8f0', borderTop: `3px solid ${accentColor}`, borderRadius: 12, padding: '14px' };
    return { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '14px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' };
  };
  return (
    <div style={{ padding: '18px 22px', background: p.bg || '#ffffff' }}>
      {p.eyebrow && <div style={{ textAlign: 'center', fontSize: 8, fontWeight: 700, color: accentColor, textTransform: 'uppercase' as const, letterSpacing: '0.12em', marginBottom: 4 }}>{p.eyebrow}</div>}
      <div style={{ textAlign: 'center', fontSize: 15, fontWeight: 800, color: '#080f2c', marginBottom: 14 }}>{p.heading || 'Our Approach'}</div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 8 }}>
        {cards.slice(0, cols * 2).map((card: any, i: number) => (
          <div key={i} style={getStyle()}>
            <div style={{ width: 34, height: 34, background: `${accentColor}18`, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
              <span dangerouslySetInnerHTML={{ __html: ico(card.icon || 'check', accentColor, 15) }} />
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#080f2c', marginBottom: 3 }}>{card.heading || ''}</div>
            <div style={{ fontSize: 9, color: '#6b7280', lineHeight: 1.6 }}>{card.desc || ''}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CBSteps({ p }: { p: any }) {
  const items = Array.isArray(p.items) ? p.items : [];
  const accentColor = p.accentColor || '#6366f1';
  return (
    <div style={{ padding: '18px 22px', background: p.bg || '#f8fafc' }}>
      {p.heading && <div style={{ textAlign: 'center', fontSize: 14, fontWeight: 800, color: '#080f2c', marginBottom: 18 }}>{p.heading}</div>}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 0 }}>
        {items.map((item: any, i: number) => (
          <div key={i} style={{ flex: 1, textAlign: 'center', position: 'relative', padding: '0 4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8, position: 'relative' }}>
              {i > 0 && <div style={{ position: 'absolute', right: '50%', top: '50%', width: '100%', height: 2, background: `${accentColor}25`, transform: 'translateY(-50%)' }} />}
              {i < items.length - 1 && <div style={{ position: 'absolute', left: '50%', top: '50%', width: '100%', height: 2, background: `${accentColor}25`, transform: 'translateY(-50%)' }} />}
              <div style={{ width: 34, height: 34, background: accentColor, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 900, color: '#fff', position: 'relative', zIndex: 1, flexShrink: 0 }}>{item.num || String(i + 1).padStart(2, '0')}</div>
            </div>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#080f2c', marginBottom: 2 }}>{item.title || ''}</div>
            <div style={{ fontSize: 9, color: '#6b7280', lineHeight: 1.5 }}>{item.desc || ''}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CBProductCard({ p }: { p: any }) {
  const feats = (p.features||'').split('\n').filter(Boolean);
  return (
    <div style={{ padding:'16px 22px', background: p.bg||'#f8fafc' }}>
      <div style={{ background:'#fff', borderRadius:14, overflow:'hidden', border:'1px solid #e2e8f0', boxShadow:'0 4px 20px rgba(0,0,0,0.06)' }}>
        {p.imageUrl
          ? <img src={p.imageUrl} alt="" style={{ width:'100%', height:160, objectFit:'cover', display:'block' }} />
          : <div style={{ height:140, background:`linear-gradient(135deg,${p.accentColor||'#6366f1'}18,${p.accentColor||'#6366f1'}30)`, display:'flex', alignItems:'center', justifyContent:'center', gap:8, flexDirection:'column' }}>
              <Image size={28} style={{ color: p.accentColor||'#6366f1', opacity: 0.4 }} />
              <span style={{ fontSize:10, color: p.accentColor||'#6366f1', opacity:0.6, fontWeight:600 }}>Add product image</span>
            </div>
        }
        <div style={{ padding:'16px 18px' }}>
          {p.badge && <div style={{ display:'inline-block', padding:'2px 8px', background:p.accentColor||'#6366f1', borderRadius:20, fontSize:8, fontWeight:700, color:'#fff', marginBottom:8 }}>{p.badge}</div>}
          <div style={{ fontSize:14, fontWeight:800, color:'#080f2c', marginBottom:4 }}>{p.name||'Package Name'}</div>
          <div style={{ fontSize:10, color:'#6b7280', lineHeight:1.7, marginBottom:10 }}>{p.desc||''}</div>
          <div style={{ display:'flex', alignItems:'baseline', gap:8, marginBottom:10 }}>
            <div style={{ fontSize:22, fontWeight:900, color:p.accentColor||'#6366f1' }}>{p.price||'₹0'}</div>
            {p.originalPrice && <div style={{ fontSize:11, color:'#94a3b8', textDecoration:'line-through' }}>{p.originalPrice}</div>}
          </div>
          <div style={{ height:1, background:'#f1f5f9', marginBottom:10 }} />
          {feats.slice(0,4).map((f:string,i:number) => <div key={i} style={{ fontSize:10, color:'#374151', padding:'2px 0' }}>✓ {f}</div>)}
          {p.btnLabel && <div style={{ marginTop:14, padding:'10px', background:p.accentColor||'#6366f1', borderRadius:8, textAlign:'center', fontSize:11, fontWeight:700, color:'#fff', cursor:'default' }}>{p.btnLabel} →</div>}
        </div>
      </div>
    </div>
  );
}

function CBComparison({ p }: { p: any }) {
  const cols = Array.isArray(p.cols) ? p.cols : ['Feature','Haftusaar','Others'];
  const rows = Array.isArray(p.rows) ? p.rows : [];
  return (
    <div style={{ padding:'18px 22px', background: p.bg||'#ffffff' }}>
      {p.heading && <div style={{ textAlign:'center', fontSize:15, fontWeight:800, color:'#080f2c', marginBottom:16 }}>{p.heading}</div>}
      <div style={{ borderRadius:10, overflow:'hidden', border:'1px solid #e2e8f0' }}>
        <div style={{ display:'grid', gridTemplateColumns:`2fr ${cols.slice(1).map(()=>'1fr').join(' ')}`, background:p.headerBg||'#080f2c' }}>
          {cols.map((col:string,i:number) => <div key={i} style={{ padding:'9px 12px', fontSize:10, fontWeight:700, color:i===1?'#ffa42f':'rgba(255,255,255,0.7)', textAlign:i===0?'left':'center', borderLeft:i>0?'1px solid rgba(255,255,255,0.08)':undefined }}>{col}</div>)}
        </div>
        {rows.map((row:string[],ri:number) => (
          <div key={ri} style={{ display:'grid', gridTemplateColumns:`2fr ${cols.slice(1).map(()=>'1fr').join(' ')}`, background:ri%2===1?'#f8fafc':'#fff', borderTop:'1px solid #e2e8f0' }}>
            {row.map((cell:string,ci:number) => {
              const isCheck = cell==='✓'; const isCross = cell==='✗';
              const color = isCheck?(p.checkColor||'#07c07e'):isCross?(p.crossColor||'#fd3246'):'#374151';
              return <div key={ci} style={{ padding:'8px 12px', fontSize:ci===0?11:14, fontWeight:ci===0?400:700, color, textAlign:ci===0?'left':'center', borderLeft:ci>0?'1px solid #e2e8f0':undefined }}>{cell}</div>;
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function CBGallery({ p }: { p: any }) {
  const imgs: string[] = Array.isArray(p.images) ? p.images : ['','',''];
  const caps: string[] = Array.isArray(p.captions) ? p.captions : [];
  const cols = p.layout==='2-col'?2:p.layout==='4-col'?4:3;
  const r = p.radius ?? 8;
  return (
    <div style={{ padding:'12px 22px 18px', background: p.bg||'#ffffff' }}>
      {p.heading && <div style={{ fontSize:13, fontWeight:700, color:'#080f2c', marginBottom:8 }}>{p.heading}</div>}
      <div style={{ display:'grid', gridTemplateColumns:`repeat(${cols},1fr)`, gap: p.gap ?? 6 }}>
        {imgs.slice(0,cols).map((img:string,i:number) => (
          <div key={i}>
            {img
              ? <img src={img} alt={caps[i]||''} style={{ width:'100%', height:120, objectFit:'cover', borderRadius:r, display:'block' }} />
              : <div style={{ height:120, background:'linear-gradient(135deg,#f0f4f8,#e2e8f0)', borderRadius:r, display:'flex', alignItems:'center', justifyContent:'center', border:'1.5px dashed #cbd5e1', flexDirection:'column', gap:6 }}>
                  <Image size={22} style={{ color:'#94a3b8', opacity:0.5 }} />
                  <span style={{ fontSize:9, color:'#94a3b8', fontWeight:600 }}>Slot {i+1}</span>
                </div>
            }
            {caps[i] && <div style={{ fontSize:9, color:'#94a3b8', textAlign:'center', marginTop:4 }}>{caps[i]}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function CBRatingStrip({ p }: { p: any }) {
  const rVal = parseFloat(p.rating||'4.1');
  const stars = Array.from({length:5},(_,i) => i<Math.floor(rVal) ? '★' : '☆').join('');
  return (
    <div style={{ background: p.bg||'linear-gradient(135deg,#0f172a,#1e293b)', padding:'24px 22px', textAlign:'center' }}>
      <div style={{ fontSize:28, color: p.platformColor||'#f59e0b', letterSpacing:3, marginBottom:4 }}>{stars}</div>
      <div style={{ fontSize:26, fontWeight:900, color: p.textColor||'#fff', lineHeight:1, marginBottom:3 }}>
        {p.rating||'4.1'}<span style={{ fontSize:12, fontWeight:400, opacity:0.4 }}> / {p.maxRating||5}</span>
      </div>
      <div style={{ fontSize:10, color:'rgba(255,255,255,0.4)', marginBottom:12 }}>Based on {p.reviewCount||'142'} reviews</div>
      {p.headline && <div style={{ fontSize:13, fontWeight:700, color: p.textColor||'#fff', marginBottom:3 }}>{p.headline}</div>}
      {p.subtext && <div style={{ fontSize:10, color: p.platformColor||'#f59e0b' }}>→ {p.subtext}</div>}
    </div>
  );
}

function CBAlertBox({ p }: { p: any }) {
  const map: Record<string,{bg:string;border:string;color:string;icon:any}> = {
    info:    { bg:'#eff6ff', border:'#3b82f6', color:'#1d4ed8', icon:Bell },
    success: { bg:'#f0fdf4', border:'#16a34a', color:'#15803d', icon:Check },
    warning: { bg:'#fffbeb', border:'#f59e0b', color:'#b45309', icon:Zap },
    error:   { bg:'#fff1f2', border:'#fd3246', color:'#be123c', icon:X },
  };
  const s = map[p.type||'info'] || map.info;
  const Ic = s.icon;
  return (
    <div style={{ padding:'10px 22px 16px' }}>
      <div style={{ background:s.bg, borderLeft:`4px solid ${s.border}`, borderRadius:'0 10px 10px 0', display:'flex', gap:10, padding:'14px 14px' }}>
        {p.showIcon!==false && (
          <div style={{ width:28, height:28, background:s.border, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <Ic size={13} style={{ color:'#fff' }} />
          </div>
        )}
        <div>
          {p.title && <div style={{ fontSize:12, fontWeight:700, color:'#080f2c', marginBottom:3 }}>{p.title}</div>}
          <div style={{ fontSize:11, color:'#374151', lineHeight:1.7 }}>{p.text||''}</div>
        </div>
      </div>
    </div>
  );
}

function CBPullQuote({ p }: { p: any }) {
  const isLarge = p.size === 'large';
  const ac = p.accentColor || '#6366f1';
  return (
    <div style={{ padding:'18px 22px', background: p.bg||'#f8fafc' }}>
      <div style={{ position:'relative', background:'#fff', borderRadius:14, padding:isLarge?'28px 30px':'18px 22px', border:'1px solid #e2e8f0', borderTop:`4px solid ${ac}`, boxShadow:`0 4px 24px ${ac}12` }}>
        <div style={{ fontSize:isLarge?52:36, color:ac, lineHeight:0.5, fontFamily:'Georgia,serif', opacity:0.18, position:'absolute', top:isLarge?16:10, left:isLarge?20:14 }}>&ldquo;</div>
        <div style={{ fontSize:isLarge?14:12, fontWeight:600, color: p.quoteColor||'#080f2c', lineHeight:1.8, fontStyle:'italic', textAlign:'center', padding:'0 16px' }}>{p.quote||'Your quote here...'}</div>
        {p.author && <div style={{ textAlign:'center', fontSize:10, color: p.authorColor||'#6b7280', marginTop:12, fontWeight:600 }}>{p.author}</div>}
        <div style={{ width:32, height:3, background:ac, borderRadius:2, margin:'12px auto 0' }} />
      </div>
    </div>
  );
}

function CBCountdown({ p }: { p: any }) {
  const ac  = p.accentColor || '#6366f1';
  const bg  = p.bg || 'linear-gradient(135deg,#0f172a,#1e293b)';
  const tc  = p.textColor || '#ffffff';
  const [timeLeft, setTimeLeft] = useState({d:0,h:0,m:0,s:0});
  useEffect(() => {
    if (!p.deadline) return;
    const update = () => {
      const diff = new Date(p.deadline).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft({d:0,h:0,m:0,s:0}); return; }
      setTimeLeft({ d:Math.floor(diff/86400000), h:Math.floor(diff/3600000)%24, m:Math.floor(diff/60000)%60, s:Math.floor(diff/1000)%60 });
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [p.deadline]);
  const units = p.deadline
    ? [{ l:'Days', n:String(timeLeft.d).padStart(2,'0') },{ l:'Hours', n:String(timeLeft.h).padStart(2,'0') },{ l:'Mins', n:String(timeLeft.m).padStart(2,'0') },{ l:'Secs', n:String(timeLeft.s).padStart(2,'0') }]
    : [{ l:'Hours', n:'00' },{ l:'Minutes', n:'00' },{ l:'Seconds', n:'00' }];
  return (
    <div style={{ background:bg, padding:'28px 22px', textAlign:'center' }}>
      {p.heading && <div style={{ fontSize:10, fontWeight:700, color:ac, textTransform:'uppercase', letterSpacing:'0.14em', marginBottom:5 }}>{p.heading}</div>}
      {p.subheading && <div style={{ fontSize:12, color:tc, opacity:0.6, marginBottom:18 }}>{p.subheading}</div>}
      <div style={{ display:'flex', justifyContent:'center', alignItems:'flex-start', gap:4, marginBottom:18 }}>
        {units.map((u,i) => (
          <React.Fragment key={u.l}>
            <div style={{ textAlign:'center' }}>
              <div style={{ width:64, height:64, background:'rgba(255,255,255,0.1)', borderRadius:12, border:'1px solid rgba(255,255,255,0.12)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:26, fontWeight:900, color:tc }}>{u.n}</div>
              <div style={{ fontSize:8, fontWeight:700, color:ac, textTransform:'uppercase', letterSpacing:'0.1em', marginTop:5 }}>{u.l}</div>
            </div>
            {i < 2 && <div style={{ fontSize:22, fontWeight:900, color:tc, opacity:0.3, paddingTop:16 }}>:</div>}
          </React.Fragment>
        ))}
      </div>
      {p.promoText && <div style={{ display:'inline-block', padding:'4px 16px', background:ac, borderRadius:20, fontSize:12, fontWeight:800, color:'#fff', marginBottom:16 }}>{p.promoText}</div>}
      {p.btnLabel && <div style={{ display:'inline-block', padding:'11px 28px', background:p.btnBg||'#ffa42f', color:p.btnColor||'#080f2c', borderRadius:9, fontSize:13, fontWeight:800 }}>{p.btnLabel} →</div>}
    </div>
  );
}

function CBTeamCards({ p }: { p: any }) {
  const ac = p.accentColor || '#6366f1';
  const members = Array.isArray(p.members) ? p.members : [];
  const cols = Math.min(p.columns || 3, members.length || 3);
  return (
    <div style={{ padding:'18px 22px', background: p.bg||'#f8fafc' }}>
      {p.eyebrow && <div style={{ textAlign:'center', fontSize:8, fontWeight:700, color:ac, textTransform:'uppercase', letterSpacing:'0.12em', marginBottom:4 }}>{p.eyebrow}</div>}
      {p.heading && <div style={{ textAlign:'center', fontSize:15, fontWeight:800, color:'#080f2c', marginBottom:14 }}>{p.heading}</div>}
      <div style={{ display:'grid', gridTemplateColumns:`repeat(${cols},1fr)`, gap:8 }}>
        {members.slice(0,6).map((m:any,i:number) => {
          const initials = (m.name||'?').split(' ').map((n:string)=>n[0]).join('').slice(0,2).toUpperCase();
          return (
            <div key={i} style={{ background:'#fff', borderRadius:12, padding:'16px 12px', textAlign:'center', border:'1px solid #e2e8f0', boxShadow:'0 2px 8px rgba(0,0,0,0.04)' }}>
              <div style={{ width:44, height:44, background: m.avatarColor||ac, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:15, fontWeight:800, color:'#fff', margin:'0 auto 10px' }}>
                {m.avatarUrl ? <img src={m.avatarUrl} style={{ width:44,height:44,borderRadius:'50%',objectFit:'cover',display:'block' }} alt={m.name||''} /> : initials}
              </div>
              <div style={{ fontSize:12, fontWeight:700, color:'#080f2c', marginBottom:2 }}>{m.name||'Name'}</div>
              <div style={{ fontSize:9, fontWeight:600, color:ac, marginBottom:6 }}>{m.role||'Role'}</div>
              {m.bio && <div style={{ fontSize:9, color:'#94a3b8', lineHeight:1.5 }}>{m.bio}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CBAppDownload({ p }: { p: any }) {
  const bg  = p.bg || 'linear-gradient(135deg,#6366f1,#8b5cf6)';
  const tc  = p.textColor || '#ffffff';
  const acc = p.accentColor || '#ffa42f';
  return (
    <div style={{ background:bg, padding:'28px 22px', textAlign:'center' }}>
      {p.mockupImageUrl && <img src={p.mockupImageUrl} alt="App" style={{ height:120, width:'auto', display:'block', margin:'0 auto 16px', borderRadius:12 }} />}
      {p.heading && <div style={{ fontSize:18, fontWeight:900, color:tc, marginBottom:6 }}>{p.heading}</div>}
      {p.subheading && <div style={{ fontSize:11, color:tc, opacity:0.65, lineHeight:1.7, marginBottom:20, maxWidth:320, margin:'0 auto 20px' }}>{p.subheading}</div>}
      <div style={{ display:'flex', justifyContent:'center', gap:10, flexWrap:'wrap' }}>
        {['App Store','Google Play'].map(s => (
          <div key={s} style={{ padding:'10px 18px', background:'rgba(255,255,255,0.13)', borderRadius:10, border:'1px solid rgba(255,255,255,0.2)', textAlign:'left' }}>
            <div style={{ fontSize:8, color:'rgba(255,255,255,0.55)', marginBottom:1 }}>Download on the</div>
            <div style={{ fontSize:13, fontWeight:800, color:'#fff' }}>{s}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CBEventCard({ p }: { p: any }) {
  const ac = p.accentColor || '#7c3aed';
  return (
    <div style={{ padding:'14px 22px', background: p.bg||'#ffffff' }}>
      <div style={{ borderRadius:14, overflow:'hidden', border:'1px solid #e2e8f0', boxShadow:'0 4px 16px rgba(0,0,0,0.06)' }}>
        <div style={{ background:ac, padding:'18px 20px', display:'flex', alignItems:'flex-start', justifyContent:'space-between' }}>
          <div>
            {p.badge && <div style={{ display:'inline-block', padding:'2px 10px', background:'rgba(255,255,255,0.18)', borderRadius:20, fontSize:8, fontWeight:700, color:'#fff', marginBottom:8 }}>{p.badge}</div>}
            <div style={{ fontSize:16, fontWeight:900, color:'#fff', lineHeight:1.25 }}>{p.title||'Event Name'}</div>
          </div>
          <div style={{ width:44, height:44, background:'rgba(255,255,255,0.16)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <Calendar size={20} style={{ color:'#fff' }} />
          </div>
        </div>
        <div style={{ padding:'16px 20px', background:'#fff' }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:12 }}>
            <div>
              <div style={{ fontSize:8, fontWeight:700, color:ac, textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:3 }}>Date & Time</div>
              <div style={{ fontSize:12, fontWeight:600, color:'#080f2c' }}>{p.date||'{{date}}'}</div>
              {p.time && <div style={{ fontSize:10, color:'#6b7280' }}>{p.time}</div>}
            </div>
            <div>
              <div style={{ fontSize:8, fontWeight:700, color:ac, textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:3 }}>Venue</div>
              <div style={{ fontSize:12, fontWeight:600, color:'#080f2c' }}>{p.venue||''}</div>
              {p.address && <div style={{ fontSize:10, color:'#6b7280' }}>{p.address}</div>}
            </div>
          </div>
          {p.description && <div style={{ fontSize:11, color:'#6b7280', lineHeight:1.7, borderTop:'1px solid #f1f5f9', paddingTop:12, marginBottom:12 }}>{p.description}</div>}
          {p.btnLabel && <div style={{ display:'inline-block', padding:'9px 22px', background:ac, color:'#fff', borderRadius:8, fontSize:12, fontWeight:700 }}>{p.btnLabel} →</div>}
        </div>
      </div>
    </div>
  );
}

function CBNewsletterCta({ p }: { p: any }) {
  const bg  = p.bg || 'linear-gradient(135deg,#6366f1,#8b5cf6)';
  const acc = p.accentColor || '#ffa42f';
  const perks = (p.perks||'').split('\n').filter(Boolean);
  return (
    <div style={{ background:bg, padding:'24px 22px' }}>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, alignItems:'center' }}>
        <div>
          {p.eyebrow && <div style={{ fontSize:8, fontWeight:700, color:acc, textTransform:'uppercase', letterSpacing:'0.14em', marginBottom:5 }}>{p.eyebrow}</div>}
          <div style={{ fontSize:16, fontWeight:900, color:'#fff', lineHeight:1.25, marginBottom:7 }}>{p.heading||'Join Our Newsletter'}</div>
          {p.subheading && <div style={{ fontSize:10, color:'rgba(255,255,255,0.65)', lineHeight:1.7, marginBottom:10 }}>{p.subheading}</div>}
          {perks.map((pk:string,i:number) => <div key={i} style={{ fontSize:10, color:'rgba(255,255,255,0.8)', marginBottom:3 }}>✓ {pk}</div>)}
        </div>
        <div style={{ background:'rgba(255,255,255,0.12)', borderRadius:12, padding:'16px', border:'1px solid rgba(255,255,255,0.18)' }}>
          <div style={{ background:'rgba(255,255,255,0.9)', borderRadius:7, padding:'9px 12px', fontSize:11, color:'#94a3b8', marginBottom:8 }}>{p.placeholder||'Enter your email...'}</div>
          <div style={{ textAlign:'center', padding:'10px 16px', background:acc, borderRadius:7, fontSize:12, fontWeight:800, color:'#080f2c' }}>{p.btnLabel||'Subscribe Free'} →</div>
          <div style={{ textAlign:'center', fontSize:8, color:'rgba(255,255,255,0.3)', marginTop:8 }}>No spam. Unsubscribe anytime.</div>
        </div>
      </div>
    </div>
  );
}

function CBMapCard({ p }: { p: any }) {
  const ac = p.accentColor || '#6366f1';
  return (
    <div style={{ padding:'14px 22px', background: p.bg||'#ffffff' }}>
      <div style={{ borderRadius:14, overflow:'hidden', border:'1px solid #e2e8f0', boxShadow:'0 4px 16px rgba(0,0,0,0.05)' }}>
        {p.mapImageUrl
          ? <img src={p.mapImageUrl} alt="Map" style={{ width:'100%', height:150, objectFit:'cover', display:'block' }} />
          : <div style={{ height:150, background:'linear-gradient(135deg,#e0e7ff,#c7d2fe)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:6, position:'relative' }}>
              <MapPin size={28} style={{ color:ac }} />
              <div style={{ fontSize:11, fontWeight:700, color:ac }}>{p.city||'City, Country'}</div>
              <div style={{ position:'absolute', inset:0, backgroundImage:'repeating-linear-gradient(0deg,rgba(99,102,241,0.04) 0,rgba(99,102,241,0.04) 1px,transparent 1px,transparent 32px),repeating-linear-gradient(90deg,rgba(99,102,241,0.04) 0,rgba(99,102,241,0.04) 1px,transparent 1px,transparent 32px)' }} />
            </div>
        }
        <div style={{ padding:'16px 18px', background:'#fff' }}>
          {p.heading && <div style={{ fontSize:14, fontWeight:800, color:'#080f2c', marginBottom:12 }}>{p.heading}</div>}
          <div style={{ display:'flex', alignItems:'flex-start', gap:8, marginBottom:8 }}>
            <div style={{ width:20, height:20, background:`${ac}18`, borderRadius:5, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}><MapPin size={11} style={{ color:ac }} /></div>
            <div>
              <div style={{ fontSize:11, fontWeight:600, color:'#080f2c' }}>{p.address||''}</div>
              <div style={{ fontSize:10, color:'#6b7280' }}>{p.city||''}</div>
              <div style={{ fontSize:10, color:'#6b7280' }}>{p.country||''}</div>
            </div>
          </div>
          {p.showContact!==false && p.phone && <div style={{ fontSize:11, color:'#374151', marginBottom:4 }}>📞 {p.phone}</div>}
          {p.showContact!==false && p.email && <div style={{ fontSize:11, color:'#374151' }}>✉ {p.email}</div>}
        </div>
      </div>
    </div>
  );
}

function CanvasView({ block, isSel, activeEl, onEl }: { block:Block; isSel:boolean; activeEl:string|null; onEl:(id:string)=>void }) {
  const inner = () => {
    const p = block.props;
    switch(block.type) {
      case 'header':         return <CBHeader p={p} />;
      case 'hero':           return <CBHero p={p} />;
      case 'text':           return <CBText p={p} />;
      case 'button':         return <CBButton p={p} />;
      case 'divider':        return <CBDivider p={p} />;
      case 'spacer':         return <CBSpacer p={p} />;
      case 'services':       return <CBServices p={p} />;
      case 'stats':          return <CBStats p={p} />;
      case 'two-col':        return <CBTwoCol p={p} />;
      case 'image':          return <CBImage p={p} />;
      case 'callout':        return <CBCallout p={p} />;
      case 'testimonial':    return <CBTestimonial p={p} />;
      case 'cta-section':    return <CBCtaSection p={p} />;
      case 'pricing':        return <CBPricing p={p} />;
      case 'icon-features':  return <CBIconFeatures p={p} />;
      case 'social':         return <CBSocial p={p} />;
      case 'signature':      return <CBSignature p={p} />;
      case 'video':          return <CBVideo p={p} />;
      case 'list':           return <CBList p={p} />;
      case 'faq':            return <CBFaq p={p} />;
      case 'timeline':       return <CBTimeline p={p} />;
      case 'table':          return <CBTable p={p} />;
      case 'coupon':         return <CBCoupon p={p} />;
      case 'badge-row':      return <CBBadgeRow p={p} />;
      case 'announcement':   return <CBAnnnouncement p={p} />;
      case 'counter':        return <CBCounter p={p} />;
      case 'img-banner':     return <CBImgBanner p={p} />;
      case 'feature-split':  return <CBFeatureSplit p={p} />;
      case 'card-grid':      return <CBCardGrid p={p} />;
      case 'steps':          return <CBSteps p={p} />;
      case 'product-card':   return <CBProductCard p={p} />;
      case 'comparison':     return <CBComparison p={p} />;
      case 'gallery':        return <CBGallery p={p} />;
      case 'rating-strip':   return <CBRatingStrip p={p} />;
      case 'alert-box':      return <CBAlertBox p={p} />;
      case 'pull-quote':     return <CBPullQuote p={p} />;
      case 'countdown':      return <CBCountdown p={p} />;
      case 'team-cards':     return <CBTeamCards p={p} />;
      case 'app-download':   return <CBAppDownload p={p} />;
      case 'event-card':     return <CBEventCard p={p} />;
      case 'newsletter-cta': return <CBNewsletterCta p={p} />;
      case 'map-card':       return <CBMapCard p={p} />;
      case 'footer':         return <CBFooter p={p} />;
      default: return null;
    }
  };
  return (
    <ECtx.Provider value={{ isSel, activeEl, onEl }}>
      {inner()}
    </ECtx.Provider>
  );
}

/* ─── Social Platform Editor ─── */
interface SPEntry { id: string; label: string; url: string; }
function SocialPlatformEditor({ value, onChange, compact = false }: { value: SPEntry[]; onChange: (v: SPEntry[]) => void; compact?: boolean }) {
  const [showPicker, setShowPicker] = useState(false);
  const add = (id: string) => {
    if (value.find(x => x.id === id)) return;
    const sp = getSP(id);
    onChange([...value, { id, label: sp.label, url: '' }]);
    setShowPicker(false);
  };
  const remove = (i: number) => onChange(value.filter((_, j) => j !== i));
  const update = (i: number, field: 'label' | 'url', v: string) => {
    const next = [...value]; next[i] = { ...next[i], [field]: v }; onChange(next);
  };
  const move = (i: number, dir: -1 | 1) => {
    const next = [...value];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const used = new Set(value.map(x => x.id));
  const inputSt2: React.CSSProperties = { width:'100%', padding:'5px 8px', borderRadius:6, border:'1px solid var(--bg-border-strong)', background:'var(--bg-elevated)', color:'var(--text-primary)', fontSize:11, outline:'none' };
  return (
    <div>
      {value.map((plt, i) => {
        const sp = getSP(plt.id);
        return (
          <div key={i} style={{ background:'var(--bg-elevated)', border:'1px solid var(--bg-border)', borderRadius:8, padding:'8px 10px', marginBottom:6 }}>
            <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:compact ? 0 : 6 }}>
              <div style={{ width:20, height:20, borderRadius:4, background:sp.bg, flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
                <span style={{ fontSize:0 }} dangerouslySetInnerHTML={{ __html: sp.svg }} />
              </div>
              <span style={{ fontSize:11, fontWeight:600, color:'var(--text-primary)', flex:1 }}>{sp.label}</span>
              <button onClick={() => move(i, -1)} disabled={i===0} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:'0 2px', opacity:i===0?0.3:1 }}>↑</button>
              <button onClick={() => move(i, 1)} disabled={i===value.length-1} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:'0 2px', opacity:i===value.length-1?0.3:1 }}>↓</button>
              <button onClick={() => remove(i)} style={{ background:'none', border:'none', cursor:'pointer', color:'#fd3246', padding:'0 2px', display:'flex' }}><Trash2 size={12}/></button>
            </div>
            {!compact && (
              <>
                <div style={{ marginBottom:4 }}>
                  <div style={{ fontSize:9, color:'var(--text-muted)', marginBottom:2 }}>Label</div>
                  <input value={plt.label} onChange={e => update(i, 'label', e.target.value)} style={inputSt2} placeholder={sp.label} />
                </div>
                <div>
                  <div style={{ fontSize:9, color:'var(--text-muted)', marginBottom:2 }}>URL</div>
                  <input value={plt.url} onChange={e => update(i, 'url', e.target.value)} style={inputSt2} placeholder={`https://...`} />
                </div>
              </>
            )}
            {compact && (
              <input value={plt.url} onChange={e => update(i, 'url', e.target.value)} style={{ ...inputSt2, marginTop:4 }} placeholder={`${sp.label} URL`} />
            )}
          </div>
        );
      })}
      {showPicker ? (
        <div style={{ background:'var(--bg-card)', border:'1px solid var(--bg-border)', borderRadius:10, padding:8, marginTop:4 }}>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--text-muted)', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.08em' }}>Add Platform</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:4 }}>
            {SOCIAL_PLATFORMS.map(sp => (
              <button key={sp.id} onClick={() => add(sp.id)} disabled={used.has(sp.id)}
                style={{ display:'flex', alignItems:'center', gap:6, padding:'6px 8px', borderRadius:7, border:'1px solid var(--bg-border)', background: used.has(sp.id) ? 'var(--bg-base)' : 'var(--bg-elevated)', cursor: used.has(sp.id) ? 'default' : 'pointer', opacity: used.has(sp.id) ? 0.4 : 1 }}>
                <div style={{ width:16, height:16, borderRadius:3, background:sp.bg, flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <span style={{ fontSize:0 }} dangerouslySetInnerHTML={{ __html: sp.svg }} />
                </div>
                <span style={{ fontSize:10, color:'var(--text-primary)', fontWeight:600 }}>{sp.label}</span>
                {used.has(sp.id) && <span style={{ fontSize:9, color:'var(--text-muted)', marginLeft:'auto' }}>✓</span>}
              </button>
            ))}
          </div>
          <button onClick={() => setShowPicker(false)} style={{ marginTop:6, width:'100%', padding:'5px', borderRadius:6, border:'1px solid var(--bg-border)', background:'none', color:'var(--text-muted)', fontSize:11, cursor:'pointer' }}>Cancel</button>
        </div>
      ) : (
        <button onClick={() => setShowPicker(true)} style={{ width:'100%', padding:'7px', borderRadius:7, border:'1.5px dashed var(--bg-border-strong)', background:'none', color:'var(--text-muted)', fontSize:11, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:5, marginTop:2 }}>
          <Plus size={12}/> Add Platform
        </button>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   PROPERTIES PANEL
══════════════════════════════════════════════════════════ */

const inputSt: React.CSSProperties = { width:'100%', padding:'8px 11px', borderRadius:8, border:'1px solid var(--bg-border-strong)', background:'var(--bg-overlay)', color:'var(--text-primary)', fontSize:12, outline:'none', boxSizing:'border-box', fontFamily:'inherit', transition:'border-color 0.15s' };
const taSt: React.CSSProperties = { ...inputSt, resize:'vertical', lineHeight:'1.6' };

const BRAND_SWATCHES = [
  '#080f2c','#0f172a','#1e293b',
  '#6366f1','#7c3aed','#8b5cf6',
  '#ffa42f','#f59e0b','#f97316',
  '#ec4899','#fd3246','#e11d48',
  '#14b8a6','#07c07e','#22d3ee',
  '#3b82f6','#f8fafc','#ffffff',
];

const API_HOST = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1').replace('/api/v1', '');

function ImageUpload({ value, onChange, accept = 'image/*,video/*', label = 'Upload or paste URL' }: { value: string; onChange:(url:string)=>void; accept?: string; label?: string }) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      onChange(`${API_HOST}${res.data.data.url}`);
      toast.success('Uploaded!');
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
  };
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
      <input value={value||''} onChange={e=>onChange(e.target.value)} placeholder="https://... or upload below" style={inputSt} />
      <input ref={fileRef} type="file" accept={accept} onChange={handleFile} style={{ display:'none' }} />
      <div style={{ display:'flex', gap:5 }}>
        <button onClick={()=>fileRef.current?.click()} disabled={uploading}
          style={{ flex:1, padding:'7px 10px', borderRadius:7, border:'1.5px dashed var(--bg-border-strong)', background:'var(--bg-elevated)', color:'var(--text-secondary)', fontSize:11, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:5, opacity:uploading?0.6:1 }}>
          {uploading ? <div style={{ width:10,height:10,borderRadius:'50%',border:'2px solid var(--accent)',borderTopColor:'transparent',animation:'spin 0.7s linear infinite' }} /> : <Upload size={11} />}
          {uploading ? 'Uploading…' : 'Upload File'}
        </button>
        {value && <button onClick={()=>onChange('')} style={{ padding:'7px 10px', borderRadius:7, border:'1px solid var(--bg-border-strong)', background:'var(--bg-elevated)', color:'var(--text-muted)', fontSize:11, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}><X size={11}/></button>}
      </div>
      {value && <div style={{ borderRadius:7, overflow:'hidden', border:'1px solid var(--bg-border)', background:'var(--bg-overlay)', padding:4 }}>
        <img src={value} alt="" style={{ width:'100%', height:80, objectFit:'cover', borderRadius:5, display:'block' }} onError={e=>(e.currentTarget.style.display='none')} />
      </div>}
    </div>
  );
}

function PropSection({ title, children, open: defaultOpen = true }: { title: string; children: React.ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ borderBottom:'1px solid var(--bg-border)' }}>
      <button onClick={()=>setOpen(v=>!v)} style={{ width:'100%', padding:'11px 14px', display:'flex', alignItems:'center', gap:8, background:'none', border:'none', cursor:'pointer' }}>
        <div style={{ width:3, height:14, borderRadius:2, background:'var(--accent)', flexShrink:0, opacity: open ? 1 : 0.35, transition:'opacity 0.15s' }} />
        <span style={{ fontSize:10, fontWeight:800, flex:1, textAlign:'left', textTransform:'uppercase', letterSpacing:'0.09em', color:'var(--text-secondary)' }}>{title}</span>
        <ChevronDownIcon size={12} style={{ transform:open?'rotate(0)':'rotate(-90deg)', transition:'transform 0.15s', color:'var(--text-muted)', flexShrink:0 }} />
      </button>
      {open && <div style={{ padding:'4px 14px 16px' }}>{children}</div>}
    </div>
  );
}

function PField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom:14 }}>
      <div style={{ fontSize:10, fontWeight:700, color:'var(--text-muted)', marginBottom:6, letterSpacing:'0.05em', textTransform:'uppercase' }}>{label}</div>
      {children}
    </div>
  );
}

function ColorPicker({ value, onChange }: { value: string; onChange: (c:string)=>void }) {
  return (
    <div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(9,1fr)', gap:4, marginBottom:8 }}>
        {BRAND_SWATCHES.map(c => (
          <button key={c} onClick={()=>onChange(c)} title={c} style={{ aspectRatio:'1', borderRadius:6, background:c, border:value===c?'2.5px solid var(--accent)':'1.5px solid rgba(255,255,255,0.08)', cursor:'pointer', boxSizing:'border-box', boxShadow: value===c ? '0 0 0 2px var(--accent-glow)' : 'none', transition:'all 0.12s' }} />
        ))}
      </div>
      <div style={{ display:'flex', gap:8, alignItems:'center', padding:'8px', borderRadius:8, background:'var(--bg-overlay)', border:'1px solid var(--bg-border)' }}>
        <input type="color" value={value||'#000000'} onChange={e=>onChange(e.target.value)} style={{ width:30, height:30, border:'none', cursor:'pointer', padding:0, borderRadius:6, flexShrink:0 }} />
        <input value={value||''} onChange={e=>onChange(e.target.value)} style={{ background:'none', border:'none', outline:'none', fontSize:12, color:'var(--text-primary)', width:'100%', fontFamily:'monospace' }} placeholder="#000000" />
      </div>
    </div>
  );
}

function IconPicker({ value, onChange }: { value: string; onChange:(k:string)=>void }) {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('all');
  const filtered = Object.entries(ICON_MAP).filter(([k, ic]) =>
    (cat === 'all' || ic.c === cat) &&
    (!search || ic.l.toLowerCase().includes(search.toLowerCase()) || k.includes(search.toLowerCase()))
  );
  return (
    <div>
      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search icons…" style={{ width:'100%', padding:'7px 10px', borderRadius:7, border:'1px solid var(--bg-border-strong)', background:'var(--bg-overlay)', color:'var(--text-primary)', fontSize:11, outline:'none', boxSizing:'border-box', marginBottom:7 }} />
      <div style={{ display:'flex', flexWrap:'wrap', gap:3, marginBottom:8 }}>
        {ICON_CATS.map(c=>(
          <button key={c} onClick={()=>setCat(c)} style={{ padding:'3px 8px', borderRadius:5, border:`1px solid ${cat===c?'var(--accent)':'var(--bg-border-strong)'}`, background:cat===c?'var(--accent-bg)':'var(--bg-elevated)', color:cat===c?'var(--accent)':'var(--text-muted)', fontSize:9, fontWeight:700, cursor:'pointer', textTransform:'capitalize', lineHeight:1.8 }}>{c}</button>
        ))}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:3, maxHeight:220, overflowY:'auto', padding:4, border:'1px solid var(--bg-border)', borderRadius:8, background:'var(--bg-overlay)' }}>
        {filtered.map(([k, ic])=>(
          <button key={k} onClick={()=>onChange(k)} title={ic.l}
            style={{ aspectRatio:'1', borderRadius:7, border:`1.5px solid ${value===k?'var(--accent)':'transparent'}`, background:value===k?'var(--accent-bg)':'transparent', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', padding:3, transition:'all 0.1s' }}
            onMouseEnter={e=>{if(value!==k)(e.currentTarget as HTMLElement).style.background='var(--bg-elevated)';}}
            onMouseLeave={e=>{if(value!==k)(e.currentTarget as HTMLElement).style.background='transparent';}}>
            <span dangerouslySetInnerHTML={{ __html: ico(k, value===k?'var(--accent)':'var(--text-secondary)', 15) }} />
          </button>
        ))}
        {filtered.length===0 && <div style={{ gridColumn:'1/-1', padding:'16px', textAlign:'center', fontSize:11, color:'var(--text-muted)' }}>No icons found</div>}
      </div>
      {value && <div style={{ marginTop:5, fontSize:10, color:'var(--text-muted)' }}>Selected: <strong style={{ color:'var(--accent)' }}>{ICON_MAP[value]?.l || value}</strong></div>}
    </div>
  );
}

function Toggle({ v, on }: { v: boolean; on:(x:boolean)=>void }) {
  return (
    <div onClick={()=>on(!v)} style={{ width:40, height:22, borderRadius:11, background:v?'var(--accent)':'var(--bg-border-strong)', cursor:'pointer', position:'relative', transition:'background 0.2s', flexShrink:0, boxShadow: v ? '0 0 8px var(--accent-glow)' : 'none' }}>
      <div style={{ position:'absolute', top:3, left:v?20:3, width:16, height:16, borderRadius:'50%', background:'#fff', transition:'left 0.2s', boxShadow:'0 1px 4px rgba(0,0,0,0.3)' }} />
    </div>
  );
}

function AlignBtns({ v, on }: { v: string; on:(x:string)=>void }) {
  return (
    <div style={{ display:'flex', gap:3, padding:'3px', borderRadius:9, background:'var(--bg-overlay)', border:'1px solid var(--bg-border)' }}>
      {[{k:'left',I:AlignLeft},{k:'center',I:AlignCenter},{k:'right',I:AlignRight}].map(({k,I}) => (
        <button key={k} onClick={()=>on(k)} style={{ flex:1, padding:'7px 0', borderRadius:7, border:'none', background:v===k?'var(--accent)':'transparent', color:v===k?'#fff':'var(--text-muted)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.15s' }}>
          <I size={13} />
        </button>
      ))}
    </div>
  );
}

function Slider({ label, min, max, value, onChange }: { label?: string; min:number; max:number; value:number; onChange:(v:number)=>void }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
      <input type="range" min={min} max={max} value={value} onChange={e=>onChange(+e.target.value)} style={{ flex:1, accentColor:'var(--accent)', height:4 }} />
      <div style={{ fontSize:11, fontWeight:700, color:'var(--text-primary)', width:38, textAlign:'center', background:'var(--bg-overlay)', border:'1px solid var(--bg-border)', borderRadius:6, padding:'3px 6px', flexShrink:0 }}>{value}{label||'px'}</div>
    </div>
  );
}

function FontWeightPicker({ value, onChange }: { value: number; onChange:(v:number)=>void }) {
  const weights = [{ v:400,l:'Regular' }, { v:500,l:'Medium' }, { v:600,l:'SemiBold' }, { v:700,l:'Bold' }, { v:800,l:'ExtraBold' }, { v:900,l:'Black' }];
  return (
    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:3 }}>
      {weights.map(w => (
        <button key={w.v} onClick={()=>onChange(w.v)} style={{ padding:'6px 4px', borderRadius:6, border:`1.5px solid ${value===w.v?'var(--accent)':'var(--bg-border-strong)'}`, background:value===w.v?'var(--accent-bg)':'var(--bg-elevated)', color:value===w.v?'var(--accent)':'var(--text-secondary)', fontSize:10, fontWeight:w.v, cursor:'pointer', textAlign:'center', transition:'all 0.12s' }}>{w.l}</button>
      ))}
    </div>
  );
}

function ShadowPicker({ value, onChange }: { value: string; onChange:(v:string)=>void }) {
  const shadows = [
    { v:'none',   l:'None' },
    { v:'0 1px 4px rgba(0,0,0,0.06)', l:'Subtle' },
    { v:'0 4px 16px rgba(0,0,0,0.1)', l:'Soft' },
    { v:'0 8px 32px rgba(0,0,0,0.16)', l:'Medium' },
    { v:'0 16px 48px rgba(0,0,0,0.24)', l:'Strong' },
  ];
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:3 }}>
      {shadows.map(s => (
        <button key={s.v} onClick={()=>onChange(s.v)} style={{ padding:'7px 10px', borderRadius:7, border:`1.5px solid ${value===s.v?'var(--accent)':'var(--bg-border-strong)'}`, background:value===s.v?'var(--accent-bg)':'var(--bg-elevated)', color:value===s.v?'var(--accent)':'var(--text-secondary)', fontSize:11, fontWeight:600, cursor:'pointer', textAlign:'left', display:'flex', alignItems:'center', gap:8, transition:'all 0.12s' }}>
          <div style={{ width:24, height:12, borderRadius:3, background:'#fff', boxShadow:s.v==='none'?'none':s.v, border:'1px solid #e2e8f0', flexShrink:0 }} />
          {s.l}
        </button>
      ))}
    </div>
  );
}

function SpacingControl({ label, value, onChange, min=0, max=60 }: { label:string; value:number; onChange:(v:number)=>void; min?:number; max?:number }) {
  return (
    <div style={{ display:'grid', gridTemplateColumns:'auto 1fr auto', gap:8, alignItems:'center' }}>
      <div style={{ fontSize:10, color:'var(--text-muted)', fontWeight:600, minWidth:28, textAlign:'right' }}>{label}</div>
      <input type="range" min={min} max={max} value={value} onChange={e=>onChange(+e.target.value)} style={{ accentColor:'var(--accent)', height:4 }} />
      <div style={{ fontSize:11, fontWeight:700, color:'var(--text-primary)', width:34, textAlign:'center', background:'var(--bg-overlay)', border:'1px solid var(--bg-border)', borderRadius:5, padding:'2px 4px' }}>{value}</div>
    </div>
  );
}

function GradientPresets({ value, onChange }: { value: string; onChange:(v:string)=>void }) {
  const presets = [
    { l:'Dark Navy',    v:'linear-gradient(135deg,#080f2c 0%,#1a1060 55%,#2a1575 100%)' },
    { l:'Indigo Haze',  v:'linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%)' },
    { l:'Brand Orange', v:'linear-gradient(135deg,#ffa42f 0%,#ff7a00 100%)' },
    { l:'Rose Gold',    v:'linear-gradient(135deg,#f43f5e 0%,#ec4899 100%)' },
    { l:'Cyber Teal',   v:'linear-gradient(135deg,#0ea5e9 0%,#14b8a6 100%)' },
    { l:'Emerald',      v:'linear-gradient(135deg,#07c07e 0%,#059669 100%)' },
    { l:'Midnight',     v:'linear-gradient(135deg,#0f172a 0%,#1e293b 100%)' },
    { l:'Sunset',       v:'linear-gradient(135deg,#f97316 0%,#ec4899 100%)' },
    { l:'Galaxy',       v:'linear-gradient(135deg,#667eea 0%,#764ba2 100%)' },
    { l:'Aurora',       v:'linear-gradient(135deg,#00c6ff 0%,#0072ff 100%)' },
    { l:'Peach Blush',  v:'linear-gradient(135deg,#f093fb 0%,#f5576c 100%)' },
    { l:'Brand Red',    v:'linear-gradient(135deg,#fd3246 0%,#c0152a 100%)' },
  ];
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:3 }}>
      {presets.map(g => (
        <button key={g.v} onClick={()=>onChange(g.v)}
          style={{ padding:'8px 10px', borderRadius:7, border:`1.5px solid ${value===g.v?'var(--accent)':'var(--bg-border-strong)'}`, background:value===g.v?'var(--accent-bg)':'var(--bg-elevated)', color:value===g.v?'var(--accent)':'var(--text-secondary)', fontSize:11, fontWeight:600, cursor:'pointer', textAlign:'left', display:'flex', alignItems:'center', gap:10, transition:'all 0.12s' }}>
          <div style={{ width:28, height:16, borderRadius:4, background:g.v, flexShrink:0 }} />
          {g.l}
        </button>
      ))}
      <div style={{ marginTop:4, fontSize:10, color:'var(--text-muted)', paddingLeft:2 }}>Or enter custom CSS below</div>
      <textarea value={value} onChange={e=>onChange(e.target.value)} rows={2} style={{ width:'100%', padding:'7px 10px', borderRadius:7, border:'1px solid var(--bg-border-strong)', background:'var(--bg-overlay)', color:'var(--text-primary)', fontSize:10, outline:'none', resize:'vertical', fontFamily:'monospace', boxSizing:'border-box' }} placeholder="linear-gradient(...) or #hex" />
    </div>
  );
}

const TEMPLATE_VARS = [
  { k:'{{client_name}}', l:'Client Name' },
  { k:'{{sender_name}}', l:'Sender Name' },
  { k:'{{project_name}}', l:'Project Name' },
  { k:'{{budget}}', l:'Budget / Amount' },
  { k:'{{date}}', l:'Date' },
  { k:'{{timeline}}', l:'Timeline' },
  { k:'{{reference_number}}', l:'Reference #' },
  { k:'{{action_url}}', l:'Action URL' },
  { k:'{{client_email}}', l:'Client Email' },
  { k:'{{plan_name}}', l:'Plan Name' },
];

function VarsQuickInsert({ onInsert }: { onInsert:(v:string)=>void }) {
  const [copied, setCopied] = useState<string|null>(null);
  const copy = (k: string) => {
    navigator.clipboard?.writeText(k).catch(()=>{});
    setCopied(k);
    setTimeout(()=>setCopied(null), 1400);
    onInsert(k);
  };
  return (
    <div style={{ display:'flex', flexWrap:'wrap', gap:4 }}>
      {TEMPLATE_VARS.map(v => (
        <button key={v.k} onClick={()=>copy(v.k)} title={`Insert ${v.k}`}
          style={{ padding:'4px 8px', borderRadius:5, border:'1px solid var(--bg-border-strong)', background:copied===v.k?'#f0fdf4':' var(--bg-elevated)', color:copied===v.k?'#16a34a':'var(--text-secondary)', fontSize:10, fontWeight:600, cursor:'pointer', transition:'all 0.15s', display:'flex', alignItems:'center', gap:4 }}>
          {copied===v.k ? <Check size={9} /> : <Hash size={9} style={{ opacity:0.5 }} />}
          {v.l}
        </button>
      ))}
    </div>
  );
}

/* ─── Element-specific controls (shown when an EZone is clicked) ─── */
type UpFn = (k: string, v: any) => void;
const ELEM_CONTROLS: Partial<Record<BT, Record<string, (p:any, up:UpFn)=>React.ReactNode>>> = {
  header: {
    logo: (p, up) => (
      <>
        <PropSection title="Logo">
          <PField label="Logo Image">
            <ImageUpload value={p.logoUrl||''} onChange={v=>up('logoUrl',v)} accept="image/*" label="Upload logo or paste URL" />
          </PField>
          {p.logoUrl && <PField label="Logo Height"><Slider min={16} max={56} value={p.logoH||28} onChange={v=>up('logoH',v)} /></PField>}
          {p.logoUrl && (
            <button onClick={()=>up('logoUrl','')} style={{ width:'100%', padding:'6px', borderRadius:7, border:'1px solid var(--bg-border-strong)', background:'var(--bg-elevated)', color:'var(--text-muted)', fontSize:11, cursor:'pointer', marginTop:2 }}>Use default H mark</button>
          )}
        </PropSection>
        <PropSection title="Header Style" open={false}>
          <PField label="Background Color"><ColorPicker value={p.headerBg||'#ffffff'} onChange={v=>up('headerBg',v)} /></PField>
          <PField label="Border Color"><ColorPicker value={p.borderColor||'#ffa42f'} onChange={v=>up('borderColor',v)} /></PField>
          <PField label="Border Width"><Slider min={0} max={6} value={p.borderW||2} onChange={v=>up('borderW',v)} /></PField>
        </PropSection>
      </>
    ),
    tagline: (p, up) => (
      <PropSection title="Tagline">
        <PField label="Custom Text">
          <textarea value={p.customTagline||''} onChange={e=>up('customTagline',e.target.value)} placeholder={BRAND.tagline} rows={3} style={taSt} />
        </PField>
        <PField label="Text Color"><ColorPicker value={p.taglineColor||'#94a3b8'} onChange={v=>up('taglineColor',v)} /></PField>
        <PField label="Font Size"><Slider min={8} max={14} value={p.taglineSize||9} onChange={v=>up('taglineSize',v)} /></PField>
        <PField label="Show Tagline">
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Show tagline</span>
            <Toggle v={!!p.showTagline} on={v=>up('showTagline',v)} />
          </div>
        </PField>
      </PropSection>
    ),
  },
  hero: {
    background: (p, up) => (
      <PropSection title="Background">
        <PField label="Preset">
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:5 }}>
            {[{v:'dark',l:'Dark Navy'},{v:'orange',l:'Brand Orange'},{v:'green',l:'Brand Green'},{v:'red',l:'Brand Red'}].map(opt=>(
              <button key={opt.v} onClick={()=>up('bg',opt.v)} style={{ padding:'8px', borderRadius:7, border:`1.5px solid ${p.bg===opt.v?'#ffa42f':'var(--bg-border-strong)'}`, background:p.bg===opt.v?'#fff7ed':'var(--bg-elevated)', color:p.bg===opt.v?'#ffa42f':'var(--text-secondary)', fontSize:11, fontWeight:600, cursor:'pointer' }}>{opt.l}</button>
            ))}
          </div>
        </PField>
      </PropSection>
    ),
    pill: (p, up) => (
      <PropSection title="Pill Badge">
        <PField label="Badge Text"><input value={p.pill||''} onChange={e=>up('pill',e.target.value)} placeholder="e.g. Welcome Aboard" style={inputSt} /></PField>
        <PField label="Visible">
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Show badge</span>
            <Toggle v={!!p.pill} on={v=>up('pill',v?'Welcome Aboard':'')} />
          </div>
        </PField>
      </PropSection>
    ),
    title: (p, up) => (
      <PropSection title="Title">
        <PField label="Heading"><textarea value={p.title||''} onChange={e=>up('title',e.target.value)} rows={2} style={taSt} /></PField>
        <PField label="Font Size"><Slider min={16} max={48} value={p.titleSize||22} onChange={v=>up('titleSize',v)} /></PField>
      </PropSection>
    ),
    subtitle: (p, up) => (
      <PropSection title="Subtitle">
        <PField label="Text"><textarea value={p.subtitle||''} onChange={e=>up('subtitle',e.target.value)} rows={3} style={taSt} /></PField>
        <PField label="Font Size"><Slider min={10} max={20} value={p.subtitleSize||12} onChange={v=>up('subtitleSize',v)} /></PField>
      </PropSection>
    ),
  },
  text: {
    content: (p, up) => (
      <>
        <PropSection title="Text Content">
          <PField label="Content (HTML allowed)"><textarea value={p.html||''} onChange={e=>up('html',e.target.value)} rows={8} style={taSt} /></PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Alignment"><AlignBtns v={p.align||'left'} on={v=>up('align',v)} /></PField>
          <PField label="Font Size"><Slider min={11} max={22} value={p.size||14} onChange={v=>up('size',v)} /></PField>
          <PField label="Text Color"><ColorPicker value={p.color||'#374151'} onChange={v=>up('color',v)} /></PField>
        </PropSection>
      </>
    ),
  },
  button: {
    btn: (p, up) => (
      <>
        <PropSection title="Button">
          <PField label="Label"><input value={p.label||''} onChange={e=>up('label',e.target.value)} placeholder="Get Started" style={inputSt} /></PField>
          <PField label="URL"><input value={p.url||''} onChange={e=>up('url',e.target.value)} placeholder="{{action_url}}" style={inputSt} /></PField>
          <PField label="Alignment"><AlignBtns v={p.align||'left'} on={v=>up('align',v)} /></PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Variant">
            <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
              {[{v:'primary',l:'Primary (Orange)'},{v:'secondary',l:'Secondary (Dark)'},{v:'outline',l:'Outline'}].map(opt=>(
                <button key={opt.v} onClick={()=>up('variant',opt.v)} style={{ padding:'8px 10px', borderRadius:7, border:`1.5px solid ${p.variant===opt.v?'#ffa42f':'var(--bg-border-strong)'}`, background:p.variant===opt.v?'#fff7ed':'var(--bg-elevated)', color:p.variant===opt.v?'#ffa42f':'var(--text-secondary)', fontSize:11, fontWeight:600, cursor:'pointer', textAlign:'left' }}>{opt.l}</button>
              ))}
            </div>
          </PField>
        </PropSection>
      </>
    ),
  },
  callout: {
    'icon-area': (p, up) => (
      <PropSection title="Icon">
        <PField label="Choose Icon"><IconPicker value={p.icon||'check'} onChange={v=>up('icon',v)} /></PField>
        <PField label="Accent Color"><ColorPicker value={p.accent||'#ffa42f'} onChange={v=>up('accent',v)} /></PField>
        <PField label="Background"><ColorPicker value={p.bg||'#fff7ed'} onChange={v=>up('bg',v)} /></PField>
      </PropSection>
    ),
    title: (p, up) => (
      <PropSection title="Title">
        <PField label="Title Text"><input value={p.title||''} onChange={e=>up('title',e.target.value)} style={inputSt} /></PField>
        <PField label="Title Color"><ColorPicker value={p.titleColor||'#080f2c'} onChange={v=>up('titleColor',v)} /></PField>
      </PropSection>
    ),
    text: (p, up) => (
      <PropSection title="Message">
        <PField label="Message"><textarea value={p.text||''} onChange={e=>up('text',e.target.value)} rows={4} style={taSt} /></PField>
        <PField label="Text Color"><ColorPicker value={p.textColor||'#6b7280'} onChange={v=>up('textColor',v)} /></PField>
      </PropSection>
    ),
  },
  testimonial: {
    quote: (p, up) => (
      <PropSection title="Quote">
        <PField label="Quote Text"><textarea value={p.quote||''} onChange={e=>up('quote',e.target.value)} rows={5} style={taSt} /></PField>
      </PropSection>
    ),
    author: (p, up) => (
      <PropSection title="Author">
        <PField label="Name"><input value={p.name||''} onChange={e=>up('name',e.target.value)} style={inputSt} /></PField>
        <PField label="Role / Company"><input value={p.role||''} onChange={e=>up('role',e.target.value)} style={inputSt} /></PField>
        <PField label="Avatar Color"><ColorPicker value={p.avatarColor||'#7c3aed'} onChange={v=>up('avatarColor',v)} /></PField>
        <PField label="Background"><ColorPicker value={p.bg||'#f8fafc'} onChange={v=>up('bg',v)} /></PField>
      </PropSection>
    ),
  },
  'cta-section': {
    background: (p, up) => (
      <PropSection title="Background">
        <PField label="Background (CSS)"><textarea value={p.bg||''} onChange={e=>up('bg',e.target.value)} rows={2} style={{ ...taSt, fontFamily:'monospace', fontSize:11 }} placeholder="linear-gradient(...) or #hex" /></PField>
        <PField label="Title Color"><ColorPicker value={p.titleColor||'#ffffff'} onChange={v=>up('titleColor',v)} /></PField>
      </PropSection>
    ),
    pill: (p, up) => (
      <PropSection title="Pill Badge">
        <PField label="Badge Text"><input value={p.pill||''} onChange={e=>up('pill',e.target.value)} style={inputSt} /></PField>
      </PropSection>
    ),
    title: (p, up) => (
      <PropSection title="Title">
        <PField label="Heading"><textarea value={p.title||''} onChange={e=>up('title',e.target.value)} rows={2} style={taSt} /></PField>
      </PropSection>
    ),
    subtitle: (p, up) => (
      <PropSection title="Subtitle">
        <PField label="Subtext"><textarea value={p.subtitle||''} onChange={e=>up('subtitle',e.target.value)} rows={3} style={taSt} /></PField>
      </PropSection>
    ),
    btn: (p, up) => (
      <PropSection title="Button">
        <PField label="Label"><input value={p.btnLabel||''} onChange={e=>up('btnLabel',e.target.value)} style={inputSt} /></PField>
        <PField label="URL"><input value={p.url||''} onChange={e=>up('url',e.target.value)} placeholder="{{action_url}}" style={inputSt} /></PField>
        <PField label="Button Color"><ColorPicker value={p.btnBg||'#ffa42f'} onChange={v=>up('btnBg',v)} /></PField>
        <PField label="Button Text Color"><ColorPicker value={p.btnColor||'#080f2c'} onChange={v=>up('btnColor',v)} /></PField>
      </PropSection>
    ),
  },
};

function PropsPanel({ block, onChange, activeEl }: { block: Block; onChange:(id:string,props:any)=>void; activeEl:string|null }) {
  const p = block.props;
  const up = (key: string, val: any) => onChange(block.id, { ...p, [key]:val });

  /* Show element-specific controls if an element is active */
  /* Dynamic element controls — handles item-N, plan-N patterns */
  function getDynamicCtrl(type: BT, elId: string, pp: any, uup: UpFn): React.ReactNode | null {
    const itemMatch = elId.match(/^item-(\d+)$/);
    const i = itemMatch ? parseInt(itemMatch[1]) : -1;
    const items = Array.isArray(pp.items) ? pp.items : [];

    if (type === 'services' && i >= 0 && items[i]) {
      return (
        <PropSection title={`Service ${i+1}`}>
          <PField label="Icon"><IconPicker value={items[i].icon||'check'} onChange={v=>{const its=[...items];its[i]={...its[i],icon:v};uup('items',its);}} /></PField>
          <PField label="Title"><input value={items[i].title||''} onChange={e=>{const its=[...items];its[i]={...its[i],title:e.target.value};uup('items',its);}} style={inputSt} /></PField>
          <PField label="Description"><textarea value={items[i].desc||''} onChange={e=>{const its=[...items];its[i]={...its[i],desc:e.target.value};uup('items',its);}} rows={2} style={taSt} /></PField>
        </PropSection>
      );
    }
    if (type === 'icon-features' && i >= 0 && items[i]) {
      return (
        <PropSection title={`Feature ${i+1}`}>
          <PField label="Icon"><IconPicker value={items[i].icon||'check'} onChange={v=>{const its=[...items];its[i]={...its[i],icon:v};uup('items',its);}} /></PField>
          <PField label="Icon Color"><ColorPicker value={items[i].iconColor||'#ffa42f'} onChange={v=>{const its=[...items];its[i]={...its[i],iconColor:v};uup('items',its);}} /></PField>
          <PField label="Heading"><input value={items[i].heading||''} onChange={e=>{const its=[...items];its[i]={...its[i],heading:e.target.value};uup('items',its);}} style={inputSt} /></PField>
          <PField label="Description"><textarea value={items[i].desc||''} onChange={e=>{const its=[...items];its[i]={...its[i],desc:e.target.value};uup('items',its);}} rows={2} style={taSt} /></PField>
        </PropSection>
      );
    }
    if (type === 'counter' && i >= 0 && items[i]) {
      return (
        <PropSection title={`Counter ${i+1}`}>
          <PField label="Number"><input value={items[i].num||''} onChange={e=>{const its=[...items];its[i]={...its[i],num:e.target.value};uup('items',its);}} placeholder="500+" style={inputSt} /></PField>
          <PField label="Label"><input value={items[i].label||''} onChange={e=>{const its=[...items];its[i]={...its[i],label:e.target.value};uup('items',its);}} style={inputSt} /></PField>
        </PropSection>
      );
    }
    if (type === 'faq' && i >= 0 && items[i]) {
      return (
        <PropSection title={`FAQ ${i+1}`}>
          <PField label="Question"><input value={items[i].q||''} onChange={e=>{const its=[...items];its[i]={...its[i],q:e.target.value};uup('items',its);}} style={inputSt} /></PField>
          <PField label="Answer"><textarea value={items[i].a||''} onChange={e=>{const its=[...items];its[i]={...its[i],a:e.target.value};uup('items',its);}} rows={3} style={taSt} /></PField>
        </PropSection>
      );
    }
    if (type === 'timeline' && i >= 0 && items[i]) {
      return (
        <PropSection title={`Step ${i+1}`}>
          <PField label="Step Label"><input value={items[i].step||''} onChange={e=>{const its=[...items];its[i]={...its[i],step:e.target.value};uup('items',its);}} placeholder="01" style={inputSt} /></PField>
          <PField label="Title"><input value={items[i].title||''} onChange={e=>{const its=[...items];its[i]={...its[i],title:e.target.value};uup('items',its);}} style={inputSt} /></PField>
          <PField label="Description"><textarea value={items[i].desc||''} onChange={e=>{const its=[...items];its[i]={...its[i],desc:e.target.value};uup('items',its);}} rows={2} style={taSt} /></PField>
        </PropSection>
      );
    }
    if (type === 'pricing') {
      if (elId === 'plan-0' || elId === 'plan-1') {
        const n = elId === 'plan-0' ? 1 : 2;
        return (
          <PropSection title={`Plan ${n}`}>
            <PField label="Plan Name"><input value={pp[`plan${n}Name`]||''} onChange={e=>uup(`plan${n}Name`,e.target.value)} style={inputSt} /></PField>
            <PField label="Price"><input value={pp[`plan${n}Price`]||''} onChange={e=>uup(`plan${n}Price`,e.target.value)} placeholder="₹8,499" style={inputSt} /></PField>
            <PField label="Original Price"><input value={pp[`plan${n}Orig`]||''} onChange={e=>uup(`plan${n}Orig`,e.target.value)} placeholder="₹15,499" style={inputSt} /></PField>
            <PField label="Features (one per line)"><textarea value={pp[`plan${n}Features`]||''} onChange={e=>uup(`plan${n}Features`,e.target.value)} rows={5} style={taSt} /></PField>
            <PField label="Button Label"><input value={pp[`plan${n}BtnLabel`]||''} onChange={e=>uup(`plan${n}BtnLabel`,e.target.value)} placeholder={`Get ${pp[`plan${n}Name`]||'Plan'} →`} style={inputSt} /></PField>
            <PField label="Button URL"><input value={pp[`plan${n}BtnUrl`]||''} onChange={e=>uup(`plan${n}BtnUrl`,e.target.value)} placeholder="{{action_url}}" style={inputSt} /></PField>
          </PropSection>
        );
      }
    }
    if (type === 'footer' && elId === 'logo') {
      return (
        <PropSection title="Logo">
          <PField label="Logo Image"><ImageUpload value={pp.logoUrl||''} onChange={v=>uup('logoUrl',v)} accept="image/svg+xml,image/*" label="Upload logo (SVG, PNG, etc.)" /></PField>
          {pp.logoUrl && <PField label="Logo Height"><Slider min={16} max={56} value={pp.logoH||28} onChange={v=>uup('logoH',v)} /></PField>}
          <PField label="Company Name"><input value={pp.companyName||'Haftusaar'} onChange={e=>uup('companyName',e.target.value)} style={inputSt} /></PField>
          <PField label="Tagline"><input value={pp.companyTagline||''} onChange={e=>uup('companyTagline',e.target.value)} style={inputSt} /></PField>
          <PField label="Accent Color"><ColorPicker value={pp.accentColor||'#ffa42f'} onChange={v=>uup('accentColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={pp.bg||'#080f2c'} onChange={v=>uup('bg',v)} /></PField>
        </PropSection>
      );
    }
    if (type === 'signature' && elId === 'identity') {
      return (
        <PropSection title="Identity">
          <PField label="Name"><input value={pp.senderName||''} onChange={e=>uup('senderName',e.target.value)} placeholder="{{sender_name}}" style={inputSt} /></PField>
          <PField label="Role"><input value={pp.senderRole||''} onChange={e=>uup('senderRole',e.target.value)} style={inputSt} /></PField>
          <PField label="Company Label"><input value={pp.companyLabel||''} onChange={e=>uup('companyLabel',e.target.value)} placeholder="· Haftusaar" style={inputSt} /></PField>
          <PField label="Name Color"><ColorPicker value={pp.nameColor||'#080f2c'} onChange={v=>uup('nameColor',v)} /></PField>
          <PField label="Role Color"><ColorPicker value={pp.roleColor||'#ffa42f'} onChange={v=>uup('roleColor',v)} /></PField>
        </PropSection>
      );
    }
    if (type === 'signature' && elId === 'contact') {
      return (
        <PropSection title="Contact">
          <PField label="Email"><input value={pp.senderEmail||''} onChange={e=>uup('senderEmail',e.target.value)} style={inputSt} /></PField>
          <PField label="Phone"><input value={pp.senderPhone||''} onChange={e=>uup('senderPhone',e.target.value)} style={inputSt} /></PField>
          <PField label="Contact Color"><ColorPicker value={pp.contactColor||'#6b7280'} onChange={v=>uup('contactColor',v)} /></PField>
        </PropSection>
      );
    }
    if (type === 'social' && elId === 'heading') {
      return (
        <PropSection title="Heading">
          <PField label="Text"><input value={pp.heading||''} onChange={e=>uup('heading',e.target.value)} style={inputSt} /></PField>
          <PField label="Text Color"><ColorPicker value={pp.textColor||'#ffffff'} onChange={v=>uup('textColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={pp.bg||'#080f2c'} onChange={v=>uup('bg',v)} /></PField>
        </PropSection>
      );
    }
    return null;
  }

  const elCtrl = activeEl ? (ELEM_CONTROLS[block.type]?.[activeEl]?.(p, up) ?? getDynamicCtrl(block.type, activeEl, p, up)) : null;

  const panels: Record<string, React.ReactNode> = {
    header: (
      <>
        <PropSection title="Logo">
          <PField label="Logo Image">
            <ImageUpload value={p.logoUrl||''} onChange={v=>up('logoUrl',v)} accept="image/*" label="Upload logo or paste URL" />
          </PField>
          {p.logoUrl && <PField label="Logo Height"><Slider min={16} max={56} value={p.logoH||28} onChange={v=>up('logoH',v)} /></PField>}
          {p.logoUrl && (
            <button onClick={()=>up('logoUrl','')} style={{ width:'100%', padding:'6px', borderRadius:7, border:'1px solid var(--bg-border-strong)', background:'var(--bg-elevated)', color:'var(--text-muted)', fontSize:11, cursor:'pointer', marginTop:2 }}>Use default H mark</button>
          )}
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Show Tagline">
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Show tagline on right side</span>
              <Toggle v={!!p.showTagline} on={v=>up('showTagline',v)} />
            </div>
          </PField>
          <PField label="Background"><ColorPicker value={p.headerBg||'#ffffff'} onChange={v=>up('headerBg',v)} /></PField>
          <PField label="Border Color"><ColorPicker value={p.borderColor||'#ffa42f'} onChange={v=>up('borderColor',v)} /></PField>
        </PropSection>
      </>
    ),
    hero: (
      <>
        <PropSection title="Content">
          <PField label="Pill Badge">
            <input value={p.pill||''} onChange={e=>up('pill',e.target.value)} placeholder="e.g. Welcome Aboard" style={inputSt} />
          </PField>
          <PField label="Heading">
            <textarea value={p.title||''} onChange={e=>up('title',e.target.value)} rows={2} style={taSt} />
          </PField>
          <PField label="Subtext">
            <textarea value={p.subtitle||''} onChange={e=>up('subtitle',e.target.value)} rows={3} style={taSt} />
          </PField>
        </PropSection>
        <PropSection title="Background">
          <PField label="Quick Presets">
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:5 }}>
              {[{v:'dark',l:'Dark Navy'},{v:'orange',l:'Brand Orange'},{v:'green',l:'Brand Green'},{v:'red',l:'Brand Red'}].map(opt=>(
                <button key={opt.v} onClick={()=>up('bg',opt.v)} style={{ padding:'8px', borderRadius:7, border:`1.5px solid ${p.bg===opt.v?'#ffa42f':'var(--bg-border-strong)'}`, background:p.bg===opt.v?'#fff7ed':'var(--bg-elevated)', color:p.bg===opt.v?'#ffa42f':'var(--text-secondary)', fontSize:11, fontWeight:600, cursor:'pointer' }}>{opt.l}</button>
              ))}
            </div>
          </PField>
        </PropSection>
        <PropSection title="Typography" open={false}>
          <PField label="Title Size"><Slider min={16} max={52} value={p.titleSize||30} onChange={v=>up('titleSize',v)} /></PField>
          <PField label="Subtitle Size"><Slider min={10} max={20} value={p.subtitleSize||14} onChange={v=>up('subtitleSize',v)} /></PField>
          <PField label="Padding"><Slider min={24} max={80} value={p.padding||48} onChange={v=>up('padding',v)} /></PField>
        </PropSection>
      </>
    ),
    text: (
      <>
        <PropSection title="Template Variables">
          <div style={{ fontSize:10, color:'var(--text-muted)', marginBottom:8, lineHeight:1.5 }}>Click to copy a variable. Paste into the text above.</div>
          <VarsQuickInsert onInsert={v=>{ const cur=p.html||''; up('html', cur+v); }} />
        </PropSection>
        <PropSection title="Content">
          <PField label="Content (HTML allowed)">
            <textarea value={p.html||''} onChange={e=>up('html',e.target.value)} rows={7} style={taSt} />
          </PField>
        </PropSection>
        <PropSection title="Typography" open={false}>
          <PField label="Alignment"><AlignBtns v={p.align||'left'} on={v=>up('align',v)} /></PField>
          <PField label="Font Size"><Slider min={11} max={22} value={p.size||14} onChange={v=>up('size',v)} /></PField>
          <PField label="Font Weight"><FontWeightPicker value={p.fontWeight||400} onChange={v=>up('fontWeight',v)} /></PField>
          <PField label="Line Height"><Slider label="×0.1" min={10} max={30} value={Math.round((p.lineHeight||1.9)*10)} onChange={v=>up('lineHeight',v/10)} /></PField>
          <PField label="Text Color"><ColorPicker value={p.color||'#374151'} onChange={v=>up('color',v)} /></PField>
        </PropSection>
        <PropSection title="Spacing" open={false}>
          <PField label="Padding Top/Bottom"><Slider min={0} max={60} value={p.paddingV||24} onChange={v=>up('paddingV',v)} /></PField>
          <PField label="Padding Left/Right"><Slider min={0} max={80} value={p.paddingH||36} onChange={v=>up('paddingH',v)} /></PField>
        </PropSection>
      </>
    ),
    button: (
      <>
        <PropSection title="Content">
          <PField label="Button Label">
            <input value={p.label||''} onChange={e=>up('label',e.target.value)} placeholder="Get Started" style={inputSt} />
          </PField>
          <PField label="URL">
            <input value={p.url||''} onChange={e=>up('url',e.target.value)} placeholder="{{action_url}}" style={inputSt} />
          </PField>
          <PField label="Show Arrow →">
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Append → to label</span>
              <Toggle v={p.showArrow!==false} on={v=>up('showArrow',v)} />
            </div>
          </PField>
        </PropSection>
        <PropSection title="Style">
          <PField label="Preset Variant">
            <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
              {[{v:'primary',l:'Primary (Orange)'},{v:'secondary',l:'Secondary (Dark)'},{v:'outline',l:'Outline'},{v:'custom',l:'Custom Colors'}].map(opt=>(
                <button key={opt.v} onClick={()=>up('variant',opt.v)} style={{ padding:'8px 10px', borderRadius:7, border:`1.5px solid ${p.variant===opt.v?'#ffa42f':'var(--bg-border-strong)'}`, background:p.variant===opt.v?'#fff7ed':'var(--bg-elevated)', color:p.variant===opt.v?'#ffa42f':'var(--text-secondary)', fontSize:11, fontWeight:600, cursor:'pointer', textAlign:'left' }}>{opt.l}</button>
              ))}
            </div>
          </PField>
          {p.variant==='custom' && <>
            <PField label="Background"><ColorPicker value={p.customBg||'#ffa42f'} onChange={v=>up('customBg',v)} /></PField>
            <PField label="Text Color"><ColorPicker value={p.customColor||'#080f2c'} onChange={v=>up('customColor',v)} /></PField>
          </>}
          <PField label="Alignment"><AlignBtns v={p.align||'left'} on={v=>up('align',v)} /></PField>
          <PField label="Border Radius"><Slider min={0} max={30} value={p.radius||9} onChange={v=>up('radius',v)} /></PField>
          <PField label="Font Size"><Slider min={11} max={20} value={p.fontSize||14} onChange={v=>up('fontSize',v)} /></PField>
          <PField label="Full Width">
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Stretch to full width</span>
              <Toggle v={!!p.fullWidth} on={v=>up('fullWidth',v)} />
            </div>
          </PField>
        </PropSection>
        <PropSection title="Shadow" open={false}>
          <ShadowPicker value={p.shadow||'none'} onChange={v=>up('shadow',v)} />
        </PropSection>
      </>
    ),
    divider: (
      <PropSection title="Style">
        <PField label="Line Color"><ColorPicker value={p.color||'#e2e8f0'} onChange={v=>up('color',v)} /></PField>
        <PField label="Vertical Padding"><Slider min={0} max={48} value={p.margin||16} onChange={v=>up('margin',v)} /></PField>
      </PropSection>
    ),
    spacer: (
      <PropSection title="Layout">
        <PField label="Height"><Slider min={4} max={80} value={p.height||24} onChange={v=>up('height',v)} /></PField>
      </PropSection>
    ),
    services: (
      <>
        <PropSection title="Content">
          <PField label="Section Heading">
            <input value={p.title||'Our Services'} onChange={e=>up('title',e.target.value)} style={inputSt} />
          </PField>
          <PField label="Show Heading">
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Show title above cards</span>
              <Toggle v={p.showTitle!==false} on={v=>up('showTitle',v)} />
            </div>
          </PField>
        </PropSection>
        <PropSection title="Services">
          {(Array.isArray(p.items)?p.items:SERVICES).map((svc:any,i:number)=>(
            <div key={i} style={{ background:'var(--bg-elevated)', border:'1px solid var(--bg-border)', borderRadius:8, padding:'10px', marginBottom:8 }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
                <span style={{ fontSize:10, fontWeight:600, color:'var(--text-muted)' }}>Service {i+1}</span>
                <button onClick={()=>{const its=[...(Array.isArray(p.items)?p.items:SERVICES)];its.splice(i,1);up('items',its);}} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', display:'flex' }}><Trash2 size={11}/></button>
              </div>
              <PField label="Icon"><IconPicker value={svc.icon||'check'} onChange={v=>{const its=[...(Array.isArray(p.items)?p.items:SERVICES)];its[i]={...its[i],icon:v};up('items',its);}} /></PField>
              <PField label="Title"><input value={svc.title||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:SERVICES)];its[i]={...its[i],title:e.target.value};up('items',its);}} style={inputSt} /></PField>
              <PField label="Description"><input value={svc.desc||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:SERVICES)];its[i]={...its[i],desc:e.target.value};up('items',its);}} style={inputSt} /></PField>
            </div>
          ))}
          <button onClick={()=>up('items',[...(Array.isArray(p.items)?p.items:SERVICES),{icon:'star',title:'New Service',desc:'Description here'}])} style={{ width:'100%', padding:'8px', borderRadius:7, border:'1.5px dashed var(--bg-border-strong)', background:'none', color:'var(--text-muted)', fontSize:11, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
            <Plus size={12}/> Add Service
          </button>
        </PropSection>
      </>
    ),
    stats: (
      <>
        <PropSection title="Colors">
          <PField label="Background"><ColorPicker value={p.bg||'#ffa42f'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Text Color"><ColorPicker value={p.textColor||'#080f2c'} onChange={v=>up('textColor',v)} /></PField>
        </PropSection>
        <PropSection title="Content" open={false}>
          <PField label="Items (one per line)">
            <textarea value={(Array.isArray(p.items)?p.items:(p.items||'').toString().split('\n').filter(Boolean)).join('\n')} onChange={e=>up('items',e.target.value.split('\n').filter(Boolean))} rows={5} style={taSt} />
          </PField>
        </PropSection>
      </>
    ),
    'two-col': (
      <>
        <PropSection title="Content">
          <PField label="Left Column (HTML)">
            <textarea value={p.left||''} onChange={e=>up('left',e.target.value)} rows={5} style={taSt} />
          </PField>
          <PField label="Right Column (HTML)">
            <textarea value={p.right||''} onChange={e=>up('right',e.target.value)} rows={5} style={taSt} />
          </PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Background"><ColorPicker value={p.bg||'#ffffff'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Text Color"><ColorPicker value={p.textColor||'#374151'} onChange={v=>up('textColor',v)} /></PField>
          <PField label="Divider Color"><ColorPicker value={p.dividerColor||'#e2e8f0'} onChange={v=>up('dividerColor',v)} /></PField>
          <PField label="Font Size"><Slider min={11} max={20} value={p.fontSize||13} onChange={v=>up('fontSize',v)} /></PField>
        </PropSection>
      </>
    ),
    image: (
      <>
        <PropSection title="Source">
          <PField label="Image URL / Upload">
            <ImageUpload value={p.url||''} onChange={v=>up('url',v)} accept="image/*" />
          </PField>
          <PField label="Alt Text">
            <input value={p.alt||''} onChange={e=>up('alt',e.target.value)} placeholder="Describe the image" style={inputSt} />
          </PField>
          <PField label="Caption">
            <input value={p.caption||''} onChange={e=>up('caption',e.target.value)} placeholder="Optional caption..." style={inputSt} />
          </PField>
        </PropSection>
        <PropSection title="Style">
          <PField label="Alignment"><AlignBtns v={p.align||'center'} on={v=>up('align',v)} /></PField>
          <PField label="Border Radius"><Slider min={0} max={24} value={p.radius||8} onChange={v=>up('radius',v)} /></PField>
        </PropSection>
      </>
    ),
    callout: (
      <>
        <PropSection title="Content">
          <PField label="Title">
            <input value={p.title||''} onChange={e=>up('title',e.target.value)} style={inputSt} />
          </PField>
          <PField label="Message">
            <textarea value={p.text||''} onChange={e=>up('text',e.target.value)} rows={4} style={taSt} />
          </PField>
          <PField label="Icon">
            <div style={{ display:'flex', gap:4, flexWrap:'wrap' }}>
              {['check','zap','star','clock','globe'].map(ik=>(
                <button key={ik} onClick={()=>up('icon',ik)} style={{ padding:'6px 10px', borderRadius:6, border:`1.5px solid ${p.icon===ik?'#ffa42f':'var(--bg-border-strong)'}`, background:p.icon===ik?'#fff7ed':'var(--bg-elevated)', color:p.icon===ik?'#ffa42f':'var(--text-muted)', fontSize:11, fontWeight:600, cursor:'pointer', textTransform:'capitalize' }}>{ik}</button>
              ))}
            </div>
          </PField>
        </PropSection>
        <PropSection title="Colors" open={false}>
          <PField label="Accent Color"><ColorPicker value={p.accent||'#ffa42f'} onChange={v=>up('accent',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#fff7ed'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Title Color"><ColorPicker value={p.titleColor||'#080f2c'} onChange={v=>up('titleColor',v)} /></PField>
          <PField label="Text Color"><ColorPicker value={p.textColor||'#6b7280'} onChange={v=>up('textColor',v)} /></PField>
        </PropSection>
      </>
    ),
    testimonial: (
      <>
        <PropSection title="Content">
          <PField label="Quote">
            <textarea value={p.quote||''} onChange={e=>up('quote',e.target.value)} rows={4} style={taSt} />
          </PField>
          <PField label="Client Name">
            <input value={p.name||''} onChange={e=>up('name',e.target.value)} style={inputSt} />
          </PField>
          <PField label="Role / Company">
            <input value={p.role||''} onChange={e=>up('role',e.target.value)} style={inputSt} />
          </PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Avatar Color"><ColorPicker value={p.avatarColor||'#7c3aed'} onChange={v=>up('avatarColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#f8fafc'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Card Background"><ColorPicker value={p.cardBg||'#ffffff'} onChange={v=>up('cardBg',v)} /></PField>
          <PField label="Quote Text Color"><ColorPicker value={p.quoteColor||'#374151'} onChange={v=>up('quoteColor',v)} /></PField>
          <PField label="Name Color"><ColorPicker value={p.nameColor||'#0f0f1a'} onChange={v=>up('nameColor',v)} /></PField>
          <PField label="Role Color"><ColorPicker value={p.roleColor||'#94a3b8'} onChange={v=>up('roleColor',v)} /></PField>
          <PField label="Accent / Quote Mark"><ColorPicker value={p.accentColor||'#ffa42f'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Border Color"><ColorPicker value={p.borderColor||'#e2e8f0'} onChange={v=>up('borderColor',v)} /></PField>
        </PropSection>
      </>
    ),
    'cta-section': (
      <>
        <PropSection title="Content">
          <PField label="Pill Badge">
            <input value={p.pill||''} onChange={e=>up('pill',e.target.value)} placeholder="e.g. Limited Offer" style={inputSt} />
          </PField>
          <PField label="Heading">
            <textarea value={p.title||''} onChange={e=>up('title',e.target.value)} rows={2} style={taSt} />
          </PField>
          <PField label="Subtext">
            <textarea value={p.subtitle||''} onChange={e=>up('subtitle',e.target.value)} rows={3} style={taSt} />
          </PField>
          <PField label="Button Label">
            <input value={p.btnLabel||''} onChange={e=>up('btnLabel',e.target.value)} style={inputSt} />
          </PField>
          <PField label="Button URL">
            <input value={p.url||''} onChange={e=>up('url',e.target.value)} placeholder="{{action_url}}" style={inputSt} />
          </PField>
        </PropSection>
        <PropSection title="Background" open={false}>
          <GradientPresets value={p.bg||'linear-gradient(135deg,#080f2c 0%,#1a1060 100%)'} onChange={v=>up('bg',v)} />
        </PropSection>
        <PropSection title="Colors" open={false}>
          <PField label="Title Color"><ColorPicker value={p.titleColor||'#ffffff'} onChange={v=>up('titleColor',v)} /></PField>
          <PField label="Subtitle Color"><ColorPicker value={p.subtitleColor||'rgba(255,255,255,0.65)'} onChange={v=>up('subtitleColor',v)} /></PField>
          <PField label="Button Color"><ColorPicker value={p.btnBg||'#ffa42f'} onChange={v=>up('btnBg',v)} /></PField>
          <PField label="Button Text"><ColorPicker value={p.btnColor||'#080f2c'} onChange={v=>up('btnColor',v)} /></PField>
        </PropSection>
      </>
    ),
    pricing: (
      <>
        <PropSection title="Content">
          <PField label="Section Title"><input value={p.title||''} onChange={e=>up('title',e.target.value)} style={inputSt} /></PField>
          <PField label="Subtitle"><input value={p.subtitle||''} onChange={e=>up('subtitle',e.target.value)} style={inputSt} /></PField>
          <PField label="Highlighted Plan">
            <div style={{ display:'flex', gap:4 }}>
              {[{v:'plan1',l:'Plan 1'},{v:'plan2',l:'Plan 2'},{v:'none',l:'None'}].map(opt=>(
                <button key={opt.v} onClick={()=>up('highlight',opt.v)} style={{ flex:1, padding:'7px 0', borderRadius:7, border:`1.5px solid ${p.highlight===opt.v?'#ffa42f':'var(--bg-border-strong)'}`, background:p.highlight===opt.v?'#fff7ed':'var(--bg-elevated)', color:p.highlight===opt.v?'#ffa42f':'var(--text-muted)', fontSize:11, fontWeight:600, cursor:'pointer' }}>{opt.l}</button>
              ))}
            </div>
          </PField>
          <PField label="Background"><ColorPicker value={p.bg||'#f8fafc'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
        <PropSection title="Plan 1" open={false}>
          <PField label="Plan Name"><input value={p.plan1Name||''} onChange={e=>up('plan1Name',e.target.value)} style={inputSt} /></PField>
          <PField label="Price"><input value={p.plan1Price||''} onChange={e=>up('plan1Price',e.target.value)} style={inputSt} /></PField>
          <PField label="Original Price"><input value={p.plan1Orig||''} onChange={e=>up('plan1Orig',e.target.value)} style={inputSt} /></PField>
          <PField label="Features (one per line)"><textarea value={p.plan1Features||''} onChange={e=>up('plan1Features',e.target.value)} rows={6} style={taSt} /></PField>
          <PField label="Button Label"><input value={p.plan1BtnLabel||''} onChange={e=>up('plan1BtnLabel',e.target.value)} placeholder="Get Startup →" style={inputSt} /></PField>
          <PField label="Button URL"><input value={p.plan1BtnUrl||''} onChange={e=>up('plan1BtnUrl',e.target.value)} placeholder="{{action_url}}" style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Plan 2" open={false}>
          <PField label="Plan Name"><input value={p.plan2Name||''} onChange={e=>up('plan2Name',e.target.value)} style={inputSt} /></PField>
          <PField label="Price"><input value={p.plan2Price||''} onChange={e=>up('plan2Price',e.target.value)} style={inputSt} /></PField>
          <PField label="Original Price"><input value={p.plan2Orig||''} onChange={e=>up('plan2Orig',e.target.value)} style={inputSt} /></PField>
          <PField label="Features (one per line)"><textarea value={p.plan2Features||''} onChange={e=>up('plan2Features',e.target.value)} rows={6} style={taSt} /></PField>
          <PField label="Button Label"><input value={p.plan2BtnLabel||''} onChange={e=>up('plan2BtnLabel',e.target.value)} placeholder="Get Business →" style={inputSt} /></PField>
          <PField label="Button URL"><input value={p.plan2BtnUrl||''} onChange={e=>up('plan2BtnUrl',e.target.value)} placeholder="{{action_url}}" style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Background"><ColorPicker value={p.bg||'#f8fafc'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#ffa42f'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Title Color"><ColorPicker value={p.titleColor||'#080f2c'} onChange={v=>up('titleColor',v)} /></PField>
          <PField label="Highlight Card Background">
            <input value={p.highlightCardBg||'linear-gradient(135deg,#080f2c,#1a1060)'} onChange={e=>up('highlightCardBg',e.target.value)} style={inputSt} />
          </PField>
        </PropSection>
      </>
    ),
    'icon-features': (
      <>
        <PropSection title="Content">
          <PField label="Section Title"><input value={p.title||''} onChange={e=>up('title',e.target.value)} style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Features">
          {(Array.isArray(p.items)?p.items:[]).map((item:any,i:number)=>(
            <div key={i} style={{ background:'var(--bg-elevated)', border:'1px solid var(--bg-border)', borderRadius:8, padding:'10px', marginBottom:8 }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
                <div style={{ fontSize:10, fontWeight:600, color:'var(--text-muted)' }}>Feature {i+1}</div>
                <button onClick={()=>up('items',(Array.isArray(p.items)?p.items:[]).filter((_:any,j:number)=>j!==i))} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:0, display:'flex' }}><Trash2 size={11}/></button>
              </div>
              <PField label="Icon"><IconPicker value={item.icon||'check'} onChange={v=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],icon:v};up('items',its);}} /></PField>
              <PField label="Heading"><input value={item.heading||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],heading:e.target.value};up('items',its);}} style={inputSt} /></PField>
              <PField label="Description"><textarea value={item.desc||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],desc:e.target.value};up('items',its);}} rows={2} style={taSt} /></PField>
              <PField label="Icon Color"><ColorPicker value={item.iconColor||''} onChange={v=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],iconColor:v};up('items',its);}} /></PField>
            </div>
          ))}
          <button onClick={()=>up('items',[...(Array.isArray(p.items)?p.items:[]),{icon:'check',heading:'New Feature',desc:'Description here.'}])} style={{ width:'100%', padding:'8px', borderRadius:7, border:'1.5px dashed var(--bg-border-strong)', background:'none', color:'var(--text-muted)', fontSize:11, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
            <Plus size={12}/> Add Feature
          </button>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Section Background"><ColorPicker value={p.bg||'#ffffff'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Title Color"><ColorPicker value={p.titleColor||'#080f2c'} onChange={v=>up('titleColor',v)} /></PField>
          <PField label="Description Color"><ColorPicker value={p.descColor||'#6b7280'} onChange={v=>up('descColor',v)} /></PField>
        </PropSection>
      </>
    ),
    social: (
      <>
        <PropSection title="Content">
          <PField label="Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Style">
          <PField label="Background"><ColorPicker value={p.bg||'#080f2c'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Text Color"><ColorPicker value={p.textColor||'#ffffff'} onChange={v=>up('textColor',v)} /></PField>
        </PropSection>
        <PropSection title="Platforms">
          <SocialPlatformEditor
            value={Array.isArray(p.platforms) ? p.platforms : []}
            onChange={v => up('platforms', v)}
          />
        </PropSection>
      </>
    ),
    signature: (
      <>
        <PropSection title="Sender Info">
          <PField label="Full Name"><input value={p.senderName||''} onChange={e=>up('senderName',e.target.value)} placeholder="{{sender_name}}" style={inputSt} /></PField>
          <PField label="Role / Title"><input value={p.senderRole||''} onChange={e=>up('senderRole',e.target.value)} style={inputSt} /></PField>
          <PField label="Email"><input value={p.senderEmail||''} onChange={e=>up('senderEmail',e.target.value)} style={inputSt} /></PField>
          <PField label="Phone"><input value={p.senderPhone||''} onChange={e=>up('senderPhone',e.target.value)} style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Show Avatar">
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Show initials avatar</span>
              <Toggle v={p.showAvatar!==false} on={v=>up('showAvatar',v)} />
            </div>
          </PField>
          <PField label="Avatar Color"><ColorPicker value={p.avatarColor||'#ffa42f'} onChange={v=>up('avatarColor',v)} /></PField>
          <PField label="Card Background"><ColorPicker value={p.cardBg||'#f8fafc'} onChange={v=>up('cardBg',v)} /></PField>
          <PField label="Card Border"><ColorPicker value={p.cardBorder||'#e2e8f0'} onChange={v=>up('cardBorder',v)} /></PField>
          <PField label="Name Color"><ColorPicker value={p.nameColor||'#080f2c'} onChange={v=>up('nameColor',v)} /></PField>
          <PField label="Role Color"><ColorPicker value={p.roleColor||'#ffa42f'} onChange={v=>up('roleColor',v)} /></PField>
          <PField label="Contact Color"><ColorPicker value={p.contactColor||'#6b7280'} onChange={v=>up('contactColor',v)} /></PField>
          <PField label="Company Label"><input value={p.companyLabel||'· Haftusaar'} onChange={e=>up('companyLabel',e.target.value)} style={inputSt} /></PField>
          <PField label="Show Social Links">
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Show social link icons</span>
              <Toggle v={!!p.showSocials} on={v=>up('showSocials',v)} />
            </div>
          </PField>
        </PropSection>
        {p.showSocials && (
          <PropSection title="Social Icons">
            <SocialPlatformEditor
              value={Array.isArray(p.socialPlatforms) ? p.socialPlatforms : []}
              onChange={v => up('socialPlatforms', v)}
              compact
            />
          </PropSection>
        )}
      </>
    ),
    video: (
      <PropSection title="Content">
        <PField label="Video URL / Upload"><ImageUpload value={p.videoUrl||''} onChange={v=>up('videoUrl',v)} accept="video/*,image/*" /></PField>
        <PField label="Thumbnail"><ImageUpload value={p.thumbnailUrl||''} onChange={v=>up('thumbnailUrl',v)} accept="image/*" /></PField>
        <PField label="Title"><input value={p.title||''} onChange={e=>up('title',e.target.value)} style={inputSt} /></PField>
        <PField label="Duration"><input value={p.duration||''} onChange={e=>up('duration',e.target.value)} placeholder="2:30" style={inputSt} /></PField>
        <PField label="Background"><ColorPicker value={p.bg||'#080f2c'} onChange={v=>up('bg',v)} /></PField>
        <PField label="Title Color"><ColorPicker value={p.titleColor||'#ffffff'} onChange={v=>up('titleColor',v)} /></PField>
        <PField label="Overlay Opacity"><Slider label="×0.01" min={0} max={100} value={Math.round((p.overlayOpacity||0.35)*100)} onChange={v=>up('overlayOpacity',v/100)} /></PField>
      </PropSection>
    ),
    list: (
      <>
        <PropSection title="Content">
          <PField label="Items (one per line)"><textarea value={p.items||''} onChange={e=>up('items',e.target.value)} rows={7} style={taSt} /></PField>
          <PField label="Style">
            <div style={{ display:'flex', gap:4 }}>
              {[{v:'bullet',l:'Bullet (•)'},{v:'numbered',l:'Numbered'}].map(opt=>(
                <button key={opt.v} onClick={()=>up('style',opt.v)} style={{ flex:1, padding:'7px 0', borderRadius:7, border:`1.5px solid ${p.style===opt.v?'#ffa42f':'var(--bg-border-strong)'}`, background:p.style===opt.v?'#fff7ed':'var(--bg-elevated)', color:p.style===opt.v?'#ffa42f':'var(--text-muted)', fontSize:11, fontWeight:600, cursor:'pointer' }}>{opt.l}</button>
              ))}
            </div>
          </PField>
        </PropSection>
        <PropSection title="Colors" open={false}>
          <PField label="Background"><ColorPicker value={p.bg||'#ffffff'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Text Color"><ColorPicker value={p.color||'#374151'} onChange={v=>up('color',v)} /></PField>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#ffa42f'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Padding V"><Slider min={0} max={60} value={p.paddingV||16} onChange={v=>up('paddingV',v)} /></PField>
          <PField label="Padding H"><Slider min={0} max={80} value={p.paddingH||36} onChange={v=>up('paddingH',v)} /></PField>
        </PropSection>
      </>
    ),
    footer: (
      <>
        <PropSection title="Brand">
          <PField label="Logo Image">
            <ImageUpload value={p.logoUrl||''} onChange={v=>up('logoUrl',v)} accept="image/*" label="Upload logo or paste URL" />
          </PField>
          {p.logoUrl && <PField label="Logo Height"><Slider min={16} max={56} value={p.logoH||28} onChange={v=>up('logoH',v)} /></PField>}
          <PField label="Company Name"><input value={p.companyName||'Haftusaar'} onChange={e=>up('companyName',e.target.value)} style={inputSt} /></PField>
          <PField label="Tagline"><input value={p.companyTagline||'Digital Agency'} onChange={e=>up('companyTagline',e.target.value)} style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Style">
          <PField label="Background"><ColorPicker value={p.bg||'#080f2c'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#ffa42f'} onChange={v=>up('accentColor',v)} /></PField>
        </PropSection>
        <PropSection title="Social Links" open={false}>
          <PField label="Show Social Icons">
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Display social icons in header row</span>
              <Toggle v={p.showSocials!==false} on={v=>up('showSocials',v)} />
            </div>
          </PField>
          {p.showSocials!==false && (
            <SocialPlatformEditor
              value={Array.isArray(p.socialPlatforms) ? p.socialPlatforms : []}
              onChange={v => up('socialPlatforms', v)}
              compact
            />
          )}
        </PropSection>
        <PropSection title="Footer Columns" open={false}>
          <PField label="Show Columns">
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Show 3-column info section</span>
              <Toggle v={p.showColumns!==false} on={v=>up('showColumns',v)} />
            </div>
          </PField>
          {p.showColumns!==false && (
            <>
              <PField label="Column 1 Title"><input value={p.col1Title||'Services'} onChange={e=>up('col1Title',e.target.value)} style={inputSt} /></PField>
              <PField label="Column 1 Items (one per line)"><textarea value={p.col1Items||'Web Design\nDevelopment\nE-Commerce\nBranding\nSEO & SMM\nPPC Ads'} onChange={e=>up('col1Items',e.target.value)} rows={5} style={taSt} /></PField>
              <PField label="Column 2 Title"><input value={p.col2Title||'Contact'} onChange={e=>up('col2Title',e.target.value)} style={inputSt} /></PField>
              <PField label="Phone"><input value={p.phone||''} onChange={e=>up('phone',e.target.value)} placeholder="+91 6382008564" style={inputSt} /></PField>
              <PField label="Email"><input value={p.email||''} onChange={e=>up('email',e.target.value)} placeholder="info@haftusaar.com" style={inputSt} /></PField>
              <PField label="Address"><textarea value={p.address||''} onChange={e=>up('address',e.target.value)} rows={2} style={taSt} /></PField>
              <PField label="Column 3 Title"><input value={p.col3Title||'Rating'} onChange={e=>up('col3Title',e.target.value)} style={inputSt} /></PField>
              <PField label="Rating (e.g. 4.1)"><input value={p.rating||'4.1'} onChange={e=>up('rating',e.target.value)} style={inputSt} /></PField>
              <PField label="Review Count"><input value={p.reviews||'142'} onChange={e=>up('reviews',e.target.value)} style={inputSt} /></PField>
              <PField label="Website Label"><input value={p.websiteLabel||'Visit Website'} onChange={e=>up('websiteLabel',e.target.value)} style={inputSt} /></PField>
              <PField label="Website URL"><input value={p.websiteUrl||''} onChange={e=>up('websiteUrl',e.target.value)} placeholder="https://haftusaar.com" style={inputSt} /></PField>
            </>
          )}
        </PropSection>
        <PropSection title="Copyright" open={false}>
          <PField label="Copyright Text">
            <textarea value={p.copyright||'© {year} Haftusaar. All rights reserved.'} onChange={e=>up('copyright',e.target.value)} rows={2} style={taSt} placeholder="Use {year} for current year" />
          </PField>
          <PField label="Show Unsubscribe Link">
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Show unsubscribe link at bottom</span>
              <Toggle v={p.showUnsubscribe!==false} on={v=>up('showUnsubscribe',v)} />
            </div>
          </PField>
        </PropSection>
      </>
    ),
    faq: (
      <>
        <PropSection title="Content">
          <PField label="Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Questions">
          {(Array.isArray(p.items)?p.items:[]).map((item:any,i:number)=>(
            <div key={i} style={{ background:'var(--bg-elevated)', border:'1px solid var(--bg-border)', borderRadius:8, padding:'10px', marginBottom:8 }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
                <div style={{ fontSize:10, fontWeight:700, color:'var(--text-muted)' }}>Q{i+1}</div>
                <button onClick={()=>up('items',(Array.isArray(p.items)?p.items:[]).filter((_:any,j:number)=>j!==i))} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:0, display:'flex' }}><Trash2 size={11}/></button>
              </div>
              <PField label="Question"><input value={item.q||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],q:e.target.value};up('items',its);}} style={inputSt} /></PField>
              <PField label="Answer"><textarea value={item.a||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],a:e.target.value};up('items',its);}} rows={2} style={taSt} /></PField>
            </div>
          ))}
          <button onClick={()=>up('items',[...(Array.isArray(p.items)?p.items:[]),{q:'New Question?',a:'Answer here.'}])} style={{ width:'100%', padding:'8px', borderRadius:7, border:'1.5px dashed var(--bg-border-strong)', background:'none', color:'var(--text-muted)', fontSize:11, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
            <Plus size={12}/> Add Question
          </button>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Heading Color"><ColorPicker value={p.headingColor||'#080f2c'} onChange={v=>up('headingColor',v)} /></PField>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#ffa42f'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#f8fafc'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Card Background"><ColorPicker value={p.cardBg||'#ffffff'} onChange={v=>up('cardBg',v)} /></PField>
          <PField label="Question Color"><ColorPicker value={p.headingColor||'#080f2c'} onChange={v=>up('headingColor',v)} /></PField>
          <PField label="Answer Color"><ColorPicker value={p.answerColor||'#6b7280'} onChange={v=>up('answerColor',v)} /></PField>
        </PropSection>
      </>
    ),
    timeline: (
      <>
        <PropSection title="Content">
          <PField label="Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Steps">
          {(Array.isArray(p.items)?p.items:[]).map((item:any,i:number)=>(
            <div key={i} style={{ background:'var(--bg-elevated)', border:'1px solid var(--bg-border)', borderRadius:8, padding:'10px', marginBottom:8 }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
                <div style={{ fontSize:10, fontWeight:700, color:'var(--text-muted)' }}>Step {i+1}</div>
                <button onClick={()=>up('items',(Array.isArray(p.items)?p.items:[]).filter((_:any,j:number)=>j!==i))} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:0, display:'flex' }}><Trash2 size={11}/></button>
              </div>
              <PField label="Step Label"><input value={item.step||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],step:e.target.value};up('items',its);}} placeholder={String(i+1).padStart(2,'0')} style={inputSt} /></PField>
              <PField label="Title"><input value={item.title||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],title:e.target.value};up('items',its);}} style={inputSt} /></PField>
              <PField label="Description"><textarea value={item.desc||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],desc:e.target.value};up('items',its);}} rows={2} style={taSt} /></PField>
            </div>
          ))}
          <button onClick={()=>up('items',[...(Array.isArray(p.items)?p.items:[]),{step:String((Array.isArray(p.items)?p.items:[]).length+1).padStart(2,'0'),title:'New Step',desc:'Step description here.'}])} style={{ width:'100%', padding:'8px', borderRadius:7, border:'1.5px dashed var(--bg-border-strong)', background:'none', color:'var(--text-muted)', fontSize:11, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
            <Plus size={12}/> Add Step
          </button>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Heading Color"><ColorPicker value={p.headingColor||'#080f2c'} onChange={v=>up('headingColor',v)} /></PField>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#ffa42f'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#ffffff'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Description Color"><ColorPicker value={p.descColor||'#6b7280'} onChange={v=>up('descColor',v)} /></PField>
          <PField label="Connector Line Color"><ColorPicker value={p.lineColor||'#e2e8f0'} onChange={v=>up('lineColor',v)} /></PField>
          <PField label="Step Number Text"><ColorPicker value={p.stepNumColor||'#080f2c'} onChange={v=>up('stepNumColor',v)} /></PField>
        </PropSection>
      </>
    ),
    table: (
      <>
        <PropSection title="Content">
          <PField label="Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} style={inputSt} /></PField>
          <PField label="Column Headers (tab-separated)">
            <input value={p.headers||''} onChange={e=>up('headers',e.target.value)} placeholder="Service	Package	Amount	Due" style={inputSt} />
          </PField>
          <PField label="Data Rows (one per line, tab-separated)">
            <textarea value={p.rows||''} onChange={e=>up('rows',e.target.value)} rows={4} placeholder={'{{project_name}}\t{{plan_name}}\t{{budget}}\t{{timeline}}'} style={{ ...taSt, fontFamily:'monospace', fontSize:11 }} />
          </PField>
          <div style={{ padding:'8px 10px', borderRadius:7, background:'var(--bg-elevated)', border:'1px solid var(--bg-border)', fontSize:10, color:'var(--text-muted)', lineHeight:1.6 }}>
            Separate columns with a tab character. Use Shift+Tab in the textarea.
          </div>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Header Background"><ColorPicker value={p.headerBg||'#080f2c'} onChange={v=>up('headerBg',v)} /></PField>
          <PField label="Header Text Color"><ColorPicker value={p.headerColor||'#ffffff'} onChange={v=>up('headerColor',v)} /></PField>
          <PField label="Stripe Color"><ColorPicker value={p.stripeColor||'#f8fafc'} onChange={v=>up('stripeColor',v)} /></PField>
          <PField label="Border Color"><ColorPicker value={p.borderColor||'#e2e8f0'} onChange={v=>up('borderColor',v)} /></PField>
          <PField label="Heading Color"><ColorPicker value={p.headingColor||'#080f2c'} onChange={v=>up('headingColor',v)} /></PField>
          <PField label="Cell Text Color"><ColorPicker value={p.cellTextColor||'#374151'} onChange={v=>up('cellTextColor',v)} /></PField>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#ffa42f'} onChange={v=>up('accentColor',v)} /></PField>
        </PropSection>
      </>
    ),
    coupon: (
      <>
        <PropSection title="Content">
          <PField label="Headline"><input value={p.headline||''} onChange={e=>up('headline',e.target.value)} style={inputSt} /></PField>
          <PField label="Subtitle"><input value={p.subtitle||''} onChange={e=>up('subtitle',e.target.value)} style={inputSt} /></PField>
          <PField label="Discount Text"><input value={p.discount||''} onChange={e=>up('discount',e.target.value)} placeholder="20% OFF" style={inputSt} /></PField>
          <PField label="Coupon Code"><input value={p.code||''} onChange={e=>up('code',e.target.value)} placeholder="LAUNCH20" style={{ ...inputSt, fontFamily:'monospace', fontWeight:700, fontSize:14, letterSpacing:'0.1em' }} /></PField>
          <PField label="Validity"><input value={p.validUntil||''} onChange={e=>up('validUntil',e.target.value)} placeholder="Valid until {{date}}" style={inputSt} /></PField>
          <PField label="Badge Text"><input value={p.offerBadgeText||'Exclusive Offer'} onChange={e=>up('offerBadgeText',e.target.value)} style={inputSt} /></PField>
          <PField label="Copy Button Text"><input value={p.copyBtnText||'COPY'} onChange={e=>up('copyBtnText',e.target.value)} style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#ffa42f'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#fffbeb'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Text Color"><ColorPicker value={p.textColor||'#080f2c'} onChange={v=>up('textColor',v)} /></PField>
          <PField label="Code Background"><ColorPicker value={p.codeBg||'#ffffff'} onChange={v=>up('codeBg',v)} /></PField>
          <PField label="Code Text Color"><ColorPicker value={p.codeColor||'#080f2c'} onChange={v=>up('codeColor',v)} /></PField>
        </PropSection>
      </>
    ),
    'badge-row': (
      <>
        <PropSection title="Content">
          <PField label="Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} style={inputSt} /></PField>
          <PField label="Badges (one per line)">
            <textarea value={(Array.isArray(p.badges)?p.badges:(p.badges||'').toString().split('\n').filter(Boolean)).join('\n')} onChange={e=>up('badges',e.target.value.split('\n').filter(Boolean))} rows={5} style={taSt} />
          </PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Background"><ColorPicker value={p.bg||'#f8fafc'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Text Color"><ColorPicker value={p.textColor||'#374151'} onChange={v=>up('textColor',v)} /></PField>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#ffa42f'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Badge Background"><ColorPicker value={p.badgeBg||'#ffffff'} onChange={v=>up('badgeBg',v)} /></PField>
          <PField label="Badge Border"><ColorPicker value={p.badgeBorderColor||'#e2e8f0'} onChange={v=>up('badgeBorderColor',v)} /></PField>
        </PropSection>
      </>
    ),
    announcement: (
      <>
        <PropSection title="Content">
          <PField label="Message"><textarea value={p.text||''} onChange={e=>up('text',e.target.value)} rows={2} style={taSt} /></PField>
          <PField label="Link Text"><input value={p.linkText||''} onChange={e=>up('linkText',e.target.value)} placeholder="Claim Now" style={inputSt} /></PField>
          <PField label="Link URL"><input value={p.linkUrl||''} onChange={e=>up('linkUrl',e.target.value)} placeholder="{{action_url}}" style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Background Gradient"><GradientPresets value={p.bg||'linear-gradient(135deg,#6366f1,#8b5cf6)'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Text Color"><ColorPicker value={p.textColor||'#ffffff'} onChange={v=>up('textColor',v)} /></PField>
          <PField label="Font Size"><Slider min={10} max={20} value={p.fontSize||13} onChange={v=>up('fontSize',v)} /></PField>
          <PField label="Bar Padding"><Slider min={6} max={32} value={p.padding||11} onChange={v=>up('padding',v)} /></PField>
        </PropSection>
      </>
    ),
    counter: (
      <>
        <PropSection title="Content">
          <PField label="Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Stats">
          {(Array.isArray(p.items)?p.items:[]).map((item:any,i:number)=>(
            <div key={i} style={{ display:'grid', gridTemplateColumns:'1fr 1fr auto', gap:6, marginBottom:8, alignItems:'center' }}>
              <input value={item.num||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],num:e.target.value};up('items',its);}} placeholder="500+" style={{ ...inputSt, fontWeight:700 }} />
              <input value={item.label||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],label:e.target.value};up('items',its);}} placeholder="Projects" style={inputSt} />
              <button onClick={()=>up('items',(Array.isArray(p.items)?p.items:[]).filter((_:any,j:number)=>j!==i))} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:2, display:'flex' }}><Trash2 size={12}/></button>
            </div>
          ))}
          <button onClick={()=>up('items',[...(Array.isArray(p.items)?p.items:[]),{num:'100+',label:'New Stat'}])} style={{ width:'100%', padding:'7px', borderRadius:7, border:'1.5px dashed var(--bg-border-strong)', background:'none', color:'var(--text-muted)', fontSize:11, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
            <Plus size={11}/> Add Stat
          </button>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Background"><GradientPresets value={p.bg||'linear-gradient(135deg,#0f172a,#1e293b)'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Heading Color"><ColorPicker value={p.headingColor||'#ffffff'} onChange={v=>up('headingColor',v)} /></PField>
          <PField label="Number Color"><ColorPicker value={p.accentColor||'#ffa42f'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Label Color"><ColorPicker value={p.labelColor||'rgba(255,255,255,0.45)'} onChange={v=>up('labelColor',v)} /></PField>
        </PropSection>
      </>
    ),
    'img-banner': (
      <>
        <PropSection title="Content">
          <PField label="Pill Badge"><input value={p.pill||''} onChange={e=>up('pill',e.target.value)} placeholder="New Offer" style={inputSt} /></PField>
          <PField label="Headline"><textarea value={p.headline||''} onChange={e=>up('headline',e.target.value)} rows={2} style={taSt} /></PField>
          <PField label="Subheadline"><textarea value={p.subheadline||''} onChange={e=>up('subheadline',e.target.value)} rows={2} style={taSt} /></PField>
          <PField label="Button Label"><input value={p.btnLabel||''} onChange={e=>up('btnLabel',e.target.value)} placeholder="Get Started" style={inputSt} /></PField>
          <PField label="Button URL"><input value={p.btnUrl||''} onChange={e=>up('btnUrl',e.target.value)} placeholder="{{action_url}}" style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Image">
          <PField label="Image / Upload"><ImageUpload value={p.imageUrl||''} onChange={v=>up('imageUrl',v)} accept="image/*" /></PField>
          {p.imageUrl && (
            <>
              <PField label="Image Position">
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:4 }}>
                  {['top','center','bottom'].map(pos=>(
                    <button key={pos} onClick={()=>up('imagePos',`center ${pos}`)} style={{ padding:'6px 0', borderRadius:6, border:`1.5px solid ${(p.imagePos||'center center')==='center '+pos?'#ffa42f':'var(--bg-border-strong)'}`, background:(p.imagePos||'center center')==='center '+pos?'#fff7ed':'var(--bg-elevated)', color:(p.imagePos||'center center')==='center '+pos?'#ffa42f':'var(--text-muted)', fontSize:10, fontWeight:600, cursor:'pointer', textTransform:'capitalize' }}>{pos}</button>
                  ))}
                </div>
              </PField>
              <PField label="Overlay Opacity">
                <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                  <Slider min={0} max={95} value={Math.round((p.overlayOpacity??55))} onChange={v=>{
                    const op1 = (v/100).toFixed(2);
                    const op2 = (Math.max(0,v-20)/100).toFixed(2);
                    up('overlayOpacity',v);
                    up('overlayColor',`linear-gradient(135deg,rgba(8,15,44,${op1}),rgba(99,102,241,${op2}))`);
                  }} label="%" />
                  <div style={{ fontSize:10, color:'var(--text-muted)' }}>0% = fully transparent · 95% = almost opaque</div>
                </div>
              </PField>
            </>
          )}
          <PField label="Height"><Slider min={160} max={480} value={p.height||280} onChange={v=>up('height',v)} /></PField>
        </PropSection>
        <PropSection title="Overlay" open={false}>
          <PField label="Quick Reset">
            <div style={{ display:'flex', gap:5 }}>
              <button onClick={()=>up('overlayColor','linear-gradient(135deg,rgba(8,15,44,0.55),rgba(99,102,241,0.35))')} style={{ flex:1, padding:'7px', borderRadius:7, border:'1px solid var(--bg-border-strong)', background:'var(--bg-elevated)', color:'var(--text-secondary)', fontSize:10, fontWeight:600, cursor:'pointer' }}>Default (55%)</button>
              <button onClick={()=>up('overlayColor','rgba(0,0,0,0)')} style={{ flex:1, padding:'7px', borderRadius:7, border:'1px solid var(--bg-border-strong)', background:'var(--bg-elevated)', color:'var(--text-secondary)', fontSize:10, fontWeight:600, cursor:'pointer' }}>None (clear)</button>
            </div>
          </PField>
          <PField label="Custom Overlay Gradient"><GradientPresets value={p.overlayColor||'linear-gradient(135deg,rgba(8,15,44,0.55),rgba(99,102,241,0.35))'} onChange={v=>up('overlayColor',v)} /></PField>
          <PField label="Text Alignment"><AlignBtns v={p.textAlign||'left'} on={v=>up('textAlign',v)} /></PField>
        </PropSection>
        <PropSection title="Button Style" open={false}>
          <PField label="Button Color"><ColorPicker value={p.btnBg||'#ffa42f'} onChange={v=>up('btnBg',v)} /></PField>
          <PField label="Button Text"><ColorPicker value={p.btnColor||'#080f2c'} onChange={v=>up('btnColor',v)} /></PField>
        </PropSection>
      </>
    ),
    'feature-split': (
      <>
        <PropSection title="Content">
          <PField label="Eyebrow Label"><input value={p.eyebrow||''} onChange={e=>up('eyebrow',e.target.value)} placeholder="Why Choose Us" style={inputSt} /></PField>
          <PField label="Heading"><textarea value={p.heading||''} onChange={e=>up('heading',e.target.value)} rows={2} style={taSt} /></PField>
          <PField label="Subheading"><textarea value={p.subheading||''} onChange={e=>up('subheading',e.target.value)} rows={3} style={taSt} /></PField>
          <PField label="Bullet Points (one per line)"><textarea value={(Array.isArray(p.points)?p.points:[]).join('\n')} onChange={e=>up('points',e.target.value.split('\n'))} rows={4} style={taSt} placeholder="✓ Feature one&#10;✓ Feature two" /></PField>
          <PField label="Button Label"><input value={p.btnLabel||''} onChange={e=>up('btnLabel',e.target.value)} placeholder="See Our Work" style={inputSt} /></PField>
          <PField label="Button URL"><input value={p.btnUrl||''} onChange={e=>up('btnUrl',e.target.value)} placeholder="{{action_url}}" style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Image" open={false}>
          <PField label="Image / Upload"><ImageUpload value={p.imageUrl||''} onChange={v=>up('imageUrl',v)} accept="image/*" /></PField>
          <PField label="Image Position">
            <div style={{ display:'flex', gap:4 }}>
              {[{v:'left',l:'Left'},{v:'right',l:'Right'}].map(opt=>(
                <button key={opt.v} onClick={()=>up('imagePos',opt.v)} style={{ flex:1, padding:'7px 0', borderRadius:7, border:`1.5px solid ${p.imagePos===opt.v?'#ffa42f':'var(--bg-border-strong)'}`, background:p.imagePos===opt.v?'#fff7ed':'var(--bg-elevated)', color:p.imagePos===opt.v?'#ffa42f':'var(--text-muted)', fontSize:11, fontWeight:600, cursor:'pointer' }}>{opt.l}</button>
              ))}
            </div>
          </PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#7c3aed'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#f8fafc'} onChange={v=>up('bg',v)} /></PField>
          <PField label="Heading Color"><ColorPicker value={p.headingColor||'#080f2c'} onChange={v=>up('headingColor',v)} /></PField>
        </PropSection>
      </>
    ),
    'card-grid': (
      <>
        <PropSection title="Content">
          <PField label="Eyebrow"><input value={p.eyebrow||''} onChange={e=>up('eyebrow',e.target.value)} placeholder="What We Do" style={inputSt} /></PField>
          <PField label="Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} style={inputSt} /></PField>
          <PField label="Columns">
            <div style={{ display:'flex', gap:4 }}>
              {[{v:2,l:'2 Cols'},{v:3,l:'3 Cols'}].map(opt=>(
                <button key={opt.v} onClick={()=>up('columns',opt.v)} style={{ flex:1, padding:'7px 0', borderRadius:7, border:`1.5px solid ${p.columns===opt.v?'#ffa42f':'var(--bg-border-strong)'}`, background:p.columns===opt.v?'#fff7ed':'var(--bg-elevated)', color:p.columns===opt.v?'#ffa42f':'var(--text-muted)', fontSize:11, fontWeight:600, cursor:'pointer' }}>{opt.l}</button>
              ))}
            </div>
          </PField>
          <PField label="Card Style">
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:4 }}>
              {[{v:'elevated',l:'Elevated'},{v:'bordered',l:'Bordered'},{v:'top-accent',l:'Top Accent'},{v:'glass',l:'Glass'}].map(opt=>(
                <button key={opt.v} onClick={()=>up('cardStyle',opt.v)} style={{ padding:'7px 0', borderRadius:7, border:`1.5px solid ${p.cardStyle===opt.v?'#ffa42f':'var(--bg-border-strong)'}`, background:p.cardStyle===opt.v?'#fff7ed':'var(--bg-elevated)', color:p.cardStyle===opt.v?'#ffa42f':'var(--text-muted)', fontSize:10, fontWeight:600, cursor:'pointer' }}>{opt.l}</button>
              ))}
            </div>
          </PField>
        </PropSection>
        <PropSection title="Cards">
          {(Array.isArray(p.cards)?p.cards:[]).map((card:any,i:number)=>(
            <div key={i} style={{ background:'var(--bg-elevated)', border:'1px solid var(--bg-border)', borderRadius:8, padding:'10px', marginBottom:8 }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
                <div style={{ fontSize:10, fontWeight:700, color:'var(--text-muted)' }}>Card {i+1}</div>
                <button onClick={()=>up('cards',(Array.isArray(p.cards)?p.cards:[]).filter((_:any,j:number)=>j!==i))} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:0, display:'flex' }}><Trash2 size={11}/></button>
              </div>
              <PField label="Icon"><IconPicker value={card.icon||'check'} onChange={v=>{const cs=[...(Array.isArray(p.cards)?p.cards:[])];cs[i]={...cs[i],icon:v};up('cards',cs);}} /></PField>
              <PField label="Heading"><input value={card.heading||''} onChange={e=>{const cs=[...(Array.isArray(p.cards)?p.cards:[])];cs[i]={...cs[i],heading:e.target.value};up('cards',cs);}} style={inputSt} /></PField>
              <PField label="Description"><textarea value={card.desc||''} onChange={e=>{const cs=[...(Array.isArray(p.cards)?p.cards:[])];cs[i]={...cs[i],desc:e.target.value};up('cards',cs);}} rows={2} style={taSt} /></PField>
            </div>
          ))}
          <button onClick={()=>up('cards',[...(Array.isArray(p.cards)?p.cards:[]),{icon:'check',heading:'New Card',desc:'Description here.'}])} style={{ width:'100%', padding:'8px', borderRadius:7, border:'1.5px dashed var(--bg-border-strong)', background:'none', color:'var(--text-muted)', fontSize:11, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
            <Plus size={12}/> Add Card
          </button>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#6366f1'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#ffffff'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
      </>
    ),
    steps: (
      <>
        <PropSection title="Content">
          <PField label="Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Steps">
          {(Array.isArray(p.items)?p.items:[]).map((item:any,i:number)=>(
            <div key={i} style={{ background:'var(--bg-elevated)', border:'1px solid var(--bg-border)', borderRadius:8, padding:'10px', marginBottom:8 }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
                <div style={{ fontSize:10, fontWeight:700, color:'var(--text-muted)' }}>Step {i+1}</div>
                <button onClick={()=>up('items',(Array.isArray(p.items)?p.items:[]).filter((_:any,j:number)=>j!==i))} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:0, display:'flex' }}><Trash2 size={11}/></button>
              </div>
              <PField label="Number / Label"><input value={item.num||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],num:e.target.value};up('items',its);}} placeholder={String(i+1).padStart(2,'0')} style={inputSt} /></PField>
              <PField label="Title"><input value={item.title||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],title:e.target.value};up('items',its);}} style={inputSt} /></PField>
              <PField label="Description"><textarea value={item.desc||''} onChange={e=>{const its=[...(Array.isArray(p.items)?p.items:[])];its[i]={...its[i],desc:e.target.value};up('items',its);}} rows={2} style={taSt} /></PField>
            </div>
          ))}
          <button onClick={()=>up('items',[...(Array.isArray(p.items)?p.items:[]),{num:String((Array.isArray(p.items)?p.items:[]).length+1).padStart(2,'0'),title:'New Step',desc:'Step description.'}])} style={{ width:'100%', padding:'8px', borderRadius:7, border:'1.5px dashed var(--bg-border-strong)', background:'none', color:'var(--text-muted)', fontSize:11, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
            <Plus size={12}/> Add Step
          </button>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#6366f1'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#f8fafc'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
      </>
    ),
    'product-card': (
      <>
        <PropSection title="Content">
          <PField label="Badge Text"><input value={p.badge||''} onChange={e=>up('badge',e.target.value)} placeholder="Best Seller" style={inputSt} /></PField>
          <PField label="Product / Package Name"><input value={p.name||''} onChange={e=>up('name',e.target.value)} style={inputSt} /></PField>
          <PField label="Description"><textarea value={p.desc||''} onChange={e=>up('desc',e.target.value)} rows={3} style={taSt} /></PField>
          <PField label="Price"><input value={p.price||''} onChange={e=>up('price',e.target.value)} placeholder="₹8,499" style={inputSt} /></PField>
          <PField label="Original Price"><input value={p.originalPrice||''} onChange={e=>up('originalPrice',e.target.value)} placeholder="₹15,499" style={inputSt} /></PField>
          <PField label="Features (one per line)"><textarea value={p.features||''} onChange={e=>up('features',e.target.value)} rows={5} style={taSt} /></PField>
          <PField label="Button Label"><input value={p.btnLabel||''} onChange={e=>up('btnLabel',e.target.value)} style={inputSt} /></PField>
          <PField label="Button URL"><input value={p.btnUrl||''} onChange={e=>up('btnUrl',e.target.value)} placeholder="{{action_url}}" style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Image" open={false}>
          <PField label="Product Image / Upload"><ImageUpload value={p.imageUrl||''} onChange={v=>up('imageUrl',v)} accept="image/*" /></PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#6366f1'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#f8fafc'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
      </>
    ),
    comparison: (
      <>
        <PropSection title="Content">
          <PField label="Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} style={inputSt} /></PField>
          <PField label="Column Headers (comma-separated)">
            <input value={(Array.isArray(p.cols)?p.cols:[]).join(',')} onChange={e=>up('cols',e.target.value.split(',').map((s:string)=>s.trim()))} style={inputSt} placeholder="Feature,Haftusaar,Others" />
          </PField>
          <PField label="Rows (one per line, values comma-separated)">
            <textarea value={(Array.isArray(p.rows)?p.rows:[]).map((r:string[])=>r.join(',')).join('\n')} onChange={e=>up('rows',e.target.value.split('\n').filter(Boolean).map((r:string)=>r.split(',').map((c:string)=>c.trim())))} rows={7} style={{ ...taSt, fontFamily:'monospace', fontSize:11 }} placeholder={'Custom Design,✓,✗\nSEO Ready,✓,✗'} />
          </PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Header Background"><ColorPicker value={p.headerBg||'#080f2c'} onChange={v=>up('headerBg',v)} /></PField>
          <PField label="Check Color (✓)"><ColorPicker value={p.checkColor||'#07c07e'} onChange={v=>up('checkColor',v)} /></PField>
          <PField label="Cross Color (✗)"><ColorPicker value={p.crossColor||'#fd3246'} onChange={v=>up('crossColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#ffffff'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
      </>
    ),
    gallery: (
      <>
        <PropSection title="Content">
          <PField label="Heading (optional)"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} style={inputSt} /></PField>
          <PField label="Layout">
            <div style={{ display:'flex', gap:4 }}>
              {[{v:'2-col',l:'2 Col'},{v:'3-col',l:'3 Col'},{v:'4-col',l:'4 Col'}].map(opt=>(
                <button key={opt.v} onClick={()=>up('layout',opt.v)} style={{ flex:1, padding:'7px 0', borderRadius:7, border:`1.5px solid ${p.layout===opt.v?'#ffa42f':'var(--bg-border-strong)'}`, background:p.layout===opt.v?'#fff7ed':'var(--bg-elevated)', color:p.layout===opt.v?'#ffa42f':'var(--text-muted)', fontSize:10, fontWeight:600, cursor:'pointer' }}>{opt.l}</button>
              ))}
            </div>
          </PField>
        </PropSection>
        <PropSection title="Images">
          {(Array.isArray(p.images)?p.images:['','']).map((img:string,i:number)=>(
            <div key={i} style={{ marginBottom:12 }}>
              <div style={{ fontSize:10, fontWeight:700, color:'var(--text-muted)', marginBottom:5 }}>Image {i+1}</div>
              <ImageUpload value={img} onChange={v=>{const imgs=[...(Array.isArray(p.images)?p.images:['','',''])];imgs[i]=v;up('images',imgs);}} accept="image/*" />
              <input value={(Array.isArray(p.captions)?p.captions:[])[i]||''} onChange={e=>{const caps=[...(Array.isArray(p.captions)?p.captions:['','',''])];caps[i]=e.target.value;up('captions',caps);}} placeholder={`Caption ${i+1}…`} style={{ ...inputSt, marginTop:4 }} />
            </div>
          ))}
          {(Array.isArray(p.images)?p.images:[]).length < 4 && (
            <button onClick={()=>up('images',[...(Array.isArray(p.images)?p.images:[]),''])} style={{ width:'100%', padding:'7px', borderRadius:7, border:'1.5px dashed var(--bg-border-strong)', background:'none', color:'var(--text-muted)', fontSize:11, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
              <Plus size={11}/> Add Image Slot
            </button>
          )}
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Border Radius"><Slider min={0} max={20} value={p.radius??8} onChange={v=>up('radius',v)} /></PField>
          <PField label="Gap"><Slider min={0} max={16} value={p.gap??6} onChange={v=>up('gap',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#ffffff'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
      </>
    ),
    'rating-strip': (
      <>
        <PropSection title="Content">
          <PField label="Rating (e.g. 4.1)"><input value={p.rating||''} onChange={e=>up('rating',e.target.value)} placeholder="4.1" style={inputSt} /></PField>
          <PField label="Max Rating"><Slider min={3} max={5} value={p.maxRating||5} onChange={v=>up('maxRating',v)} /></PField>
          <PField label="Review Count"><input value={p.reviewCount||''} onChange={e=>up('reviewCount',e.target.value)} placeholder="142" style={inputSt} /></PField>
          <PField label="Platform"><input value={p.platform||''} onChange={e=>up('platform',e.target.value)} placeholder="Google" style={inputSt} /></PField>
          <PField label="Headline"><input value={p.headline||''} onChange={e=>up('headline',e.target.value)} style={inputSt} /></PField>
          <PField label="Sub-link Text"><input value={p.subtext||''} onChange={e=>up('subtext',e.target.value)} placeholder="Read our verified reviews" style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Star / Accent Color"><ColorPicker value={p.platformColor||'#f59e0b'} onChange={v=>up('platformColor',v)} /></PField>
          <PField label="Text Color"><ColorPicker value={p.textColor||'#ffffff'} onChange={v=>up('textColor',v)} /></PField>
          <PField label="Background"><GradientPresets value={p.bg||'linear-gradient(135deg,#0f172a,#1e293b)'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
      </>
    ),
    'alert-box': (
      <>
        <PropSection title="Content">
          <PField label="Alert Type">
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:4 }}>
              {[{v:'info',l:'ℹ Info'},{v:'success',l:'✓ Success'},{v:'warning',l:'⚠ Warning'},{v:'error',l:'✕ Error'}].map(opt=>(
                <button key={opt.v} onClick={()=>up('type',opt.v)} style={{ padding:'7px 0', borderRadius:7, border:`1.5px solid ${p.type===opt.v?'#ffa42f':'var(--bg-border-strong)'}`, background:p.type===opt.v?'#fff7ed':'var(--bg-elevated)', color:p.type===opt.v?'#ffa42f':'var(--text-muted)', fontSize:11, fontWeight:600, cursor:'pointer' }}>{opt.l}</button>
              ))}
            </div>
          </PField>
          <PField label="Title"><input value={p.title||''} onChange={e=>up('title',e.target.value)} style={inputSt} /></PField>
          <PField label="Message"><textarea value={p.text||''} onChange={e=>up('text',e.target.value)} rows={3} style={taSt} /></PField>
          <PField label="Show Icon">
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Show icon on left</span>
              <Toggle v={p.showIcon!==false} on={v=>up('showIcon',v)} />
            </div>
          </PField>
        </PropSection>
      </>
    ),
    'pull-quote': (
      <>
        <PropSection title="Content">
          <PField label="Quote Text"><textarea value={p.quote||''} onChange={e=>up('quote',e.target.value)} rows={4} style={taSt} /></PField>
          <PField label="Attribution"><input value={p.author||''} onChange={e=>up('author',e.target.value)} placeholder="— Name, Company" style={inputSt} /></PField>
          <PField label="Size">
            <div style={{ display:'flex', gap:4 }}>
              {[{v:'large',l:'Large'},{v:'small',l:'Small'}].map(opt=>(
                <button key={opt.v} onClick={()=>up('size',opt.v)} style={{ flex:1, padding:'7px 0', borderRadius:7, border:`1.5px solid ${p.size===opt.v?'#ffa42f':'var(--bg-border-strong)'}`, background:p.size===opt.v?'#fff7ed':'var(--bg-elevated)', color:p.size===opt.v?'#ffa42f':'var(--text-muted)', fontSize:11, fontWeight:600, cursor:'pointer' }}>{opt.l}</button>
              ))}
            </div>
          </PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#6366f1'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Quote Text Color"><ColorPicker value={p.quoteColor||'#080f2c'} onChange={v=>up('quoteColor',v)} /></PField>
          <PField label="Author Color"><ColorPicker value={p.authorColor||'#6b7280'} onChange={v=>up('authorColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#f8fafc'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
      </>
    ),
    countdown: (
      <>
        <PropSection title="Content">
          <PField label="Deadline (Date & Time)">
            <input type="datetime-local" value={p.deadline||''} onChange={e=>up('deadline',e.target.value)} style={inputSt} />
          </PField>
          <PField label="Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} placeholder="Offer Ends In" style={inputSt} /></PField>
          <PField label="Sub-text"><input value={p.subheading||''} onChange={e=>up('subheading',e.target.value)} style={inputSt} /></PField>
          <PField label="Promo Label"><input value={p.promoText||''} onChange={e=>up('promoText',e.target.value)} placeholder="20% OFF All Packages" style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Button">
          <PField label="Button Label"><input value={p.btnLabel||''} onChange={e=>up('btnLabel',e.target.value)} style={inputSt} /></PField>
          <PField label="Button URL"><input value={p.btnUrl||''} onChange={e=>up('btnUrl',e.target.value)} placeholder="{{action_url}}" style={inputSt} /></PField>
          <PField label="Button Color"><ColorPicker value={p.btnBg||'#ffa42f'} onChange={v=>up('btnBg',v)} /></PField>
          <PField label="Button Text Color"><ColorPicker value={p.btnColor||'#080f2c'} onChange={v=>up('btnColor',v)} /></PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#6366f1'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Text Color"><ColorPicker value={p.textColor||'#ffffff'} onChange={v=>up('textColor',v)} /></PField>
          <PField label="Background"><GradientPresets value={p.bg||'linear-gradient(135deg,#0f172a,#1e293b)'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
      </>
    ),
    'team-cards': (
      <>
        <PropSection title="Section">
          <PField label="Eyebrow"><input value={p.eyebrow||''} onChange={e=>up('eyebrow',e.target.value)} style={inputSt} /></PField>
          <PField label="Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} style={inputSt} /></PField>
          <PField label="Columns">
            <div style={{ display:'flex', gap:4 }}>
              {[{v:2,l:'2'},{v:3,l:'3'}].map(opt=>(
                <button key={opt.v} onClick={()=>up('columns',opt.v)} style={{ flex:1, padding:'7px 0', borderRadius:7, border:`1.5px solid ${p.columns===opt.v?'#ffa42f':'var(--bg-border-strong)'}`, background:p.columns===opt.v?'#fff7ed':'var(--bg-elevated)', color:p.columns===opt.v?'#ffa42f':'var(--text-muted)', fontSize:11, fontWeight:600, cursor:'pointer' }}>{opt.l} cols</button>
              ))}
            </div>
          </PField>
        </PropSection>
        <PropSection title="Team Members">
          {(Array.isArray(p.members)?p.members:[]).map((m:any,i:number)=>(
            <div key={i} style={{ padding:'10px', borderRadius:8, border:'1px solid var(--bg-border)', background:'var(--bg-elevated)', marginBottom:8 }}>
              <div style={{ fontSize:10, fontWeight:700, color:'var(--text-muted)', marginBottom:8 }}>Member {i+1}</div>
              <PField label="Name"><input value={m.name||''} onChange={e=>{const ms=[...(p.members||[])];ms[i]={...ms[i],name:e.target.value};up('members',ms);}} style={inputSt} /></PField>
              <PField label="Role"><input value={m.role||''} onChange={e=>{const ms=[...(p.members||[])];ms[i]={...ms[i],role:e.target.value};up('members',ms);}} style={inputSt} /></PField>
              <PField label="Bio"><input value={m.bio||''} onChange={e=>{const ms=[...(p.members||[])];ms[i]={...ms[i],bio:e.target.value};up('members',ms);}} style={inputSt} /></PField>
              <PField label="Avatar Color"><ColorPicker value={m.avatarColor||'#6366f1'} onChange={v=>{const ms=[...(p.members||[])];ms[i]={...ms[i],avatarColor:v};up('members',ms);}} /></PField>
              <PField label="Avatar Image (optional)"><ImageUpload value={m.avatarUrl||''} onChange={v=>{const ms=[...(p.members||[])];ms[i]={...ms[i],avatarUrl:v};up('members',ms);}} accept="image/*" label="Upload avatar" /></PField>
              <button onClick={()=>{const ms=[...(p.members||[])];ms.splice(i,1);up('members',ms);}} style={{ width:'100%', padding:'5px', borderRadius:6, border:'none', background:'#fff1f2', color:'#e11d48', fontSize:10, fontWeight:600, cursor:'pointer', marginTop:4 }}>Remove</button>
            </div>
          ))}
          {(Array.isArray(p.members)?p.members:[]).length < 6 && (
            <button onClick={()=>up('members',[...(p.members||[]),{name:'New Member',role:'Designer',bio:'',avatarColor:'#6366f1'}])} style={{ width:'100%', padding:'7px', borderRadius:7, border:'1.5px dashed var(--bg-border-strong)', background:'none', color:'var(--text-muted)', fontSize:11, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
              <Plus size={11}/> Add Member
            </button>
          )}
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#6366f1'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#f8fafc'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
      </>
    ),
    'app-download': (
      <>
        <PropSection title="Content">
          <PField label="Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} style={inputSt} /></PField>
          <PField label="Sub-text"><textarea value={p.subheading||''} onChange={e=>up('subheading',e.target.value)} rows={3} style={taSt} /></PField>
          <PField label="App Mockup Image (optional)"><ImageUpload value={p.mockupImageUrl||''} onChange={v=>up('mockupImageUrl',v)} accept="image/*" label="Upload app mockup" /></PField>
        </PropSection>
        <PropSection title="Links">
          <PField label="iOS App Store URL"><input value={p.iosUrl||''} onChange={e=>up('iosUrl',e.target.value)} placeholder="{{ios_url}}" style={inputSt} /></PField>
          <PField label="Android Play Store URL"><input value={p.androidUrl||''} onChange={e=>up('androidUrl',e.target.value)} placeholder="{{android_url}}" style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#ffa42f'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Text Color"><ColorPicker value={p.textColor||'#ffffff'} onChange={v=>up('textColor',v)} /></PField>
          <PField label="Background"><GradientPresets value={p.bg||'linear-gradient(135deg,#6366f1,#8b5cf6)'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
      </>
    ),
    'event-card': (
      <>
        <PropSection title="Event Details">
          <PField label="Title"><input value={p.title||''} onChange={e=>up('title',e.target.value)} placeholder="{{event_name}}" style={inputSt} /></PField>
          <PField label="Badge Label"><input value={p.badge||''} onChange={e=>up('badge',e.target.value)} placeholder="LIVE EVENT" style={inputSt} /></PField>
          <PField label="Date"><input value={p.date||''} onChange={e=>up('date',e.target.value)} placeholder="{{date}}" style={inputSt} /></PField>
          <PField label="Time"><input value={p.time||''} onChange={e=>up('time',e.target.value)} placeholder="10:00 AM – 12:00 PM IST" style={inputSt} /></PField>
          <PField label="Venue"><input value={p.venue||''} onChange={e=>up('venue',e.target.value)} style={inputSt} /></PField>
          <PField label="Address"><input value={p.address||''} onChange={e=>up('address',e.target.value)} style={inputSt} /></PField>
          <PField label="Description"><textarea value={p.description||''} onChange={e=>up('description',e.target.value)} rows={3} style={taSt} /></PField>
        </PropSection>
        <PropSection title="RSVP Button">
          <PField label="Button Label"><input value={p.btnLabel||''} onChange={e=>up('btnLabel',e.target.value)} style={inputSt} /></PField>
          <PField label="Button URL"><input value={p.btnUrl||''} onChange={e=>up('btnUrl',e.target.value)} placeholder="{{action_url}}" style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#7c3aed'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#ffffff'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
      </>
    ),
    'newsletter-cta': (
      <>
        <PropSection title="Content">
          <PField label="Eyebrow"><input value={p.eyebrow||''} onChange={e=>up('eyebrow',e.target.value)} style={inputSt} /></PField>
          <PField label="Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} style={inputSt} /></PField>
          <PField label="Sub-text"><textarea value={p.subheading||''} onChange={e=>up('subheading',e.target.value)} rows={3} style={taSt} /></PField>
          <PField label="Perks (one per line)"><textarea value={p.perks||''} onChange={e=>up('perks',e.target.value)} rows={3} style={taSt} placeholder="Weekly tips&#10;Case studies&#10;Early access" /></PField>
          <PField label="Input Placeholder"><input value={p.placeholder||''} onChange={e=>up('placeholder',e.target.value)} style={inputSt} /></PField>
          <PField label="Button Label"><input value={p.btnLabel||''} onChange={e=>up('btnLabel',e.target.value)} style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#ffa42f'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Background"><GradientPresets value={p.bg||'linear-gradient(135deg,#6366f1,#8b5cf6)'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
      </>
    ),
    'map-card': (
      <>
        <PropSection title="Location">
          <PField label="Section Heading"><input value={p.heading||''} onChange={e=>up('heading',e.target.value)} placeholder="Visit Our Office" style={inputSt} /></PField>
          <PField label="Street Address"><input value={p.address||''} onChange={e=>up('address',e.target.value)} style={inputSt} /></PField>
          <PField label="City / Area"><input value={p.city||''} onChange={e=>up('city',e.target.value)} style={inputSt} /></PField>
          <PField label="Country / State"><input value={p.country||''} onChange={e=>up('country',e.target.value)} style={inputSt} /></PField>
          <PField label="Map Image (optional)"><ImageUpload value={p.mapImageUrl||''} onChange={v=>up('mapImageUrl',v)} accept="image/*" label="Upload map screenshot" /></PField>
        </PropSection>
        <PropSection title="Contact Info">
          <PField label="Show Contact">
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Show phone & email</span>
              <Toggle v={p.showContact!==false} on={v=>up('showContact',v)} />
            </div>
          </PField>
          <PField label="Phone"><input value={p.phone||''} onChange={e=>up('phone',e.target.value)} style={inputSt} /></PField>
          <PField label="Email"><input value={p.email||''} onChange={e=>up('email',e.target.value)} style={inputSt} /></PField>
        </PropSection>
        <PropSection title="Style" open={false}>
          <PField label="Accent Color"><ColorPicker value={p.accentColor||'#6366f1'} onChange={v=>up('accentColor',v)} /></PField>
          <PField label="Background"><ColorPicker value={p.bg||'#ffffff'} onChange={v=>up('bg',v)} /></PField>
        </PropSection>
      </>
    ),
  };

  /* Element-focused view: breadcrumb + element controls + block controls below */
  if (elCtrl) {
    return (
      <div style={{ flex:1, overflowY:'auto' }}>
        {/* Breadcrumb */}
        <div style={{ padding:'7px 14px', background:'#ffa42f14', borderBottom:'1px solid #ffa42f30', display:'flex', alignItems:'center', gap:6, flexShrink:0 }}>
          <div style={{ width:6, height:6, borderRadius:'50%', background:'#ffa42f', flexShrink:0 }} />
          <span style={{ fontSize:10, color:'var(--text-muted)', textTransform:'capitalize' }}>{block.type.replace('-',' ')}</span>
          <span style={{ fontSize:10, color:'var(--text-muted)' }}>›</span>
          <span style={{ fontSize:10, fontWeight:700, color:'#ffa42f', textTransform:'capitalize' }}>{activeEl!.replace('-',' ')}</span>
        </div>
        {/* Element-specific controls */}
        {elCtrl}
        {/* Divider + full block props (collapsed by default to avoid duplication) */}
        <details style={{ borderTop:'2px solid var(--bg-border)', marginTop:4 }}>
          <summary style={{ padding:'8px 14px', fontSize:9, fontWeight:700, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.08em', cursor:'pointer', userSelect:'none', display:'flex', alignItems:'center', gap:5, listStyle:'none' }}>
            <ChevronRight size={10} style={{ flexShrink:0 }} /> All Block Properties
          </summary>
          {panels[block.type] || null}
        </details>
      </div>
    );
  }

  return (
    <div style={{ flex:1, overflowY:'auto' }}>
      {/* Element selection hint when block is selected */}
      {(ELEM_CONTROLS[block.type] || ['services','pricing','icon-features','counter','faq','timeline','footer','social','signature'].includes(block.type)) && (
        <div style={{ margin:'10px 14px 0', padding:'8px 10px', borderRadius:7, background:'var(--bg-elevated)', border:'1px solid var(--bg-border)', display:'flex', alignItems:'center', gap:7, fontSize:10, color:'var(--text-muted)' }}>
          <MousePointer2 size={11} style={{ color:'#ffa42f', flexShrink:0 }} />
          Click any element in the canvas to edit it directly
        </div>
      )}
      {panels[block.type] || <div style={{ color:'var(--text-muted)', fontSize:12, padding:14 }}>No settings available.</div>}
    </div>
  );
}

/* ─── Insert Zone (drag-drop target between blocks) ─── */
function InsertZone({ active, isOver, onDragOver, onDragLeave, onDrop }: {
  active: boolean; isOver: boolean;
  onDragOver: () => void; onDragLeave: () => void; onDrop: () => void;
}) {
  if (!active) return null;
  return (
    <div
      onDragOver={e => { e.preventDefault(); onDragOver(); }}
      onDragLeave={onDragLeave}
      onDrop={e => { e.preventDefault(); onDrop(); }}
      style={{
        height: isOver ? 40 : 8, margin: 0, display: 'flex', alignItems: 'center',
        justifyContent: 'center', borderRadius: 6, transition: 'all 0.15s',
        background: isOver ? 'rgba(124,58,237,0.08)' : 'transparent',
        border: isOver ? '2px dashed #7c3aed' : '2px dashed transparent',
        cursor: 'copy', position: 'relative', zIndex: 5,
      }}>
      {isOver && (
        <span style={{ fontSize: 10, color: '#7c3aed', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Insert here
        </span>
      )}
    </div>
  );
}

/* ─── Preview Modal ─── */
function PreviewModal({ blocks, onClose, device }: { blocks:Block[]; onClose:()=>void; device: Device }) {
  const html = buildHtml(blocks);
  const isM  = device === 'mobile';
  return (
    <div style={{ position:'fixed', inset:0, zIndex:2000, background:'rgba(0,0,0,0.75)', backdropFilter:'blur(8px)', display:'flex', alignItems:'center', justifyContent:'center', padding:24 }} onClick={onClose}>
      <motion.div initial={{ opacity:0, scale:0.96, y:12 }} animate={{ opacity:1, scale:1, y:0 }} transition={{ type:'spring', stiffness:400, damping:30 }}
        style={{ width:'100%', maxWidth:isM?420:720, height:'90vh', display:'flex', flexDirection:'column' }} onClick={e=>e.stopPropagation()}>
        {/* Browser chrome */}
        <div style={{ background:'#1e1e2e', borderRadius:'14px 14px 0 0', padding:'10px 16px', display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
          {['#ff5f57','#febc2e','#28c840'].map(c=><div key={c} style={{ width:12, height:12, borderRadius:'50%', background:c }} />)}
          <div style={{ flex:1, background:'rgba(255,255,255,0.07)', borderRadius:6, padding:'5px 12px', fontSize:11, color:'rgba(255,255,255,0.4)', textAlign:'center' }}>
            {BRAND.email} → {'{{client_email}}'}
          </div>
          <button onClick={onClose} style={{ width:28, height:28, borderRadius:7, background:'rgba(255,255,255,0.08)', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', color:'rgba(255,255,255,0.5)' }}><X size={13} /></button>
        </div>
        <div style={{ flex:1, background:'#f1f3f8', borderRadius:'0 0 14px 14px', overflow:'hidden', boxShadow:'0 24px 80px rgba(0,0,0,0.5)' }}>
          <iframe srcDoc={html} style={{ width:'100%', height:'100%', border:'none' }} sandbox="allow-same-origin" />
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Export HTML Modal ─── */
function ExportModal({ blocks, onClose }: { blocks:Block[]; onClose:()=>void }) {
  const html = buildHtml(blocks);
  return (
    <div style={{ position:'fixed', inset:0, zIndex:2000, background:'rgba(0,0,0,0.7)', backdropFilter:'blur(6px)', display:'flex', alignItems:'center', justifyContent:'center', padding:24 }} onClick={onClose}>
      <div style={{ width:'100%', maxWidth:720, maxHeight:'85vh', background:'var(--bg-surface)', borderRadius:16, border:'1px solid var(--bg-border-strong)', boxShadow:'var(--shadow-lg)', overflow:'hidden', display:'flex', flexDirection:'column' }} onClick={e=>e.stopPropagation()}>
        <div style={{ padding:'16px 20px', borderBottom:'1px solid var(--bg-border)', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
          <div>
            <div style={{ fontSize:15, fontWeight:700, color:'var(--text-primary)' }}>Export HTML</div>
            <div style={{ fontSize:11, color:'var(--text-muted)' }}>Copy the raw HTML code for your email template</div>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button onClick={()=>{ navigator.clipboard?.writeText(html).then(()=>toast.success('Copied!')); }} style={{ padding:'7px 14px', borderRadius:7, border:'1px solid var(--bg-border-strong)', background:'var(--bg-elevated)', color:'var(--text-secondary)', fontSize:12, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', gap:5 }}><Copy size={12} /> Copy</button>
            <button onClick={onClose} style={{ width:30, height:30, borderRadius:7, background:'var(--bg-elevated)', border:'1px solid var(--bg-border)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--text-muted)' }}><X size={14} /></button>
          </div>
        </div>
        <div style={{ flex:1, overflow:'auto', padding:16 }}>
          <pre style={{ fontFamily:'monospace', fontSize:11, color:'var(--text-secondary)', lineHeight:1.7, whiteSpace:'pre-wrap', wordBreak:'break-all' }}>{html}</pre>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   MAIN BUILDER PAGE
══════════════════════════════════════════════════════════ */
export default function EmailBuilderPage() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const qc           = useQueryClient();

  const initBlocks: Block[] = [
    { id:uid(), type:'header',  props:{ ...DEF.header  } },
    { id:uid(), type:'hero',    props:{ ...DEF.hero    } },
    { id:uid(), type:'text',    props:{ ...DEF.text    } },
    { id:uid(), type:'button',  props:{ ...DEF.button  } },
    { id:uid(), type:'footer',  props:{}                 },
  ];
  const [blocks,      setBlocks]      = useState<Block[]>(initBlocks);
  const [selected,    setSelected]    = useState<string|null>(null);
  const [activeEl,    setActiveEl]    = useState<string|null>(null);
  const [leftTab,     setLeftTab]     = useState<'blocks'|'templates'>('blocks');
  const [search,      setSearch]      = useState('');
  const [device,      setDevice]      = useState<Device>('desktop');
  const [showPreview, setShowPreview] = useState(false);
  const [showExport,  setShowExport]  = useState(false);
  const [name,        setName]        = useState('My Custom Template');
  const [subject,     setSubject]     = useState('');
  const [editingId,   setEditingId]   = useState<string|null>(null);
  const [triggerType, setTriggerType] = useState<string>('CUSTOM');
  const [dragType, setDragType] = useState<BT|null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number|null>(null);

  /* ── Undo / Redo ── */
  const historyRef = useRef<Block[][]>([initBlocks]);
  const histPos    = useRef(0);
  const [, forceRender] = useState(0);
  const canUndo = histPos.current > 0;
  const canRedo = histPos.current < historyRef.current.length - 1;

  const commit = useCallback((newBlocks: Block[]) => {
    historyRef.current = historyRef.current.slice(0, histPos.current + 1);
    historyRef.current.push(newBlocks);
    histPos.current = historyRef.current.length - 1;
    setBlocks(newBlocks);
    forceRender(v => v + 1);
  }, []);

  const undo = useCallback(() => {
    if (histPos.current <= 0) return;
    histPos.current--;
    setBlocks(historyRef.current[histPos.current]);
    forceRender(v => v + 1);
  }, []);

  const redo = useCallback(() => {
    if (histPos.current >= historyRef.current.length - 1) return;
    histPos.current++;
    setBlocks(historyRef.current[histPos.current]);
    forceRender(v => v + 1);
  }, []);

  /* Keyboard shortcuts: Ctrl+Z / Ctrl+Y */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  /* ── Load existing template for editing ── */
  useEffect(() => {
    const name = searchParams.get('name');
    if (!name) return;
    api.get(`/email/templates/${encodeURIComponent(name)}`).then(({ data }) => {
      const t = data.data;
      setName(t.name || '');
      setSubject(t.subject || '');
      setTriggerType(t.trigger || t.type || 'CUSTOM');
      setEditingId(t.id);
      if (!t.blocksJson) {
        toast('Template loaded - rebuild visually and save to enable builder editing', { icon: '⚡', duration: 5000 });
      } else if (t.blocksJson) {
        try {
          const raw = JSON.parse(t.blocksJson) as Block[];
          // Deduplicate footers - keep only the last footer block
          const lastFooterIdx = [...raw].reverse().findIndex(b => b.type === 'footer');
          const deduped = lastFooterIdx === -1
            ? raw
            : raw.filter((b, i) => b.type !== 'footer' || i === raw.length - 1 - lastFooterIdx);
          historyRef.current = [deduped];
          histPos.current = 0;
          setBlocks(deduped);
          forceRender(v => v + 1);
          if (raw.length !== deduped.length) toast.success('Removed duplicate footer');
        } catch {
          toast.error('Could not restore builder blocks - HTML-only template');
        }
      }
    }).catch(() => toast.error('Failed to load template'));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedBlock = blocks.find(b=>b.id===selected) ?? null;

  const insertBlock = (type: BT, atIndex?: number) => {
    if (type === 'footer') {
      const existing = blocks.find(b => b.type === 'footer');
      if (existing) {
        toast.error('Only one footer is allowed - selected it for you');
        setSelected(existing.id);
        return;
      }
    }
    const nb: Block = { id:uid(), type, props:{ ...(DEF[type]||{}) } };
    let ins: number;
    if (atIndex !== undefined) {
      ins = atIndex;
    } else {
      const footerIdx = blocks.map(b=>b.type).lastIndexOf('footer');
      ins = footerIdx >= 0 ? footerIdx : blocks.length;
    }
    const arr = [...blocks]; arr.splice(ins, 0, nb);
    commit(arr); setSelected(nb.id);
  };

  const applyStarter = (s: typeof STARTERS[0]) => {
    if (blocks.length > 0 && !confirm('Replace current layout with this starter?')) return;
    const newBlocks = s.blocks();
    commit(newBlocks);
    setSelected(null);
  };

  const updateBlock = (id: string, props: any) =>
    setBlocks(prev=>prev.map(b=>b.id===id?{...b,props}:b));

  const deleteBlock = (id: string) => {
    const newBlocks = blocks.filter(b=>b.id!==id);
    commit(newBlocks);
    if (selected===id) setSelected(null);
  };

  const duplicateBlock = (id: string) => {
    const idx = blocks.findIndex(b=>b.id===id);
    if (idx===-1) return;
    const clone: Block = { id:uid(), type:blocks[idx].type, props:{ ...blocks[idx].props } };
    const arr = [...blocks]; arr.splice(idx+1, 0, clone);
    commit(arr); setSelected(clone.id);
  };

  const move = (id: string, dir: 'up'|'down') => {
    const prev = blocks;
    const i = prev.findIndex(b=>b.id===id);
    if (dir==='up'&&i===0) return;
    if (dir==='down'&&i===prev.length-1) return;
    const arr = [...prev]; const j = dir==='up'?i-1:i+1;
    [arr[i],arr[j]]=[arr[j],arr[i]]; commit(arr);
  };

  const saveMut = useMutation({
    mutationFn: () => {
      const payload = { name, subject, body: buildHtml(blocks), trigger: triggerType, blocksJson: JSON.stringify(blocks) };
      return editingId
        ? api.put(`/email/templates/${editingId}`, payload)
        : api.post('/email/templates', payload);
    },
    onSuccess: () => {
      toast.success(editingId ? 'Template updated!' : 'Template saved!');
      qc.invalidateQueries({ queryKey: ['email-templates'] });
      router.push('/email');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to save - check name is unique'),
  });

  const canvasBg = 'linear-gradient(rgba(124,58,237,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(124,58,237,0.04) 1px,transparent 1px)';
  const ACC = '#7c3aed';

  /* ── Filtered blocks for search ── */
  const filteredLibrary = LIBRARY.map(g=>({
    ...g,
    items: g.items.filter(i=>!search||i.label.toLowerCase().includes(search.toLowerCase())||i.desc.toLowerCase().includes(search.toLowerCase())),
  })).filter(g=>g.items.length>0);

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100vh', background:'var(--bg-base)', overflow:'hidden' }}>

      {/* ══ TOPBAR ══ */}
      <div style={{ height:58, background:'var(--bg-surface)', borderBottom:'1px solid var(--bg-border)', display:'flex', alignItems:'center', gap:8, padding:'0 16px', flexShrink:0, zIndex:20, boxShadow:'0 1px 0 var(--bg-border)' }}>
        {/* Back */}
        <button onClick={()=>router.push('/email')}
          style={{ display:'flex', alignItems:'center', gap:5, padding:'6px 12px', borderRadius:8, border:'1px solid var(--bg-border-strong)', background:'var(--bg-elevated)', color:'var(--text-secondary)', fontSize:12, fontWeight:600, cursor:'pointer', flexShrink:0, transition:'all 0.15s' }}
          onMouseEnter={e=>(e.currentTarget as HTMLElement).style.color='var(--text-primary)'}
          onMouseLeave={e=>(e.currentTarget as HTMLElement).style.color='var(--text-secondary)'}>
          <ArrowLeft size={13} /> Back
        </button>

        <div style={{ width:1, height:22, background:'var(--bg-border-strong)', flexShrink:0 }} />

        {/* Brand badge */}
        <div style={{ display:'flex', alignItems:'center', gap:7, padding:'6px 12px', borderRadius:9, background:`${ACC}18`, border:`1px solid ${ACC}35`, flexShrink:0 }}>
          <Mail size={13} style={{ color:ACC }} />
          <span style={{ fontSize:12, fontWeight:800, color:ACC, whiteSpace:'nowrap', letterSpacing:'0.01em' }}>Email Builder</span>
        </div>

        <div style={{ width:1, height:22, background:'var(--bg-border-strong)', flexShrink:0 }} />

        {/* Template name */}
        <input value={name} onChange={e=>setName(e.target.value)} placeholder="Template name..."
          style={{ width:180, padding:'7px 11px', borderRadius:8, border:'1px solid var(--bg-border-strong)', background:'var(--bg-overlay)', color:'var(--text-primary)', fontSize:13, fontWeight:700, outline:'none', flexShrink:0 }} />

        {/* Subject */}
        <input value={subject} onChange={e=>setSubject(e.target.value)} placeholder="Subject line..."
          style={{ flex:1, maxWidth:360, padding:'7px 11px', borderRadius:8, border:'1px solid var(--bg-border-strong)', background:'var(--bg-overlay)', color:'var(--text-primary)', fontSize:13, outline:'none', minWidth:0 }} />

        {/* Block count pill */}
        <div style={{ display:'flex', alignItems:'center', gap:5, padding:'5px 10px', borderRadius:20, background:'var(--bg-overlay)', border:'1px solid var(--bg-border)', fontSize:11, fontWeight:700, color:'var(--text-muted)', flexShrink:0 }}>
          <Layers size={11} style={{ color:'var(--accent)' }} />
          {blocks.length} block{blocks.length!==1?'s':''}
        </div>

        {/* Undo / Redo */}
        <div style={{ display:'flex', gap:1, padding:'3px', borderRadius:9, background:'var(--bg-overlay)', border:'1px solid var(--bg-border)', flexShrink:0 }}>
          <button onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)"
            style={{ display:'flex', alignItems:'center', justifyContent:'center', width:30, height:28, borderRadius:7, border:'none', background:'transparent', color:canUndo?'var(--text-secondary)':'var(--text-muted)', cursor:canUndo?'pointer':'default', opacity:canUndo?1:0.4, transition:'all 0.15s' }}>
            <Undo2 size={13} />
          </button>
          <button onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Y)"
            style={{ display:'flex', alignItems:'center', justifyContent:'center', width:30, height:28, borderRadius:7, border:'none', background:'transparent', color:canRedo?'var(--text-secondary)':'var(--text-muted)', cursor:canRedo?'pointer':'default', opacity:canRedo?1:0.4, transition:'all 0.15s' }}>
            <Redo2 size={13} />
          </button>
        </div>

        <div style={{ marginLeft:'auto', display:'flex', gap:6, alignItems:'center', flexShrink:0 }}>
          <button onClick={()=>setShowExport(true)}
            style={{ display:'flex', alignItems:'center', gap:5, padding:'7px 13px', borderRadius:8, border:'1px solid var(--bg-border-strong)', background:'var(--bg-elevated)', color:'var(--text-secondary)', fontSize:12, fontWeight:600, cursor:'pointer', transition:'all 0.15s' }}
            onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.borderColor='var(--accent)'; (e.currentTarget as HTMLElement).style.color='var(--accent)'; }}
            onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.borderColor='var(--bg-border-strong)'; (e.currentTarget as HTMLElement).style.color='var(--text-secondary)'; }}>
            <Code2 size={13} /> Export
          </button>
          <button onClick={()=>setShowPreview(true)}
            style={{ display:'flex', alignItems:'center', gap:5, padding:'7px 14px', borderRadius:8, border:'1px solid var(--bg-border-strong)', background:'var(--bg-elevated)', color:'var(--text-secondary)', fontSize:12, fontWeight:600, cursor:'pointer', transition:'all 0.15s' }}
            onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.borderColor='var(--accent)'; (e.currentTarget as HTMLElement).style.color='var(--accent)'; }}
            onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.borderColor='var(--bg-border-strong)'; (e.currentTarget as HTMLElement).style.color='var(--text-secondary)'; }}>
            <Eye size={13} /> Preview
          </button>
          <button
            onClick={()=>{ if (!name||!subject){ toast.error('Add a name and subject first'); return; } saveMut.mutate(); }}
            disabled={saveMut.isPending}
            style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 20px', borderRadius:9, border:'none', background:`linear-gradient(135deg,${ACC},#9333ea)`, color:'#fff', fontSize:13, fontWeight:800, cursor:'pointer', opacity:saveMut.isPending?0.7:1, boxShadow:`0 2px 12px ${ACC}50`, transition:'all 0.15s', letterSpacing:'0.01em' }}>
            <Save size={13} />{saveMut.isPending ? 'Saving…' : editingId ? 'Update Template' : 'Save Template'}
          </button>
        </div>
      </div>

      {/* ══ 3-COLUMN LAYOUT ══ */}
      <div style={{ flex:1, display:'flex', overflow:'hidden' }}>

        {/* ── LEFT: Block Palette ── */}
        <div style={{ width:252, flexShrink:0, background:'var(--bg-surface)', borderRight:'1px solid var(--bg-border)', display:'flex', flexDirection:'column', overflow:'hidden' }}>

          {/* Tabs */}
          <div style={{ display:'flex', padding:'8px 10px 0', gap:4, borderBottom:'1px solid var(--bg-border)', flexShrink:0 }}>
            {([['blocks','Blocks'],['templates','Templates']] as const).map(([k,l])=>(
              <button key={k} onClick={()=>setLeftTab(k)}
                style={{ flex:1, padding:'8px 0', fontSize:12, fontWeight:700, cursor:'pointer', border:'none', background:'none', color:leftTab===k?'var(--text-primary)':'var(--text-muted)', borderBottom:leftTab===k?`2px solid ${ACC}`:'2px solid transparent', marginBottom:-1, transition:'all 0.15s' }}>
                {l}
              </button>
            ))}
          </div>

          {/* Blocks tab */}
          {leftTab==='blocks' && <>
            {/* Search */}
            <div style={{ padding:'10px 10px 6px', flexShrink:0 }}>
              <div style={{ display:'flex', alignItems:'center', gap:7, padding:'8px 10px', borderRadius:9, border:'1px solid var(--bg-border-strong)', background:'var(--bg-overlay)', transition:'border-color 0.15s' }}>
                <Search size={13} style={{ color:'var(--text-muted)', flexShrink:0 }} />
                <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search blocks..." style={{ background:'none', border:'none', outline:'none', fontSize:12, color:'var(--text-primary)', width:'100%', fontFamily:'inherit' }} />
                {search && <button onClick={()=>setSearch('')} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:0, display:'flex' }}><X size={12} /></button>}
              </div>
            </div>

            {/* Block grid */}
            <div style={{ flex:1, overflowY:'auto', padding:'4px 10px 16px' }}>
              {filteredLibrary.map(group=>(
                <div key={group.group} style={{ marginBottom:18 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 2px 8px', marginBottom:2 }}>
                    <div style={{ height:1, width:6, background:`${ACC}60`, borderRadius:1 }} />
                    <span style={{ fontSize:9, fontWeight:800, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.14em' }}>{group.group}</span>
                    <div style={{ flex:1, height:1, background:'var(--bg-border)' }} />
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:5 }}>
                    {group.items.map(item=>(
                      <button key={item.type} draggable onDragStart={e=>{e.dataTransfer.effectAllowed='copy';setDragType(item.type);}} onDragEnd={()=>{setDragType(null);setDragOverIdx(null);}} onClick={()=>insertBlock(item.type)}
                        title={item.desc}
                        style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:7, padding:'14px 6px 11px', borderRadius:11, border:'1.5px solid var(--bg-border)', background:'var(--bg-overlay)', cursor:'pointer', textAlign:'center', transition:'all 0.17s', position:'relative', overflow:'hidden' }}
                        onMouseEnter={e=>{ const el=e.currentTarget; el.style.borderColor=item.iconColor; el.style.background=item.iconBg+'33'; el.style.transform='translateY(-2px)'; el.style.boxShadow=`0 4px 12px ${item.iconColor}20`; }}
                        onMouseLeave={e=>{ const el=e.currentTarget; el.style.borderColor='var(--bg-border)'; el.style.background='var(--bg-overlay)'; el.style.transform='translateY(0)'; el.style.boxShadow='none'; }}>
                        <div style={{ width:38, height:38, borderRadius:10, background:item.iconBg, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, boxShadow:`0 2px 8px ${item.iconColor}25` }}>
                          <item.Icon size={19} style={{ color:item.iconColor }} />
                        </div>
                        <div style={{ fontSize:10, fontWeight:700, color:'var(--text-primary)', lineHeight:1.2 }}>{item.label}</div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {filteredLibrary.length===0 && (
                <div style={{ textAlign:'center', padding:'36px 16px', color:'var(--text-muted)', fontSize:12 }}>No blocks match &quot;{search}&quot;</div>
              )}
            </div>
          </>}

          {/* Templates tab */}
          {leftTab==='templates' && (
            <div style={{ flex:1, overflowY:'auto', padding:'12px 10px' }}>
              <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:14, lineHeight:1.65, padding:'0 2px' }}>
                Pick a starter — it replaces your current canvas.
              </div>
              {STARTERS.map(s=>(
                <button key={s.id} onClick={()=>applyStarter(s)}
                  style={{ width:'100%', marginBottom:8, padding:'14px 12px', borderRadius:12, border:`1.5px solid ${s.color}25`, background:`${s.color}0a`, cursor:'pointer', textAlign:'left', display:'flex', gap:10, alignItems:'flex-start', transition:'all 0.17s' }}
                  onMouseEnter={e=>{ const el=e.currentTarget; el.style.borderColor=`${s.color}55`; el.style.background=`${s.color}14`; el.style.transform='translateY(-1px)'; el.style.boxShadow=`0 4px 16px ${s.color}15`; }}
                  onMouseLeave={e=>{ const el=e.currentTarget; el.style.borderColor=`${s.color}25`; el.style.background=`${s.color}0a`; el.style.transform=''; el.style.boxShadow=''; }}>
                  <div style={{ width:40, height:40, borderRadius:11, background:`${s.color}1a`, border:`1px solid ${s.color}30`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                    <s.Icon size={19} style={{ color:s.color }} />
                  </div>
                  <div style={{ minWidth:0 }}>
                    <div style={{ fontSize:12, fontWeight:800, color:'var(--text-primary)', marginBottom:3 }}>{s.label}</div>
                    <div style={{ fontSize:10, color:'var(--text-muted)', lineHeight:1.55 }}>{s.desc}</div>
                    <div style={{ fontSize:9, color:s.color, marginTop:5, fontWeight:800, display:'flex', alignItems:'center', gap:3 }}>
                      <Layers size={9} />{s.blocks().length} blocks
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── CENTER: Canvas ── */}
        <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>

          {/* Device switcher bar */}
          <div style={{ height:46, background:'var(--bg-surface)', borderBottom:'1px solid var(--bg-border)', display:'flex', alignItems:'center', justifyContent:'center', gap:0, flexShrink:0, position:'relative' }}>
            <div style={{ display:'flex', padding:'4px', borderRadius:10, background:'var(--bg-overlay)', border:'1px solid var(--bg-border)', gap:2 }}>
              {([['desktop','Desktop',Monitor],['mobile','Mobile',Smartphone]] as const).map(([d,l,Ic])=>(
                <button key={d} onClick={()=>setDevice(d)}
                  style={{ display:'flex', alignItems:'center', gap:6, padding:'6px 16px', borderRadius:7, border:'none', background:device===d?`${ACC}15`:'transparent', color:device===d?ACC:'var(--text-muted)', fontSize:11, fontWeight:700, cursor:'pointer', transition:'all 0.15s', borderBottom: device===d ? `2px solid ${ACC}` : '2px solid transparent' }}>
                  <Ic size={13} />{l}
                </button>
              ))}
            </div>
            <div style={{ position:'absolute', right:16, fontSize:10, color:'var(--text-muted)', display:'flex', alignItems:'center', gap:5 }}>
              <div style={{ width:7, height:7, borderRadius:'50%', background:'#22c55e', boxShadow:'0 0 6px #22c55e' }} />
              <span style={{ fontWeight:600 }}>{device==='desktop'?'600px':'375px'}</span> preview
            </div>
          </div>

          {/* Canvas scroll area */}
          <div style={{ flex:1, overflowY:'auto', overflowX:'hidden', backgroundImage:canvasBg, backgroundSize:'28px 28px', backgroundColor:'var(--bg-base)', padding:'36px 0 56px' }}>

            {/* Email wrapper */}
            <div style={{
              width: device==='mobile' ? 375 : 600,
              margin:'0 auto',
              background:'#fff',
              borderRadius:16,
              overflow:'hidden',
              boxShadow:'0 0 0 1px rgba(124,58,237,0.12), 0 20px 60px rgba(0,0,0,0.5), 0 4px 16px rgba(0,0,0,0.3)',
              transition:'width 0.3s cubic-bezier(0.34,1.56,0.64,1)',
            }}>

              {/* Email client chrome */}
              <div style={{ background:'#f7f8fa', borderBottom:'1px solid #e5e7eb', padding:'8px 14px', display:'flex', alignItems:'center', gap:8 }}>
                {['#ff5f57','#febc2e','#28c840'].map(c=><div key={c} style={{ width:9, height:9, borderRadius:'50%', background:c }} />)}
                <div style={{ flex:1, background:'#fff', border:'1px solid #e5e7eb', borderRadius:5, padding:'3px 10px', fontSize:9, color:'#9ca3af', marginLeft:4 }}>{BRAND.email} → {'{{client_email}}'}</div>
              </div>

              {/* Empty state */}
              {blocks.length===0 && (
                <div style={{ padding:'64px 32px', textAlign:'center' }}>
                  <div style={{ width:60, height:60, borderRadius:16, background:'#f1f5f9', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px' }}>
                    <Layers size={28} style={{ color:'#94a3b8' }} />
                  </div>
                  <div style={{ fontSize:15, fontWeight:700, color:'#374151', marginBottom:8 }}>Start building your email</div>
                  <div style={{ fontSize:12, color:'#94a3b8', lineHeight:1.7 }}>Click blocks from the left panel or pick a starter template to begin</div>
                </div>
              )}

              {/* Blocks */}
              {blocks.map((block, idx)=>{
                const isSel = selected===block.id;
                return (
                  <React.Fragment key={block.id}>
                  <InsertZone
                    active={dragType !== null}
                    isOver={dragOverIdx === idx}
                    onDragOver={()=>setDragOverIdx(idx)}
                    onDragLeave={()=>setDragOverIdx(null)}
                    onDrop={()=>{ if(dragType){insertBlock(dragType,idx);setDragType(null);setDragOverIdx(null);} }}
                  />
                  <motion.div
                    key={block.id}
                    layout
                    initial={{ opacity:0, y:-6 }}
                    animate={{ opacity:1, y:0 }}
                    transition={{ duration:0.18 }}
                    style={{ position:'relative', outline:isSel?`2px solid ${ACC}`:'2px solid transparent', outlineOffset:-2, cursor:'pointer', transition:'outline 0.12s' }}
                    onClick={()=>{ setSelected(block.id); if (selected !== block.id) setActiveEl(null); }}>

                    <CanvasView
                      block={block}
                      isSel={isSel}
                      activeEl={isSel ? activeEl : null}
                      onEl={(el) => setActiveEl(el)}
                    />

                    {/* Hover dashed border (not selected) */}
                    {!isSel && (
                      <div className="block-hover-overlay" style={{ position:'absolute', inset:0, pointerEvents:'none', border:`1.5px dashed transparent`, transition:'border-color 0.15s' }}
                        onMouseEnter={e=>(e.currentTarget as HTMLElement).style.borderColor=`${ACC}50`}
                        onMouseLeave={e=>(e.currentTarget as HTMLElement).style.borderColor='transparent'} />
                    )}

                    {/* Selected: type label + floating controls */}
                    {isSel && (
                      <>
                        {/* Block type label (top-left) */}
                        <div style={{ position:'absolute', top:0, left:0, background:ACC, color:'#fff', fontSize:9, fontWeight:800, padding:'4px 10px', borderBottomRightRadius:8, textTransform:'uppercase', letterSpacing:'0.09em', userSelect:'none', backdropFilter:'blur(4px)' }}>
                          {block.type.replace('-',' ')}
                        </div>
                        {/* Floating toolbar (top-right) */}
                        <div style={{ position:'absolute', top:0, right:0, display:'flex', alignItems:'center', gap:2, background:'rgba(8,10,20,0.9)', backdropFilter:'blur(12px)', borderBottomLeftRadius:12, padding:'5px 7px', border:`1px solid ${ACC}30`, borderTop:'none', borderRight:'none' }}>
                          <button onClick={e=>{e.stopPropagation();move(block.id,'up');}} disabled={idx===0}
                            title="Move up"
                            style={{ width:24, height:24, borderRadius:5, background:'transparent', border:'none', color:idx===0?'rgba(255,255,255,0.2)':'rgba(255,255,255,0.8)', cursor:idx===0?'default':'pointer', display:'flex', alignItems:'center', justifyContent:'center', transition:'background 0.1s' }}
                            onMouseEnter={e=>{if(idx>0)(e.currentTarget as HTMLElement).style.background='rgba(255,255,255,0.12)';}}
                            onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='transparent';}}>
                            <ChevronUp size={13} />
                          </button>
                          <button onClick={e=>{e.stopPropagation();move(block.id,'down');}} disabled={idx===blocks.length-1}
                            title="Move down"
                            style={{ width:24, height:24, borderRadius:5, background:'transparent', border:'none', color:idx===blocks.length-1?'rgba(255,255,255,0.2)':'rgba(255,255,255,0.8)', cursor:idx===blocks.length-1?'default':'pointer', display:'flex', alignItems:'center', justifyContent:'center', transition:'background 0.1s' }}
                            onMouseEnter={e=>{if(idx<blocks.length-1)(e.currentTarget as HTMLElement).style.background='rgba(255,255,255,0.12)';}}
                            onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='transparent';}}>
                            <ChevronDown size={13} />
                          </button>
                          <div style={{ width:1, height:16, background:'rgba(255,255,255,0.15)', margin:'0 2px' }} />
                          <button onClick={e=>{e.stopPropagation();duplicateBlock(block.id);}}
                            title="Duplicate"
                            style={{ width:24, height:24, borderRadius:5, background:'transparent', border:'none', color:'rgba(255,255,255,0.8)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}
                            onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.background='rgba(255,255,255,0.12)';}}
                            onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='transparent';}}>
                            <Copy size={12} />
                          </button>
                          <button onClick={e=>{e.stopPropagation();deleteBlock(block.id);}}
                            title="Delete"
                            style={{ width:24, height:24, borderRadius:5, background:'rgba(239,68,68,0.15)', border:'none', color:'#f87171', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}
                            onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.background='rgba(239,68,68,0.35)';}}
                            onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='rgba(239,68,68,0.15)';}}>
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </>
                    )}
                  </motion.div>
                  </React.Fragment>
                );
              })}
              <InsertZone
                active={dragType !== null}
                isOver={dragOverIdx === blocks.length}
                onDragOver={()=>setDragOverIdx(blocks.length)}
                onDragLeave={()=>setDragOverIdx(null)}
                onDrop={()=>{ if(dragType){insertBlock(dragType,blocks.length);setDragType(null);setDragOverIdx(null);} }}
              />
            </div>

            {/* Add block hint */}
            {blocks.length > 0 && (
              <div style={{ width:device==='mobile'?375:600, margin:'16px auto 0', textAlign:'center' }}>
                <div style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'6px 14px', borderRadius:20, background:'rgba(0,0,0,0.12)', fontSize:11, color:'rgba(0,0,0,0.4)', fontWeight:500 }}>
                  <Plus size={11} /> Add blocks from the left panel
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: Properties Panel ── */}
        <div style={{ width:268, flexShrink:0, background:'var(--bg-surface)', borderLeft:'1px solid var(--bg-border)', display:'flex', flexDirection:'column', overflow:'hidden' }}>

          {/* Panel header */}
          <div style={{ padding:'10px 14px', borderBottom:'1px solid var(--bg-border)', flexShrink:0 }}>
            {selectedBlock ? (
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                {(() => {
                  const cfg = LIBRARY.flatMap(g=>g.items).find(i=>i.type===selectedBlock.type);
                  const iconBg  = cfg?.iconBg  || 'var(--bg-elevated)';
                  const iconClr = cfg?.iconColor || 'var(--text-muted)';
                  const Icon    = cfg?.Icon;
                  return (
                    <>
                      <div style={{ width:32, height:32, borderRadius:8, background:activeEl?'#ffa42f18':iconBg, border:activeEl?'1.5px solid #ffa42f40':'1px solid transparent', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, transition:'all 0.15s' }}>
                        {Icon ? <Icon size={15} style={{ color:activeEl?'#ffa42f':iconClr }} /> : <Settings2 size={14} style={{ color:'var(--text-muted)' }} />}
                      </div>
                      <div style={{ minWidth:0 }}>
                        <div style={{ fontSize:12, fontWeight:700, color:'var(--text-primary)', textTransform:'capitalize' }}>
                          {cfg?.label || selectedBlock.type.replace('-',' ')}
                          {activeEl && <span style={{ color:'#ffa42f', fontWeight:800 }}> › {activeEl.replace('-',' ')}</span>}
                        </div>
                        <div style={{ fontSize:10, color:'var(--text-muted)' }}>
                          {activeEl ? 'Editing element - click canvas to switch' : 'Click an element in the canvas'}
                        </div>
                      </div>
                      {activeEl && (
                        <button onClick={()=>setActiveEl(null)} title="Clear element selection"
                          style={{ marginLeft:'auto', width:22, height:22, borderRadius:5, background:'var(--bg-elevated)', border:'1px solid var(--bg-border-strong)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, color:'var(--text-muted)' }}>
                          <X size={11} />
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            ) : (
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <Settings2 size={14} style={{ color:'var(--text-muted)' }} />
                <div>
                  <div style={{ fontSize:12, fontWeight:700, color:'var(--text-primary)' }}>Properties</div>
                  <div style={{ fontSize:10, color:'var(--text-muted)' }}>Select a block to edit</div>
                </div>
              </div>
            )}
          </div>

          {/* Properties content */}
          {selectedBlock ? (
            <PropsPanel block={selectedBlock} onChange={updateBlock} activeEl={activeEl} />
          ) : (
            <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:24, textAlign:'center', color:'var(--text-muted)', gap:10 }}>
              <div style={{ width:56, height:56, borderRadius:14, background:'var(--bg-elevated)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <Settings2 size={24} style={{ opacity:0.2 }} />
              </div>
              <div style={{ fontSize:12, lineHeight:1.75 }}>Click any block in the canvas to edit its properties here</div>
            </div>
          )}
        </div>
      </div>

      {/* ── Modals ── */}
      <AnimatePresence>
        {showPreview && <PreviewModal blocks={blocks} onClose={()=>setShowPreview(false)} device={device} />}
        {showExport  && <ExportModal  blocks={blocks} onClose={()=>setShowExport(false)} />}
      </AnimatePresence>
    </div>
  );
}
