import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, query, getDocs } from 'firebase/firestore';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, Legend } from 'recharts';
import { Loader2 } from 'lucide-react';

export default function ReportsPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      const snap = await getDocs(query(collection(db, 'complaints')));
      const raw = snap.docs.map(d => d.data());
      setData(raw);
      setLoading(false);
    }
    loadData();
  }, []);

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-primary w-8 h-8"/></div>;

  // Aggregation logic for Bar Chart
  const categoryMap: any = {};
  data.forEach(c => {
    categoryMap[c.category] = (categoryMap[c.category] || 0) + 1;
  });
  const barData = Object.keys(categoryMap).map(k => ({ name: k, count: categoryMap[k] }));

  // Aggregation logic for Recent Trend
  const dateMap: any = {};
  data.forEach(c => {
    if (c.createdAt) {
      const dOptions: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
      const dateStr = c.createdAt.toDate().toLocaleDateString(undefined, dOptions);
      dateMap[dateStr] = (dateMap[dateStr] || 0) + 1;
    }
  });
  const lineData = Object.keys(dateMap).slice(0, 7).map(k => ({ date: k, count: dateMap[k] }));

  return (
    <div className="space-y-6">
       <div className="mb-4">
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Analytics Reports</h1>
        <p className="text-sm text-slate-500">Data-driven municipal insights.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h2 className="font-bold text-slate-800 mb-6">Complaints by Category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{fontSize: 12}} />
                <YAxis allowDecimals={false} />
                <Tooltip cursor={{fill: '#f1f5f9'}} />
                <Bar dataKey="count" fill="#1D4ED8" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-bold text-slate-800 mb-6">Filing Trend (Recent)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tick={{fontSize: 12}} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#1D4ED8" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
