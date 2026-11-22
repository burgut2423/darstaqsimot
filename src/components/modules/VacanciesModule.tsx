import React, { useState } from 'react';
import {
  Vacancy,
  School,
  Subject,
  Teacher,
  SchoolClass,
  CurriculumPlanItem,
  WorkloadAllocation,
  DistributionSettings,
  User,
} from '../../types';
import {
  Briefcase,
  Plus,
  Search,
  Filter,
  Printer,
  Sparkles,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Send,
  Trash2,
  Edit,
  X,
  FileSpreadsheet,
  Building2,
  BookOpen,
  ArrowRight,
  Info,
} from 'lucide-react';
import { autoDistributeWorkload } from '../../utils/distributionEngine';

interface VacanciesModuleProps {
  vacancies: Vacancy[];
  schools: School[];
  subjects: Subject[];
  classes: SchoolClass[];
  teachers: Teacher[];
  curriculum: CurriculumPlanItem[];
  allocations: WorkloadAllocation[];
  settings: Record<string, DistributionSettings>;
  activeSchoolId: string;
  currentUser: User;
  onAddVacancy: (vacancy: Vacancy) => void;
  onUpdateVacancy: (vacancy: Vacancy) => void;
  onDeleteVacancy: (id: string) => void;
  onNavigateToDistribution?: () => void;
}

export const VacanciesModule: React.FC<VacanciesModuleProps> = ({
  vacancies,
  schools,
  subjects,
  classes,
  teachers,
  curriculum,
  allocations,
  settings,
  activeSchoolId,
  currentUser,
  onAddVacancy,
  onUpdateVacancy,
  onDeleteVacancy,
  onNavigateToDistribution,
}) => {
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(
    currentUser.role === 'super_admin' ? activeSchoolId : currentUser.schoolId || activeSchoolId
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'barchasi' | 'ochiq' | 'e_konkurs' | 'jarayonda' | 'toldirilgan'>('barchasi');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingVacancy, setEditingVacancy] = useState<Vacancy | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isAutoDetectModalOpen, setIsAutoDetectModalOpen] = useState(false);

  // Form state
  const [formSubjectId, setFormSubjectId] = useState('');
  const [formGradeRange, setFormGradeRange] = useState('5-11 sinflar');
  const [formVacantHours, setFormVacantHours] = useState<number>(18);
  const [formQualification, setFormQualification] = useState('Oliy toifa yoki Sertifikatli');
  const [formStatus, setFormStatus] = useState<'ochiq' | 'jarayonda' | 'toldirilgan' | 'e_konkurs'>('ochiq');
  const [formDeadline, setFormDeadline] = useState('');
  const [formDescription, setFormDescription] = useState('');

  // Active School Data
  const currentSchool = schools.find((s) => s.id === selectedSchoolId) || schools[0];

  // Automatically compute vacancies based on current distribution allocations & curriculum
  const schoolSettings = settings[selectedSchoolId] || {
    schoolId: selectedSchoolId,
    allow30HoursOverload: false,
    primaryMaxHours: 18,
    upperMaxHours: 20,
    customMaxHours: 30,
    autoPrioritizeScore: true,
  };

  const distResult = autoDistributeWorkload(
    selectedSchoolId,
    classes,
    subjects,
    teachers,
    curriculum,
    schoolSettings,
    allocations
  );

  // Group unassigned items by subject to form live automatic vacancies
  const subjectUnassignedMap = new Map<string, { subject: Subject; hours: number; grades: Set<number> }>();

  distResult.unassignedItems.forEach((item) => {
    const subj = subjects.find((s) => s.id === item.subjectId);
    if (!subj) return;

    const existing = subjectUnassignedMap.get(item.subjectId) || {
      subject: subj,
      hours: 0,
      grades: new Set<number>(),
    };

    existing.hours += item.weeklyHours;
    existing.grades.add(item.grade);
    subjectUnassignedMap.set(item.subjectId, existing);
  });

  const schoolVacancies: Vacancy[] = Array.from(subjectUnassignedMap.entries()).map(([subjId, data]) => {
    const gradesList = Array.from(data.grades).sort((a, b) => a - b);
    const minGrade = gradesList[0] || 1;
    const maxGrade = gradesList[gradesList.length - 1] || 11;
    const gradeRange =
      minGrade <= 4 && maxGrade <= 4
        ? '1-4 sinflar'
        : minGrade >= 5
        ? '5-11 sinflar'
        : `${minGrade}-${maxGrade} sinflar`;

    const saved = vacancies.find((v) => v.schoolId === selectedSchoolId && v.subjectId === subjId);
    const vacantHours = data.hours;
    const rateEstimate = `${(vacantHours / 18).toFixed(2)} stavka (${vacantHours} soat)`;

    return {
      id: saved?.id || `vac-auto-${selectedSchoolId}-${subjId}`,
      schoolId: selectedSchoolId,
      subjectId: subjId,
      subjectName: data.subject.name,
      gradeRange,
      vacantHours,
      qualificationRequired: saved?.qualificationRequired || 'Oliy toifali / Sertifikatli oʻqituvchi',
      status: saved?.status || 'ochiq',
      rateEstimate,
      postedDate: saved?.postedDate || new Date().toISOString().split('T')[0],
      deadlineDate: saved?.deadlineDate || '',
      description:
        saved?.description ||
        'Dars taqsimotidan soʻng avtomatik aniqlangan boʻsh dars soatlari.',
      autoDetected: true,
    };
  });

  // Filtered Vacancies
  const filteredVacancies = schoolVacancies.filter((v) => {
    const matchesSearch =
      v.subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.qualificationRequired.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (v.description || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'barchasi' ? true : v.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Helper to open Edit modal for an auto vacancy
  const openFormModal = (v: Vacancy) => {
    setEditingVacancy(v);
    setFormSubjectId(v.subjectId);
    setFormGradeRange(v.gradeRange);
    setFormVacantHours(v.vacantHours);
    setFormQualification(v.qualificationRequired);
    setFormStatus(v.status);
    setFormDeadline(v.deadlineDate || '');
    setFormDescription(v.description || '');
    setIsAddModalOpen(true);
  };

  // Helper to save Vacancy updates
  const handleSaveVacancy = (e: React.FormEvent) => {
    e.preventDefault();
    const subj = subjects.find((s) => s.id === formSubjectId);
    const subjName = subj ? subj.name : 'Boshqalar';
    const rateEstimate = `${(formVacantHours / 18).toFixed(2)} stavka (${formVacantHours} soat)`;

    if (editingVacancy) {
      const updated: Vacancy = {
        ...editingVacancy,
        schoolId: selectedSchoolId,
        subjectId: formSubjectId,
        subjectName: subjName,
        gradeRange: formGradeRange,
        vacantHours: formVacantHours,
        qualificationRequired: formQualification,
        status: formStatus,
        rateEstimate,
        deadlineDate: formDeadline,
        description: formDescription,
      };
      onUpdateVacancy(updated);
    }

    setIsAddModalOpen(false);
  };

  // Change status directly
  const handleChangeStatus = (v: Vacancy, newStatus: Vacancy['status']) => {
    onUpdateVacancy({
      ...v,
      status: newStatus,
    });
  };

  // Statistics
  const totalVacantHours = schoolVacancies.reduce(
    (sum, v) => sum + (v.status !== 'toldirilgan' ? v.vacantHours : 0),
    0
  );
  const openCount = schoolVacancies.filter((v) => v.status === 'ochiq').length;
  const eKonkursCount = schoolVacancies.filter((v) => v.status === 'e_konkurs').length;
  const inProgressCount = schoolVacancies.filter((v) => v.status === 'jarayonda').length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-rose-400 font-bold text-xs uppercase tracking-wider mb-1">
              <Briefcase className="w-4 h-4" />
              <span>Avtomatik Shakllanadigan Boʻsh Oʻrinlar</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white">
              Vakansiyalar va Boʻsh Dars Soatlari Boshqaruvi
            </h1>
            <p className="text-slate-300 text-xs mt-1 max-w-2xl leading-relaxed">
              Ushbu sahifadagi barcha vakansiyalar oʻquv reja va PQ-3271 qarori asosidagi darslar taqsimoti natijasida avtomatik ravishda aniqlanadi hamda darslar oʻqituvchilarga biriktirilganda oʻz-oʻzidan yangilanadi.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onNavigateToDistribution && (
              <button
                onClick={onNavigateToDistribution}
                className="px-3.5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-xl transition flex items-center gap-2 shadow-lg shadow-emerald-950/50 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Darslar Taqsimotiga Oʻtish</span>
              </button>
            )}

            <button
              onClick={() => setIsPrintModalOpen(true)}
              className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl transition flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-emerald-400" />
              <span>XTB Hisoboti</span>
            </button>
          </div>
        </div>
      </div>

      {/* Auto Sync Info Banner */}
      <div className="bg-gradient-to-r from-purple-950/80 via-slate-900 to-indigo-950/80 border border-purple-800/60 p-4 rounded-xl flex items-center justify-between gap-4 text-xs text-purple-200">
        <div className="flex items-center space-x-3">
          <Sparkles className="w-5 h-5 text-purple-400 shrink-0" />
          <div>
            <span className="font-bold text-white block">Tizim avtomatik sinxronlash rejimida:</span>
            <span>
              Qoʻlda vakansiya kiritish talab etilmaydi. Darslar taqsimlanmagan har bir fan avtomatik ravishda ochiq vakansiya sifatida aks etadi.
            </span>
          </div>
        </div>
        <div className="bg-purple-900/60 text-purple-300 border border-purple-700/50 px-3 py-1.5 rounded-lg text-[11px] font-bold font-mono shrink-0">
          Avto-Vakansiyalar: {schoolVacancies.length} ta
        </div>
      </div>

      {/* Super Admin School Switcher if applicable */}
      {currentUser.role === 'super_admin' && (
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between gap-4">
          <div className="flex items-center space-x-2 text-xs text-slate-300">
            <Building2 className="w-4 h-4 text-blue-400" />
            <span className="font-bold">Maktabni tanlang:</span>
          </div>
          <select
            value={selectedSchoolId}
            onChange={(e) => setSelectedSchoolId(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-white text-xs font-bold py-2 px-3 rounded-lg outline-none focus:border-blue-500"
          >
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.number} - {s.name} ({s.district})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase">Jami Boʻsh Soat</div>
            <div className="text-2xl font-black font-mono text-rose-400 mt-1">{totalVacantHours} soat</div>
            <div className="text-[10px] text-slate-400 mt-0.5">{(totalVacantHours / 18).toFixed(2)} stavka ekvivalent</div>
          </div>
          <div className="p-3 bg-rose-950/60 text-rose-400 rounded-xl border border-rose-500/30">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase">Ochiq Vakansiyalar</div>
            <div className="text-2xl font-black font-mono text-amber-400 mt-1">{openCount} ta</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Taqsimot kutayotgan</div>
          </div>
          <div className="p-3 bg-amber-950/60 text-amber-400 rounded-xl border border-amber-500/30">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase">E-Konkurs E'lonlar</div>
            <div className="text-2xl font-black font-mono text-purple-400 mt-1">{eKonkursCount} ta</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Ish.mehnat.uz platformasida</div>
          </div>
          <div className="p-3 bg-purple-950/60 text-purple-400 rounded-xl border border-purple-500/30">
            <Send className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase">Suhbat/Jarayonda</div>
            <div className="text-2xl font-black font-mono text-teal-400 mt-1">{inProgressCount} ta</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Hujjatlar o'rganilmoqda</div>
          </div>
          <div className="p-3 bg-teal-950/60 text-teal-400 rounded-xl border border-teal-500/30">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter and Search Toolbar */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Fan nomi, talab yoki tavsif boʻyicha izlash..."
            className="w-full bg-slate-950 border border-slate-800 text-white text-xs rounded-xl pl-9 pr-4 py-2.5 outline-none focus:border-blue-500"
          />
        </div>

        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400 font-bold mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            Holat:
          </span>
          {[
            { id: 'barchasi', label: 'Barchasi' },
            { id: 'ochiq', label: 'Ochiq' },
            { id: 'e_konkurs', label: 'E-Konkurs' },
            { id: 'jarayonda', label: 'Jarayonda' },
            { id: 'toldirilgan', label: 'Toʻldirilgan' },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id as any)}
              className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                statusFilter === st.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Vacancies List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
        {filteredVacancies.map((v) => {
          const subj = subjects.find((s) => s.id === v.subjectId);

          return (
            <div
              key={v.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 relative flex flex-col justify-between hover:border-slate-700 transition"
            >
              <div className="space-y-3">
                {/* Header info */}
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-blue-400" />
                        {v.subjectName}
                      </h3>
                      {v.autoDetected && (
                        <span className="bg-purple-950 text-purple-300 border border-purple-800 text-[9px] font-bold px-2 py-0.5 rounded-full">
                          Avto-Deteksiya
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-400 mt-1 flex items-center gap-2 font-mono">
                      <span>Sinflar: {v.gradeRange}</span>
                      <span>•</span>
                      <span>Kategoriya: {subj?.category || 'Umumiy'}</span>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="shrink-0">
                    {v.status === 'ochiq' && (
                      <span className="bg-rose-950 text-rose-400 border border-rose-800 text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" /> Ochiq Vakant
                      </span>
                    )}
                    {v.status === 'e_konkurs' && (
                      <span className="bg-purple-950 text-purple-300 border border-purple-800 text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                        <Send className="w-3.5 h-3.5" /> E-Konkursda
                      </span>
                    )}
                    {v.status === 'jarayonda' && (
                      <span className="bg-amber-950 text-amber-400 border border-amber-800 text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" /> Tanlov Jarayonda
                      </span>
                    )}
                    {v.status === 'toldirilgan' && (
                      <span className="bg-emerald-950 text-emerald-400 border border-emerald-800 text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Toʻldirilgan
                      </span>
                    )}
                  </div>
                </div>

                {/* Details Box */}
                <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div>
                    <span className="text-slate-500 block text-[10px]">Boʻsh Dars Soati:</span>
                    <span className="text-rose-400 font-extrabold text-sm">{v.vacantHours} soat/hafta</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">Stavka Hisobi:</span>
                    <span className="text-emerald-400 font-extrabold text-sm">{v.rateEstimate}</span>
                  </div>
                </div>

                {/* Qualification Requirements */}
                <div className="text-xs space-y-1">
                  <span className="text-slate-400 font-bold block text-[11px]">Malaka va Sertifikat Talabi:</span>
                  <div className="bg-slate-950/60 border border-slate-800/80 p-2.5 rounded-lg text-slate-200">
                    {v.qualificationRequired}
                  </div>
                </div>

                {/* Description */}
                {v.description && (
                  <div className="text-[11px] text-slate-400 leading-relaxed italic">
                    "{v.description}"
                  </div>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="border-t border-slate-800 pt-3 flex items-center justify-between gap-2 mt-2">
                <div className="text-[10px] text-slate-500 font-mono">
                  E'lon: {v.postedDate}
                  {v.deadlineDate && ` • Muddat: ${v.deadlineDate}`}
                </div>

                <div className="flex items-center space-x-1.5">
                  {/* Status Toggle Dropdown */}
                  <select
                    value={v.status}
                    onChange={(e) => handleChangeStatus(v, e.target.value as any)}
                    className="bg-slate-950 border border-slate-800 text-slate-300 text-[11px] font-bold py-1 px-2 rounded-lg outline-none cursor-pointer"
                  >
                    <option value="ochiq">Ochiq</option>
                    <option value="e_konkurs">E-Konkurs</option>
                    <option value="jarayonda">Jarayonda</option>
                    <option value="toldirilgan">Toʻldirilgan</option>
                  </select>

                  <button
                    onClick={() => openFormModal(v)}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition cursor-pointer"
                    title="Tahrirlash"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => onDeleteVacancy(v.id)}
                    className="p-1.5 bg-rose-950/80 hover:bg-rose-900 text-rose-400 rounded-lg transition cursor-pointer border border-rose-800/50"
                    title="O'chirish"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filteredVacancies.length === 0 && (
          <div className="col-span-full bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h3 className="text-base font-bold text-white">Vakansiyalar Mavjud Emas</h3>
            <p className="text-xs max-w-md mx-auto leading-relaxed">
              Oʻquv rejadagi barcha dars soatlari oʻqituvchilarga toʻliq taqsimlangan. Agar dars taqsimotida oʻzgarish yuz bersa, vakansiyalar avtomatik paydo boʻladi.
            </p>
            {onNavigateToDistribution && (
              <button
                onClick={onNavigateToDistribution}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-xl inline-flex items-center gap-2 cursor-pointer mt-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Darslar Taqsimotiga Oʻtish</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* EDIT VACANCY MODAL */}
      {isAddModalOpen && editingVacancy && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-rose-400" />
                Vakansiya Ma'lumotlarini Tahrirlash
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveVacancy} className="space-y-4 text-xs">
              <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl space-y-1">
                <span className="text-[10px] text-slate-500 font-bold uppercase block">Avto-biriktirilgan Fan va Soat:</span>
                <div className="text-sm font-black text-white flex items-center justify-between">
                  <span>{editingVacancy.subjectName} ({editingVacancy.gradeRange})</span>
                  <span className="text-rose-400 font-mono">{editingVacancy.vacantHours} soat/hafta</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Malaka / Sertifikat Talabi *</label>
                <input
                  type="text"
                  value={formQualification}
                  onChange={(e) => setFormQualification(e.target.value)}
                  placeholder="Masalan: Oliy toifali / B2 yoki C1 sertifikatli"
                  className="w-full bg-slate-950 border border-slate-800 text-white p-2.5 rounded-xl outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Vakansiya Holati *</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 text-white p-2.5 rounded-xl outline-none focus:border-blue-500 font-bold cursor-pointer"
                  >
                    <option value="ochiq">Ochiq Vakant</option>
                    <option value="e_konkurs">E-Konkurs platformasida</option>
                    <option value="jarayonda">Tanlov Jarayonda</option>
                    <option value="toldirilgan">Toʻldirilgan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">Arizalar Muddati (Ixtiyoriy)</label>
                  <input
                    type="date"
                    value={formDeadline}
                    onChange={(e) => setFormDeadline(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-white p-2.5 rounded-xl outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Tavsif / Izoh</label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Qoʻshimcha ma'lumotlar va e-konkurs shartlari..."
                  className="w-full bg-slate-950 border border-slate-800 text-white p-2.5 rounded-xl outline-none focus:border-blue-500"
                />
              </div>

              <div className="border-t border-slate-800 pt-4 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl cursor-pointer"
                >
                  Saqlash
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINT REPORT MODAL (OFFICIAL XTB REPORT) */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white text-black rounded-2xl max-w-4xl w-full p-8 space-y-6 max-h-[90vh] overflow-y-auto print:p-0 print:max-w-none">
            {/* Header for XTB */}
            <div className="text-center space-y-2 border-b-2 border-black pb-4">
              <h2 className="text-lg font-black uppercase tracking-wide">
                MAKTABGARCHA VA MAKTAB TA'LIMI BO'LIMIGA
              </h2>
              <h3 className="text-sm font-extrabold uppercase text-slate-800">
                {currentSchool.name} BO'SH DARS SOATLARI VA VAKANSIYALAR HAQIDA MA'LUMOTNOMA
              </h3>
              <p className="text-xs text-slate-600 font-mono">
                Sana: {new Date().toLocaleDateString('uz-UZ')} | Region: {currentSchool.region}, {currentSchool.district}
              </p>
            </div>

            {/* Official Report Table */}
            <table className="w-full text-xs border-collapse border border-black">
              <thead>
                <tr className="bg-slate-100 font-bold uppercase text-[10px]">
                  <th className="border border-black p-2 text-center w-10">T/r</th>
                  <th className="border border-black p-2 text-left">Fan Nomi</th>
                  <th className="border border-black p-2 text-center">Sinflar</th>
                  <th className="border border-black p-2 text-center">Bo'sh Soat</th>
                  <th className="border border-black p-2 text-center">Stavka</th>
                  <th className="border border-black p-2 text-left">Talab va Sertifikat</th>
                  <th className="border border-black p-2 text-center">Holati</th>
                </tr>
              </thead>
              <tbody>
                {schoolVacancies.map((v, idx) => (
                  <tr key={v.id} className="border-b border-black text-slate-900">
                    <td className="border border-black p-2 text-center font-bold">{idx + 1}</td>
                    <td className="border border-black p-2 font-extrabold">{v.subjectName}</td>
                    <td className="border border-black p-2 text-center">{v.gradeRange}</td>
                    <td className="border border-black p-2 text-center font-bold font-mono">{v.vacantHours} h</td>
                    <td className="border border-black p-2 text-center font-mono">{(v.vacantHours / 18).toFixed(2)}</td>
                    <td className="border border-black p-2">{v.qualificationRequired}</td>
                    <td className="border border-black p-2 text-center font-bold uppercase text-[10px]">
                      {v.status === 'ochiq' && 'Ochiq Vakant'}
                      {v.status === 'e_konkurs' && 'E-Konkurs'}
                      {v.status === 'jarayonda' && 'Jarayonda'}
                      {v.status === 'toldirilgan' && 'To\'ldirilgan'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-between items-end pt-8 font-bold text-xs">
              <div>
                <div>Maktab Direktori: _____________________ {currentSchool.principalName}</div>
                <div className="text-[10px] text-slate-500 font-normal mt-1">M.O' (Muhr)</div>
              </div>
              <div className="text-right">
                <div>O'QUV ISHLARI BO'YICHA DIREKTOR O'RINBOSARI: _____________________</div>
              </div>
            </div>

            {/* Print Modal controls */}
            <div className="flex items-center justify-end space-x-3 border-t border-slate-200 pt-4 print:hidden">
              <button
                onClick={() => setIsPrintModalOpen(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl"
              >
                Yopish
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer shadow-md"
              >
                <Printer className="w-4 h-4" />
                <span>Chop Etish / PDF Saqlash</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
