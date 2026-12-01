import React, { useState, useMemo } from 'react';
import { User, School, Teacher, Subject, ModuleKey, UserRole } from '../../types';
import { exportTeacherCredentialsToExcel } from '../../utils/excelExporter';
import { UserCog, UserPlus, Shield, Edit, Trash2, X, Search, RefreshCw, KeyRound } from 'lucide-react';

interface UsersModuleProps {
  users: User[];
  schools: School[];
  teachers: Teacher[];
  subjects?: Subject[];
  onSaveUser: (user: User) => void;
  onDeleteUser: (id: string) => void;
  onSyncTeacherAccounts?: () => void;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

const ALL_MODULES: { key: ModuleKey; label: string }[] = [
  { key: 'dashboard', label: 'Bosh sahifa' },
  { key: 'teacher_portal', label: 'Oʻqituvchi Kabineti' },
  { key: 'teachers', label: 'Hodimlar' },
  { key: 'requirements', label: '3271 Talablari' },
  { key: 'waived', label: 'Voz kechilgan soatlar' },
  { key: 'users', label: 'Foydalanuvchilar' },
  { key: 'schools', label: 'Maktablar' },
  { key: 'subjects', label: 'Fanlar' },
  { key: 'classes', label: 'Sinflar' },
  { key: 'curriculum', label: 'Oʻquv reja' },
  { key: 'distribution', label: 'Taqsimotlar' },
  { key: 'vacancies', label: 'Vakansiyalar' },
  { key: 'ustama823', label: '823 Ustama' },
  { key: 'reports', label: 'Hisobotlar' },
];

const ROLE_META: Record<UserRole, { label: string; badge: string }> = {
  super_admin: { label: 'Super Admin', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  school_admin: { label: 'Maktab Admini', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  methodist: { label: 'Metodist', badge: 'bg-purple-50 text-purple-700 border-purple-200' },
  teacher: { label: 'Oʻqituvchi', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  viewer: { label: 'Kuzatuvchi (XTB)', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
};

const DEFAULT_PERMS_BY_ROLE: Record<UserRole, ModuleKey[]> = {
  super_admin: ALL_MODULES.map((m) => m.key),
  school_admin: [
    'dashboard',
    'teachers',
    'requirements',
    'waived',
    'subjects',
    'classes',
    'curriculum',
    'distribution',
    'vacancies',
    'ustama823',
    'reports',
    'teacher_portal',
  ],
  methodist: [
    'dashboard',
    'teachers',
    'requirements',
    'waived',
    'curriculum',
    'distribution',
    'vacancies',
    'ustama823',
    'reports',
  ],
  teacher: ['teacher_portal'],
  viewer: ['dashboard', 'distribution', 'vacancies', 'reports'],
};

export const UsersModule: React.FC<UsersModuleProps> = ({
  users,
  schools,
  teachers,
  subjects = [],
  onSaveUser,
  onDeleteUser,
  onSyncTeacherAccounts,
  onNotify,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'staff' | 'teacher'>('all');
  const [schoolFilter, setSchoolFilter] = useState<string>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('123');
  const [role, setRole] = useState<UserRole>('school_admin');
  const [schoolId, setSchoolId] = useState<string>(schools[0]?.id || '');
  const [teacherId, setTeacherId] = useState<string>('');
  const [permissions, setPermissions] = useState<ModuleKey[]>(DEFAULT_PERMS_BY_ROLE.school_admin);

  const schoolTeachers = teachers.filter((t) => t.schoolId === schoolId);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter === 'staff' && u.role === 'teacher') return false;
      if (roleFilter === 'teacher' && u.role !== 'teacher') return false;
      if (schoolFilter !== 'all' && u.schoolId !== schoolFilter) return false;
      if (q) {
        return (
          u.fullName.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, roleFilter, schoolFilter, searchTerm]);

  const teacherAccountsCount = useMemo(
    () => users.filter((u) => u.role === 'teacher').length,
    [users]
  );

  const openCreateModal = () => {
    setEditingUser(null);
    setFullName('');
    setUsername('');
    setPassword('123');
    setRole('school_admin');
    setSchoolId(schools[0]?.id || '');
    setTeacherId('');
    setPermissions(DEFAULT_PERMS_BY_ROLE.school_admin);
    setIsModalOpen(true);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setFullName(user.fullName);
    setUsername(user.username);
    setPassword(user.password || '123');
    setRole(user.role);
    setSchoolId(user.schoolId || schools[0]?.id || '');
    setTeacherId(user.teacherId || '');
    setPermissions(user.permissions || []);
    setIsModalOpen(true);
  };

  const handleRoleChange = (newRole: UserRole) => {
    setRole(newRole);
    setPermissions(DEFAULT_PERMS_BY_ROLE[newRole]);
    if (newRole === 'teacher') {
      const firstTch = teachers.find((t) => t.schoolId === schoolId);
      if (firstTch) {
        setTeacherId(firstTch.id);
        if (!fullName) setFullName(`${firstTch.lastName} ${firstTch.firstName}`);
      }
    } else {
      setTeacherId('');
    }
  };

  const handleTogglePermission = (modKey: ModuleKey) => {
    if (permissions.includes(modKey)) {
      setPermissions(permissions.filter((p) => p !== modKey));
    } else {
      setPermissions([...permissions, modKey]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !username.trim()) {
      onNotify?.('Iltimos, ism va loginni kiriting!', 'warning');
      return;
    }

    const newUser: User = {
      id: editingUser?.id || `usr-${Date.now()}`,
      fullName: fullName.trim(),
      username: username.trim(),
      password: password.trim() || '123',
      role,
      schoolId: role === 'super_admin' ? null : schoolId,
      teacherId: role === 'teacher' ? teacherId || null : null,
      permissions,
      active: true,
      createdAt: editingUser?.createdAt || new Date().toISOString().split('T')[0],
    };

    onSaveUser(newUser);
    setIsModalOpen(false);
    onNotify?.('Foydalanuvchi maʼlumotlari saqlandi.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <UserCog className="w-5 h-5 text-blue-600" />
            <span>Foydalanuvchilar, Rollar va Ruxsatlar</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Super Admin, Maktab Admini, Metodist, Oʻqituvchi (Shaxsiy Kabinet) va XTB Kuzatuvchi hisoblarini boshqarish
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onSyncTeacherAccounts && (
            <button
              onClick={onSyncTeacherAccounts}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Barcha Xodimlarga Avto Login/Parol</span>
            </button>
          )}

          <button
            onClick={() => {
              const targetTeachers =
                schoolFilter === 'all'
                  ? teachers
                  : teachers.filter((t) => t.schoolId === schoolFilter);
              const schLabel =
                schoolFilter === 'all'
                  ? 'Barcha_Maktablar'
                  : schools.find((s) => s.id === schoolFilter)?.name || 'Maktab';
              exportTeacherCredentialsToExcel(schLabel, targetTeachers, users, subjects);
            }}
            className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Login/Parol Excel</span>
          </button>

          <button
            onClick={openCreateModal}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Yangi Foydalanuvchi</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-slate-200 p-3.5 rounded-2xl shadow-xs">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="F.I.Sh. yoki login boʻyicha izlash..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={schoolFilter}
            onChange={(e) => setSchoolFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="all">Barcha maktablar</option>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <div className="inline-flex bg-slate-100 rounded-xl p-0.5 text-xs font-semibold">
            <button
              onClick={() => setRoleFilter('all')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                roleFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Barchasi ({users.length})
            </button>
            <button
              onClick={() => setRoleFilter('staff')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                roleFilter === 'staff' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Maʼmuriyat ({users.length - teacherAccountsCount})
            </button>
            <button
              onClick={() => setRoleFilter('teacher')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                roleFilter === 'teacher' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Oʻqituvchilar ({teacherAccountsCount})
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">F.I.Sh.</th>
                <th className="py-3 px-4">Login / Parol</th>
                <th className="py-3 px-4">Roli</th>
                <th className="py-3 px-4">Biriktirilgan Maktab / Profil</th>
                <th className="py-3 px-4">Modullar</th>
                <th className="py-3 px-4 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredUsers.slice(0, 100).map((u) => {
                const assignedSchool = schools.find((s) => s.id === u.schoolId);
                const linkedTeacher = teachers.find((t) => t.id === u.teacherId);
                const roleMeta = ROLE_META[u.role] || ROLE_META.viewer;

                return (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-bold text-slate-900">{u.fullName}</td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-blue-600 font-semibold">@{u.username}</div>
                      <div className="text-[10px] text-slate-500">Parol: {u.password || '***'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${roleMeta.badge}`}
                      >
                        <Shield className="w-3 h-3" />
                        {roleMeta.label}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {assignedSchool ? (
                        <div>
                          <div className="text-slate-900 font-semibold">{assignedSchool.name}</div>
                          {linkedTeacher && (
                            <div className="text-[10px] text-emerald-700 font-semibold">
                              Oʻqituvchi: {linkedTeacher.lastName} {linkedTeacher.firstName}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-amber-700 font-semibold text-[11px]">
                          Barcha Maktablar (Global)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {u.permissions.map((p) => (
                          <span
                            key={p}
                            className="bg-slate-100 text-slate-700 text-[9px] px-1.5 py-0.5 rounded font-mono border border-slate-200"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => openEditModal(u)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteUser(u.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl p-6 text-slate-900 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-blue-600 flex items-center gap-2">
                <UserCog className="w-5 h-5" />
                {editingUser ? 'Foydalanuvchini Tahrirlash' : 'Yangi Foydalanuvchi'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">F.I.Sh. *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Login *</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-50 text-blue-600 font-mono font-semibold px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Parol *</label>
                  <input
                    type="text"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 text-slate-900 font-mono px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Roli</label>
                  <select
                    value={role}
                    onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                    className="w-full bg-slate-50 text-slate-900 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="super_admin">Super Admin (Barcha Maktablar)</option>
                    <option value="school_admin">Maktab Admini</option>
                    <option value="methodist">Metodist</option>
                    <option value="teacher">Oʻqituvchi (Shaxsiy Kabinet)</option>
                    <option value="viewer">Kuzatuvchi (Faqat koʻrish)</option>
                  </select>
                </div>

                {role !== 'super_admin' && (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Biriktirilgan Maktab
                    </label>
                    <select
                      value={schoolId}
                      onChange={(e) => setSchoolId(e.target.value)}
                      className="w-full bg-slate-50 text-slate-900 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                    >
                      {schools.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {role === 'teacher' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Bogʻlangan Oʻqituvchi Profili
                  </label>
                  <select
                    value={teacherId}
                    onChange={(e) => setTeacherId(e.target.value)}
                    className="w-full bg-emerald-50 text-emerald-900 font-semibold px-3 py-2 rounded-xl border border-emerald-200 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">-- Oʻqituvchini tanlang --</option>
                    {schoolTeachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.lastName} {t.firstName} ({t.type === 'boshlangich' ? '1-4' : '5-11'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-2">
                <label className="block font-semibold text-slate-700">
                  Boʻlimlar va Modullarga Ruxsatlar
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 max-h-44 overflow-y-auto">
                  {ALL_MODULES.map((m) => (
                    <label
                      key={m.key}
                      className="flex items-center space-x-2 text-slate-700 hover:bg-slate-100 p-1 rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={permissions.includes(m.key)}
                        onChange={() => handleTogglePermission(m.key)}
                      />
                      <span>{m.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                >
                  Saqlash
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
