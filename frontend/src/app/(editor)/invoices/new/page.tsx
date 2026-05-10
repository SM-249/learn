'use client';

import { Suspense } from 'react';
import { useMutation } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import DocumentEditor, { DocEl, DocData, CanvasBg, HeaderBg } from '@/components/editor/DocumentEditor';

function NewInvoiceEditor() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCompanyId = searchParams.get('companyId') || '';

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
        title: data.title || 'New Invoice',
        companyId: data.companyId || undefined,
        dealId: data.dealId || undefined,
        dueDate: data.dueDate || undefined,
        discountPercent: data.discountPercent,
        taxPercent: data.taxPercent,
        notes: data.notes,
        terms: data.terms,
        subtotal, taxAmount: taxTotal, discountAmount: discount, total,
        amountPaid: 0, balanceDue: total,
        items: data.items.map((it, i) => ({
          description: it.description, hsn: it.hsn, qty: it.qty,
          unit: it.unit, rate: it.rate, taxPercent: it.taxPercent,
          sortOrder: i,
        })),
        builderState: { elements, data, canvasBg, headerBg, version: 2 },
      };
      return api.post('/invoices', payload);
    },
    onSuccess: (res) => {
      toast.success('Invoice created!');
      router.push(`/invoices/${res.data.data.invoiceNumber}`);
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to create invoice'),
  });

  return (
    <DocumentEditor
      docType="invoice"
      initialData={{ companyId: initialCompanyId, dueDate: '' }}
      onSave={async (elements, data, canvasBg, headerBg) => { await mutation.mutateAsync({ elements, data, canvasBg, headerBg }); }}
      isSaving={mutation.isPending}
    />
  );
}

export default function NewInvoicePage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'Inter', color: '#6366f1' }}>Loading editor…</div>}>
      <NewInvoiceEditor />
    </Suspense>
  );
}
