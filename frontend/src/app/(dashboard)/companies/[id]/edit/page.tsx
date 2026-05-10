import { redirect } from 'next/navigation';

export default function EditCompanyPage({ params }: { params: { id: string } }) {
  redirect(`/companies/${params.id}`);
}
