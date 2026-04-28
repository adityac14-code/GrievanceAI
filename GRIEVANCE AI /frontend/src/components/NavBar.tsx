import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { Shield, LogOut } from 'lucide-react';

export default function NavBar() {
  const { role, user } = useAuth();
  const { pathname } = useLocation();

  const links =
    role === 'municipal'
      ? [{ name: 'Dashboard', path: '/dashboard' }, { name: 'Reports', path: '/reports' }]
      : [{ name: 'Submit', path: '/submit' }, { name: 'My Complaints', path: '/track' }, { name: 'Profile', path: '/profile' }];

  const initials = (user?.displayName ?? user?.email ?? 'U')
    .split(/\s+/)
    .map((w: string) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50 }}
         className="h-16 bg-white border-b border-slate-200 shadow-sm">
      <div className="h-full max-w-7xl mx-auto px-6 flex items-center">

        {/* ── LOGO ── */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-black tracking-tight bg-gradient-to-r from-blue-700 to-indigo-600 bg-clip-text text-transparent select-none">
            GrievanceAI
          </span>
          {role === 'municipal' && (
            <span className="ml-1 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-indigo-700 bg-indigo-50 border border-indigo-200 rounded">
              Admin
            </span>
          )}
        </div>

        {/* ── TABS (pushed to center via mx-auto on both sides) ── */}
        <div className="flex-1 flex items-center justify-center gap-2">
          {links.map(({ name, path }) => {
            const active = pathname === path;
            return (
              <Link
                key={path}
                to={path}
                className={[
                  'px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150 whitespace-nowrap mx-1',
                  active
                    ? 'text-blue-700 bg-blue-50 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100',
                ].join(' ')}
              >
                {name}
              </Link>
            );
          })}
        </div>

        {/* ── USER PROFILE ── */}
        <div className="flex items-center gap-3 flex-shrink-0">
          {/* Name + role — desktop only */}
          <div className="hidden sm:flex flex-col items-end justify-center leading-tight mr-1">
            <span className="text-sm font-bold text-slate-800 leading-none mb-0.5">
              {user?.displayName ?? user?.email?.split('@')[0] ?? 'User'}
            </span>
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 leading-none">{role}</span>
          </div>

          {/* Avatar circle */}
          <div className="relative flex-shrink-0">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center ring-2 ring-blue-100 ring-offset-1 overflow-hidden shadow">
              <img
                src={user?.photoURL ?? '/default-avatar.png'}
                alt="avatar"
                className="w-full h-full object-cover"
                onError={(e) => { (e.target as HTMLImageElement).src = '/default-avatar.png'; }}
              />
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-white rounded-full" />
          </div>

          {/* Sign out */}
          <button
            onClick={() => signOut(auth)}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-red-500 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-all duration-150"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>

      </div>
    </nav>
  );
}
