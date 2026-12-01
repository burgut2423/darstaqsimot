import React, { useMemo } from 'react';
import {
  School,
  Teacher,
  SchoolClass,
  Subject,
  WorkloadAllocation,
  WaivedHoursLog,
  CurriculumPlanItem,
  DistributionSettings,
  ModuleKey,
} from '../../types';
import {
  evaluateAllocationsSnapshot,
  getTeacherCategoryLabel,
} from '../../utils/distributionEngine';
import {
  Users,
  BookOpen,
  Clock,
  Award,
  TrendingUp,
  History,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  GraduationCap,
  Layers,
  Zap,
} from 'lucide-react';

interface DashboardModuleProps {
  school: School;
  teachers: Teacher[];
  classes: SchoolClass[];
  subjects: Subject[];
  curriculumPlan: CurriculumPlanItem[];
  allocations: WorkloadAllocation[];
  waivedHours: WaivedHoursLog[];
  settings: DistributionSettings;
  onNavigate: (mod: ModuleKey) => void;
  onToggle30Hours: (val: boolean) => void;
}

export const DashboardModule: React.FC<DashboardModuleProps> = ({
  school,
  teachers,
  classes,
  subjects,
  curriculumPlan,
  allocations,
  waivedHours,
  settings,
  onNavigate,
  onToggle30Hours,
}) => {
  const schoolTeachers = useMemo(
    () => teachers.filter((t) => t.schoolId === school.id),
    [teachers, school.id]
  );

  const schoolClasses = useMemo(
    () => classes.filter((c) => c.schoolId === school.id),
    [classes, school.id]
  );

  const schoolWaived = useMemo(
    () => waivedHours.filter((w) => w.schoolId === school.id),
    [waivedHours, school.id]
  );

  const distSnapshot = useMemo(
    () =>
      evaluateAllocationsSnapshot(
        school.id,
        classes,
        subjects,
        teachers,
        curriculumPlan,
        settings,
        allocations
      ),
    [school.id, classes, subjects, teachers, curriculumPlan, settings, allocations]
  );

  const { stats } = distSnapshot;

  const primaryClassCount = schoolClasses.filter((c) => c.grade <= 4).length;
  const upperClassCount = schoolClasses.filter((c) => c.grade >= 5).length;

  const pendingWaived = schoolWaived.filter((w) => w.status === 'kutilmoqda');
  const redistributedWaived = schoolWaived.filter((w) => w.status === 'qayta_taqsimlangan');
  const totalWaivedHours = schoolWaived.reduce((s, w) => s + w.hoursCount, 0);
  const reassignedWaivedHours = redistributedWaived.reduce((s, w) => s + w.hoursCount, 0);

  // Top 5 teachers by PQ-3271 score with real live hours
  const topTeachers = distSnapshot.teacherSummary.slice(0, 6);

  // Category distribution from real teachers
  const categoryStats = useMemo(() => {
    const counts = { Oliy: 0, Birinchi: 0, Ikkinchi: 0, Mutaxassis: 0 };
    schoolTeachers.forEach((t) => {
      const lbl = getTeacherCategoryLabel(t).toLowerCase();
      if (lbl.includes('oliy')) counts.Oliy++;
      else if (lbl.includes('1-') || lbl.includes('birinchi')) counts.Birinchi++;
      else if (lbl.includes('2-') || lbl.includes('ikkinchi')) counts.Ikkinchi++;
      else counts.Mutaxassis++;
    });
    return counts;
  }, [schoolTeachers]);

  // Split subjects count (real isSplitted property!)
  const splitSubjectsCount = subjects.filter((s) => s.isSplitted).length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner + Quick Actions */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
            PQ-3271 &amp; VMQ-823 Tahliliy Boshqaruv Paneli
          </span>
          <h1 className="text-xl font-black text-slate-900 mt-0.5">{school.name}</h1>
          <p className="text-xs text-slate-500 mt-1">
            {school.region}, {school.district} • Direktor: <strong>{school.principalName}</strong> •{' '}
            {schoolClasses.length} ta sinf ({primaryClassCount} boshlangʻich, {upperClassCount} yuqori)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.allow30HoursOverload}
              onChange={(e) => onToggle30Hours(e.target.checked)}
              className="w-4 h-4 accent-blue-600 rounded"
            />
            <span>1.5 Stavka (27h/30h)</span>
          </label>

          <button
            onClick={() => onNavigate('distribution')}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
          >
            <span>Dars Taqsimotiga Oʻtish</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Top 4 Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Jami Dars Soatlari</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 mt-2">
            {stats.totalAssignedHours}{' '}
            <span className="text-xs font-sans text-slate-400">/ {stats.totalRequiredHours} soat</span>
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-1">
            Qamrov: {stats.assignedPercentage}% • Vakant: {stats.totalUnassignedHours} soat
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Pedagog Xodimlar</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 mt-2">
            {stats.teachersCount} <span className="text-xs font-sans text-slate-400">nafar</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            1-4 sinf: <strong className="text-sky-700">{stats.primaryTeachersCount}</strong> • 5-11 sinf:{' '}
            <strong className="text-indigo-700">{stats.upperTeachersCount}</strong>
          </div>
        </div>

        <div
          onClick={() => onNavigate('waived')}
          className="bg-white border border-amber-200 hover:border-amber-400 rounded-2xl p-4 shadow-xs cursor-pointer transition"
        >
          <div className="flex items-center justify-between text-xs font-bold text-amber-700">
            <span>Voz Kechilgan Soatlar</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black font-mono text-amber-700 mt-2">
            {totalWaivedHours} <span className="text-xs font-sans text-slate-500">soat</span>
          </div>
          <div className="text-[11px] text-slate-600 mt-1">
            Qayta taqsimlandi: <strong className="text-emerald-700">{reassignedWaivedHours}h</strong> •
            Kutilmoqda: <strong className="text-amber-700">{pendingWaived.length} ta</strong>
          </div>
        </div>

        <div
          onClick={() => onNavigate('vacancies')}
          className="bg-white border border-slate-200 hover:border-rose-300 rounded-2xl p-4 shadow-xs cursor-pointer transition"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Ochiq Vakant Soatlar</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black font-mono text-rose-600 mt-2">
            {stats.totalUnassignedHours} <span className="text-xs font-sans text-slate-400">soat</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {distSnapshot.unassignedItems.length} ta fan/guruh • {splitSubjectsCount} ta boʻlinadigan fan
          </div>
        </div>
      </div>

      {/* Prominent Separate 1-4 (Primary) vs 5-11 (Upper) Comparison Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1-4 Boshlang'ich */}
        <div className="bg-white border border-sky-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-sky-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">1-4 Sinflar (Boshlangʻich Taʼlim)</h3>
                <p className="text-[11px] text-slate-500">
                  1.0 stavka = 18 soat • Maksimal 1.5 stavka = 27 soat
                </p>
              </div>
            </div>
            <span className="font-mono font-black text-lg text-sky-700">
              {stats.primaryAssignedPercentage}%
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-sky-50/70 rounded-xl p-3 border border-sky-100">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Sinflar</div>
              <div className="text-lg font-black font-mono text-slate-900 mt-0.5">{primaryClassCount}</div>
            </div>
            <div className="bg-sky-50/70 rounded-xl p-3 border border-sky-100">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Taqsimlangan</div>
              <div className="text-lg font-black font-mono text-sky-700 mt-0.5">
                {stats.primaryAssignedHours}h
              </div>
            </div>
            <div className="bg-sky-50/70 rounded-xl p-3 border border-sky-100">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Vakant</div>
              <div className="text-lg font-black font-mono text-rose-600 mt-0.5">
                {stats.primaryUnassignedHours}h
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded-full transition-all"
                style={{ width: `${stats.primaryAssignedPercentage}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Jami ehtiyoj: {stats.primaryRequiredHours} soat</span>
              <span>Boshlangʻich oʻqituvchilar: {stats.primaryTeachersCount} nafar</span>
            </div>
          </div>
        </div>

        {/* 5-11 Yuqori */}
        <div className="bg-white border border-indigo-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-indigo-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">5-11 Sinflar (Yuqori Bosqich)</h3>
                <p className="text-[11px] text-slate-500">
                  1.0 stavka = 20 soat • Maksimal 1.5 stavka = 30 soat
                </p>
              </div>
            </div>
            <span className="font-mono font-black text-lg text-indigo-700">
              {stats.upperAssignedPercentage}%
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-indigo-50/70 rounded-xl p-3 border border-indigo-100">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Sinflar</div>
              <div className="text-lg font-black font-mono text-slate-900 mt-0.5">{upperClassCount}</div>
            </div>
            <div className="bg-indigo-50/70 rounded-xl p-3 border border-indigo-100">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Taqsimlangan</div>
              <div className="text-lg font-black font-mono text-indigo-700 mt-0.5">
                {stats.upperAssignedHours}h
              </div>
            </div>
            <div className="bg-indigo-50/70 rounded-xl p-3 border border-indigo-100">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Vakant</div>
              <div className="text-lg font-black font-mono text-rose-600 mt-0.5">
                {stats.upperUnassignedHours}h
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all"
                style={{ width: `${stats.upperAssignedPercentage}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Jami ehtiyoj: {stats.upperRequiredHours} soat</span>
              <span>Fan oʻqituvchilari: {stats.upperTeachersCount} nafar</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Top PQ-3271 Teachers + Real Waived Activity & Category Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Top Teachers Leaderboard */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              <span>PQ-3271 Reytingi Yetakchi Oʻqituvchilari (Jonli Yuklama)</span>
            </h3>
            <button
              onClick={() => onNavigate('teachers')}
              className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
            >
              Barchasini koʻrish →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                  <th className="py-2 px-3">#</th>
                  <th className="py-2 px-3">Oʻqituvchi</th>
                  <th className="py-2 px-3">Toifa</th>
                  <th className="py-2 px-3 text-center">3271 Ball</th>
                  <th className="py-2 px-3 text-center">1-4 Soat</th>
                  <th className="py-2 px-3 text-center">5-11 Soat</th>
                  <th className="py-2 px-3 text-center">Jami / Stavka</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topTeachers.map((ts, idx) => (
                  <tr key={ts.teacher.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">
                        {ts.teacher.lastName} {ts.teacher.firstName}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {ts.teacher.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori (5-11)'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                        {getTeacherCategoryLabel(ts.teacher)}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-black text-blue-700">
                      {ts.teacher.totalScore}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-sky-700">
                      {ts.primaryHours}h
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-indigo-700">
                      {ts.upperHours}h
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-700">
                      {ts.assignedHours}h ({ts.totalStavka})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Qualification Breakdown + Real Waived Activity */}
        <div className="space-y-6">
          {/* Malaka Toifalari */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>Malaka Toifalari Tarkibi</span>
            </h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <div className="text-[10px] font-bold text-emerald-700 uppercase">Oliy toifa</div>
                <div className="text-xl font-black font-mono text-emerald-800">{categoryStats.Oliy}</div>
              </div>
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                <div className="text-[10px] font-bold text-blue-700 uppercase">1-toifa</div>
                <div className="text-xl font-black font-mono text-blue-800">{categoryStats.Birinchi}</div>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                <div className="text-[10px] font-bold text-amber-700 uppercase">2-toifa</div>
                <div className="text-xl font-black font-mono text-amber-800">{categoryStats.Ikkinchi}</div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-[10px] font-bold text-slate-600 uppercase">Mutaxassis</div>
                <div className="text-xl font-black font-mono text-slate-800">{categoryStats.Mutaxassis}</div>
              </div>
            </div>
          </div>

          {/* Real Waived Activity Feed */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <History className="w-4 h-4 text-amber-600" />
                <span>Soʻnggi Voz Kechilgan Soatlar</span>
              </h3>
              <button
                onClick={() => onNavigate('waived')}
                className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
              >
                Boshqarish →
              </button>
            </div>

            {schoolWaived.length === 0 ? (
              <div className="text-xs text-slate-400 p-4 text-center bg-slate-50 rounded-xl">
                Voz kechilgan soatlar qayd etilmagan.
              </div>
            ) : (
              <div className="space-y-2">
                {schoolWaived.slice(0, 4).map((w) => {
                  const cls = schoolClasses.find((c) => c.id === w.classId);
                  const subj = subjects.find((s) => s.id === w.subjectId);
                  const fromT = schoolTeachers.find((t) => t.id === w.teacherId);
                  const toT = schoolTeachers.find((t) => t.id === w.reassignedTeacherId);
                  return (
                    <div
                      key={w.id}
                      className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-800">
                        <span>
                          {cls?.name} • {subj?.name} ({w.hoursCount}h)
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] ${
                            w.status === 'qayta_taqsimlangan'
                              ? 'bg-emerald-100 text-emerald-800'
                              : w.status === 'vakansiya'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {w.status === 'qayta_taqsimlangan'
                            ? 'Qayta taqsimlangan'
                            : w.status === 'vakansiya'
                            ? 'Vakansiya'
                            : 'Kutilmoqda'}
                        </span>
                      </div>
                      <div className="text-slate-500">
                        {fromT ? `${fromT.lastName} ${fromT.firstName.charAt(0)}.` : '-'}{' '}
                        {toT ? `→ ${toT.lastName} ${toT.firstName.charAt(0)}.` : '→ Avto-taqsimot kutilmoqda'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
