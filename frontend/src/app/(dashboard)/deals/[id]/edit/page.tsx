import { redirect } from 'next/navigation';

export default function EditDealPage({ params }: { params: { id: string } }) {
  redirect(`/deals/${params.id}`);
}
