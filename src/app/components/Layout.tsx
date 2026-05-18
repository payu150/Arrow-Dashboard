import { Outlet, useLocation, useNavigate } from 'react-router';
import { ArrowRight, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const initials = user?.name?.split(' ').map(name => name[0]).join('').slice(0, 2) || 'AD';
  const isDashboard = location.pathname === '/';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex flex-col h-screen bg-[#f8fafc]">
      <header className="h-16 bg-white/95 backdrop-blur border-b border-slate-200 flex items-center justify-between px-6 shadow-sm shadow-slate-100">
        <div className="flex items-center gap-6 h-full">
          <button onClick={() => navigate('/')} className="flex items-center gap-3 text-slate-900">
            <ArrowRight className="w-6 h-6 text-blue-600" />
            <span className="text-base font-semibold">Arrow</span>
          </button>

          <button
            onClick={() => navigate('/')}
            className={
              'h-full flex items-center gap-2 px-4 text-sm font-semibold border-b-2 transition-colors ' +
              (isDashboard
                ? 'text-blue-600 border-blue-600 bg-blue-50/60'
                : 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-slate-50')
            }
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-sm font-semibold text-slate-900">{user?.name || 'Admin'}</div>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-600 shadow-lg shadow-blue-200 flex items-center justify-center text-white font-semibold">
            {initials}
          </div>
          <button
            onClick={handleLogout}
            className="ml-1 p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-5">
        <Outlet />
      </main>
    </div>
  );
}
