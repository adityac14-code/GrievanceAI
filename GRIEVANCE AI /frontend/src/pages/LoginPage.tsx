import React, { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { Loader2, Mail, Lock, CheckCircle2 } from 'lucide-react';

export default function LoginPage() {
  const { mockLogin } = useAuth();
  const [tab, setTab] = useState<'citizen' | 'municipal'>('citizen');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Magic Login that auto-registers or falls back to mock if API keys are missing!
  const executeMagicLogin = async (e: React.FormEvent, roleAssigned: 'citizen' | 'municipal') => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Attempt login for existing account
      const result = await signInWithEmailAndPassword(auth, email, password);
      // CRITICAL FIX: Always update the role to match which portal they logged into.
      // This ensures switching from Citizen → Municipal actually works.
      await setDoc(doc(db, 'users', result.user.uid), { role: roleAssigned, email }, { merge: true });
    } catch (err: any) {
      if (err.code === 'auth/invalid-api-key' || !auth) {
        console.warn("API Keys missing. Falling back to Demo Offline Mode.");
        mockLogin(roleAssigned);
      } else if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        try {
          // New user - auto-register and set their role
          const credential = await createUserWithEmailAndPassword(auth, email, password);
          await setDoc(doc(db, 'users', credential.user.uid), { role: roleAssigned, email, createdAt: new Date() });
        } catch (regErr: any) {
          if (regErr.code === 'auth/email-already-in-use') {
            setError('Wrong password. Please try again.');
          } else if (regErr.code === 'auth/invalid-api-key' || !auth) {
            mockLogin(roleAssigned);
          } else {
            setError(regErr.message);
          }
        }
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      if (err.code === 'auth/invalid-api-key' || !auth) mockLogin('citizen');
      else setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex relative">
      {/* Dynamic Background Image */}
      <div className="fixed inset-0 z-0 w-full h-full">
        <img src="/bg.png" alt="Civic Background" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]"></div>
      </div>

      <div className="w-full flex items-center justify-center p-4 z-10 min-h-screen">
        <div className="max-w-md w-full bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl overflow-hidden border border-white/20 my-8">

          <div className="bg-primary/90 px-6 py-8 text-center text-white relative overflow-hidden">
            <h1 className="text-3xl font-bold tracking-tight mb-2 relative z-10">GrievanceAI</h1>
            <p className="text-blue-100 text-sm relative z-10">Empowering communities through transparent and AI-driven civic tracking.</p>
          </div>

          <div className="flex border-b border-slate-200 bg-white/50">
            <button
              onClick={() => { setTab('citizen'); setError(''); }}
              className={`flex-1 py-4 text-sm font-semibold transition ${tab === 'citizen' ? 'text-primary border-b-2 border-primary bg-white' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Citizen Portal
            </button>
            <button
              onClick={() => { setTab('municipal'); setError(''); }}
              className={`flex-1 py-4 text-sm font-semibold transition ${tab === 'municipal' ? 'text-primary border-b-2 border-primary bg-white' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Municipal Access
            </button>
          </div>

          <div className="p-6 sm:p-8 bg-white">
            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-6 border border-red-100 text-center">{error}</div>}

            <div className="space-y-6">
              {tab === 'citizen' && (
                <div className="space-y-3 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="flex items-center text-sm text-slate-600"><CheckCircle2 className="w-4 h-4 mr-2 text-green-500" /> File civic complaints rapidly</div>
                  <div className="flex items-center text-sm text-slate-600"><CheckCircle2 className="w-4 h-4 mr-2 text-green-500" /> Real-time resolution tracking</div>
                  <div className="flex items-center text-sm text-slate-600"><CheckCircle2 className="w-4 h-4 mr-2 text-green-500" /> AI-triage analytics insights</div>
                </div>
              )}

              <form onSubmit={(e) => executeMagicLogin(e, tab)} className="space-y-5">
                <div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-5 w-5 text-slate-400" />
                    </div>
                    <input
                      type="email" required
                      className="pl-10 w-full border border-slate-200 rounded-lg py-2.5 focus:ring-2 focus:ring-primary focus:border-primary text-sm bg-slate-50 outline-none"
                      placeholder={tab === 'citizen' ? "citizen@email.com" : "admin@grievanceai.com"}
                      value={email} onChange={e => setEmail(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="h-5 w-5 text-slate-400" />
                    </div>
                    <input
                      type="password" required
                      className="pl-10 w-full border border-slate-200 rounded-lg py-2.5 focus:ring-2 focus:ring-primary focus:border-primary text-sm bg-slate-50 outline-none"
                      placeholder="••••••••"
                      value={password} onChange={e => setPassword(e.target.value)}
                    />
                  </div>
                </div>
                <button
                  type="submit" disabled={loading}
                  className="w-full btn-primary py-3 flex justify-center items-center shadow-lg shadow-blue-500/20"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Secure Login"}
                </button>
                <p className="text-xs text-center text-slate-400 mt-4 leading-relaxed">
                  {tab === 'municipal' ? "Restricted access for civic officials." : "Don't have an account? It will be created automatically."}<br />
                  If Firebase is unconfigured, this button acts as a Demo Simulator bypass.
                </p>
              </form>

              {tab === 'citizen' && (
                <>
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200"></div></div>
                    <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-slate-400 text-xs uppercase tracking-wider font-bold">Or</span></div>
                  </div>
                  <button
                    onClick={handleGoogleLogin}
                    className="w-full flex justify-center items-center py-2.5 px-4 border border-slate-200 rounded-lg shadow-sm bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
                    disabled={loading}
                  >
                    <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="none"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" /><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" /><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" /><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" /></svg>
                    Google
                  </button>
                </>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
