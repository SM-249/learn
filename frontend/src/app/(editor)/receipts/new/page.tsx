'use client';

import { Suspense } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import DocumentEditor, { DocEl, DocData, CanvasBg, HeaderBg } from '@/components/editor/DocumentEditor';

function NewReceiptEditor() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const invoiceId = searchParams.get('invoiceId') || '';

  // Optionally load invoice data to pre-populate
  const { data: invoice } = useQuery({
    queryKey: ['invoice-for-receipt', invoiceId],
    queryFn: async () => {
      if (!invoiceId) return null;
      const { data } = await api.get(`/invoices/${invoiceId}`);
      return data.data;
    },
    enabled: !!invoiceId,
  });

  const mutation = useMutation({
    mutationFn: async ({ elements, data, canvasBg, headerBg }: { elements: DocEl[]; data: DocData; canvasBg: CanvasBg; headerBg: HeaderBg }) => {
      // For receipt, save as a payment record
      const total = data.items.reduce((s, it) => {
        const lineAmt = it.qty * it.rate;
        const lineDisc = lineAmt * (it.discountPercent || 0) / 100;
        const afterDisc = lineAmt - lineDisc;
        return s + afterDisc + afterDisc * (it.taxPercent || 0) / 100;
      }, 0);

      const payload = {
        invoiceId: invoiceId || undefined,
        amount: total,
        paymentMethod: 'OTHER',
        notes: data.notes,
        paymentDate: new Date().toISOString(),
        builderState: { elements, data, canvasBg, headerBg, version: 2 },
      };
      return api.post('/receipts', payload);
    },
    onSuccess: () => {
      toast.success('Receipt created!');
      router.push('/receipts');
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to create receipt'),
  });

  const initialData: Partial<DocData> = {
    title: invoice ? `Receipt – ${invoice.invoiceNumber}` : 'Payment Receipt',
    companyId: invoice?.companyId || '',
    notes: invoice?.notes || '',
    items: invoice?.items?.map((it: any) => ({
      id: it.id,
      description: it.description,
      hsn: it.hsn || '',
      qty: it.qty,
      unit: it.unit || 'Nos',
      rate: it.rate,
      taxPercent: it.taxPercent,
      discountPercent: 0,
    })) || [],
    discountPercent: invoice?.discountPercent || 0,
    taxPercent: invoice?.taxPercent || 18,
  };

  return (
    <DocumentEditor
      docType="receipt"
      initialData={initialData}
      onSave={async (elements, data, canvasBg, headerBg) => { await mutation.mutateAsync({ elements, data, canvasBg, headerBg }); }}
      isSaving={mutation.isPending}
    />
  );
}

export default function NewReceiptPage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'Inter', color: '#6366f1' }}>Loading editor…</div>}>
      <NewReceiptEditor />
    </Suspense>
  );
}
