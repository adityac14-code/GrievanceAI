import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { Bot, MapPin, Loader2, Calendar } from 'lucide-react';
import { format } from 'date-fns';

export default function TrackPage() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const mockStr = localStorage.getItem('mock_complaints');
    const mocks = mockStr ? JSON.parse(mockStr) : [];

    try {
      const q = query(
        collection(db, 'complaints'),
        where('userId', '==', user.uid)
      );

      // Failsafe timer if Firebase gets completely blocked by a network firewall instead of throwing
      const failsafeTimer = setTimeout(() => {
        console.warn("Firebase stalled. Bypassing infinite loader lock.");
        setComplaints(mocks);
        setLoading(false);
      }, 2500);

      const unsubscribe = onSnapshot(q, (snapshot) => {
        clearTimeout(failsafeTimer);
        const real = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
        // Client-side sort to bypass strict Firebase Composite Index requirements
        real.sort((a, b) => {
          const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : Date.parse(a.createdAt || 0);
          const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : Date.parse(b.createdAt || 0);
          return Math.abs(tB) - Math.abs(tA);
        });

        // Reverse mocks too
        mocks.sort((a: any, b: any) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));

        setComplaints([...mocks, ...real]);
        setLoading(false);
      }, (err) => {
        console.error("Firebase Tracking Error:", err);
        setComplaints(mocks);
        setLoading(false);
      });

      return () => unsubscribe();
    } catch (err) {
      console.warn("Offline Demo Mode: Mock injected into TrackPage");
      setComplaints(mocks);
      setLoading(false);
    }
  }, [user]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'resolved': return <span className="bg-green-100 text-green-800 text-xs font-bold px-2.5 py-0.5 rounded-full uppercase">Resolved</span>;
      case 'in_progress': return <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-2.5 py-0.5 rounded-full uppercase">In Progress</span>;
      case 'acknowledged': return <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-0.5 rounded-full uppercase">Acknowledged</span>;
      case 'classified': return <span className="bg-indigo-100 text-indigo-800 text-xs font-bold px-2.5 py-0.5 rounded-full uppercase">AI Classified</span>;
      default: return <span className="bg-slate-100 text-slate-800 text-xs font-bold px-2.5 py-0.5 rounded-full uppercase">Pending</span>;
    }
  };

  const getFormattedDate = (dateObj: any) => {
    if (!dateObj) return 'Processing...';
    try {
      if (dateObj.toDate) return format(dateObj.toDate(), 'PPP p');
      return format(new Date(dateObj), 'PPP p');
    } catch {
      return 'Processing...';
    }
  };

  const STAGES = ['pending', 'classified', 'acknowledged', 'in_progress', 'resolved'];

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-primary w-8 h-8" /></div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Track My Complaints</h1>
        <p className="text-sm text-slate-500">Monitor the live progress of your civic reports.</p>
      </div>

      {complaints.length === 0 ? (
        <div className="card p-12 text-center text-slate-500">You haven't filed any complaints yet.</div>
      ) : (
        <div className="space-y-4">
          {complaints.map(c => {
            const isExpanded = expandedId === c.id;
            const currentStageIdx = STAGES.indexOf(c.status);

            return (
              <div key={c.id} className="card hover:border-slate-300 transition-colors cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : c.id)}>
                <div className="flex flex-col sm:flex-row">
                  <div className="sm:w-48 h-40 sm:h-auto bg-slate-100 shrink-0 relative overflow-hidden">
                    <img src={c.photoUrl} className="w-full h-full object-cover" alt="Complaint" />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold text-lg text-slate-900">{c.category}</h3>
                        {getStatusBadge(c.status)}
                      </div>
                      <div className="text-sm text-slate-500 flex items-start mb-1">
                        <MapPin className="w-4 h-4 mr-1 shrink-0 mt-0.5 text-slate-400" />
                        <span className="line-clamp-2">
                          {c.address || (c.lat && c.lng ? `${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}` : (c.latitude && c.longitude ? `${c.latitude.toFixed(4)}, ${c.longitude.toFixed(4)}` : 'Location detected'))}
                        </span>
                      </div>
                      <div className="text-sm text-slate-500 flex items-center">
                        <Calendar className="w-4 h-4 mr-1 text-slate-400" />
                        {getFormattedDate(c.createdAt)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-slate-100 p-5 bg-slate-50/50 space-y-5 animate-in slide-in-from-top-2 duration-200">
                    <div>
                      <p className="text-sm font-semibold text-slate-700 mb-1">Description</p>
                      <p className="text-sm text-slate-600 bg-white p-3 rounded-lg border border-slate-100">{c.description || 'No description provided.'}</p>
                    </div>

                    {c.aiSuggestion && (
                      <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-4 relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                        <h4 className="flex items-center font-bold text-indigo-900 text-sm mb-2">
                          <Bot className="w-4 h-4 mr-1.5 text-indigo-500" /> AI Preliminary Triage
                        </h4>
                        <div className="grid grid-cols-2 gap-4 text-sm mt-3">
                          <div>
                            <p className="text-indigo-400 text-xs uppercase tracking-wider font-bold mb-0.5">Assigned Dept</p>
                            <p className="text-indigo-900 font-medium">{c.aiSuggestion.department}</p>
                          </div>
                          <div>
                            <p className="text-indigo-400 text-xs uppercase tracking-wider font-bold mb-0.5">Est. Resolution</p>
                            <p className="text-indigo-900 font-medium">{c.aiSuggestion.estimatedDays} Days</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div>
                      <p className="text-sm font-semibold text-slate-700 mb-3">Progress Timeline</p>
                      <div className="relative pt-2 pb-2">
                        <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-200 -translate-y-1/2 rounded-full"></div>
                        <div
                          className="absolute top-1/2 left-0 h-1 bg-primary -translate-y-1/2 rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(0, (currentStageIdx / (STAGES.length - 1)) * 100)}%` }}
                        ></div>
                        <div className="flex justify-between relative z-10 w-full">
                          {STAGES.map((s, idx) => {
                            const isPast = idx <= currentStageIdx;
                            return (
                              <div key={s} className="flex flex-col items-center">
                                <div className={`w-4 h-4 rounded-full border-2 transition-colors ${isPast ? 'bg-primary border-primary' : 'bg-white border-slate-300'}`}></div>
                                <span className={`text-[10px] sm:text-xs font-bold uppercase mt-2 tracking-tighter opacity-80 ${isPast ? 'text-primary' : 'text-slate-400'}`}>
                                  {s.replace('_', ' ')}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
