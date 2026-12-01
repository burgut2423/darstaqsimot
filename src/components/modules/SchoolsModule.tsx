import React, { useState } from 'react';
import {
  School,
  Teacher,
  SchoolClass,
  Subject,
  CurriculumPlanItem,
  WorkloadAllocation,
  DistributionSettings,
} from '../../types';
import { evaluateAllocationsSnapshot } from '../../utils/distributionEngine';
import {
  Building2,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  Phone,
  Users,
  MapPin,
  X,
} from 'lucide-react';

interface SchoolsModuleProps {
  schools: School[];
  activeSchoolId: string;
  teachers: Teacher[];
  classes: SchoolClass[];
  subjects: Subject[];
  curriculumPlan: CurriculumPlanItem[];
  allocations: WorkloadAllocation[];
  settingsMap: Record<string, DistributionSettings>;
  onSelectActiveSchool: (id: string) => void;
  onSaveSchool: (school: School) => void;
  onDeleteSchool: (id: string) => void;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export const SchoolsModule: React.FC<SchoolsModuleProps> = ({
  schools,
  activeSchoolId,
  teachers,
  classes,
  subjects,
  curriculumPlan,
  allocations,
  settingsMap,
  onSelectActiveSchool,
  onSaveSchool,
  onDeleteSchool,
  onNotify,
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
    if (!name.trim() || !number.trim()) {
      onNotify?.('Iltimos, maktab nomi va raqamini kiriting!', 'warning');
      return;
    }

    const newSchool: School = {
      id: editingSchool?.id || `school-${Date.now()}`,
      number: number.trim(),
      name: name.trim(),
      region: region.trim(),
      district: district.trim(),
      principalName: principalName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      studentCount: Number(studentCount) || 500,
      active: true,
    };

    onSaveSchool(newSchool);
    setIsModalOpen(false);
    onNotify?.('Maktab maʼlumotlari saqlandi.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            <span>Tizimdagi Maktablar Roʻyxati va Jonli Koʻrsatkichlar</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Har bir maktabning sinflari, oʻqituvchilari va 1-4 / 5-11 dars taqsimoti alohida yuritiladi
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition shadow-xs shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Yangi Maktab Qoʻshish</span>
        </button>
      </div>

      {/* Schools Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {schools.map((school) => {
          const isActive = school.id === activeSchoolId;
          const schClasses = classes.filter((c) => c.schoolId === school.id);
          const schSettings = settingsMap[school.id] || {
            schoolId: school.id,
            allow30HoursOverload: false,
            primaryMaxHours: 18,
            upperMaxHours: 20,
            customMaxHours: 30,
            autoPrioritizeScore: true,
          };
          const snapshot = evaluateAllocationsSnapshot(
            school.id,
            classes,
            subjects,
            teachers,
            curriculumPlan,
            schSettings,
            allocations
          );

          return (
            <div
              key={school.id}
              className={`bg-white border rounded-2xl p-5 transition flex flex-col justify-between space-y-4 shadow-xs ${
                isActive ? 'border-blue-500 ring-2 ring-blue-100' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="bg-blue-50 text-blue-700 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-lg border border-blue-200">
                    {school.number}
                  </span>
                  {isActive && (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> FAOL MAKTAB
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-bold text-slate-900 leading-snug">{school.name}</h3>

                <div className="space-y-1 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>
                      {school.region}, {school.district}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>Direktor: {school.principalName || 'Koʻrsatilmagan'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{school.phone}</span>
                  </div>
                </div>

                {/* Live Mini Stats */}
                <div className="grid grid-cols-3 gap-2 pt-2 text-center text-[11px]">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2">
                    <div className="text-[9px] text-slate-500 uppercase font-bold">Sinflar</div>
                    <div className="font-mono font-black text-slate-900">{schClasses.length}</div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2">
                    <div className="text-[9px] text-slate-500 uppercase font-bold">Pedagog</div>
                    <div className="font-mono font-black text-blue-700">
                      {snapshot.stats.teachersCount}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2">
                    <div className="text-[9px] text-slate-500 uppercase font-bold">Qamrov</div>
                    <div className="font-mono font-black text-emerald-700">
                      {snapshot.stats.assignedPercentage}%
                    </div>
                  </div>
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-500 px-1">
                  <span>1-4: {snapshot.stats.primaryAssignedHours}h</span>
                  <span>5-11: {snapshot.stats.upperAssignedHours}h</span>
                  <span className="text-rose-600">Vakant: {snapshot.stats.totalUnassignedHours}h</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => onSelectActiveSchool(school.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {isActive ? 'Ayni vaqtda faol' : 'Maktabga oʻtish'}
                </button>

                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => openEditModal(school)}
                    className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-blue-600 cursor-pointer"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDeleteSchool(school.id)}
                    className="p-1.5 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 text-slate-900 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-blue-600 flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                {editingSchool ? 'Maktabni Tahrirlash' : 'Yangi Maktab'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Maktab Raqami *</label>
                  <input
                    type="text"
                    required
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Oʻquvchilar soni</label>
                  <input
                    type="number"
                    value={studentCount}
                    onChange={(e) => setStudentCount(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Toʻliq Nomi *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Viloyat</label>
                  <input
                    type="text"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tuman</label>
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Direktor F.I.Sh.</label>
                <input
                  type="text"
                  value={principalName}
                  onChange={(e) => setPrincipalName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Telefon</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">E-mail</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 text-white font-bold cursor-pointer"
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
