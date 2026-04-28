import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';
import { CheckCircle2, FileText, LogOut, Mail, Shield, Clock, User } from 'lucide-react';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';

export default function ProfilePage() {
  const { user, role } = useAuth();
  const [stats, setStats] = useState({ total: 0, resolved: 0, pending: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      if (!user) return;
      const mockStr = localStorage.getItem('mock_complaints');
      const mocks = mockStr ? JSON.parse(mockStr).filter((c: any) => c.userId === user.uid) : [];

      try {
        const qTotal    = query(collection(db, 'complaints'), where('userId', '==', user.uid));
        const qResolved = query(collection(db, 'complaints'), where('userId', '==', user.uid), where('status', '==', 'resolved'));
        const qPending  = query(collection(db, 'complaints'), where('userId', '==', user.uid), where('status', '==', 'pending'));

        const [snapTotal, snapResolved, snapPending] = await Promise.all([
          getCountFromServer(qTotal),
          getCountFromServer(qResolved),
          getCountFromServer(qPending),
        ]);

        setStats({
          total:    snapTotal.data().count + mocks.length,
          resolved: snapResolved.data().count + mocks.filter((c: any) => c.status === 'resolved').length,
          pending:  snapPending.data().count  + mocks.filter((c: any) => c.status === 'pending').length,
        });
      } catch {
        setStats({
          total:    mocks.length,
          resolved: mocks.filter((c: any) => c.status === 'resolved').length,
          pending:  mocks.filter((c: any) => c.status === 'pending').length,
        });
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, [user]);

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'User';
  const isMunicipal = role === 'municipal';

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-in fade-in duration-500 pb-10">

      {/* ── HERO CARD ── */}
      <div className="relative rounded-3xl overflow-hidden shadow-sm border border-slate-100 bg-white">
        {/* Background Gradient Banner */}
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-r from-blue-600 via-indigo-600 to-primary opacity-90"></div>

        {/* Profile Content */}
        <div className="relative z-10 p-6 sm:p-10 flex flex-col items-center pt-16">
          
          {/* Avatar Container */}
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 group cursor-default">
            <div className="w-full h-full rounded-full border-4 border-white shadow-xl overflow-hidden bg-slate-100 flex items-center justify-center transition-transform duration-500 group-hover:scale-105">
              <img
                src={user?.photoURL || '/default-avatar.png'}
                alt="Profile"
                className="w-full h-full object-cover"
                onError={(e) => { (e.target as HTMLImageElement).src = '/default-avatar.png'; }}
              />
            </div>
            {/* Live Status Indicator Ping */}
            <div className="absolute bottom-1 right-1 w-5 h-5 bg-green-500 border-[3px] border-white rounded-full z-20 shadow-sm shadow-green-500/50 flex items-center justify-center">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
            </div>
          </div>

          {/* Identity Information */}
          <div className="text-center mt-4">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{displayName}</h2>
            <div className="mt-1.5 flex justify-center">
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                isMunicipal
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : 'bg-green-50 text-green-700 border-green-200'
              }`}>
                {isMunicipal ? <Shield className="w-3 h-3" /> : <User className="w-3 h-3" />}
                {isMunicipal ? 'Admin' : 'Citizen'}
              </span>
            </div>
            <p className="text-slate-500 text-sm font-medium mt-2 flex items-center justify-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              {user?.email ?? '—'}
            </p>
            <div className="mt-3 inline-flex items-center space-x-1.5 px-4 py-1.5 bg-green-50 text-green-700 text-xs font-black uppercase tracking-widest rounded-full border border-green-200/60 shadow-sm">
              <CheckCircle2 className="w-4 h-4" /> <span>Verified Identity</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── ACCOUNT INFO ── */}
      <div className="bg-gradient-to-br from-white to-slate-50/80 rounded-3xl shadow-sm border border-slate-100 overflow-hidden relative group">
        {/* Soft decorative elements */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100 rounded-full blur-3xl opacity-40 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-100 rounded-full blur-3xl opacity-40 pointer-events-none" />
        
        <div className="px-6 sm:px-8 py-5 border-b border-slate-100/60 relative z-10 flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
            <User className="w-4 h-4 text-blue-500" /> Account Details
          </h3>
          <span className="flex h-2.5 w-2.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
        </div>
        <div className="divide-y divide-slate-100/50 relative z-10 p-2 sm:p-4">
          {[
            { label: 'Full Name',  value: displayName, icon: User },
            { label: 'Email',      value: user?.email ?? '—', icon: Mail },
            { label: 'Role',       value: isMunicipal ? 'Municipal Admin' : 'Citizen', icon: Shield },
            { label: 'User ID',    value: user?.uid ? `${user.uid.slice(0, 16)}…` : '—', icon: FileText },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 sm:py-4 rounded-xl hover:bg-white transition-all duration-200">
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-2 mb-1 sm:mb-0 w-36 flex-shrink-0">
                 <Icon className="w-4 h-4 text-slate-400 group-hover:text-blue-500 transition-colors" /> {label}
              </span>
              <span className="text-sm font-bold text-slate-800 text-left sm:text-right truncate">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── STATS GRID ── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: FileText,     color: 'blue',    label: 'Total Filed',     value: stats.total    },
          { icon: CheckCircle2, color: 'emerald', colorHover: 'emerald', label: 'Resolved',        value: stats.resolved },
          { icon: Clock,        color: 'amber',   colorHover: 'amber',   label: 'Pending',         value: stats.pending  },
        ].map(({ icon: Icon, color, label, value }) => (
          <div
            key={label}
            className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex flex-col items-center justify-center relative overflow-hidden group hover:shadow-md transition-all duration-300"
          >
            <div className={`absolute -top-8 -right-8 w-24 h-24 bg-${color}-50 rounded-full blur-2xl group-hover:bg-${color}-100 transition-colors duration-500`} />
            <Icon className={`w-8 h-8 text-${color}-500 mb-2.5 group-hover:scale-110 transition-transform duration-300 relative z-10`} />
            <p className="text-3xl font-extrabold text-slate-800 tracking-tighter relative z-10">
              {loading ? <span className="text-slate-300">—</span> : value}
            </p>
            <p className="text-[10px] sm:text-xs text-slate-500 uppercase tracking-widest mt-1 font-bold relative z-10 text-center">{label}</p>
          </div>
        ))}
      </div>

      {/* ── SIGN OUT ── */}
      <button
        onClick={() => signOut(auth)}
        style={{ backgroundColor: '#ef4444' }}
        className="w-full mt-6 rounded-2xl p-4 shadow-md border-none flex items-center justify-center gap-2 text-white font-extrabold text-sm hover:opacity-90 hover:-translate-y-1 transition-all duration-300 group"
      >
        <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform duration-200" />
        <span className="tracking-widest uppercase">SECURE SIGN OUT</span>
      </button>

    </div>
  );
}
