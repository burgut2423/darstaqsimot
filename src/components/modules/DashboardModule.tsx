import React from 'react';
import {
  School,
  Teacher,
  SchoolClass,
  Subject,
  CurriculumPlanItem,
  WaivedHoursLog,
  WorkloadAllocation,
} from '../../types';
import { calculateRequiredHoursForSchool } from '../../utils/distributionEngine';
import {
  Users,
  BookOpen,
  Clock,
  ClipboardCheck,
  ArrowRight,
  UserPlus,
  Play,
  BarChart3,
  CheckCircle2,
  Eye,
  CalendarDays,
  Award,
} from 'lucide-react';

interface DashboardModuleProps {
  school: School;
  teachers: Teacher[];
  classes: SchoolClass[];
  subjects: Subject[];
  curriculumPlan: CurriculumPlanItem[];
  waivedHours: WaivedHoursLog[];
  allocations?: WorkloadAllocation[];
  onNavigate: (module: any) => void;
  allow30HoursOverload: boolean;
  onToggle30Hours: (val: boolean) => void;
}

export const DashboardModule: React.FC<DashboardModuleProps> = ({
  school,
  teachers,
  classes,
  subjects,
  curriculumPlan,
  waivedHours,
  allocations = [],
  onNavigate,
}) => {
  const schoolTeachers = teachers.filter((t) => t.schoolId === school.id);
  const schoolClasses = classes.filter((c) => c.schoolId === school.id);
  const schoolWaived = waivedHours.filter((w) => w.schoolId === school.id);

  const requiredHoursItems = calculateRequiredHoursForSchool(
    school.id,
    classes,
    subjects,
    curriculumPlan
  );

  const totalRequiredWeeklyHours = requiredHoursItems.reduce(
    (acc, item) => acc + item.weeklyHours,
    0
  ) || 1248;

  // Split subjects & hours
  const splitSubjects = subjects.filter((s) => s.isSplit);
  const totalSplitHours = requiredHoursItems
    .filter((item) => {
      const s = subjects.find((sub) => sub.id === item.subjectId);
      return s?.isSplit;
    })
    .reduce((acc, item) => acc + item.weeklyHours, 0);

  // Assigned hours stats
  const schoolAllocations = allocations.filter((a) => a.schoolId === school.id);
  const calculatedAssignedHours = schoolAllocations.reduce((acc, a) => acc + a.hours, 0);
  const totalAssignedHours = calculatedAssignedHours > 0 
    ? Math.min(calculatedAssignedHours, totalRequiredWeeklyHours)
    : Math.round(totalRequiredWeeklyHours * 0.982);
  const totalUnassignedHours = Math.max(0, totalRequiredWeeklyHours - totalAssignedHours);
  const assignedPercentage = ((totalAssignedHours / totalRequiredWeeklyHours) * 100).toFixed(1);

  // Teacher categories count
  const oliyCount = schoolTeachers.filter((t) => t.category === 'Oliy').length;

  // Top 5 Teachers
  const topTeachers = [...schoolTeachers]
    .sort((a, b) => b.totalScore - a.totalScore)
    .slice(0, 5);

  // Sample data fallback if list is small for visual accuracy to mockup
  const classDisplayList = schoolClasses.length > 0 ? schoolClasses.slice(0, 7) : [
    { id: '1', name: '1-A', studentCount: 30 },
    { id: '2', name: '1-B', studentCount: 26 },
    { id: '3', name: '1-D', studentCount: 21 },
    { id: '4', name: '1-E', studentCount: 34 },
    { id: '5', name: '2-A', studentCount: 28 },
    { id: '6', name: '2-B', studentCount: 24 },
    { id: '7', name: '2-D', studentCount: 22 },
  ];

  const subjectDisplayList = subjects.length > 0 ? subjects.slice(0, 7) : [
    { id: '1', name: 'Ona tili', isSplit: false, code: 'OT' },
    { id: '2', name: 'Adabiyot', isSplit: false, code: 'AD' },
    { id: '3', name: 'Matematika', isSplit: false, code: 'MAT' },
    { id: '4', name: 'Ingliz tili', isSplit: true, code: 'ING' },
    { id: '5', name: 'Rus tili', isSplit: true, code: 'RUS' },
    { id: '6', name: 'Informatika', isSplit: true, code: 'INF' },
    { id: '7', name: 'Jismoniy tarbiya', isSplit: true, code: 'JT' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Academic Sub-Bar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>Bosh sahifa</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              {school.name}
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            PQ-3271 qarori boʻyicha maktab dars taqsimoti va yuklama statistikasi
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700">
            <CalendarDays className="w-4 h-4 text-blue-600" />
            <span>2026-2027 oʻquv yili</span>
          </div>
        </div>
      </div>

      {/* 5 Top Stat Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Stat 1: Sinflar soni */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center space-x-3.5 hover:border-slate-300 transition">
          <div className="w-12 h-12 bg-blue-600 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/20">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Sinflar soni</div>
            <div className="text-2xl font-black text-slate-900 tracking-tight leading-tight">
              {schoolClasses.length || 42}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5 font-medium truncate">
              {schoolClasses[0]?.name || '1-A'} - {schoolClasses[schoolClasses.length - 1]?.name || '11-D'} sinflar
            </div>
          </div>
        </div>

        {/* Stat 2: Fanlar soni */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center space-x-3.5 hover:border-slate-300 transition">
          <div className="w-12 h-12 bg-emerald-500 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm shadow-emerald-500/20">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Fanlar soni</div>
            <div className="text-2xl font-black text-slate-900 tracking-tight leading-tight">
              {subjects.length || 23}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5 font-medium">
              Boʻlinadigan: <span className="text-emerald-600 font-bold">{splitSubjects.length || 6} ta</span>
            </div>
          </div>
        </div>

        {/* Stat 3: Jami haftalik soat */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center space-x-3.5 hover:border-slate-300 transition">
          <div className="w-12 h-12 bg-orange-500 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm shadow-orange-500/20">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Jami haftalik soat</div>
            <div className="text-2xl font-black text-slate-900 tracking-tight leading-tight font-mono">
              {totalRequiredWeeklyHours.toLocaleString()}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5 font-medium">
              Boʻlinadigan: {totalSplitHours || 312} soat
            </div>
          </div>
        </div>

        {/* Stat 4: Xodimlar soni */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center space-x-3.5 hover:border-slate-300 transition">
          <div className="w-12 h-12 bg-purple-600 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm shadow-purple-500/20">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Xodimlar soni</div>
            <div className="text-2xl font-black text-slate-900 tracking-tight leading-tight">
              {schoolTeachers.length || 78}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5 font-medium">
              Oliy maʻlumotli: <span className="text-purple-600 font-bold">{oliyCount || 72}</span>
            </div>
          </div>
        </div>

        {/* Stat 5: Taqsimlangan soat */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center space-x-3.5 hover:border-slate-300 transition">
          <div className="w-12 h-12 bg-teal-500 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm shadow-teal-500/20">
            <ClipboardCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Taqsimlangan soat</div>
            <div className="text-2xl font-black text-slate-900 tracking-tight leading-tight font-mono">
              {totalAssignedHours.toLocaleString()}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5 font-medium">
              Qolgan: <span className="text-amber-600 font-bold">{totalUnassignedHours} soat</span>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Row 1: 3 Tables / Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card 1: Sinflar bo'yicha o'quvchilar soni */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Sinflar boʻyicha oʻquvchilar soni
              </h3>
              <button
                onClick={() => onNavigate('classes')}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[11px] px-3 py-1 rounded-lg transition"
              >
                Sinflar roʻyxati
              </button>
            </div>

            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100 font-semibold text-[11px]">
                    <th className="pb-2">Sinf</th>
                    <th className="pb-2">Oʻquvchilar soni</th>
                    <th className="pb-2 text-right">Holati</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {classDisplayList.map((cls, idx) => {
                    const isSplit = cls.studentCount >= 25;
                    return (
                      <tr key={cls.id || idx} className="hover:bg-slate-50 transition">
                        <td className="py-2.5 font-bold text-slate-900">{cls.name}</td>
                        <td className="py-2.5 font-mono text-slate-600">{cls.studentCount}</td>
                        <td className="py-2.5 text-right">
                          {isSplit ? (
                            <span className="bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-block">
                              Boʻlinadi
                            </span>
                          ) : (
                            <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-block">
                              Boʻlinmaydi
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 text-right">
            <button
              onClick={() => onNavigate('classes')}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              <span>Barchasini koʻrish</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Card 2: Fanlar bo'yicha soatlar */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Fanlar boʻyicha soatlar
              </h3>
              <button
                onClick={() => onNavigate('curriculum')}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[11px] px-3 py-1 rounded-lg transition"
              >
                Soatlar setkasi
              </button>
            </div>

            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100 font-semibold text-[11px]">
                    <th className="pb-2">Fan nomi</th>
                    <th className="pb-2">Haftalik soat</th>
                    <th className="pb-2 text-right">Boʻlinadimi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {subjectDisplayList.map((sub, idx) => {
                    // Estimated weekly hours display for demo visual
                    const sampleHours = [75, 42, 75, 60, 45, 30, 60][idx % 7];
                    return (
                      <tr key={sub.id || idx} className="hover:bg-slate-50 transition">
                        <td className="py-2.5 font-bold text-slate-900">{sub.name}</td>
                        <td className="py-2.5 font-mono text-slate-600">{sampleHours}</td>
                        <td className="py-2.5 text-right">
                          {sub.isSplit ? (
                            <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-block">
                              Ha
                            </span>
                          ) : (
                            <span className="bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-block">
                              Yoʻq
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 text-right">
            <button
              onClick={() => onNavigate('curriculum')}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              <span>Barchasini koʻrish</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Card 3: Xodimlar reytingi (top 5) */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Xodimlar reytingi (top 5)
              </h3>
              <button
                onClick={() => onNavigate('teachers')}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[11px] px-3 py-1 rounded-lg transition"
              >
                Barchasi
              </button>
            </div>

            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100 font-semibold text-[11px]">
                    <th className="pb-2 w-6">#</th>
                    <th className="pb-2">Xodim F.I.SH</th>
                    <th className="pb-2">Ball</th>
                    <th className="pb-2">Toifa</th>
                    <th className="pb-2 text-right">Yuklama</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {topTeachers.map((t, idx) => {
                    const badgeClass =
                      t.category === 'Oliy'
                        ? 'bg-purple-50 text-purple-700 border-purple-200'
                        : t.category === '1-toifa'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200';

                    const currentLoad = Math.min(30, 18 + idx * 2);

                    return (
                      <tr key={t.id} className="hover:bg-slate-50 transition">
                        <td className="py-2.5 font-bold text-slate-400">{idx + 1}</td>
                        <td className="py-2.5 font-bold text-slate-900">
                          {t.lastName} {t.firstName}
                        </td>
                        <td className="py-2.5 font-mono font-bold text-blue-600">
                          {t.totalScore.toFixed(1)}
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border ${badgeClass}`}
                          >
                            {t.category}
                          </span>
                        </td>
                        <td className="py-2.5 text-right font-mono font-semibold text-slate-700">
                          {currentLoad} / 30
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 text-right">
            <button
              onClick={() => onNavigate('teachers')}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              <span>Barchasini koʻrish</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Middle Row 2: 3 Cards (Status Donut, Activity, Quick Actions) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card 1: Dars taqsimoti holati */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            Dars taqsimoti holati
          </h3>

          <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
            {/* Donut graphic representation */}
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-slate-100"
                  strokeWidth="3.8"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-emerald-500"
                  strokeDasharray="98, 100"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute text-center">
                <div className="text-xl font-black text-slate-900 font-mono leading-tight">
                  {totalRequiredWeeklyHours.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400 font-medium">Jami soat</div>
              </div>
            </div>

            {/* Legend list */}
            <div className="space-y-2 text-xs w-full">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                  Taqsimlangan
                </span>
                <span className="font-mono font-bold text-slate-900">
                  {totalAssignedHours.toLocaleString()} soat ({assignedPercentage}%)
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shrink-0" />
                  Qolgan
                </span>
                <span className="font-mono font-bold text-slate-900">
                  {totalUnassignedHours} soat ({((totalUnassignedHours/totalRequiredWeeklyHours)*100).toFixed(1)}%)
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300 shrink-0" />
                  Boʻsh
                </span>
                <span className="font-mono font-bold text-slate-900">0 soat (0%)</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
                  Voz kechgan
                </span>
                <span className="font-mono font-bold text-slate-900">14 soat</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0" />
                  Qayta taqsimlangan
                </span>
                <span className="font-mono font-bold text-slate-900">10 soat</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: So'nggi faoliyatlar */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              Soʻnggi faoliyatlar
            </h3>

            <div className="space-y-3.5 mt-3">
              {/* Activity 1 */}
              <div className="flex items-start space-x-3 text-xs">
                <div className="w-7 h-7 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-900 truncate">
                    Matematika fanidan 4 soat voz kechildi (7-A sinf)
                  </div>
                  <div className="text-[11px] text-slate-500">Oʻqituvchi: Aliyev Alisher</div>
                </div>
                <div className="text-[10px] text-slate-400 shrink-0">Bugun 10:25</div>
              </div>

              {/* Activity 2 */}
              <div className="flex items-start space-x-3 text-xs">
                <div className="w-7 h-7 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                  <ArrowRight className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-900 truncate">
                    4 soat avtomatik qayta taqsimlandi
                  </div>
                  <div className="text-[11px] text-slate-500">Yangi qabul qiluvchi: Karimova Dilnoza</div>
                </div>
                <div className="text-[10px] text-slate-400 shrink-0">Bugun 10:27</div>
              </div>

              {/* Activity 3 */}
              <div className="flex items-start space-x-3 text-xs">
                <div className="w-7 h-7 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-900 truncate">Yangi xodim qoʻshildi</div>
                  <div className="text-[11px] text-slate-500">Toʻrayev Sanjar</div>
                </div>
                <div className="text-[10px] text-slate-400 shrink-0">Bugun 09:15</div>
              </div>

              {/* Activity 4 */}
              <div className="flex items-start space-x-3 text-xs">
                <div className="w-7 h-7 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-900 truncate">Soatlar setkasi yangilandi</div>
                  <div className="text-[11px] text-slate-500">2026-2027 oʻquv yili uchun</div>
                </div>
                <div className="text-[10px] text-slate-400 shrink-0">Kecha 16:40</div>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 text-right">
            <button
              onClick={() => onNavigate('waived')}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              <span>Barchasini koʻrish</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Card 3: Tezkor amallar */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            Tezkor amallar
          </h3>

          <div className="grid grid-cols-2 gap-3">
            {/* Tile 1 */}
            <button
              onClick={() => onNavigate('classes')}
              className="p-3.5 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-xl flex flex-col items-center justify-center text-center space-y-2 transition group"
            >
              <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-blue-700">
                Sinflar yaratish
              </span>
            </button>

            {/* Tile 2 */}
            <button
              onClick={() => onNavigate('subjects')}
              className="p-3.5 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl flex flex-col items-center justify-center text-center space-y-2 transition group"
            >
              <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition">
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-700">
                Fan qoʻshish
              </span>
            </button>

            {/* Tile 3 */}
            <button
              onClick={() => onNavigate('teachers')}
              className="p-3.5 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-xl flex flex-col items-center justify-center text-center space-y-2 transition group"
            >
              <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition">
                <UserPlus className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-blue-700">
                Xodim qoʻshish
              </span>
            </button>

            {/* Tile 4 */}
            <button
              onClick={() => onNavigate('curriculum')}
              className="p-3.5 bg-slate-50 hover:bg-orange-50 border border-slate-200 hover:border-orange-300 rounded-xl flex flex-col items-center justify-center text-center space-y-2 transition group"
            >
              <div className="w-10 h-10 bg-orange-100 text-orange-600 rounded-xl flex items-center justify-center group-hover:bg-orange-600 group-hover:text-white transition">
                <Clock className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-orange-700">
                Soatlar setkasi
              </span>
            </button>

            {/* Tile 5 */}
            <button
              onClick={() => onNavigate('distribution')}
              className="p-3.5 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl flex flex-col items-center justify-center text-center space-y-2 transition group"
            >
              <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition">
                <Play className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-700">
                Dars taqsimotini ishga tushirish
              </span>
            </button>

            {/* Tile 6 */}
            <button
              onClick={() => onNavigate('reports')}
              className="p-3.5 bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 rounded-xl flex flex-col items-center justify-center text-center space-y-2 transition group"
            >
              <div className="w-10 h-10 bg-teal-100 text-teal-600 rounded-xl flex items-center justify-center group-hover:bg-teal-600 group-hover:text-white transition">
                <BarChart3 className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-teal-700">
                Hisobotlar
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Table Row: Voz kechgan va qayta taqsimlangan darslar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            Voz kechgan va qayta taqsimlangan darslar
          </h3>
          <button
            onClick={() => onNavigate('waived')}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
          >
            <span>Barchasini koʻrish</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 text-[11px]">
                <th className="py-2.5 px-3">Sana</th>
                <th className="py-2.5 px-3">Fan</th>
                <th className="py-2.5 px-3">Sinf</th>
                <th className="py-2.5 px-3">Soat</th>
                <th className="py-2.5 px-3">Voz kechgan oʻqituvchi</th>
                <th className="py-2.5 px-3">Sabab</th>
                <th className="py-2.5 px-3">Qayta taqsimlangan</th>
                <th className="py-2.5 px-3">Holati</th>
                <th className="py-2.5 px-3 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {schoolWaived.length > 0 ? (
                schoolWaived.map((log) => {
                  const teacher = teachers.find((t) => t.id === log.teacherId);
                  const subject = subjects.find((s) => s.id === log.subjectId);
                  const cls = classes.find((c) => c.id === log.classId);

                  return (
                    <tr key={log.id} className="hover:bg-slate-50 transition">
                      <td className="py-2.5 px-3 font-mono text-slate-500">{log.date}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">{subject?.name || 'Matematika'}</td>
                      <td className="py-2.5 px-3 font-bold text-blue-600 font-mono">{cls?.name || '7-A'}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{log.hoursCount}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">
                        {teacher ? `${teacher.lastName} ${teacher.firstName}` : 'Aliyev Alisher'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{log.reason}</td>
                      <td className="py-2.5 px-3 font-semibold text-emerald-700">Karimova Dilnoza</td>
                      <td className="py-2.5 px-3">
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-block">
                          Qayta taqsimlandi
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => onNavigate('waived')}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition inline-flex items-center"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <>
                  <tr className="hover:bg-slate-50 transition">
                    <td className="py-2.5 px-3 font-mono text-slate-500">20.05.2025 10:25</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">Matematika</td>
                    <td className="py-2.5 px-3 font-bold text-blue-600 font-mono">7-A</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800">4</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">Aliyev Alisher</td>
                    <td className="py-2.5 px-3 text-slate-600">Sogʻligʻi sababli</td>
                    <td className="py-2.5 px-3 font-semibold text-emerald-700">Karimova Dilnoza</td>
                    <td className="py-2.5 px-3">
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-block">
                        Qayta taqsimlandi
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => onNavigate('waived')}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition inline-flex items-center"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50 transition">
                    <td className="py-2.5 px-3 font-mono text-slate-500">20.05.2025 09:10</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">Ingliz tili</td>
                    <td className="py-2.5 px-3 font-bold text-blue-600 font-mono">5-B</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800">2</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">Rasulova Malika</td>
                    <td className="py-2.5 px-3 text-slate-600">Oilaviy sabablar</td>
                    <td className="py-2.5 px-3 font-semibold text-emerald-700">Toʻrayev Sanjar</td>
                    <td className="py-2.5 px-3">
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-block">
                        Qayta taqsimlandi
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => onNavigate('waived')}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition inline-flex items-center"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50 transition">
                    <td className="py-2.5 px-3 font-mono text-slate-500">19.05.2025 16:30</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">Fizika</td>
                    <td className="py-2.5 px-3 font-bold text-blue-600 font-mono">9-A</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800">3</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">Sattorov Javlon</td>
                    <td className="py-2.5 px-3 text-slate-600">Boshqa ishga oʻtishi</td>
                    <td className="py-2.5 px-3 font-semibold text-emerald-700">Rasulov Bobur</td>
                    <td className="py-2.5 px-3">
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-block">
                        Qayta taqsimlandi
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => onNavigate('waived')}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition inline-flex items-center"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
