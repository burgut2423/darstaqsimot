import React, { useState } from 'react';
import { School } from '../../types';
import { Building2, Plus, Edit, Trash2, CheckCircle2, Phone, Mail, Users, MapPin, X } from 'lucide-react';

interface SchoolsModuleProps {
  schools: School[];
  activeSchoolId: string;
  onSelectActiveSchool: (id: string) => void;
  onSaveSchool: (school: School) => void;
  onDeleteSchool: (id: string) => void;
}

export const SchoolsModule: React.FC<SchoolsModuleProps> = ({
  schools,
  activeSchoolId,
  onSelectActiveSchool,
  onSaveSchool,
  onDeleteSchool,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSchool, setEditingSchool] = useState<Partial<School> | null>(null);

  const [number, setNumber] = useState('');
  const [name, setName] = useState('');
  const [region, setRegion] = useState('');
  const [district, setDistrict] = useState('');
  const [principalName, setPrincipalName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [email, setEmail] = useState('');
  const [studentCount, setStudentCount] = useState(1000);

  const openCreateModal = () => {
    setEditingSchool(null);
    setNumber(`${schools.length + 1}-sonli`);
    setName(`${schools.length + 1}-sonli umumta'lim maktabi`);
    setRegion('Toshkent shahri');
    setDistrict('Yunusobod tumani');
    setPrincipalName('');
    setPhone('+998 ');
    setEmail('');
    setStudentCount(800);
    setIsModalOpen(true);
  };

  const openEditModal = (s: School) => {
    setEditingSchool(s);
    setNumber(s.number);
    setName(s.name);
    setRegion(s.region);
    setDistrict(s.district);
    setPrincipalName(s.principalName);
    setPhone(s.phone);
    setEmail(s.email);
    setStudentCount(s.studentCount);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !number) {
      alert('Iltimos, maktab nomi va raqamini kiriting!');
      return;
    }

    const newSchool: School = {
      id: editingSchool?.id || `school-${Date.now()}`,
      number,
      name,
      region,
      district,
      principalName,
      phone,
      email,
      studentCount: Number(studentCount) || 500,
      active: true,
    };

    onSaveSchool(newSchool);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-emerald-400" />
            Tizimdagi Maktablar Roʻyxati
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Har bir maktab maʼlumotlari va dars soatlari taqsimoti alohida isolatsiyalangan holda ishlaydi
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 transition shadow-md shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Yangi Maktab Qoʻshish</span>
        </button>
      </div>

      {/* Schools Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {schools.map((school) => {
          const isActive = school.id === activeSchoolId;

          return (
            <div
              key={school.id}
              className={`bg-slate-900 border rounded-2xl p-5 transition flex flex-col justify-between space-y-4 relative ${
                isActive
                  ? 'border-emerald-500 shadow-lg shadow-emerald-950/50 bg-gradient-to-b from-slate-900 to-emerald-950/20'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="bg-emerald-950 text-emerald-400 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded border border-emerald-500/30">
                    {school.number}
                  </span>
                  {isActive && (
                    <span className="bg-emerald-500 text-slate-950 text-[10px] font-extrabold px-2 py-0.5 rounded flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> FAOL MAKTAB
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-white leading-snug">{school.name}</h3>

                <div className="space-y-1.5 text-xs text-slate-400">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>
                      {school.region}, {school.district}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Direktor: {school.principalName || 'Koʻrsatilmagan'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{school.phone}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                <button
                  onClick={() => onSelectActiveSchool(school.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    isActive
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                      : 'bg-slate-800 text-slate-200 hover:bg-emerald-500 hover:text-slate-950'
                  }`}
                >
                  {isActive ? 'Ayni vaqtda faol' : 'Maktabga oʻtish'}
                </button>

                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => openEditModal(school)}
                    className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-emerald-400 transition"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDeleteSchool(school.id)}
                    className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-rose-400 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 text-white space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-emerald-400 flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                {editingSchool ? 'Maktab Maʼlumotlarini Tahrirlash' : 'Yangi Maktab Roʻyxatga Olish'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Maktab Raqami / Kodi *
                  </label>
                  <input
                    type="text"
                    required
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    placeholder="Masalan: 1-sonli"
                    className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Oʻquvchilar Soni
                  </label>
                  <input
                    type="number"
                    value={studentCount}
                    onChange={(e) => setStudentCount(Number(e.target.value))}
                    className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Maktab Toʻliq Nomi *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masalan: 1-sonli ixtisoslashtirilgan maktab"
                  className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Viloyat</label>
                  <input
                    type="text"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="Toshkent shahri"
                    className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Tuman / Shahar</label>
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="Yunusobod tumani"
                    className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Maktab Direktori F.I.Sh.
                </label>
                <input
                  type="text"
                  value={principalName}
                  onChange={(e) => setPrincipalName(e.target.value)}
                  placeholder="Karimov Nodir"
                  className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Telefon raqam
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">E-mail</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="school@uzedu.uz"
                    className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 transition"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition"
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
