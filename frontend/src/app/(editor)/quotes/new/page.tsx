'use client';

import { Suspense } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import DocumentEditor, { DocEl, DocData, CanvasBg, HeaderBg } from '@/components/editor/DocumentEditor';

function NewQuoteEditor() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCompanyId = searchParams.get('companyId') || '';

  const mutation = useMutation({
    mutationFn: async ({ elements, data, canvasBg, headerBg }: { elements: DocEl[]; data: DocData; canvasBg: CanvasBg; headerBg: HeaderBg }) => {
      // Build totals from items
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
        title: data.title || 'New Quote',
        companyId: data.companyId || undefined,
        dealId: data.dealId || undefined,
        validUntil: data.validUntil || undefined,
        discountPercent: data.discountPercent,
        taxPercent: data.taxPercent,
        notes: data.notes,
        terms: data.terms,
        subtotal,
        taxAmount: taxTotal,
        discountAmount: discount,
        total,
        items: data.items.map((it, i) => ({
          description: it.description,
          hsn: it.hsn,
          qty: it.qty,
          unit: it.unit,
          rate: it.rate,
          taxPercent: it.taxPercent,
          discountPercent: it.discountPercent,
          sortOrder: i,
        })),
        builderState: { elements, data, canvasBg, headerBg, version: 2 },
      };
      return api.post('/quotes', payload);
    },
    onSuccess: (res) => {
      toast.success('Quote saved!');
      router.push(`/quotes/${res.data.data.quoteNumber}`);
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to save quote'),
  });

  const handleSave = async (elements: DocEl[], data: DocData, canvasBg: CanvasBg, headerBg: HeaderBg) => {
    await mutation.mutateAsync({ elements, data, canvasBg, headerBg });
  };

  return (
    <DocumentEditor
      docType="quote"
      initialData={{ companyId: initialCompanyId }}
      onSave={handleSave}
      isSaving={mutation.isPending}
    />
  );
}

export default function NewQuotePage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'Inter', color: '#6366f1', fontSize: 16 }}>Loading editor…</div>}>
      <NewQuoteEditor />
    </Suspense>
  );
}
