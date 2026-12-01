import React, { useState, useEffect, useMemo } from 'react';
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
import { evaluateAllocationsSnapshot } from '../../utils/distributionEngine';
import { exportVacanciesToExcel } from '../../utils/excelExporter';
import {
  Briefcase,
  Search,
  Printer,
  Sparkles,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Send,
  Edit,
  X,
  Building2,
  BookOpen,
  FileDown,
} from 'lucide-react';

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
  onSaveVacancy: (vacancy: Vacancy) => void;
  onDeleteVacancy: (id: string) => void;
  onNavigateToDistribution?: () => void;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'warning') => void;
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
  onSaveVacancy,
  onNavigateToDistribution,
  onNotify,
}) => {
  const canEdit = currentUser.role !== 'viewer';
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(activeSchoolId);

  useEffect(() => {
    setSelectedSchoolId(activeSchoolId);
  }, [activeSchoolId]);

  const effectiveSchoolId =
    currentUser.role === 'super_admin' ? selectedSchoolId : activeSchoolId;

  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | '1-4' | '5-11'>('all');
  const [statusFilter, setStatusFilter] = useState<
    'barchasi' | 'ochiq' | 'e_konkurs' | 'jarayonda' | 'toldirilgan'
  >('barchasi');

  const [editingVacancy, setEditingVacancy] = useState<Vacancy | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const [formQualification, setFormQualification] = useState('');
  const [formStatus, setFormStatus] = useState<Vacancy['status']>('ochiq');
  const [formDeadline, setFormDeadline] = useState('');
  const [formDescription, setFormDescription] = useState('');

  const currentSchool = schools.find((s) => s.id === effectiveSchoolId) || schools[0];

  const schoolSettings = settings[effectiveSchoolId] || {
    schoolId: effectiveSchoolId,
    allow30HoursOverload: false,
    primaryMaxHours: 18,
    upperMaxHours: 20,
    customMaxHours: 30,
    autoPrioritizeScore: true,
  };

  // Honest snapshot evaluation (reflects exact unassigned hours from live distribution!)
  const distResult = useMemo(
    () =>
      evaluateAllocationsSnapshot(
        effectiveSchoolId,
        classes,
        subjects,
        teachers,
        curriculum,
        schoolSettings,
        allocations
      ),
    [effectiveSchoolId, classes, subjects, teachers, curriculum, schoolSettings, allocations]
  );

  // Group unassigned items by (subjectId + level: 1-4 vs 5-11) so 1-4 & 5-11 vacancies stay cleanly separated!
  const schoolVacancies: Vacancy[] = useMemo(() => {
    const map = new Map<
      string,
      { subject: Subject; isPrimary: boolean; hours: number; grades: Set<number> }
    >();

    distResult.unassignedItems.forEach((item) => {
      const subj = subjects.find((s) => s.id === item.subjectId);
      if (!subj) return;
      const key = `${item.subjectId}_${item.isPrimaryGrade ? '1-4' : '5-11'}`;
      const existing = map.get(key) || {
        subject: subj,
        isPrimary: item.isPrimaryGrade,
        hours: 0,
        grades: new Set<number>(),
      };
      existing.hours += item.weeklyHours;
      existing.grades.add(item.grade);
      map.set(key, existing);
    });

    return Array.from(map.entries()).map(([key, data]) => {
      const gradeRange = data.isPrimary ? '1-4 sinflar' : '5-11 sinflar';
      const autoId = `vac-auto-${effectiveSchoolId}-${key}`;
      const saved = vacancies.find(
        (v) =>
          v.id === autoId ||
          (v.schoolId === effectiveSchoolId &&
            v.subjectId === data.subject.id &&
            v.gradeRange === gradeRange)
      );
      const divisor = data.isPrimary ? 18 : 20;
      const rateEstimate = `${(data.hours / divisor).toFixed(2)} stavka (${data.hours} soat)`;

      return {
        id: saved?.id || autoId,
        schoolId: effectiveSchoolId,
        subjectId: data.subject.id,
        subjectName: data.subject.name,
        gradeRange,
        vacantHours: data.hours,
        qualificationRequired:
          saved?.qualificationRequired || 'Oliy maʼlumotli / Malaka toifali oʻqituvchi',
        status: saved?.status || 'ochiq',
        rateEstimate,
        postedDate: saved?.postedDate || new Date().toISOString().split('T')[0],
        deadlineDate: saved?.deadlineDate || '',
        description:
          saved?.description ||
          'PQ-3271 dars taqsimotidan soʻng avtomatik aniqlangan boʻsh dars soatlari.',
        autoDetected: true,
      };
    });
  }, [distResult.unassignedItems, subjects, vacancies, effectiveSchoolId]);

  const filteredVacancies = schoolVacancies.filter((v) => {
    const matchesSearch =
      v.subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.qualificationRequired.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'barchasi' || v.status === statusFilter;
    const isPrimary = v.gradeRange.includes('1-4');
    const matchesLevel =
      levelFilter === 'all' || (levelFilter === '1-4' ? isPrimary : !isPrimary);
    return matchesSearch && matchesStatus && matchesLevel;
  });

  const openEditModal = (v: Vacancy) => {
    setEditingVacancy(v);
    setFormQualification(v.qualificationRequired);
    setFormStatus(v.status);
    setFormDeadline(v.deadlineDate || '');
    setFormDescription(v.description || '');
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVacancy) return;
    onSaveVacancy({
      ...editingVacancy,
      qualificationRequired: formQualification,
      status: formStatus,
      deadlineDate: formDeadline,
      description: formDescription,
    });
    setEditingVacancy(null);
    onNotify?.('Vakansiya holati va maʼlumotlari saqlandi.', 'success');
  };

  const totalVacantHours = schoolVacancies.reduce(
    (sum, v) => sum + (v.status !== 'toldirilgan' ? v.vacantHours : 0),
    0
  );
  const primaryVacantHours = schoolVacancies
    .filter((v) => v.gradeRange.includes('1-4'))
    .reduce((sum, v) => sum + v.vacantHours, 0);
  const upperVacantHours = schoolVacancies
    .filter((v) => !v.gradeRange.includes('1-4'))
    .reduce((sum, v) => sum + v.vacantHours, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-rose-600" />
            <span>Vakansiyalar va Boʻsh Dars Soatlari (1-4 &amp; 5-11 Alohida)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Taqsimot va voz kechilgan soatlardan avtomatik aniqlanadigan vakant oʻrinlar — {currentSchool.name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentUser.role === 'super_admin' && (
            <select
              value={effectiveSchoolId}
              onChange={(e) => setSelectedSchoolId(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold py-2 px-3 rounded-xl focus:outline-none focus:border-blue-500"
            >
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.number} — {s.name}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={() => exportVacanciesToExcel(currentSchool.name, filteredVacancies)}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <FileDown className="w-4 h-4" />
            <span>Excel (.xlsx)</span>
          </button>

          <button
            onClick={() => setIsPrintModalOpen(true)}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>XTB Maʼlumotnoma</span>
          </button>

          {onNavigateToDistribution && (
            <button
              onClick={onNavigateToDistribution}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Taqsimotga Oʻtish</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-rose-200 p-4 rounded-2xl shadow-xs">
          <div className="text-[11px] font-bold text-rose-700 uppercase">Jami Boʻsh Soat</div>
          <div className="text-2xl font-black font-mono text-rose-600 mt-1">{totalVacantHours} soat</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{schoolVacancies.length} ta vakant yoʻnalish</div>
        </div>
        <div className="bg-white border border-sky-200 p-4 rounded-2xl shadow-xs">
          <div className="text-[11px] font-bold text-sky-700 uppercase">1-4 Sinf Vakant</div>
          <div className="text-2xl font-black font-mono text-sky-700 mt-1">{primaryVacantHours} soat</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {(primaryVacantHours / 18).toFixed(2)} stavka (/18)
          </div>
        </div>
        <div className="bg-white border border-indigo-200 p-4 rounded-2xl shadow-xs">
          <div className="text-[11px] font-bold text-indigo-700 uppercase">5-11 Sinf Vakant</div>
          <div className="text-2xl font-black font-mono text-indigo-700 mt-1">{upperVacantHours} soat</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {(upperVacantHours / 20).toFixed(2)} stavka (/20)
          </div>
        </div>
        <div className="bg-white border border-purple-200 p-4 rounded-2xl shadow-xs">
          <div className="text-[11px] font-bold text-purple-700 uppercase">E-Konkurs / Jarayonda</div>
          <div className="text-2xl font-black font-mono text-purple-700 mt-1">
            {schoolVacancies.filter((v) => v.status === 'e_konkurs' || v.status === 'jarayonda').length} ta
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Ish.mehnat.uz / suhbat bosqichi</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 p-3.5 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Fan nomi yoki malaka talabi boʻyicha..."
            className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-xs rounded-xl pl-9 pr-4 py-2 outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-slate-100 border border-slate-200 rounded-xl p-0.5 text-xs font-bold">
            {(['all', '1-4', '5-11'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1 rounded-lg cursor-pointer transition ${
                  levelFilter === lvl ? 'bg-blue-600 text-white' : 'text-slate-600'
                }`}
              >
                {lvl === 'all' ? 'Barchasi' : `${lvl} Sinf`}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold px-3 py-1.5 rounded-xl"
          >
            <option value="barchasi">Barcha holatlar</option>
            <option value="ochiq">Ochiq</option>
            <option value="e_konkurs">E-Konkurs</option>
            <option value="jarayonda">Jarayonda</option>
            <option value="toldirilgan">Toʻldirilgan</option>
          </select>
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredVacancies.length === 0 ? (
          <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h3 className="font-bold text-slate-900">Ochiq vakansiyalar topilmadi!</h3>
            <p className="text-xs text-slate-500">
              Barcha dars soatlari oʻqituvchilarga taqsimlangan yoki filtrga mos yozuv mavjud emas.
            </p>
          </div>
        ) : (
          filteredVacancies.map((v) => {
            const isPrimary = v.gradeRange.includes('1-4');
            return (
              <div
                key={v.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                          <BookOpen className="w-4 h-4 text-blue-600" />
                          <span>{v.subjectName}</span>
                        </h3>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            isPrimary
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}
                        >
                          {v.gradeRange}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">{v.qualificationRequired}</p>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border shrink-0 flex items-center gap-1 ${
                        v.status === 'ochiq'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : v.status === 'e_konkurs'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : v.status === 'jarayonda'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {v.status === 'ochiq' && <AlertTriangle className="w-3 h-3" />}
                      {v.status === 'e_konkurs' && <Send className="w-3 h-3" />}
                      {v.status === 'jarayonda' && <Clock className="w-3 h-3" />}
                      {v.status === 'toldirilgan' && <CheckCircle2 className="w-3 h-3" />}
                      <span>
                        {v.status === 'ochiq'
                          ? 'Ochiq'
                          : v.status === 'e_konkurs'
                          ? 'E-Konkurs'
                          : v.status === 'jarayonda'
                          ? 'Jarayonda'
                          : 'Toʻldirilgan'}
                      </span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-slate-500 block font-sans">Boʻsh soat:</span>
                      <strong className="text-rose-600">{v.vacantHours} soat/hafta</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block font-sans">Stavka:</span>
                      <strong className="text-emerald-700">{v.rateEstimate}</strong>
                    </div>
                  </div>

                  {v.description && (
                    <p className="text-[11px] text-slate-500 italic">"{v.description}"</p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="font-mono text-slate-400">
                    {v.postedDate}
                    {v.deadlineDate ? ` • Muddat: ${v.deadlineDate}` : ''}
                  </span>

                  {canEdit && (
                    <div className="flex items-center gap-1.5">
                      <select
                        value={v.status}
                        onChange={(e) => {
                          onSaveVacancy({ ...v, status: e.target.value as Vacancy['status'] });
                          onNotify?.('Vakansiya holati yangilandi.', 'info');
                        }}
                        className="bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-bold py-1 px-2 rounded-lg cursor-pointer"
                      >
                        <option value="ochiq">Ochiq</option>
                        <option value="e_konkurs">E-Konkurs</option>
                        <option value="jarayonda">Jarayonda</option>
                        <option value="toldirilgan">Toʻldirilgan</option>
                      </select>
                      <button
                        onClick={() => openEditModal(v)}
                        className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Edit Modal */}
      {editingVacancy && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Vakansiyani Tahrirlash</h3>
              <button
                onClick={() => setEditingVacancy(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 font-bold text-slate-800">
                {editingVacancy.subjectName} ({editingVacancy.gradeRange}) — {editingVacancy.vacantHours} soat
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Malaka talabi</label>
                <input
                  type="text"
                  required
                  value={formQualification}
                  onChange={(e) => setFormQualification(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Holati</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as Vacancy['status'])}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                  >
                    <option value="ochiq">Ochiq</option>
                    <option value="e_konkurs">E-Konkurs</option>
                    <option value="jarayonda">Jarayonda</option>
                    <option value="toldirilgan">Toʻldirilgan</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Muddat</label>
                  <input
                    type="date"
                    value={formDeadline}
                    onChange={(e) => setFormDeadline(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tavsif</label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingVacancy(null)}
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

      {/* Print Modal */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white text-black rounded-2xl max-w-4xl w-full p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="text-center border-b-2 border-slate-900 pb-4">
              <h2 className="text-base font-black uppercase">
                {currentSchool.name} — BOʻSH DARS SOATLARI VA VAKANSIYALAR MAʼLUMOTNOMASI
              </h2>
              <p className="text-xs text-slate-600 font-mono mt-1">
                Sana: {new Date().toLocaleDateString('uz-UZ')} | {currentSchool.region}, {currentSchool.district}
              </p>
            </div>

            <table className="w-full text-xs border-collapse border border-slate-900">
              <thead>
                <tr className="bg-slate-100 font-bold">
                  <th className="border border-slate-900 p-2">T/r</th>
                  <th className="border border-slate-900 p-2">Fan</th>
                  <th className="border border-slate-900 p-2">Bosqich</th>
                  <th className="border border-slate-900 p-2">Soat</th>
                  <th className="border border-slate-900 p-2">Stavka</th>
                  <th className="border border-slate-900 p-2">Talab</th>
                </tr>
              </thead>
              <tbody>
                {schoolVacancies.map((v, i) => (
                  <tr key={v.id}>
                    <td className="border border-slate-900 p-2 text-center">{i + 1}</td>
                    <td className="border border-slate-900 p-2 font-bold">{v.subjectName}</td>
                    <td className="border border-slate-900 p-2 text-center">{v.gradeRange}</td>
                    <td className="border border-slate-900 p-2 text-center font-mono">{v.vacantHours}h</td>
                    <td className="border border-slate-900 p-2 text-center font-mono">{v.rateEstimate}</td>
                    <td className="border border-slate-900 p-2">{v.qualificationRequired}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end gap-2 print:hidden pt-3 border-t border-slate-200">
              <button
                onClick={() => setIsPrintModalOpen(false)}
                className="px-4 py-2 bg-slate-100 rounded-xl text-xs font-bold cursor-pointer"
              >
                Yopish
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Chop Etish</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
