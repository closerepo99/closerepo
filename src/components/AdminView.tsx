'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Package, Store, FileText, PlusCircle, Camera } from 'lucide-react';

export default function AdminView({ profile, products, requests, onSuccess }: any) {
  const [tab, setTab] = useState<'REQUESTS' | 'PRODUCTS'>('REQUESTS');
  const [submitting, setSubmitting] = useState(false);

  // State Tambah Produk Baru
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [stock, setStock] = useState<number>(10);
  const [file, setFile] = useState<File | null>(null);

  async function handleFinish(requestId: string) {
    if (!confirm('Konfirmasi barang sudah disiapkan dan selesai?')) return;
    setSubmitting(true);
    const { error } = await supabase.rpc('finish_bag_request', { req_id: requestId, admin_uuid: profile.id });
    setSubmitting(false);
    if (error) alert('Gagal: ' + error.message);
    else onSuccess('Permintaan selesai & stok diperbarui!');
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !name.trim() || !sku.trim()) return alert('Lengkapi foto, nama tas, dan kode SKU!');
    setSubmitting(true);

    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage.from('bag-images').upload(fileName, file);
    if (uploadError) {
      setSubmitting(false);
      return alert('Gagal upload foto: ' + uploadError.message);
    }

    const { data: urlData } = supabase.storage.from('bag-images').getPublicUrl(fileName);

    const { error: insertError } = await supabase.from('products').insert({
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      stock: Number(stock),
      image_url: urlData.publicUrl,
    });

    setSubmitting(false);
    if (insertError) {
      alert('Gagal simpan produk: ' + insertError.message);
    } else {
      setName(''); setSku(''); setStock(10); setFile(null);
      onSuccess('Produk tas baru berhasil ditambahkan!');
    }
  }

  async function handleUpdateStock(prodId: string, currentStock: number) {
    const input = prompt('Masukkan jumlah stok baru:', String(currentStock));
    if (input === null || isNaN(Number(input))) return;
    const { error } = await supabase.from('products').update({ stock: Number(input) }).eq('id', prodId);
    if (error) alert('Gagal update stok: ' + error.message);
    else onSuccess('Stok tas berhasil diperbarui!');
  }

  return (
    <div className="space-y-4">
      {/* Navigasi Tab Admin */}
      <div className="grid grid-cols-2 gap-2 bg-gray-200 p-1 rounded-xl">
        <button onClick={() => setTab('REQUESTS')} className={`py-2 text-xs font-bold rounded-lg transition ${tab === 'REQUESTS' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600'}`}>
          Permintaan ({requests.filter((r: any) => r.status === 'PENDING').length})
        </button>
        <button onClick={() => setTab('PRODUCTS')} className={`py-2 text-xs font-bold rounded-lg transition ${tab === 'PRODUCTS' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600'}`}>
          + Produk & Stok ({products.length})
        </button>
      </div>

      {tab === 'REQUESTS' ? (
        <section className="space-y-3">
          {requests.map((req: any) => (
            <div key={req.id} className={`bg-white p-4 rounded-xl border shadow-sm space-y-3 ${req.status === 'PENDING' ? 'border-amber-300' : 'border-gray-200 opacity-85'}`}>
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-mono bg-gray-100 px-2 py-0.5 rounded text-gray-600">ID: {req.id.slice(0, 8)}</span>
                  <p className="font-bold text-sm text-gray-900 mt-1">Peminta: {req.requester?.full_name}</p>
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
      ) : (
        <section className="space-y-4">
          {/* Form Tambah Tas & Upload Foto HP */}
          <form onSubmit={handleAddProduct} className="bg-white p-4 rounded-xl border border-blue-200 shadow-sm space-y-3">
            <h3 className="font-bold text-sm text-gray-800 flex items-center gap-1.5">
              <PlusCircle size={16} className="text-blue-600" /> Tambah Produk Tas Baru
            </h3>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Foto Tas (Kamera / Galeri HP) *</label>
              <label className="flex items-center justify-center gap-2 border-2 border-dashed border-blue-300 rounded-lg p-3 text-xs text-blue-700 bg-blue-50 cursor-pointer">
                <Camera size={18} />
                <span>{file ? file.name : 'Ketuk untuk ambil foto / pilih gambar'}</span>
                <input type="file" accept="image/*" required onChange={(e) => setFile(e.target.files?.[0] || null)} className="hidden" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Nama Tas *</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ransel Hitam" className="w-full border rounded-lg px-3 py-2 text-sm text-gray-900" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Kode SKU *</label>
                <input type="text" required value={sku} onChange={(e) => setSku(e.target.value)} placeholder="TAS-004" className="w-full border rounded-lg px-3 py-2 text-sm text-gray-900" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Stok Awal *</label>
              <input type="number" min={0} required value={stock} onChange={(e) => setStock(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 text-sm text-gray-900" />
            </div>
            <button type="submit" disabled={submitting} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg text-sm">
              {submitting ? 'Mengunggah...' : 'Simpan Produk'}
            </button>
          </form>

          {/* Daftar Produk & Edit Stok Cepat */}
          <div className="space-y-2">
            <h3 className="font-bold text-xs text-gray-600">Daftar Stok Gudang Saat Ini</h3>
            {products.map((p: any) => (
              <div key={p.id} className="bg-white p-3 rounded-xl border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img src={p.image_url} alt="" className="w-12 h-12 rounded-lg object-cover border" />
                  <div>
                    <p className="font-bold text-xs text-gray-800">{p.name}</p>
                    <p className="text-[11px] text-gray-500">SKU: {p.sku} • Stok: <b className="text-blue-700">{p.stock}</b></p>
                  </div>
                </div>
                <button onClick={() => handleUpdateStock(p.id, p.stock)} className="bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold px-3 py-1.5 rounded-lg">
                  Ubah Stok
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
