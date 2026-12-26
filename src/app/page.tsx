'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { LogOut, ShoppingBag } from 'lucide-react';
import UserView from '@/components/UserView';
import AdminView from '@/components/AdminView';

export default function GudangTasApp() {
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [products, setProducts] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else { setProfile(null); setLoading(false); }
    });
    return () => subscription.unsubscribe();
  }, []);

  async function fetchProfile(userId: string) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    setProfile(data);
    setLoading(false);
  }

  useEffect(() => {
    if (!profile) return;
    fetchData();
    const channel = supabase.channel('rt-req').on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, () => fetchData()).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [profile]);

  async function fetchData() {
    const { data: p } = await supabase.from('products').select('*').order('name');
    if (p) setProducts(p);
    let q = supabase.from('requests').select('*, requester:profiles!requests_user_id_fkey(id, full_name), product:products(name, sku, image_url), finished_admin:profiles!requests_finished_by_id_fkey(full_name)').order('created_at', { ascending: false });
    if (profile.role === 'USER') q = q.eq('user_id', profile.id);
    const { data: r } = await q;
    if (r) setRequests(r);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setLoginError('Email atau password salah.');
  }

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
    fetchData();
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">Memuat...</div>;

  if (!session || !profile) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="bg-white p-6 rounded-2xl shadow-md w-full max-w-sm space-y-4">
          <div className="text-center">
            <div className="bg-blue-600 text-white w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-2"><ShoppingBag size={24} /></div>
            <h1 className="text-xl font-bold text-gray-800">Gudang Tas System</h1>
          </div>
          {loginError && <p className="text-xs text-red-600 bg-red-50 p-2 rounded">{loginError}</p>}
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm text-gray-900" placeholder="Email" />
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm text-gray-900" placeholder="Password" />
          <button type="submit" className="w-full bg-blue-600 text-white font-semibold py-2.5 rounded-lg text-sm">Masuk</button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-blue-700 text-white px-4 py-3 sticky top-0 z-10 shadow flex justify-between items-center">
        <div>
          <h1 className="font-bold text-base">{profile.role === 'ADMIN' ? 'Admin Gudang Tas' : 'Katalog Gudang Tas'}</h1>
          <p className="text-xs text-blue-200">{profile.full_name} ({profile.role})</p>
        </div>
        <button onClick={() => supabase.auth.signOut()} className="bg-blue-800 p-2 rounded-lg text-xs flex items-center gap-1"><LogOut size={16} /> Keluar</button>
      </header>
      {toastMsg && <div className="fixed bottom-4 left-4 right-4 z-50 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-lg text-sm text-center">✅ {toastMsg}</div>}
      <main className="max-w-3xl mx-auto p-4">
        {profile.role === 'USER' ? (
          <UserView profile={profile} products={products} requests={requests} onSuccess={showToast} />
        ) : (
          <AdminView profile={profile} products={products} requests={requests} onSuccess={showToast} />
        )}
      </main>
    </div>
  );
}
