import React, { useState, useMemo } from 'react';
import { User, School, UserRole } from '../types';
import {
  Lock,
  UserCheck,
  Shield,
  Building2,
  Key,
  ArrowRight,
  Eye,
  GraduationCap,
  BookOpen,
  Search,
} from 'lucide-react';

interface LoginModalProps {
  users: User[];
  schools: School[];
  onLoginSuccess: (user: User) => void;
}

const ROLE_STYLES: Record<UserRole, { label: string; badge: string }> = {
  super_admin: { label: 'Super Admin', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  school_admin: { label: 'Maktab Admini', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  methodist: { label: 'Metodist', badge: 'bg-purple-50 text-purple-700 border-purple-200' },
  teacher: { label: 'Oʻqituvchi', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  viewer: { label: 'Kuzatuvchi', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export const LoginModal: React.FC<LoginModalProps> = ({
  users,
  schools,
  onLoginSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [quickTab, setQuickTab] = useState<'roles' | 'teachers'>('roles');
  const [teacherSearch, setTeacherSearch] = useState('');

  // Core role demo users (non-auto-generated + featured demo teachers)
  const coreDemoUsers = useMemo(() => {
    const admins = users.filter((u) => u.role !== 'teacher');
    const featuredTeachers = users.filter((u) => u.role === 'teacher').slice(0, 2);
    return [...admins, ...featuredTeachers];
  }, [users]);

  const teacherUsers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    return users
      .filter((u) => u.role === 'teacher')
      .filter(
        (u) =>
          !q ||
          u.fullName.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q)
      );
  }, [users, teacherSearch]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedUser = username.trim().toLowerCase();
    const trimmedPass = password.trim();

    const matchedUser = users.find(
      (u) => u.username.toLowerCase() === trimmedUser && u.password === trimmedPass
    );

    if (matchedUser) {
      onLoginSuccess(matchedUser);
    } else {
      setErrorMsg('Login yoki parol xato! Iltimos, qaytadan urinib koʻring.');
    }
  };

  const handleQuickLogin = (user: User) => {
    setUsername(user.username);
    setPassword(user.password || '');
    onLoginSuccess(user);
  };

  const renderRoleIcon = (role: UserRole) => {
    switch (role) {
      case 'super_admin':
        return <Shield className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
      case 'school_admin':
        return <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />;
      case 'methodist':
        return <BookOpen className="w-3.5 h-3.5 text-purple-600 shrink-0" />;
      case 'teacher':
        return <GraduationCap className="w-3.5 h-3.5 text-emerald-600 shrink-0" />;
      default:
        return <Eye className="w-3.5 h-3.5 text-slate-500 shrink-0" />;
    }
  };

  const displayedList = quickTab === 'roles' ? coreDemoUsers : teacherUsers.slice(0, 24);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl p-6 sm:p-8 shadow-2xl space-y-6 text-slate-800 my-auto">
        {/* App Title Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto shadow-lg shadow-blue-500/20">
            <Building2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Maktab Dars Taqsimoti
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            PQ-3271 va VMQ-823 Qarorlari Asosida Avtomatlashtirilgan Ish Yuklamasi Boshqaruvi
          </p>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl flex items-center gap-2 font-medium">
            <Lock className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Login (Foydalanuvchi nomi)
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masalan: admin yoki karimov.a"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white pl-9 transition"
                />
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Parol
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Parolni kiriting..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white pl-9 transition"
                />
                <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center space-x-2 transition shadow-md shadow-blue-500/20 cursor-pointer"
          >
            <span>Tizimga Kirish</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Demo Credentials + Searchable Auto-Generated Teacher Accounts */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-500">Tezkor kirish hisoblari</span>
            <div className="inline-flex bg-slate-100 rounded-lg p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setQuickTab('roles')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition ${
                  quickTab === 'roles' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                Asosiy rollar ({coreDemoUsers.length})
              </button>
              <button
                type="button"
                onClick={() => setQuickTab('teachers')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition ${
                  quickTab === 'teachers' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                Oʻqituvchilar ({users.filter((u) => u.role === 'teacher').length})
              </button>
            </div>
          </div>

          {quickTab === 'teachers' && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                placeholder="Oʻqituvchi F.I.Sh. yoki logini boʻyicha izlash..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
            {displayedList.map((u) => {
              const matchedSchool = schools.find((s) => s.id === u.schoolId);
              const roleMeta = ROLE_STYLES[u.role] || ROLE_STYLES.viewer;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleQuickLogin(u)}
                  className="p-2.5 bg-slate-50 hover:bg-blue-50/70 border border-slate-200 hover:border-blue-300 rounded-xl text-left transition group cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 group-hover:text-blue-700 truncate">
                      {u.fullName}
                    </span>
                    {renderRoleIcon(u.role)}
                  </div>
                  <div className="flex items-center justify-between gap-1 mt-1 text-[10px] text-slate-500">
                    <span className="font-semibold text-slate-700">{roleMeta.label}</span>
                    {matchedSchool && (
                      <span className="truncate max-w-[115px]">{matchedSchool.number}</span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono mt-1 tabular-nums">
                    Login: <span className="text-blue-600 font-bold">{u.username}</span> · Parol:{' '}
                    <span className="text-slate-700">{u.password}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
