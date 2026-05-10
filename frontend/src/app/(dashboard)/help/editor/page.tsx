'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Palette, Move, ZoomIn, ZoomOut, Grid3X3, Download, Save,
  Undo2, Redo2, Copy, Clipboard, CopyPlus, Trash2, Lock, Eye,
  AlignLeft, AlignCenter, AlignRight, Layers, Type, Image, Square,
  Table2, Tag, Building2, UserCircle, Calculator, PenLine, Landmark,
  ShieldCheck, ChevronDown, ChevronRight, Zap, FileText, LayoutGrid,
} from 'lucide-react';

const Section = ({ id, title, children, icon: Icon, color }: { id: string; title: string; children: React.ReactNode; icon?: any; color?: string }) => {
  const [open, setOpen] = useState(true);
  return (
    <div id={id} style={{ marginBottom: 28, border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '14px 20px', background: open ? '#f8fafc' : '#fff', border: 'none', cursor: 'pointer', textAlign: 'left' }}
      >
        {Icon && <div style={{ width: 30, height: 30, borderRadius: 8, background: color || '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon size={15} color="#fff" />
        </div>}
        <span style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', flex: 1 }}>{title}</span>
        {open ? <ChevronDown size={16} color="#94a3b8" /> : <ChevronRight size={16} color="#94a3b8" />}
      </button>
      {open && <div style={{ padding: '4px 20px 20px' }}>{children}</div>}
    </div>
  );
};

const ToolRow = ({ icon: Icon, name, shortcut, desc, color }: { icon?: any; name: string; shortcut?: string; desc: string; color?: string }) => (
  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
    {Icon && <div style={{ width: 28, height: 28, borderRadius: 7, background: color || '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
      <Icon size={13} color={color ? '#fff' : '#475569'} />
    </div>}
    <div style={{ flex: 1 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>{name}</span>
        {shortcut && <code style={{ fontSize: 10, background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 4, padding: '1px 6px', color: '#475569', fontFamily: 'monospace' }}>{shortcut}</code>}
      </div>
      <p style={{ fontSize: 12, color: '#64748b', margin: '3px 0 0', lineHeight: 1.5 }}>{desc}</p>
    </div>
  </div>
);

const Tip = ({ children }: { children: React.ReactNode }) => (
  <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 14px', margin: '10px 0', fontSize: 12, color: '#1e40af', lineHeight: 1.6 }}>
    {children}
  </div>
);

export default function EditorGuidePage() {
  const sections = [
    { id: 'overview', label: 'Overview' },
    { id: 'interface', label: 'Interface' },
    { id: 'canvas', label: 'Canvas' },
    { id: 'blocks', label: 'Blocks' },
    { id: 'toolbar', label: 'Toolbar' },
    { id: 'properties', label: 'Properties' },
    { id: 'background', label: 'Background' },
    { id: 'export', label: 'Export' },
    { id: 'shortcuts', label: 'Shortcuts' },
  ];

  return (
    <div style={{ fontFamily: 'Inter, system-ui, sans-serif', minHeight: '100vh', background: '#f8fafc' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '16px 32px', display: 'flex', alignItems: 'center', gap: 16, position: 'sticky', top: 0, zIndex: 10 }}>
        <Link href="/quotes" style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#6366f1', textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>
          <ArrowLeft size={15} /> Back
        </Link>
        <div style={{ width: 1, height: 20, background: '#e2e8f0' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FileText size={16} color="#fff" />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>Document Editor Guide</div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>Complete reference for all tools and features</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', maxWidth: 1100, margin: '0 auto', padding: '32px 24px', gap: 32 }}>
        {/* Sidebar nav */}
        <div style={{ width: 180, flexShrink: 0 }}>
          <div style={{ position: 'sticky', top: 80 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>Contents</div>
            {sections.map(s => (
              <a key={s.id} href={`#${s.id}`} style={{ display: 'block', padding: '6px 10px', borderRadius: 6, fontSize: 13, color: '#475569', textDecoration: 'none', marginBottom: 2, fontWeight: 500 }}
                onMouseEnter={e => (e.currentTarget.style.background = '#f1f5f9')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                {s.label}
              </a>
            ))}
          </div>
        </div>

        {/* Main content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Hero */}
          <div style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', borderRadius: 14, padding: '28px 32px', marginBottom: 32, color: '#fff' }}>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Document Editor</div>
            <p style={{ fontSize: 13, opacity: 0.9, lineHeight: 1.7, margin: 0 }}>
              A powerful drag-and-drop editor to design professional quotations, invoices, and receipts.
              Drag elements from the left panel, style them in the right panel, and export to PDF, PNG, or print.
            </p>
          </div>

          {/* Overview */}
          <Section id="overview" title="Overview" icon={LayoutGrid} color="#6366f1">
            <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.7, margin: '10px 0 0' }}>
              The editor has three panels surrounding a central canvas:
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 14 }}>
              {[
                { title: 'Left Panel', desc: 'Block library, layers, and document data (items, notes, terms).', color: '#0d9488' },
                { title: 'Canvas', desc: 'The live document preview. Drag, resize, and position elements freely.', color: '#6366f1' },
                { title: 'Right Panel', desc: 'Properties for the selected element, or canvas & header background when nothing is selected.', color: '#f59e0b' },
              ].map(c => (
                <div key={c.title} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: c.color, marginBottom: 6 }}>{c.title}</div>
                  <p style={{ fontSize: 11, color: '#64748b', margin: 0, lineHeight: 1.6 }}>{c.desc}</p>
                </div>
              ))}
            </div>
          </Section>

          {/* Interface */}
          <Section id="interface" title="Interface Layout" icon={Move} color="#0891b2">
            <div style={{ marginTop: 10 }}>
              <ToolRow name="Top Toolbar" desc="Document title, company selector, undo/redo, alignment tools, grid toggle, zoom controls, and export/save buttons." />
              <ToolRow name="Left Panel — Blocks tab" icon={Square} desc="All available block types. Click to add at the center, or drag directly onto the canvas." />
              <ToolRow name="Left Panel — Layers tab" icon={Layers} desc="A list of every element on the canvas with visibility and lock toggles. Click to select." />
              <ToolRow name="Left Panel — Data tab" icon={Table2} desc="Manage line items, document notes, and payment terms used by the table and summary blocks." />
              <ToolRow name="Right Panel" icon={Palette} desc="When an element is selected: style controls. When nothing is selected: Canvas Background and Header Background controls." />
              <ToolRow name="Status Bar" desc="Shows element count, selection info, current zoom level, and keyboard shortcut hints." />
            </div>
          </Section>

          {/* Canvas */}
          <Section id="canvas" title="Working on the Canvas" icon={Move} color="#7c3aed">
            <div style={{ marginTop: 10 }}>
              <ToolRow name="Select" desc="Click any element to select it. Shift+click to select multiple elements." />
              <ToolRow name="Move" desc="Drag a selected element to reposition it. Snap lines appear to help align with other elements." />
              <ToolRow name="Resize" desc="Drag the 8 white handles around a selected element. Hold Shift while resizing to maintain aspect ratio." />
              <ToolRow name="Edit text" desc="Double-click any text element to enter edit mode. Click outside or press Enter to exit." />
              <ToolRow name="Multi-select" desc="Click and drag on an empty area to draw a rubber-band selection box around multiple elements." />
              <ToolRow name="Zoom" shortcut="Ctrl+scroll" desc="Use the zoom controls in the toolbar (40%–200%), or Ctrl+scroll on the canvas." />
              <ToolRow name="Grid" icon={Grid3X3} desc="Toggle the alignment grid via the grid button in the toolbar. Elements snap to the grid when dragged." />
            </div>
            <Tip>
              <strong>Snap lines:</strong> Red guide lines appear automatically when an element aligns with the edge or center of another element, helping you position things precisely without a grid.
            </Tip>
          </Section>

          {/* Blocks */}
          <Section id="blocks" title="Block Library" icon={Square} color="#0d9488">
            <p style={{ fontSize: 13, color: '#475569', margin: '10px 0 14px', lineHeight: 1.6 }}>
              All blocks are draggable and resizable. Add them from the <strong>Blocks</strong> tab in the left panel.
            </p>

            <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Document Blocks</div>
            <ToolRow icon={Building2} name="Company Info" color="#6366f1" desc="Renders your company name, address, GSTIN, and phone from Settings. Toggle fields in the right panel." />
            <ToolRow icon={UserCircle} name="Bill To" color="#0891b2" desc="Shows the selected client's name, address, and GSTIN. Client is selected from the toolbar." />
            <ToolRow icon={Tag} name="Doc Badge" color="#f59e0b" desc="The dark badge showing document type (Quotation/Invoice), document number, and date. Customizable label, date toggle, and color." />
            <ToolRow icon={Table2} name="Line Items" color="#10b981" desc="Renders the items added in the Data tab. Supports optional HSN, Discount, and Tax columns. Accent color and header color are customizable." />
            <ToolRow icon={Calculator} name="Totals Summary" color="#f97316" desc="Subtotal, discount, tax, and total due. Shows amount in words. Accent color matches your brand." />
            <ToolRow icon={PenLine} name="Signature" color="#8b5cf6" desc="Blank signature area with customizable labels (e.g. Authorised Signatory, Client Acceptance). Supports 1 or 2 columns." />
            <ToolRow icon={Landmark} name="Bank Details" color="#0d9488" desc="Key-value table for bank name, account number, IFSC, etc. Add or remove rows as needed." />
            <ToolRow icon={ShieldCheck} name="Stamp" color="#16a34a" desc="A decorative approval stamp in round or square shape. Customizable text and color." />

            <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '16px 0 8px' }}>Text</div>
            <ToolRow icon={Type} name="Heading / Subheading / Text" color="#1e293b" desc="Static text elements. Double-click to edit in place. Font, size, weight, color, and alignment all editable in the right panel." />
            <ToolRow name="Rich Text" desc="Supports bold, italic, lists, and links via contentEditable HTML. Double-click to edit." />
            <ToolRow name="Callout" desc="A highlighted info/warning box with colored background and border. Good for payment instructions or notices." />

            <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '16px 0 8px' }}>Shapes</div>
            <ToolRow icon={Square} name="Rectangle / Circle / Triangle" color="#94a3b8" desc="Decorative shapes with fill color, border, and border-radius. Useful for backgrounds and dividers." />
            <ToolRow name="Line / Divider" desc="Horizontal separators. Divider spans the full width. Both support custom color and height." />

            <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '16px 0 8px' }}>Media</div>
            <ToolRow icon={Image} name="Image" color="#6366f1" desc="Upload from device or paste a URL. Fit modes: Contain, Cover, Fill." />
            <ToolRow icon={Zap} name="Logo" color="#f59e0b" desc="Your company logo. Pulls from Settings automatically, or upload a custom one. Supports alignment." />
            <ToolRow name="Spacer" desc="An invisible block to push content down. Drag to resize vertically." />
          </Section>

          {/* Toolbar */}
          <Section id="toolbar" title="Toolbar Tools" icon={Save} color="#f59e0b">
            <div style={{ marginTop: 10 }}>
              <ToolRow name="Document Title" desc="Click the title field at the top-left to rename the document." />
              <ToolRow name="Company Selector" icon={Building2} desc="Select the client company for the Bill To block. You can also set this from the Data tab." />
              <ToolRow icon={Undo2} name="Undo / Redo" shortcut="Ctrl+Z / Ctrl+Y" desc="Step backwards or forwards through your edit history (up to 50 steps)." color="#475569" />
              <ToolRow icon={Copy} name="Copy / Paste" shortcut="Ctrl+C / Ctrl+V" desc="Copy the selected elements and paste them as duplicates." color="#475569" />
              <ToolRow icon={CopyPlus} name="Duplicate" shortcut="Ctrl+D" desc="Instantly duplicate selected elements and offset them slightly." color="#475569" />
              <ToolRow icon={Trash2} name="Delete" shortcut="Del / Backspace" desc="Remove all selected elements from the canvas." color="#ef4444" />
              <ToolRow icon={AlignLeft} name="Align" desc="Align selected elements to Left, Center, Right (horizontal) or Top, Middle, Bottom (vertical). Requires 2+ selected elements." color="#6366f1" />
              <ToolRow name="Distribute" desc="Evenly space selected elements horizontally or vertically. Requires 3+ elements." />
              <ToolRow icon={Grid3X3} name="Grid Toggle" desc="Show or hide the background alignment grid on the canvas." color="#475569" />
              <ToolRow icon={ZoomIn} name="Zoom In/Out" shortcut="+ / -" desc="Scale the canvas view from 40% to 200%. Does not affect the exported document size." color="#475569" />
              <ToolRow icon={Save} name="Save" shortcut="Ctrl+S" desc="Save the document to the database. The layout, styles, and data are all preserved." color="#22c55e" />
              <ToolRow icon={Download} name="Export" desc="Export as PDF (A4, multi-page), PNG (full resolution), JPEG (compressed), or open the print dialog." color="#6366f1" />
            </div>
          </Section>

          {/* Properties */}
          <Section id="properties" title="Element Properties (Right Panel)" icon={Palette} color="#8b5cf6">
            <p style={{ fontSize: 13, color: '#475569', margin: '10px 0 14px', lineHeight: 1.6 }}>
              Select any element to see its properties in the right panel. All changes are live.
            </p>
            <ToolRow name="Position & Size" desc="X, Y coordinates, Width, Height, Rotation (drag the slider), and Opacity." />
            <ToolRow icon={Layers} name="Layer" desc="Move element forward/backward in the stack (Z-index). Lock an element to prevent accidental moves. Toggle visibility." color="#0891b2" />
            <ToolRow icon={Type} name="Typography" desc="Font family, size, weight, alignment, color, line height. Bold/Italic/Underline/Strikethrough toggles. (Text elements only)" color="#1e293b" />
            <ToolRow name="Fill" desc="Background color for the element. Set to 'None' for transparent. Adjust padding." />
            <ToolRow name="Border" desc="Width, style (solid/dashed/dotted), color, and border-radius." />
            <ToolRow name="Shadow" desc="Preset drop shadows: None, Soft, Medium, Strong, or Inset." />
            <ToolRow icon={Tag} name="Badge Options" color="#f59e0b" desc="Custom label text, toggle date display, toggle valid-until date. Change background color via Fill." />
            <ToolRow icon={Table2} name="Table Options" color="#10b981" desc="Alternating row colors, show/hide HSN, Discount, Tax columns. Accent color for totals row. Header background color." />
            <ToolRow icon={Image} name="Image / Logo" color="#6366f1" desc="Paste a URL or upload from device. Choose object-fit mode. Logo supports left/center/right alignment." />
            <Tip>
              <strong>Multi-select tip:</strong> Select multiple elements (Shift+click or rubber-band) then use the toolbar alignment buttons to align them all at once.
            </Tip>
          </Section>

          {/* Background */}
          <Section id="background" title="Canvas & Header Background" icon={Palette} color="#e11d48">
            <p style={{ fontSize: 13, color: '#475569', margin: '10px 0 14px', lineHeight: 1.6 }}>
              Click anywhere on the canvas (deselect all elements) to open the background panel in the right sidebar.
            </p>

            <div style={{ fontSize: 12, fontWeight: 700, color: '#1e293b', margin: '10px 0 6px' }}>Canvas Background</div>
            <ToolRow name="Solid" desc="Pick a flat color or choose from 18 preset swatches for the whole document background." />
            <ToolRow name="Gradient" desc="Two-color linear gradient with angle control (0–360°). 12 named gradient presets available." />
            <ToolRow name="Image" desc="Upload an image or paste a URL as the document background. Fit modes: Cover, Contain, Repeat." />

            <div style={{ fontSize: 12, fontWeight: 700, color: '#1e293b', margin: '16px 0 6px' }}>Header Background</div>
            <p style={{ fontSize: 12, color: '#475569', margin: '0 0 10px', lineHeight: 1.6 }}>
              A colored band applied only to the top section of the document (behind the logo and badge). This is separate from the canvas background.
            </p>
            <ToolRow name="Enable / Disable" desc="Toggle the header band on or off using the switch at the top of the Header Background section." />
            <ToolRow name="Height" desc="Drag the slider to adjust how tall the header band is (60px – 220px). Default is 128px." />
            <ToolRow name="Style" desc="Same Solid / Gradient / Image options as the canvas background. 12 preset color combinations designed for dark header bands." />
            <Tip>
              <strong>Pro tip:</strong> Use a dark solid or gradient header background with white text in your logo and badge for a professional branded look — similar to a Canva header design.
            </Tip>
          </Section>

          {/* Export */}
          <Section id="export" title="Export & Save" icon={Download} color="#0284c7">
            <div style={{ marginTop: 10 }}>
              <ToolRow icon={Download} name="Export PDF" color="#ef4444" desc="Generates a high-resolution A4 PDF. Long documents automatically paginate." />
              <ToolRow icon={Download} name="Export PNG" color="#6366f1" desc="Full-resolution transparent-background PNG of the entire document." />
              <ToolRow icon={Download} name="Export JPEG" color="#f59e0b" desc="Compressed JPEG (0.92 quality). Smaller file size, useful for sharing." />
              <ToolRow name="Print" desc="Opens the system print dialog with an optimized layout. A 'Print' button appears in the preview window." />
              <ToolRow icon={Save} name="Save" color="#22c55e" desc="Saves the document to the database including all element positions, styles, and data. You can return and continue editing later." />
            </div>
            <Tip>
              Always <strong>Save</strong> before exporting to ensure the latest version is captured. The PDF export captures the canvas exactly as it looks on screen.
            </Tip>
          </Section>

          {/* Shortcuts */}
          <Section id="shortcuts" title="Keyboard Shortcuts" icon={Zap} color="#f97316">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
              {[
                ['Ctrl+Z', 'Undo'],
                ['Ctrl+Y / Ctrl+Shift+Z', 'Redo'],
                ['Ctrl+C', 'Copy selected'],
                ['Ctrl+V', 'Paste'],
                ['Ctrl+D', 'Duplicate selected'],
                ['Del / Backspace', 'Delete selected'],
                ['Ctrl+S', 'Save document'],
                ['Shift+click', 'Multi-select'],
                ['Dbl-click', 'Edit text element'],
                ['Esc', 'Deselect / exit edit mode'],
                ['Shift+drag handle', 'Resize proportionally'],
                ['Ctrl+scroll', 'Zoom in/out'],
              ].map(([key, action]) => (
                <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <code style={{ fontSize: 10, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 4, padding: '2px 7px', color: '#475569', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{key}</code>
                  <span style={{ fontSize: 12, color: '#334155' }}>{action}</span>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
