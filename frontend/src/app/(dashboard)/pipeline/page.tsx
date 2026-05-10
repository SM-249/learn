'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Building2, Plus, GripVertical, TrendingUp } from 'lucide-react';
import { useState, useRef } from 'react';
import {
  DndContext, DragOverlay, closestCenter, PointerSensor,
  KeyboardSensor, useSensor, useSensors, useDroppable, DragStartEvent, DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext, useSortable, sortableKeyboardCoordinates, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Link from 'next/link';

const STAGES = ['NEW', 'CONTACTED', 'PROPOSAL_SENT', 'NEGOTIATION', 'CLOSED_WON', 'CLOSED_LOST'];
const STAGE_META: Record<string, { label: string; color: string; light: string }> = {
  NEW:           { label: 'New',           color: '#6366f1', light: '#eef2ff' },
  CONTACTED:     { label: 'Contacted',     color: '#3b82f6', light: '#dbeafe' },
  PROPOSAL_SENT: { label: 'Proposal Sent', color: '#f59e0b', light: '#fef3c7' },
  NEGOTIATION:   { label: 'Negotiation',   color: '#8b5cf6', light: '#ede9fe' },
  CLOSED_WON:    { label: 'Closed Won',    color: '#10b981', light: '#d1fae5' },
  CLOSED_LOST:   { label: 'Closed Lost',   color: '#ef4444', light: '#fee2e2' },
};

/* ── Draggable card ───────────────────────────────────────────── */
function DealCard({ deal }: { deal: any }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id });
  return (
    <div
      ref={setNodeRef}
      className="kanban-card"
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0 : 1,
        boxShadow: isDragging ? '0 12px 40px rgba(0,0,0,0.18)' : undefined,
        cursor: isDragging ? 'grabbing' : 'default',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <div
          {...listeners} {...attributes}
          style={{ cursor: 'grab', color: 'var(--text-muted)', paddingTop: 2, flexShrink: 0, touchAction: 'none' }}
        >
          <GripVertical size={14} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Link href={`/deals/${deal.slug || deal.id}`} style={{ textDecoration: 'none' }}>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 13, marginBottom: 4, lineHeight: 1.3 }}>{deal.title}</div>
          </Link>
          <div style={{ fontSize: 13, color: 'var(--success)', fontWeight: 700, marginBottom: 6 }}>
            ₹{(deal.value || 0).toLocaleString('en-IN')}
          </div>
          {deal.company && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              <Building2 size={11} /> {deal.company.name}
            </div>
          )}
          {deal.probability > 0 && (
            <div style={{ marginTop: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', marginBottom: 2 }}>
                <span>Probability</span><span>{deal.probability}%</span>
              </div>
              <div style={{ height: 3, background: 'var(--bg-border)', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ width: `${deal.probability}%`, height: '100%', background: 'var(--success)', borderRadius: 2 }} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Droppable column ─────────────────────────────────────────── */
function KanbanColumn({ stage, deals }: { stage: string; deals: any[] }) {
  const meta = STAGE_META[stage];
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const totalValue = deals.reduce((s, d) => s + (d.value || 0), 0);

  return (
    <div
      className="kanban-column"
      style={{
        outline: isOver ? `2px solid ${meta.color}` : '2px solid transparent',
        transition: 'outline 0.15s',
        borderRadius: 10,
      }}
    >
      {/* Column header */}
      <div className="kanban-header" style={{ borderTop: `3px solid ${meta.color}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: meta.color }} />
          <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)' }}>{meta.label}</span>
          <span style={{ background: meta.light, color: meta.color, fontWeight: 700, fontSize: 11, padding: '1px 7px', borderRadius: 10 }}>{deals.length}</span>
        </div>
        <Link href={`/deals/new?stage=${stage}`}>
          <button className="btn btn-icon btn-secondary" title="Add deal" style={{ width: 24, height: 24 }}>
            <Plus size={12} />
          </button>
        </Link>
      </div>

      {/* Value summary */}
      <div style={{ padding: '6px 14px 8px', fontSize: 11, color: 'var(--text-muted)', borderBottom: '1px solid var(--bg-border)' }}>
        <TrendingUp size={11} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
        <span style={{ color: 'var(--success)', fontWeight: 700 }}>₹{totalValue.toLocaleString('en-IN')}</span>
      </div>

      {/* Cards */}
      <div
        ref={setNodeRef}
        className="kanban-body"
        style={{ minHeight: 80, background: isOver ? `${meta.color}08` : undefined, transition: 'background 0.15s' }}
      >
        <SortableContext id={stage} items={deals.map(d => d.id)} strategy={verticalListSortingStrategy}>
          {deals.map(deal => <DealCard key={deal.id} deal={deal} />)}
        </SortableContext>
        {deals.length === 0 && (
          <div style={{ textAlign: 'center', padding: '20px 8px', color: 'var(--text-muted)', fontSize: 12, fontStyle: 'italic' }}>
            Drop deals here
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Page ─────────────────────────────────────────────────────── */
export default function PipelinePage() {
  const queryClient = useQueryClient();
  const [activeDeal, setActiveDeal] = useState<any>(null);

  const { data: boardData, isLoading } = useQuery({
    queryKey: ['deals-board'],
    queryFn: async () => {
      const { data } = await api.get('/deals/board');
      return data.data;
    },
  });

  const updateStage = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: string }) => api.patch(`/deals/${id}/stage`, { stage }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['deals-board'] }),
    onError: () => queryClient.invalidateQueries({ queryKey: ['deals-board'] }),
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragStart = (event: DragStartEvent) => {
    const deal = STAGES.flatMap(s => boardData?.[s] || []).find((d: any) => d.id === event.active.id);
    setActiveDeal(deal || null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDeal(null);
    const { active, over } = event;
    if (!over || !boardData) return;

    const dealId = active.id as string;
    const overId = over.id as string;

    // Find source stage
    const sourceStage = STAGES.find(s => boardData[s]?.some((d: any) => d.id === dealId));
    if (!sourceStage) return;

    // Target stage: either the stage the card was dropped on, or the column itself
    const targetStage =
      STAGES.find(s => s === overId) ||                                    // dropped on column
      STAGES.find(s => boardData[s]?.some((d: any) => d.id === overId));  // dropped on another card

    if (!targetStage || targetStage === sourceStage) return;

    // Optimistic update
    queryClient.setQueryData(['deals-board'], (old: any) => {
      if (!old) return old;
      const deal = old[sourceStage]?.find((d: any) => d.id === dealId);
      if (!deal) return old;
      return {
        ...old,
        [sourceStage]: old[sourceStage].filter((d: any) => d.id !== dealId),
        [targetStage]: [...(old[targetStage] || []), { ...deal, stage: targetStage }],
      };
    });

    updateStage.mutate({ id: dealId, stage: targetStage });
  };

  const totalDeals = STAGES.reduce((s, stage) => s + (boardData?.[stage]?.length || 0), 0);
  const totalValue = STAGES.reduce((s, stage) =>
    s + (boardData?.[stage] || []).reduce((v: number, d: any) => v + (d.value || 0), 0), 0);

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Sales Pipeline</h1>
          <p className="page-subtitle">
            {totalDeals} deals &nbsp;•&nbsp;
            <span style={{ color: 'var(--success)', fontWeight: 600 }}>₹{totalValue.toLocaleString('en-IN')}</span> total pipeline
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/deals"><button className="btn btn-secondary">List View</button></Link>
          <Link href="/deals/new"><button className="btn btn-primary"><Plus size={16} /> New Deal</button></Link>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="kanban-board">
          {STAGES.map(stage => (
            <KanbanColumn key={stage} stage={stage} deals={boardData?.[stage] || []} />
          ))}
        </div>

        <DragOverlay dropAnimation={{ duration: 180, easing: 'ease' }}>
          {activeDeal && (
            <div className="kanban-card" style={{ boxShadow: '0 16px 48px rgba(0,0,0,0.2)', transform: 'rotate(2deg)', opacity: 0.95 }}>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{activeDeal.title}</div>
              <div style={{ fontSize: 13, color: 'var(--success)', fontWeight: 700 }}>₹{(activeDeal.value || 0).toLocaleString('en-IN')}</div>
              {activeDeal.company && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}><Building2 size={11} style={{ display: 'inline', marginRight: 4 }} />{activeDeal.company.name}</div>}
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
