'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Save, X } from 'lucide-react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export default function NewLeadPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    serviceInterest: '',
    estimatedValue: '',
    sourceId: '',
    status: 'NEW',
    notes: ''
  });

  const { data: sources } = useQuery({
    queryKey: ['lead-sources'],
    queryFn: async () => {
      const { data } = await api.get('/settings/lead-sources');
      return data.data;
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/leads', {
        ...formData,
        estimatedValue: formData.estimatedValue ? Number(formData.estimatedValue) : null
      });
      toast.success('Lead created successfully');
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      router.push(`/leads/${data.data.slug || data.data.id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create lead');
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Capture New Lead</h1>
          <p className="page-subtitle">Enter details for the new prospective client.</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <Link href="/leads">
            <button className="btn btn-secondary"><X size={16} /> Cancel</button>
          </Link>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? <div className="spinner" style={{ width: 14, height: 14 }} /> : <><Save size={16} /> Save Lead</>}
          </button>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 800 }}>
        <form onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input type="text" name="name" className="form-input" value={formData.name} onChange={handleChange} required placeholder="Lead name" />
            </div>
            <div className="form-group">
              <label className="form-label">Company / Organization</label>
              <input type="text" name="company" className="form-input" value={formData.company} onChange={handleChange} placeholder="e.g. Acme Corp" />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" name="email" className="form-input" value={formData.email} onChange={handleChange} placeholder="email@example.com" />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input type="text" name="phone" className="form-input" value={formData.phone} onChange={handleChange} placeholder="+91 9876543210" />
            </div>
            <div className="form-group">
              <label className="form-label">Service Interest</label>
              <input type="text" name="serviceInterest" className="form-input" value={formData.serviceInterest} onChange={handleChange} placeholder="e.g. CRM Software, Web Development" />
            </div>
            <div className="form-group">
              <label className="form-label">Estimated Lead Value (₹)</label>
              <input type="number" name="estimatedValue" className="form-input" value={formData.estimatedValue} onChange={handleChange} placeholder="0.00" />
            </div>
            <div className="form-group">
              <label className="form-label">Lead Source</label>
              <select name="sourceId" className="form-input form-select" value={formData.sourceId} onChange={handleChange}>
                <option value="">Select Source</option>
                {sources?.map((s: any) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Initial Status</label>
              <select name="status" className="form-input form-select" value={formData.status} onChange={handleChange}>
                <option value="NEW">New</option>
                <option value="CONTACTED">Contacted</option>
                <option value="QUALIFIED">Qualified</option>
                <option value="DISQUALIFIED">Disqualified</option>
              </select>
            </div>
          </div>
          
          <div className="form-group" style={{ marginTop: 16 }}>
            <label className="form-label">Initial Notes / Requirements</label>
            <textarea name="notes" className="form-input" value={formData.notes} onChange={handleChange} placeholder="Enter any specific requirements or background context here..." rows={4} />
          </div>
        </form>
      </div>
    </div>
  );
}
