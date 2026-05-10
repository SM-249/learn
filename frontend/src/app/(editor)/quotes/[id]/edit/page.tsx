'use client';

import { use, Suspense } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import DocumentEditor, { DocEl, DocData, CanvasBg, HeaderBg, LineItem } from '@/components/editor/DocumentEditor';

function EditQuoteEditor({ id }: { id: string }) {
  const router = useRouter();

  const { data: quote, isLoading } = useQuery({
    queryKey: ['quote', id],
    queryFn: async () => { const { data } = await api.get(`/quotes/${id}`); return data.data; },
  });

  const mutation = useMutation({
    mutationFn: async ({ elements, data, canvasBg, headerBg }: { elements: DocEl[]; data: DocData; canvasBg: CanvasBg; headerBg: HeaderBg }) => {
      let subtotal = 0, taxTotal = 0;
      data.items.forEach(it => {
        const lineAmt = it.qty * it.rate;
        const lineDisc = lineAmt * (it.discountPercent || 0) / 100;
        const afterDisc = lineAmt - lineDisc;
        subtotal += afterDisc;
        taxTotal += afterDisc * (it.taxPercent || 0) / 100;
      });
      const discount = subtotal * data.discountPercent / 100;
      const total = subtotal - discount + taxTotal;
      const payload = {
        title: data.title || 'Quote',
        companyId: data.companyId || undefined,
        dealId: data.dealId || undefined,
        validUntil: data.validUntil || undefined,
        discountPercent: data.discountPercent,
        taxPercent: data.taxPercent,
        notes: data.notes,
        terms: data.terms,
        subtotal, taxAmount: taxTotal, discountAmount: discount, total,
        items: data.items.map((it, i) => ({
          description: it.description, hsn: it.hsn, qty: it.qty,
          unit: it.unit, rate: it.rate, taxPercent: it.taxPercent,
          discountPercent: it.discountPercent, sortOrder: i,
        })),
        builderState: { elements, data, canvasBg, headerBg, version: 2 },
      };
      return api.put(`/quotes/${id}`, payload);
    },
    onSuccess: (res) => { toast.success('Quote updated!'); router.push(`/quotes/${res.data.data.quoteNumber}`); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to update quote'),
  });

  if (isLoading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'Inter', color: '#6366f1' }}>Loading quote…</div>;

  // Restore elements and data from builderState if available
  const bs = quote?.builderState || {};
  const initialElements: DocEl[] = bs.elements || [];
  const initialData: Partial<DocData> = {
    title: quote?.title || '',
    companyId: quote?.companyId || '',
    dealId: quote?.dealId || '',
    validUntil: quote?.validUntil?.slice(0, 10) || '',
    discountPercent: quote?.discountPercent || 0,
    taxPercent: quote?.taxPercent || 18,
    notes: quote?.notes || '',
    terms: quote?.terms || '',
    docNumber: quote?.quoteNumber,
    items: quote?.items?.map((it: any) => ({
      id: it.id, description: it.description, hsn: it.hsn || '',
      qty: it.qty, unit: it.unit || 'Nos', rate: it.rate,
      taxPercent: it.taxPercent, discountPercent: it.discountPercent || 0,
    })) || [],
    ...(bs.data || {}),
  };

  return (
    <DocumentEditor
      docType="quote"
      initialElements={initialElements}
      initialData={initialData}
      initialCanvasBg={bs.canvasBg}
      initialHeaderBg={bs.headerBg}
      onSave={async (elements, data, canvasBg, headerBg) => { await mutation.mutateAsync({ elements, data, canvasBg, headerBg }); }}
      isSaving={mutation.isPending}
      editId={id}
    />
  );
}

export default function EditQuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'Inter', color: '#6366f1' }}>Loading editor…</div>}>
      <EditQuoteEditor id={id} />
    </Suspense>
  );
}
