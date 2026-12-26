'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Package, Store, FileText } from 'lucide-react';

export default function AdminView({ profile, requests, onSuccess }: any) {
  const [submitting, setSubmitting] = useState(false);

  async function handleFinish(requestId: string) {
    if (!confirm('Konfirmasi barang sudah disiapkan dan selesai?')) return;
    setSubmitting(true);
    const { error } = await supabase.rpc('finish_bag_request', { req_id: requestId, admin_uuid: profile.id });
    setSubmitting(false);
    if (error) alert('Gagal: ' + error.message);
    else onSuccess('Permintaan selesai & stok diperbarui!');
  }

  return (
    <section className="space-y-3">
      <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
        <Package size={18} className="text-blue-600" /> Daftar Permintaan Masuk ({requests.filter((r: any) => r.status === 'PENDING').length} Pending)
      </h2>
      {requests.map((req: any) => (
        <div key={req.id} className={`bg-white p-4 rounded-xl border shadow-sm space-y-3 ${req.status === 'PENDING' ? 'border-amber-300' : 'border-gray-200 opacity-85'}`}>
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-mono bg-gray-100 px-2 py-0.5 rounded text-gray-600">ID: {req.id.slice(0, 8)}</span>
              <p className="font-bold text-sm text-gray-900 mt-1">Peminta: {req.requester?.full_name}</p>
              <p className="text-[11px] text-gray-500">User ID: {req.requester?.id.slice(0, 8)}</p>
            </div>
            {req.status === 'PENDING' ? (
              <button onClick={() => handleFinish(req.id)} disabled={submitting} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2 rounded-lg">Finish</button>
            ) : (
              <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-full">Selesai</span>
            )}
          </div>
          <div className="bg-gray-50 p-2.5 rounded-lg space-y-2">
            <div className="flex items-center gap-3">
              <img src={req.product?.image_url} alt="" className="w-12 h-12 rounded object-cover bg-white border" />
              <div>
                <p className="font-semibold text-xs text-gray-800">{req.product?.name}</p>
                <p className="text-xs font-bold text-blue-700">Qty Diminta: {req.qty} pcs</p>
              </div>
            </div>
            <div className="border-t border-gray-200 pt-2 flex flex-wrap gap-4 text-xs text-gray-800">
              <span className="inline-flex items-center gap-1"><Store size={14} className="text-blue-600" /> Toko: <b>{req.store_name}</b></span>
              <span className="inline-flex items-center gap-1"><FileText size={14} className="text-blue-600" /> Nota: <b>{req.note_number}</b></span>
            </div>
          </div>
          <div className="text-[11px] text-gray-500">
            <p>Masuk: {new Date(req.created_at).toLocaleString('id-ID')}</p>
            {req.status === 'COMPLETED' && (
              <p className="bg-emerald-50 text-emerald-800 p-2 rounded mt-1">
                Disiapkan & Finish oleh: <b>{req.finished_admin?.full_name}</b> ({new Date(req.finished_at).toLocaleString('id-ID')})
              </p>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
