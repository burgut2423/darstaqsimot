import React, { useState } from 'react';
import { School, User, ModuleKey, UserRole } from '../types';
import {
  Building2,
  ShieldCheck,
  ChevronDown,
  BookOpenCheck,
  Key,
  Trash2,
  X,
  Lock,
  LogOut,
  Palette,
  Check,
  PanelLeftClose,
  PanelLeft,
  RotateCcw,
} from 'lucide-react';

export type ThemeId = 'academic' | 'white' | 'bright' | 'metro' | 'emerald' | 'ruby' | 'dark' | 'indigo';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  icon: string;
  badge: string;
  colorClass: string;
  bgPreview: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'white',
    name: 'Oq Fon - Qora Matn',
    icon: '⚪',
    badge: 'Oq Rejim',
    colorClass: 'bg-slate-900',
    bgPreview: 'from-slate-200 via-white to-slate-100',
  },
  {
    id: 'academic',
    name: 'Klassik Akademik',
    icon: '🏛️',
    badge: 'Standart',
    colorClass: 'bg-blue-600',
    bgPreview: 'from-blue-600 to-indigo-600',
  },
  {
    id: 'bright',
    name: 'Yorqin Ochiq',
    icon: '☀️',
    badge: 'Yorqin',
    colorClass: 'bg-sky-500',
    bgPreview: 'from-sky-400 to-blue-500',
  },
  {
    id: 'metro',
    name: 'Windows 8 Metro UI',
    icon: '🪟',
    badge: 'Flat Metro',
    colorClass: 'bg-blue-700',
    bgPreview: 'from-blue-600 via-teal-500 to-purple-600',
  },
  {
    id: 'emerald',
    name: 'Zumrad Nufuz',
    icon: '💎',
    badge: 'Ekspert',
    colorClass: 'bg-emerald-600',
    bgPreview: 'from-emerald-600 to-teal-700',
  },
  {
    id: 'ruby',
    name: 'Qirollik Bordo',
    icon: '👑',
    badge: 'Premium',
    colorClass: 'bg-rose-700',
    bgPreview: 'from-rose-700 to-red-900',
  },
  {
    id: 'dark',
    name: 'Tungi Ekspert',
    icon: '🌙',
    badge: 'Tungi Rejim',
    colorClass: 'bg-cyan-500',
    bgPreview: 'from-slate-900 to-cyan-900',
  },
];

const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  school_admin: 'Maktab Admini',
  methodist: 'Metodist',
  teacher: 'Oʻqituvchi',
  viewer: 'Kuzatuvchi (XTB)',
};

interface HeaderProps {
  schools: School[];
  activeSchoolId: string;
  onSelectSchool: (schoolId: string) => void;
  currentUser: User;
  users: User[];
  onSelectUser: (user: User) => void;
  activeModule: ModuleKey;
  currentTheme?: ThemeId;
  onChangeTheme?: (theme: ThemeId) => void;
  onUpdatePassword?: (userId: string, newPass: string) => void;
  onClearAllData?: () => void;
  onResetDemoData?: () => void;
  onLogout?: () => void;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export const Header: React.FC<HeaderProps> = ({
  schools,
  activeSchoolId,
  onSelectSchool,
  currentUser,
  users,
  onSelectUser,
  currentTheme = 'academic',
  onChangeTheme,
  onUpdatePassword,
  onClearAllData,
  onResetDemoData,
  onLogout,
  isSidebarCollapsed = false,
  onToggleSidebar,
  onNotify,
}) => {
  const activeSchool = schools.find((s) => s.id === activeSchoolId) || schools[0];
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passError, setPassError] = useState('');
  const [userSwitchQuery, setUserSwitchQuery] = useState('');

  const visibleSwitchUsers = React.useMemo(() => {
    const q = userSwitchQuery.trim().toLowerCase();
    if (!q) {
      const nonTeachers = users.filter((u) => u.role !== 'teacher');
      const sampleTeachers = users.filter((u) => u.role === 'teacher').slice(0, 6);
      const list = [...nonTeachers, ...sampleTeachers];
      if (!list.some((u) => u.id === currentUser.id)) {
        list.unshift(currentUser);
      }
      return list;
    }
    return users
      .filter(
        (u) =>
          u.fullName.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q)
      )
      .slice(0, 15);
  }, [users, userSwitchQuery, currentUser]);

  const activeThemeObj = THEME_OPTIONS.find((t) => t.id === currentTheme) || THEME_OPTIONS[0];
  const canSwitchSchools = currentUser.role === 'super_admin' || currentUser.role === 'viewer';

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    if (!newPassword || newPassword.trim().length < 4) {
      setPassError('Yangi parol kamida 4 ta belgidan iborat boʻlishi kerak.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError('Parollar bir-biriga mos kelmadi.');
      return;
    }
    if (onUpdatePassword) {
      onUpdatePassword(currentUser.id, newPassword.trim());
      onNotify?.('Parol muvaffaqiyatli oʻzgartirildi.', 'success');
      setIsPasswordModalOpen(false);
      setNewPassword('');
      setConfirmPassword('');
      setPassError('');
    }
  };

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 sticky top-0 z-30 shadow-xs transition-colors duration-200 print:hidden">
      <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left branding & Sidebar toggle */}
        <div className="flex items-center space-x-3">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              title={isSidebarCollapsed ? 'Menyuni koʻrsatish' : 'Menyuni yashirish'}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition cursor-pointer flex items-center justify-center shrink-0"
            >
              {isSidebarCollapsed ? (
                <PanelLeft className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
              ) : (
                <PanelLeftClose className="w-5 h-5 text-slate-600 dark:text-slate-300" />
              )}
            </button>
          )}

          <div className="bg-blue-600 dark:bg-cyan-600 p-2.5 rounded-xl text-white shadow-sm shrink-0">
            <BookOpenCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              Maktab Taqsimot Tizimi
              <span className="bg-blue-50 dark:bg-cyan-950 text-blue-700 dark:text-cyan-300 text-xs px-2 py-0.5 rounded-full font-bold border border-blue-200/80 dark:border-cyan-800">
                PQ-3271
              </span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
              Dars soatlarini adolatli va avtomatlashtirilgan taqsimlash
            </p>
          </div>
        </div>

        {/* Center / Right controls */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Theme Selector Dropdown */}
          <div className="relative group">
            <button className="flex items-center space-x-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 transition cursor-pointer">
              <Palette className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
              <span className="hidden md:inline text-xs font-semibold">
                {activeThemeObj.name}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {/* Theme Menu */}
            <div className="absolute right-0 top-full mt-1.5 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1.5 hidden group-hover:block z-50 text-slate-800 dark:text-slate-100">
              <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span>Mavzular (Koʻrinishlar)</span>
                <span className="text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded font-mono">
                  {THEME_OPTIONS.length} ta
                </span>
              </div>

              {THEME_OPTIONS.map((th) => (
                <button
                  key={th.id}
                  onClick={() => onChangeTheme && onChangeTheme(th.id)}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition ${
                    th.id === currentTheme
                      ? 'bg-blue-50/70 dark:bg-slate-800 text-blue-700 dark:text-cyan-300 font-bold border-l-2 border-blue-600 dark:border-cyan-400'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-sm">{th.icon}</span>
                    <div>
                      <div className="font-semibold">{th.name}</div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500">{th.badge}</div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <div className={`w-3.5 h-3.5 rounded-full bg-gradient-to-r ${th.bgPreview} shadow-xs`} />
                    {th.id === currentTheme && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Active School Selector (Interactive for super_admin/viewer, locked badge for school-bound roles) */}
          {canSwitchSchools ? (
            <div className="relative group">
              <div className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 transition cursor-pointer">
                <Building2 className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
                <div className="text-left">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider">
                    Faol maktab
                  </div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 max-w-[150px] truncate">
                    {activeSchool ? activeSchool.name : 'Maktab tanlanmagan'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </div>

              <div className="absolute right-0 top-full mt-1.5 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-1 hidden group-hover:block z-50 text-slate-800 dark:text-slate-100">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                  Tizimdagi Maktablar ({schools.length})
                </div>
                {schools.map((school) => (
                  <button
                    key={school.id}
                    onClick={() => onSelectSchool(school.id)}
                    className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition ${
                      school.id === activeSchoolId
                        ? 'bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-cyan-300 font-semibold border-l-2 border-blue-600 dark:border-cyan-400'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="truncate">{school.name}</span>
                    <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-1.5 py-0.5 rounded font-mono shrink-0 ml-2">
                      {school.number}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div
              className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
              title="Biriktirilgan maktab (faqat Super Admin almashtira oladi)"
            >
              <Building2 className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
              <div className="text-left">
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider flex items-center gap-1">
                  <span>Biriktirilgan maktab</span>
                  <Lock className="w-2.5 h-2.5 text-slate-400" />
                </div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 max-w-[150px] truncate">
                  {activeSchool ? activeSchool.name : 'Maktab tanlanmagan'}
                </div>
              </div>
            </div>
          )}

          {/* User Switcher / Profile */}
          <div className="relative group">
            <div className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer transition">
              <div className="w-7 h-7 rounded-full bg-blue-600 dark:bg-cyan-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                {currentUser.fullName.charAt(0)}
              </div>
              <div className="hidden md:block text-left">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 max-w-[150px] truncate">
                  {currentUser.fullName}
                </div>
                <div className="text-[10px] text-blue-600 dark:text-cyan-400 font-mono font-medium">
                  {ROLE_LABELS[currentUser.role] || currentUser.role} (@{currentUser.username})
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </div>

            {/* Switch user & settings options */}
            <div className="absolute right-0 top-full mt-1.5 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-1 hidden group-hover:block z-50 text-slate-800 dark:text-slate-100">
              <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                Foydalanuvchini Almashtirish ({users.length})
              </div>
              <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-800">
                <input
                  type="text"
                  value={userSwitchQuery}
                  onChange={(e) => setUserSwitchQuery(e.target.value)}
                  placeholder="Ism yoki login izlash..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="max-h-60 overflow-y-auto">
                {visibleSwitchUsers.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => onSelectUser(u)}
                    className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer ${
                      u.id === currentUser.id
                        ? 'bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-cyan-300 font-semibold'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {u.fullName}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                        @{u.username} · {ROLE_LABELS[u.role]}
                      </div>
                    </div>
                    {u.role === 'super_admin' && (
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    )}
                  </button>
                ))}
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 my-1 pt-1">
                <button
                  onClick={() => {
                    setPassError('');
                    setNewPassword('');
                    setConfirmPassword('');
                    setIsPasswordModalOpen(true);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
                >
                  <Key className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />
                  <span>Parolni Tahrirlash</span>
                </button>

                {currentUser.role === 'super_admin' && onResetDemoData && (
                  <button
                    onClick={onResetDemoData}
                    className="w-full text-left px-3.5 py-2 text-xs flex items-center gap-2 text-blue-700 dark:text-cyan-400 hover:bg-blue-50 dark:hover:bg-slate-800 font-medium"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />
                    <span>Namuna Maʻlumotlarni Tiklash</span>
                  </button>
                )}

                {currentUser.role === 'super_admin' && onClearAllData && (
                  <button
                    onClick={onClearAllData}
                    className="w-full text-left px-3.5 py-2 text-xs flex items-center gap-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-medium"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    <span>Maʻlumotlarni Tozalash</span>
                  </button>
                )}

                {onLogout && (
                  <button
                    onClick={onLogout}
                    className="w-full text-left px-3.5 py-2 text-xs flex items-center gap-2 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 font-medium border-t border-slate-100 dark:border-slate-800 mt-1 pt-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5 text-amber-600" />
                    <span>Tizimdan Chiqish</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Quick Direct Logout Button */}
          {onLogout && (
            <button
              onClick={onLogout}
              className="flex items-center space-x-1 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800/60 text-xs font-bold transition shadow-2xs"
              title="Tizimdan xavfsiz chiqish"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              <span className="hidden sm:inline">Chiqish</span>
            </button>
          )}
        </div>
      </div>

      {/* Password Change Modal */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-sm p-6 text-slate-900 dark:text-slate-100 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
                Parolni Tahrirlash (@{currentUser.username})
              </h3>
              <button
                onClick={() => setIsPasswordModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {passError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3 py-2 rounded-lg font-medium">
                {passError}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Yangi Parol
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Kamida 4 ta belgi..."
                  className="w-full bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Parolni Tasdiqlang
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Yangi parolni qayta kiriting..."
                  className="w-full bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg text-xs font-bold bg-blue-600 dark:bg-cyan-600 text-white hover:bg-blue-700 dark:hover:bg-cyan-500 shadow-xs"
                >
                  Saqlash
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};
