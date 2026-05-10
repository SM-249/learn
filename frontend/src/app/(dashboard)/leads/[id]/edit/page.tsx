import { redirect } from 'next/navigation';

export default function EditLeadPage({ params }: { params: { id: string } }) {
  redirect(`/leads/${params.id}?edit=true`);
}
