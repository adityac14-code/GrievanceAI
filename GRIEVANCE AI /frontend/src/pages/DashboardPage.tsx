import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import {
  Loader2, Users, AlertTriangle, CheckCircle, Clock,
  MapPin, BarChart2, FileText, TrendingUp, Filter,
  ChevronDown, Search, Activity, Zap, Shield
} from 'lucide-react';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import LeafletHeatmap from '../components/LeafletHeatmap';

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  pending: { label: 'Pending', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200', dot: 'bg-amber-400' },
  classified: { label: 'Classified', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200', dot: 'bg-blue-400' },
  acknowledged: { label: 'Acknowledged', color: 'text-purple-700', bg: 'bg-purple-50 border-purple-200', dot: 'bg-purple-400' },
  in_progress: { label: 'In Progress', color: 'text-indigo-700', bg: 'bg-indigo-50 border-indigo-200', dot: 'bg-indigo-400' },
  resolved: { label: 'Resolved', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', dot: 'bg-emerald-400' },
};

const PRIORITY_CONFIG: Record<string, { color: string; label: string }> = {
  high: { color: 'text-red-600 bg-red-50', label: 'HIGH' },
  medium: { color: 'text-yellow-600 bg-yellow-50', label: 'MED' },
  low: { color: 'text-green-600 bg-green-50', label: 'LOW' },
};

export default function DashboardPage() {
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [activeTab, setActiveTab] = useState<'list' | 'map'>('list');
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  // Indian city coordinates for fallback heatmap data
  const INDIA_CITIES = [
    { lat: 28.6139, lng: 77.2090 }, // Delhi
    { lat: 19.0760, lng: 72.8777 }, // Mumbai
    { lat: 12.9716, lng: 77.5946 }, // Bangalore
    { lat: 22.5726, lng: 88.3639 }, // Kolkata
    { lat: 17.3850, lng: 78.4867 }, // Hyderabad
    { lat: 13.0827, lng: 80.2707 }, // Chennai
    { lat: 23.0225, lng: 72.5714 }, // Ahmedabad
    { lat: 18.5204, lng: 73.8567 }, // Pune
    { lat: 26.8467, lng: 80.9462 }, // Lucknow
    { lat: 21.1702, lng: 72.8311 }, // Surat
  ];

  const enrichWithCoords = (arr: any[]) =>
    arr.map((c: any, i: number) => {
      if (!c.lat && !c.latitude && !c.lng && !c.longitude) {
        const city = INDIA_CITIES[i % INDIA_CITIES.length];
        return {
          ...c,
          lat: city.lat + (Math.random() - 0.5) * 0.8,
          lng: city.lng + (Math.random() - 0.5) * 0.8,
        };
      }
      return c;
    });

  useEffect(() => {
    const mockStr = localStorage.getItem('mock_complaints');
    const rawMocks = mockStr ? JSON.parse(mockStr) : [];
    const mocks = enrichWithCoords(rawMocks);
    try {
      const q = query(collection(db, 'complaints'), orderBy('createdAt', 'desc'));
      const failsafeTimer = setTimeout(() => { setComplaints(mocks); setLoading(false); }, 2500);
      const unsubscribe = onSnapshot(q, (snapshot) => {
        clearTimeout(failsafeTimer);
        const real = enrichWithCoords(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
        setComplaints([...mocks, ...real]);
        setLoading(false);
      }, () => {
        clearTimeout(failsafeTimer);
        setComplaints(mocks);
        setLoading(false);
      });
      return () => { clearTimeout(failsafeTimer); unsubscribe(); };
    } catch {
      setComplaints(mocks);
      setLoading(false);
    }
  }, []);


  const handleStatusChange = async (id: string, newStatus: string) => {
    // Mock complaints live in localStorage — update them there
    if (id.startsWith('mock_') || id.startsWith('fallback_')) {
      const existing = localStorage.getItem('mock_complaints');
      const arr = existing ? JSON.parse(existing) : [];
      const updated = arr.map((c: any) => c.id === id ? { ...c, status: newStatus } : c);
      localStorage.setItem('mock_complaints', JSON.stringify(updated));
      // Also update local state immediately so UI reflects the change
      setComplaints(prev => prev.map(c => c.id === id ? { ...c, status: newStatus } : c));
      return;
    }
    // Real Firestore complaint
    try {
      await updateDoc(doc(db, 'complaints', id), { status: newStatus });
    } catch {
      alert("Failed to update status.");
    }
  };

  const stats = {
    total: complaints.length,
    pending: complaints.filter(c => c.status === 'pending' || c.status === 'classified').length,
    inProgress: complaints.filter(c => c.status === 'in_progress' || c.status === 'acknowledged').length,
    resolved: complaints.filter(c => c.status === 'resolved').length,
  };

  const resolutionRate = stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0;

  const filteredComplaints = complaints.filter(c => {
    const matchesSearch = !searchQuery ||
      c.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterStatus === 'all' || c.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 flex items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600 w-8 h-8" />
      </div>
      <p className="text-slate-500 font-semibold">Loading municipal data...</p>
    </div>
  );

  return (
    <div className="space-y-6">

      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-indigo-500 mb-1">Municipal Admin Console</p>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Civic Operations Dashboard</h1>
          <p className="text-slate-400 text-sm mt-0.5">Real-time grievance monitoring &amp; management</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
            Live
          </span>
          <span className="text-xs text-slate-400 font-medium">{format(new Date(), 'EEE, d MMM yyyy · HH:mm')}</span>
        </div>
      </div>

      {/* ── STAT CARDS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Users, label: 'Total Complaints', value: stats.total, sub: 'All time', color: 'from-blue-500 to-indigo-600', bg: 'bg-blue-50', iconColor: 'text-blue-600' },
          { icon: Clock, label: 'Pending Review', value: stats.pending, sub: 'Awaiting action', color: 'from-amber-400 to-orange-500', bg: 'bg-amber-50', iconColor: 'text-amber-600' },
          { icon: Activity, label: 'In Progress', value: stats.inProgress, sub: 'Being resolved', color: 'from-purple-500 to-indigo-500', bg: 'bg-purple-50', iconColor: 'text-purple-600' },
          { icon: CheckCircle, label: 'Resolved', value: stats.resolved, sub: `${resolutionRate}% rate`, color: 'from-emerald-400 to-teal-500', bg: 'bg-emerald-50', iconColor: 'text-emerald-600' },
        ].map(({ icon: Icon, label, value, sub, bg, iconColor }) => {
          const isHovered = hoveredCard === label;
          return (
            <div
              key={label}
              onMouseEnter={() => setHoveredCard(label)}
              onMouseLeave={() => setHoveredCard(null)}
              style={{
                backgroundColor: isHovered ? '#2563eb' : '#ffffff',
                transform: isHovered ? 'translateY(-3px)' : 'translateY(0)',
                boxShadow: isHovered ? '0 10px 30px rgba(37,99,235,0.3)' : '0 1px 3px rgba(0,0,0,0.06)',
                transition: 'all 0.25s ease',
                cursor: 'pointer',
              }}
              className="relative rounded-2xl p-5 border border-slate-100 overflow-hidden"
            >
              <div className="flex items-start justify-between mb-4">
                <div style={{ backgroundColor: isHovered ? 'rgba(255,255,255,0.2)' : '' }} className={`w-10 h-10 rounded-xl ${isHovered ? '' : bg} flex items-center justify-center transition-colors duration-200`}>
                  <Icon style={{ color: isHovered ? '#ffffff' : '' }} className={`w-5 h-5 ${isHovered ? '' : iconColor}`} />
                </div>
                <TrendingUp style={{ color: isHovered ? 'rgba(255,255,255,0.5)' : '#e2e8f0' }} className="w-4 h-4" />
              </div>
              <p style={{ color: isHovered ? '#ffffff' : '#0f172a' }} className="text-3xl font-black mb-1">{value}</p>
              <p style={{ color: isHovered ? '#bfdbfe' : '#64748b' }} className="text-xs font-bold uppercase tracking-wider">{label}</p>
              <p style={{ color: isHovered ? '#93c5fd' : '#94a3b8' }} className="text-[10px] mt-0.5">{sub}</p>
            </div>
          );
        })}
      </div>

      {/* ── ANALYTICS CHARTS ── */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-indigo-500" />
            <span className="text-sm font-black text-slate-800">Overall Resolution Rate</span>
          </div>
          <span className="text-lg font-black text-indigo-600">{resolutionRate}%</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Bar Chart — Status Breakdown */}
          <div>
            <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3">Complaints by Status</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={[
                { name: 'Pending', value: complaints.filter(c => c.status === 'pending').length, fill: '#f59e0b' },
                { name: 'Classified', value: complaints.filter(c => c.status === 'classified').length, fill: '#6366f1' },
                { name: 'Acknowledged', value: complaints.filter(c => c.status === 'acknowledged').length, fill: '#8b5cf6' },
                { name: 'In Progress', value: complaints.filter(c => c.status === 'in_progress').length, fill: '#3b82f6' },
                { name: 'Resolved', value: complaints.filter(c => c.status === 'resolved').length, fill: '#10b981' },
              ]} barSize={28} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 700, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', fontSize: '12px', fontWeight: 700 }}
                  cursor={{ fill: 'rgba(99,102,241,0.05)' }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {[
                    { name: 'Pending', fill: '#f59e0b' },
                    { name: 'Classified', fill: '#6366f1' },
                    { name: 'Acknowledged', fill: '#8b5cf6' },
                    { name: 'In Progress', fill: '#3b82f6' },
                    { name: 'Resolved', fill: '#10b981' },
                  ].map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Pie Chart — Resolution Rate Donut */}
          <div className="flex flex-col items-center justify-center">
            <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4 self-start">Resolution Breakdown</p>

            {/* Grid stacking: chart + center label in same cell, no overlap */}
            <div style={{ display: 'grid', placeItems: 'center' }}>
              <div style={{ gridArea: '1/1' }}>
                <PieChart width={200} height={200}>
                  <Pie
                    data={[
                      { name: 'Resolved', value: stats.resolved || 0 },
                      { name: 'Unresolved', value: Math.max(1, stats.total - stats.resolved) },
                    ]}
                    cx={100} cy={100}
                    innerRadius={60} outerRadius={88}
                    startAngle={90} endAngle={-270}
                    dataKey="value" strokeWidth={0}
                  >
                    <Cell fill="#4f46e5" />
                    <Cell fill="#e2e8f0" />
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', fontSize: '12px', fontWeight: 700 }} />
                </PieChart>
              </div>
              {/* Center label sits in the same grid cell, centered perfectly */}
              <div style={{ gridArea: '1/1', pointerEvents: 'none' }} className="flex flex-col items-center justify-center">
                <span className="text-2xl font-black text-slate-900 leading-none">{resolutionRate}%</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Resolved</span>
              </div>
            </div>

            {/* Legend — cleanly below the chart */}
            <div className="flex items-center gap-4 mt-3">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block" />
                {stats.resolved}&nbsp;Resolved
              </span>
              <span className="text-slate-300 font-bold">·</span>
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-200 inline-block" />
                {stats.total - stats.resolved}&nbsp;Unresolved
              </span>
            </div>
          </div>

        </div>

        {/* Progress bar */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="flex justify-between text-[10px] text-slate-400 mb-1.5 font-bold uppercase tracking-wider">
            <span>Progress to 90% target</span><span>{resolutionRate}% / 90%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-1000"
              style={{ width: `${Math.min(resolutionRate, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* ── MAP / LIST TABS ── */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
          <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
            {(['list', 'map'] as const).map(t => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeTab === t ? 'bg-white shadow text-indigo-600' : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                {t === 'list' ? <><FileText className="w-3.5 h-3.5" />Registry</> : <><MapPin className="w-3.5 h-3.5" />Heatmap</>}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-400 font-bold">{filteredComplaints.length} complaints</span>
        </div>

        {activeTab === 'map' ? (
          <div style={{ height: '500px', position: 'relative', borderRadius: '0 0 1rem 1rem' }}>
            <LeafletHeatmap
              points={complaints
                .filter(c => (c.lat || c.latitude) && (c.lng || c.longitude))
                .map(c => ({ lat: Number(c.lat || c.latitude), lng: Number(c.lng || c.longitude) }))}
            />
            {/* Complaint count badge */}
            <div className="absolute top-3 right-3 z-[1000] bg-white/90 backdrop-blur-sm border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm">
              <span className="text-xs font-bold text-slate-600">
                {complaints.filter(c => (c.lat || c.latitude) && (c.lng || c.longitude)).length} locations plotted
              </span>
            </div>
          </div>
        ) : (
          <>
            {/* Search & Filter */}
            <div className="px-5 py-3 border-b border-slate-100">
              <div className="flex items-center gap-2 px-3 h-10 bg-slate-50 border border-slate-200 rounded-xl shadow-sm">
                {/* Search icon */}
                <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
                {/* Search input */}
                <input
                  type="text"
                  placeholder="Search by category, address…"
                  className="flex-1 bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
                {/* Divider */}
                <div className="w-px h-5 bg-slate-200 flex-shrink-0" />
                {/* Status dropdown */}
                <div className="relative flex items-center flex-shrink-0">
                  <select
                    value={filterStatus}
                    onChange={e => setFilterStatus(e.target.value)}
                    className="appearance-none bg-transparent text-sm text-slate-500 font-semibold outline-none cursor-pointer pr-5 pl-1"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="classified">Classified</option>
                    <option value="acknowledged">Acknowledged</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <ChevronDown className="absolute right-0 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm table-fixed">
                {/* Column width definitions */}
                <colgroup>
                  <col style={{ width: '90px' }} />
                  <col />
                  <col style={{ width: '100px' }} />
                  <col style={{ width: '180px' }} className="hidden md:table-column" />
                  <col style={{ width: '160px' }} className="hidden lg:table-column" />
                  <col style={{ width: '140px' }} />
                  <col style={{ width: '160px' }} />
                </colgroup>
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-widest font-black border-b border-slate-100">
                    <th className="px-5 py-3 text-left">ID</th>
                    <th className="px-5 py-3 text-left">Category</th>
                    <th className="px-5 py-3 text-left">Priority</th>
                    <th className="px-5 py-3 text-left hidden md:table-cell">Location</th>
                    <th className="px-5 py-3 text-left hidden lg:table-cell">AI Triage</th>
                    <th className="px-5 py-3 text-left">Status</th>
                    <th className="px-5 py-3 text-left">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredComplaints.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-16 text-slate-400">
                        <div className="flex flex-col items-center gap-2">
                          <FileText className="w-8 h-8 text-slate-200" />
                          <span className="font-bold text-sm">No complaints found</span>
                          <span className="text-xs">Try adjusting your search or filter</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredComplaints.map((c, i) => {
                    const status = STATUS_CONFIG[c.status] || STATUS_CONFIG.pending;
                    const priority = PRIORITY_CONFIG[c.priority || c.aiSuggestion?.priority?.toLowerCase()] || null;
                    return (
                      <tr key={c.id} className={`border-b border-slate-100 hover:bg-indigo-50/30 transition-colors duration-150 ${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}`}>

                        {/* ID — serial number */}
                        <td className="px-5 py-4 align-middle">
                          <span style={{
                            fontFamily: 'monospace',
                            fontSize: '12px',
                            fontWeight: '800',
                            color: '#ffffff',
                            backgroundColor: '#4f46e5',
                            padding: '3px 9px',
                            borderRadius: '7px',
                            display: 'inline-block',
                            whiteSpace: 'nowrap',
                          }}>
                            #{String(i + 1).padStart(3, '0')}
                          </span>
                        </td>

                        {/* Category */}
                        <td className="px-5 py-4 align-middle">
                          <span className="font-bold text-slate-800 text-sm">{c.category || 'Unknown'}</span>
                          {c.createdAt?.toDate && (
                            <span className="text-[10px] text-slate-400 mt-1 block">{format(c.createdAt.toDate(), 'd MMM, HH:mm')}</span>
                          )}
                        </td>

                        {/* Priority — own column */}
                        <td className="px-5 py-4 align-middle">
                          {priority ? (
                            <span className={`inline-flex items-center text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full ${priority.color}`}>
                              {priority.label}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-300 font-bold">—</span>
                          )}
                        </td>

                        {/* Location */}
                        <td className="px-5 py-4 align-middle hidden md:table-cell">
                          <span className="text-slate-500 text-xs line-clamp-2">{c.address || c.description || '—'}</span>
                        </td>

                        {/* AI Triage */}
                        <td className="px-5 py-4 align-middle hidden lg:table-cell">
                          {(c.department || c.aiSuggestion?.department) ? (
                            <div>
                              <p className="font-bold text-indigo-700 text-xs">{c.department || c.aiSuggestion?.department}</p>
                              <p className="text-[10px] text-slate-400 mt-0.5">Dept. Assignment</p>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-300 font-bold uppercase tracking-wider">AI Pending</span>
                          )}
                        </td>

                        {/* Status pill */}
                        <td className="px-5 py-4 align-middle">
                          <span className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border whitespace-nowrap ${status.color} ${status.bg}`}>
                            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${status.dot}`}></span>
                            {status.label}
                          </span>
                        </td>

                        {/* Action dropdown */}
                        <td className="px-5 py-4 align-middle">
                          <select
                            value={c.status}
                            onChange={e => handleStatusChange(c.id, e.target.value)}
                            className="w-full max-w-[140px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300 cursor-pointer outline-none shadow-sm hover:border-indigo-300 transition-colors"
                          >
                            <option value="pending">Pending</option>
                            <option value="classified">Classified</option>
                            <option value="acknowledged">Acknowledged</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                          </select>
                        </td>

                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

    </div>
  );
}
