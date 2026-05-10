'use client';

import { use, Suspense } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import DocumentEditor, { DocEl, DocData, CanvasBg, HeaderBg } from '@/components/editor/DocumentEditor';

function EditInvoiceEditor({ id }: { id: string }) {
  const router = useRouter();

  const { data: invoice, isLoading } = useQuery({
    queryKey: ['invoice', id],
    queryFn: async () => { const { data } = await api.get(`/invoices/${id}`); return data.data; },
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
        title: data.title || 'Invoice',
        companyId: data.companyId || undefined,
        dealId: data.dealId || undefined,
        dueDate: data.dueDate || undefined,
        discountPercent: data.discountPercent,
        taxPercent: data.taxPercent,
        notes: data.notes, terms: data.terms,
        subtotal, taxAmount: taxTotal, discountAmount: discount, total,
        balanceDue: total - (invoice?.amountPaid || 0),
        items: data.items.map((it, i) => ({
          description: it.description, hsn: it.hsn, qty: it.qty,
          unit: it.unit, rate: it.rate, taxPercent: it.taxPercent, sortOrder: i,
        })),
        builderState: { elements, data, canvasBg, headerBg, version: 2 },
      };
      return api.put(`/invoices/${id}`, payload);
    },
    onSuccess: (res) => { toast.success('Invoice updated!'); router.push(`/invoices/${res.data.data.invoiceNumber}`); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to update invoice'),
  });

  if (isLoading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'Inter', color: '#6366f1' }}>Loading invoice…</div>;

  const bs = invoice?.builderState || {};
  const initialElements: DocEl[] = bs.elements || [];
  const initialData: Partial<DocData> = {
    title: invoice?.title || '',
    companyId: invoice?.companyId || '',
    dealId: invoice?.dealId || '',
    dueDate: invoice?.dueDate?.slice(0, 10) || '',
    discountPercent: invoice?.discountPercent || 0,
    taxPercent: invoice?.taxPercent || 18,
    notes: invoice?.notes || '',
    terms: invoice?.terms || '',
    docNumber: invoice?.invoiceNumber,
    items: invoice?.items?.map((it: any) => ({
      id: it.id, description: it.description, hsn: it.hsn || '',
      qty: it.qty, unit: it.unit || 'Nos', rate: it.rate,
      taxPercent: it.taxPercent, discountPercent: 0,
    })) || [],
    ...(bs.data || {}),
  };

  return (
    <DocumentEditor
      docType="invoice"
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

export default function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'Inter', color: '#6366f1' }}>Loading editor…</div>}>
      <EditInvoiceEditor id={id} />
    </Suspense>
  );
}
