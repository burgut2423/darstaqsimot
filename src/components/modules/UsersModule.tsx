import React, { useState } from 'react';
import { User, School, ModuleKey, UserRole } from '../../types';
import { UserCog, UserPlus, Shield, Key, Building2, Check, Edit, Trash2, X } from 'lucide-react';

interface UsersModuleProps {
  users: User[];
  schools: School[];
  onSaveUser: (user: User) => void;
  onDeleteUser: (id: string) => void;
}

const ALL_MODULES: { key: ModuleKey; label: string }[] = [
  { key: 'dashboard', label: 'Bosh sahifa' },
  { key: 'teachers', label: 'Hodimlar' },
  { key: 'requirements', label: '3271 Talablari' },
  { key: 'waived', label: 'Voz kechilgan soatlar' },
  { key: 'users', label: 'Foydalanuvchilar' },
  { key: 'schools', label: 'Maktablar' },
  { key: 'subjects', label: 'Fanlar' },
  { key: 'classes', label: 'Sinflar' },
  { key: 'curriculum', label: 'Oʻquv reja' },
  { key: 'distribution', label: 'Taqsimotlar' },
  { key: 'reports', label: 'Hisobotlar' },
];

export const UsersModule: React.FC<UsersModuleProps> = ({
  users,
  schools,
  onSaveUser,
  onDeleteUser,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('123');
  const [role, setRole] = useState<UserRole>('school_admin');
  const [schoolId, setSchoolId] = useState<string>(schools[0]?.id || '');
  const [permissions, setPermissions] = useState<ModuleKey[]>(ALL_MODULES.map((m) => m.key));

  const openCreateModal = () => {
    setEditingUser(null);
    setFullName('');
    setUsername('');
    setPassword('123');
    setRole('school_admin');
    setSchoolId(schools[0]?.id || '');
    setPermissions(ALL_MODULES.map((m) => m.key));
    setIsModalOpen(true);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setFullName(user.fullName);
    setUsername(user.username);
    setPassword(user.password || '123');
    setRole(user.role);
    setSchoolId(user.schoolId || '');
    setPermissions(user.permissions || []);
    setIsModalOpen(true);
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
    if (!fullName || !username) {
      alert('Iltimos, ism va loginni kiriting!');
      return;
    }

    const newUser: User = {
      id: editingUser?.id || `usr-${Date.now()}`,
      fullName,
      username,
      password,
      role,
      schoolId: role === 'super_admin' ? null : schoolId,
      permissions,
      active: true,
      createdAt: editingUser?.createdAt || new Date().toISOString().split('T')[0],
    };

    onSaveUser(newUser);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <UserCog className="w-6 h-6 text-blue-600" />
            Foydalanuvchilar va Kirish Ruxsatlari
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Maktab adminlari, metodistlar va foydalanuvchilar uchun login/parol hamda modul ruxsatlarini boshqarish
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2.5 rounded-lg text-xs flex items-center space-x-2 transition shadow-xs shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Yangi Admin / Foydalanuvchi Qoʻshish</span>
        </button>
      </div>

      {/* Users List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4">F.I.Sh.</th>
                <th className="py-3.5 px-4">Login / Parol</th>
                <th className="py-3.5 px-4">Roli</th>
                <th className="py-3.5 px-4">Biriktirilgan Maktab</th>
                <th className="py-3.5 px-4">Ruxsat Berilgan Modullar</th>
                <th className="py-3.5 px-4 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {users.map((u) => {
                const assignedSchool = schools.find((s) => s.id === u.schoolId);

                return (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-bold text-slate-900">{u.fullName}</td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-blue-600 font-semibold">@{u.username}</div>
                      <div className="text-[10px] text-slate-500">Parol: {u.password || '***'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded border uppercase tracking-wider ${
                          u.role === 'super_admin'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}
                      >
                        <Shield className="w-3 h-3" />
                        {u.role === 'super_admin' ? 'Super Admin' : 'Maktab Admini'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {assignedSchool ? (
                        <div className="text-slate-900 font-medium">{assignedSchool.name}</div>
                      ) : (
                        <span className="text-amber-700 font-semibold text-[10px]">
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
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => openEditModal(u)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteUser(u.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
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

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl p-6 text-slate-900 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-blue-600 flex items-center gap-2">
                <UserCog className="w-5 h-5 text-blue-600" />
                {editingUser ? 'Foydalanuvchi Ruxsatlarini Tahrirlash' : 'Yangi Foydalanuvchi Kiriting'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  F.I.Sh. (Ismi Familiyasi) *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Masalan: Sobirov Anvar"
                  className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Login (Username) *
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masalan: admin1"
                    className="w-full bg-slate-50 text-blue-600 font-mono text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Parol *
                  </label>
                  <input
                    type="text"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 text-slate-900 font-mono text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Roli</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                  >
                    <option value="school_admin">Maktab Admini</option>
                    <option value="super_admin">Super Admin (Barcha Maktablar)</option>
                    <option value="methodist">Metodist</option>
                    <option value="viewer">Kuzatuvchi</option>
                  </select>
                </div>

                {role !== 'super_admin' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Biriktirilgan Maktab
                    </label>
                    <select
                      value={schoolId}
                      onChange={(e) => setSchoolId(e.target.value)}
                      className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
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

              {/* Module Permissions Checkbox List */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Boʻlimlar va Modullarga Ruxsatlar
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 max-h-40 overflow-y-auto">
                  {ALL_MODULES.map((m) => {
                    const isChecked = permissions.includes(m.key);
                    return (
                      <label
                        key={m.key}
                        className="flex items-center space-x-2 text-xs text-slate-700 hover:bg-slate-100 p-1.5 rounded cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleTogglePermission(m.key)}
                          className="rounded text-blue-600 focus:ring-blue-500"
                        />
                        <span>{m.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition shadow-xs"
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
