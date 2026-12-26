'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { CheckCircle2, Clock, Store, FileText } from 'lucide-react';

export default function UserView({ profile, products, requests, onSuccess }: any) {
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [storeName, setStoreName] = useState('');
  const [noteNumber, setNoteNumber] = useState('');
  const [qty, setQty] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct || qty < 1 || !storeName.trim() || !noteNumber.trim()) return;
    setSubmitting(true);
    const { error } = await supabase.from('requests').insert({
      user_id: profile.id,
      product_id: selectedProduct.id,
      store_name: storeName.trim(),
      note_number: noteNumber.trim(),
      qty: Number(qty),
      status: 'PENDING',
    });
    setSubmitting(false);
    if (error) alert('Gagal: ' + error.message);
    else {
      setSelectedProduct(null); setStoreName(''); setNoteNumber(''); setQty(1);
      onSuccess('Produk berhasil diminta ke gudang tas!');
    }
  }

  return (
    <div className="space-y-6">
      <section>
        <h2 className="font-bold text-gray-800 mb-3 text-sm">1. Pilih Produk Tas</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {products.map((prod: any) => (
            <div key={prod.id} onClick={() => { if (prod.stock > 0) { setSelectedProduct(prod); setQty(1); } }} className={`bg-white rounded-xl border p-2.5 shadow-sm cursor-pointer ${selectedProduct?.id === prod.id ? 'border-blue-600 ring-2 ring-blue-200' : 'border-gray-200'} ${prod.stock === 0 ? 'opacity-50' : ''}`}>
              <img src={prod.image_url} alt={prod.name} className="w-full h-28 object-cover rounded-lg mb-2 bg-gray-100" />
              <p className="font-semibold text-xs text-gray-800">{prod.name}</p>
              <p className="text-[11px] text-gray-500 mt-1">Stok: <b>{prod.stock}</b></p>
            </div>
          ))}
        </div>
      </section>

      {selectedProduct && (
        <form onSubmit={handleSubmit} className="bg-white p-4 rounded-xl border border-blue-200 shadow-sm space-y-3">
          <div className="flex justify-between items-center border-b pb-2">
            <span className="text-xs font-bold text-blue-700">Dipilih: {selectedProduct.name}</span>
            <button type="button" onClick={() => setSelectedProduct(null)} className="text-xs text-red-500">Batal</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Nama Toko *</label>
              <input type="text" required value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="Contoh: Toko Berkah" className="w-full border rounded-lg px-3 py-2 text-sm text-gray-900" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Nomor Nota *</label>
              <input type="text" required value={noteNumber} onChange={(e) => setNoteNumber(e.target.value)} placeholder="Contoh: NT-001" className="w-full border rounded-lg px-3 py-2 text-sm text-gray-900" />
            </div>
          </div>
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-700 mb-1">Qty (Maks: {selectedProduct.stock}) *</label>
              <input type="number" min={1} max={selectedProduct.stock} required value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 text-sm text-gray-900" />
            </div>
            <button type="submit" disabled={submitting} className="bg-blue-600 text-white font-semibold px-6 py-2 rounded-lg text-sm h-[38px]">{submitting ? 'Mengirim...' : 'Finish'}</button>
          </div>
        </form>
      )}

      <section className="space-y-3">
        <h2 className="font-bold text-gray-800 text-sm">Riwayat Permintaan Saya</h2>
        {requests.map((req: any) => (
          <div key={req.id} className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-bold text-sm text-gray-800">{req.product?.name}</p>
                <p className="text-xs text-gray-600">Jumlah: <b>{req.qty} pcs</b></p>
              </div>
              {req.status === 'PENDING' ? (
                <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-[11px] font-semibold px-2.5 py-1 rounded-full"><Clock size={12} /> Menunggu</span>
              ) : (
                <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[11px] font-semibold px-2.5 py-1 rounded-full"><CheckCircle2 size={12} /> Selesai</span>
              )}
            </div>
            <div className="bg-slate-50 p-2 rounded-lg text-xs text-gray-700 flex flex-wrap gap-4">
              <span className="inline-flex items-center gap-1"><Store size={13} className="text-blue-600" /> Toko: <b>{req.store_name}</b></span>
              <span className="inline-flex items-center gap-1"><FileText size={13} className="text-blue-600" /> Nota: <b>{req.note_number}</b></span>
            </div>
            <div className="text-[11px] text-gray-500 pt-1 border-t">
              <p>Waktu Minta: {new Date(req.created_at).toLocaleString('id-ID')}</p>
              {req.status === 'COMPLETED' && (
                <p className="text-emerald-700 font-medium">Finish oleh Admin: <b>{req.finished_admin?.full_name}</b> ({new Date(req.finished_at).toLocaleString('id-ID')})</p>
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
