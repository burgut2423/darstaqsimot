import React, { useState, useMemo } from 'react';
import {
  School,
  Teacher,
  SchoolClass,
  Subject,
  CurriculumPlanItem,
  WorkloadAllocation,
  DistributionSettings,
  WaivedHoursLog,
  User,
} from '../../types';
import {
  evaluateAllocationsSnapshot,
  getTeacherCategoryLabel,
} from '../../utils/distributionEngine';
import {
  exportDistributionToExcel,
  exportPrimaryOnlyToExcel,
  exportUpperOnlyToExcel,
  exportAllSchoolsMultiSheetExcel,
  exportWaivedHoursToExcel,
} from '../../utils/excelExporter';
import {
  FileDown,
  Printer,
  GraduationCap,
  Layers,
  Users,
  Building2,
  History,
  FileSpreadsheet,
  BookOpen,
} from 'lucide-react';

interface ReportsModuleProps {
  schools: School[];
  activeSchoolId: string;
  teachers: Teacher[];
  classes: SchoolClass[];
  subjects: Subject[];
  curriculumPlan: CurriculumPlanItem[];
  allocations: WorkloadAllocation[];
  waivedHours: WaivedHoursLog[];
  settingsMap: Record<string, DistributionSettings>;
  currentUser: User;
}

type ReportTab = 'primary_1_4' | 'upper_5_11' | 'all_teachers' | 'by_class' | 'waived' | 'all_schools';

export const ReportsModule: React.FC<ReportsModuleProps> = ({
  schools,
  activeSchoolId,
  teachers,
  classes,
  subjects,
  curriculumPlan,
  allocations,
  waivedHours,
  settingsMap,
  currentUser,
}) => {
  const isSuperAdmin = currentUser.role === 'super_admin';
  const [activeTab, setActiveTab] = useState<ReportTab>('primary_1_4');
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(activeSchoolId);

  const effectiveSchoolId = isSuperAdmin ? selectedSchoolId : activeSchoolId;
  const activeSchool = schools.find((s) => s.id === effectiveSchoolId) || schools[0];

  const getSchoolSettings = (schId: string): DistributionSettings =>
    settingsMap[schId] || {
      schoolId: schId,
      allow30HoursOverload: false,
      primaryMaxHours: 18,
      upperMaxHours: 20,
      customMaxHours: 30,
      autoPrioritizeScore: true,
    };

  const activeDist = useMemo(
    () =>
      evaluateAllocationsSnapshot(
        activeSchool.id,
        classes,
        subjects,
        teachers,
        curriculumPlan,
        getSchoolSettings(activeSchool.id),
        allocations
      ),
    [activeSchool.id, classes, subjects, teachers, curriculumPlan, settingsMap, allocations]
  );

  const schoolClasses = useMemo(
    () =>
      classes
        .filter((c) => c.schoolId === activeSchool.id)
        .sort((a, b) => (a.grade !== b.grade ? a.grade - b.grade : a.letter.localeCompare(b.letter))),
    [classes, activeSchool.id]
  );

  const schoolTeachers = useMemo(
    () => teachers.filter((t) => t.schoolId === activeSchool.id),
    [teachers, activeSchool.id]
  );

  const schoolWaived = useMemo(
    () => waivedHours.filter((w) => w.schoolId === activeSchool.id),
    [waivedHours, activeSchool.id]
  );

  const classGradeMap = useMemo(() => {
    const m = new Map<string, number>();
    schoolClasses.forEach((c) => m.set(c.id, c.grade));
    return m;
  }, [schoolClasses]);

  const primaryTeachersSummary = useMemo(
    () => activeDist.teacherSummary.filter((ts) => ts.primaryHours > 0 || ts.teacher.type === 'boshlangich'),
    [activeDist.teacherSummary]
  );

  const upperTeachersSummary = useMemo(
    () => activeDist.teacherSummary.filter((ts) => ts.upperHours > 0 || ts.teacher.type === 'yuqori'),
    [activeDist.teacherSummary]
  );

  const allSchoolsOverview = useMemo(() => {
    return schools.map((sch) => {
      const res = evaluateAllocationsSnapshot(
        sch.id,
        classes,
        subjects,
        teachers,
        curriculumPlan,
        getSchoolSettings(sch.id),
        allocations
      );
      const schClasses = classes.filter((c) => c.schoolId === sch.id);
      return {
        school: sch,
        primaryClasses: schClasses.filter((c) => c.grade <= 4).length,
        upperClasses: schClasses.filter((c) => c.grade >= 5).length,
        res,
      };
    });
  }, [schools, classes, subjects, teachers, curriculumPlan, settingsMap, allocations]);

  const getTeacherLevelDetails = (teacherId: string, level: '1-4' | '5-11') => {
    return activeDist.allocations
      .filter((a) => {
        if (a.teacherId !== teacherId) return false;
        const g = classGradeMap.get(a.classId) ?? 5;
        return level === '1-4' ? g <= 4 : g >= 5;
      })
      .map((a) => {
        const c = schoolClasses.find((cl) => cl.id === a.classId);
        const s = subjects.find((sb) => sb.id === a.subjectId);
        return `${c?.name} ${s?.name}${a.groupIndex ? ` (${a.groupIndex}-g)` : ''} [${a.hours}h]`;
      })
      .join(', ');
  };

  return (
    <div className="space-y-6">
      {/* Header & Comprehensive Export Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              <span>Hisobotlar va Rasmiy Tarifikatsiya Eksportlari</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              1-4 boshlangʻich, 5-11 yuqori sinflar, voz kechilgan soatlar va barcha maktablar kesimida Excel / PDF hisobotlar
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {isSuperAdmin && (
              <select
                value={effectiveSchoolId}
                onChange={(e) => setSelectedSchoolId(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold px-3 py-2 rounded-xl focus:outline-none focus:border-blue-500"
              >
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.number} — {s.name}
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => window.print()}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Chop Etish / PDF</span>
            </button>
          </div>
        </div>

        {/* Dedicated Export Buttons Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 print:hidden">
          <button
            onClick={() =>
              exportPrimaryOnlyToExcel(activeSchool.name, activeDist, schoolTeachers, schoolClasses, subjects)
            }
            className="bg-sky-600 hover:bg-sky-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
          >
            <FileDown className="w-4 h-4" />
            <span>1-4 Sinflar Alohida (.xlsx)</span>
          </button>

          <button
            onClick={() =>
              exportUpperOnlyToExcel(activeSchool.name, activeDist, schoolTeachers, schoolClasses, subjects)
            }
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
          >
            <FileDown className="w-4 h-4" />
            <span>5-11 Sinflar Alohida (.xlsx)</span>
          </button>

          <button
            onClick={() =>
              exportDistributionToExcel(
                activeSchool.name,
                activeDist,
                schoolTeachers,
                schoolClasses,
                subjects,
                schoolWaived
              )
            }
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
          >
            <FileDown className="w-4 h-4" />
            <span>Toʻliq Maktab Tarifikatsiya (8 varaq .xlsx)</span>
          </button>

          <button
            onClick={() =>
              exportWaivedHoursToExcel(activeSchool.name, schoolWaived, schoolTeachers, subjects, schoolClasses)
            }
            className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>Voz Kechilganlar (.xlsx)</span>
          </button>

          {isSuperAdmin && (
            <button
              onClick={() =>
                exportAllSchoolsMultiSheetExcel(
                  schools,
                  teachers,
                  classes,
                  subjects,
                  curriculumPlan,
                  allocations,
                  settingsMap,
                  waivedHours
                )
              }
              className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <Building2 className="w-4 h-4" />
              <span>Barcha Maktablar Multi-Sheet (.xlsx)</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 p-2 rounded-2xl shadow-xs print:hidden">
        {[
          { id: 'primary_1_4', label: '1-4 Boshlangʻich Soatlar', icon: GraduationCap },
          { id: 'upper_5_11', label: '5-11 Yuqori Soatlar', icon: Layers },
          { id: 'all_teachers', label: 'Barcha Oʻqituvchilar Tarifikatsiyasi', icon: Users },
          { id: 'by_class', label: 'Sinflar Kesimida', icon: BookOpen },
          { id: 'waived', label: 'Voz Kechilgan Soatlar', icon: History },
          ...(isSuperAdmin ? [{ id: 'all_schools', label: 'Barcha Maktablar', icon: Building2 }] : []),
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as ReportTab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                isActive ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 1-4 Primary Hours Table */}
      {activeTab === 'primary_1_4' && (
        <div className="bg-white border border-sky-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-4 bg-sky-50/70 border-b border-sky-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-sky-900">
                1-4 Sinflarda (Boshlangʻich) Dars Beruvchi Oʻqituvchilar Hisoboti
              </h3>
              <p className="text-[11px] text-sky-700">
                1.0 stavka = 18 soat • Taqsimlangan: {activeDist.stats.primaryAssignedHours} /{' '}
                {activeDist.stats.primaryRequiredHours} soat ({activeDist.stats.primaryAssignedPercentage}%)
              </p>
            </div>
            <span className="font-mono font-bold text-xs text-sky-800 bg-white px-3 py-1 rounded-lg border border-sky-200">
              {primaryTeachersSummary.length} nafar oʻqituvchi
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                  <th className="py-3 px-4">T/r</th>
                  <th className="py-3 px-4">Oʻqituvchi F.I.Sh.</th>
                  <th className="py-3 px-4">Toifa / Ball</th>
                  <th className="py-3 px-4 text-center">1-4 Soat</th>
                  <th className="py-3 px-4 text-center">1-4 Stavka (/18)</th>
                  <th className="py-3 px-4">1-4 Sinflar va Fanlar Tafsiloti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {primaryTeachersSummary.map((ts, idx) => (
                  <tr key={ts.teacher.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-4">
                      <div className="font-bold text-slate-900">
                        {ts.teacher.lastName} {ts.teacher.firstName} {ts.teacher.middleName}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {ts.teacher.type === 'boshlangich'
                          ? 'Boshlangʻich sinf oʻqituvchisi'
                          : 'Fan mutaxassisi (1-4 da ham dars beradi)'}
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-mono font-bold text-blue-700">{ts.teacher.totalScore}b</span> •{' '}
                      {getTeacherCategoryLabel(ts.teacher)}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono font-black text-sky-700">
                      {ts.primaryHours} soat
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono font-bold text-slate-700">
                      {ts.primaryStavka}
                    </td>
                    <td className="py-2.5 px-4 text-[11px] text-slate-600">
                      {getTeacherLevelDetails(ts.teacher.id, '1-4') || '1-4 sinflarda dars yoʻq'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: 5-11 Upper Hours Table */}
      {activeTab === 'upper_5_11' && (
        <div className="bg-white border border-indigo-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-4 bg-indigo-50/70 border-b border-indigo-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-indigo-900">
                5-11 Sinflarda (Yuqori Bosqich) Dars Beruvchi Oʻqituvchilar Hisoboti
              </h3>
              <p className="text-[11px] text-indigo-700">
                1.0 stavka = 20 soat • Taqsimlangan: {activeDist.stats.upperAssignedHours} /{' '}
                {activeDist.stats.upperRequiredHours} soat ({activeDist.stats.upperAssignedPercentage}%)
              </p>
            </div>
            <span className="font-mono font-bold text-xs text-indigo-800 bg-white px-3 py-1 rounded-lg border border-indigo-200">
              {upperTeachersSummary.length} nafar oʻqituvchi
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                  <th className="py-3 px-4">T/r</th>
                  <th className="py-3 px-4">Oʻqituvchi F.I.Sh.</th>
                  <th className="py-3 px-4">Toifa / Ball</th>
                  <th className="py-3 px-4 text-center">5-11 Soat</th>
                  <th className="py-3 px-4 text-center">5-11 Stavka (/20)</th>
                  <th className="py-3 px-4">5-11 Sinflar va Fanlar Tafsiloti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {upperTeachersSummary.map((ts, idx) => (
                  <tr key={ts.teacher.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-bold text-slate-900">
                      {ts.teacher.lastName} {ts.teacher.firstName} {ts.teacher.middleName}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-mono font-bold text-blue-700">{ts.teacher.totalScore}b</span> •{' '}
                      {getTeacherCategoryLabel(ts.teacher)}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono font-black text-indigo-700">
                      {ts.upperHours} soat
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono font-bold text-slate-700">
                      {ts.upperStavka}
                    </td>
                    <td className="py-2.5 px-4 text-[11px] text-slate-600">
                      {getTeacherLevelDetails(ts.teacher.id, '5-11') || '5-11 sinflarda dars yoʻq'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: All Teachers Full Tarification */}
      {activeTab === 'all_teachers' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {activeSchool.name} — Barcha Oʻqituvchilar Tarifikatsiyasi (1-4 va 5-11 Alohida Ustunlarda)
            </h3>
            <span className="font-mono text-xs text-slate-500">
              Jami: {activeDist.stats.totalAssignedHours} soat
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                  <th className="py-3 px-4">T/r</th>
                  <th className="py-3 px-4">F.I.Sh.</th>
                  <th className="py-3 px-4">Toifa</th>
                  <th className="py-3 px-4 text-center">3271 Ball</th>
                  <th className="py-3 px-4 text-center">1-4 Soat</th>
                  <th className="py-3 px-4 text-center">5-11 Soat</th>
                  <th className="py-3 px-4 text-center">Jami Soat</th>
                  <th className="py-3 px-4 text-center">Umumiy Stavka</th>
                  <th className="py-3 px-4 text-center">Holati</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeDist.teacherSummary.map((ts, idx) => (
                  <tr key={ts.teacher.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-bold text-slate-900">
                      {ts.teacher.lastName} {ts.teacher.firstName} {ts.teacher.middleName}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{getTeacherCategoryLabel(ts.teacher)}</td>
                    <td className="py-2.5 px-4 text-center font-mono font-bold text-blue-700">
                      {ts.teacher.totalScore}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono font-bold text-sky-700">
                      {ts.primaryHours}h
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono font-bold text-indigo-700">
                      {ts.upperHours}h
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono font-black text-emerald-700">
                      {ts.assignedHours}h
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono font-bold text-slate-800">
                      {ts.totalStavka}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          ts.status === 'optimal'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ts.status === 'ortiqcha'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {ts.status === 'optimal' ? 'Optimal' : ts.status === 'ortiqcha' ? 'Yuqori' : 'Kam'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: By Class */}
      {activeTab === 'by_class' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                  <th className="py-3 px-4">Sinf</th>
                  <th className="py-3 px-4">Bosqich</th>
                  <th className="py-3 px-4 text-center">Oʻquvchilar</th>
                  <th className="py-3 px-4 text-center">Jami Soat</th>
                  <th className="py-3 px-4 text-center">Taqsimlangan</th>
                  <th className="py-3 px-4 text-center">Vakant</th>
                  <th className="py-3 px-4 text-center">Qamrov</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schoolClasses.map((cls) => {
                  const cAllocs = activeDist.allocations.filter((a) => a.classId === cls.id);
                  const reqH = cAllocs.reduce((s, a) => s + a.hours, 0);
                  const assH = cAllocs.filter((a) => a.teacherId).reduce((s, a) => s + a.hours, 0);
                  const pct = reqH > 0 ? Math.round((assH / reqH) * 100) : 0;
                  return (
                    <tr key={cls.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-mono font-bold text-blue-700">{cls.name}</td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            cls.grade <= 4 ? 'bg-sky-100 text-sky-800' : 'bg-indigo-100 text-indigo-800'
                          }`}
                        >
                          {cls.grade <= 4 ? '1-4 Boshlangʻich' : '5-11 Yuqori'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-center font-mono">{cls.studentCount}</td>
                      <td className="py-2.5 px-4 text-center font-mono font-bold">{reqH}h</td>
                      <td className="py-2.5 px-4 text-center font-mono font-bold text-emerald-700">{assH}h</td>
                      <td className="py-2.5 px-4 text-center font-mono font-bold text-rose-600">
                        {reqH - assH}h
                      </td>
                      <td className="py-2.5 px-4 text-center font-mono font-bold">{pct}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: Waived Hours Report */}
      {activeTab === 'waived' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                  <th className="py-3 px-4">Sana</th>
                  <th className="py-3 px-4">Sinf / Bosqich</th>
                  <th className="py-3 px-4">Fan</th>
                  <th className="py-3 px-4 text-center">Soat</th>
                  <th className="py-3 px-4">Voz kechgan</th>
                  <th className="py-3 px-4">Qayta taqsimlangan</th>
                  <th className="py-3 px-4">Holati</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schoolWaived.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      Voz kechilgan soatlar mavjud emas.
                    </td>
                  </tr>
                ) : (
                  schoolWaived.map((w) => {
                    const c = schoolClasses.find((cl) => cl.id === w.classId);
                    const s = subjects.find((sb) => sb.id === w.subjectId);
                    const fromT = schoolTeachers.find((t) => t.id === w.teacherId);
                    const toT = schoolTeachers.find((t) => t.id === w.reassignedTeacherId);
                    return (
                      <tr key={w.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-mono text-slate-500">{w.date}</td>
                        <td className="py-2.5 px-4 font-bold text-slate-800">
                          {c?.name} ({c && c.grade <= 4 ? '1-4' : '5-11'})
                        </td>
                        <td className="py-2.5 px-4">{s?.name}</td>
                        <td className="py-2.5 px-4 text-center font-mono font-bold text-amber-700">
                          {w.hoursCount}h
                        </td>
                        <td className="py-2.5 px-4">
                          {fromT ? `${fromT.lastName} ${fromT.firstName}` : '-'}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-emerald-700">
                          {toT ? `${toT.lastName} ${toT.firstName}` : w.status === 'vakansiya' ? 'Vakansiya' : 'Kutilmoqda'}
                        </td>
                        <td className="py-2.5 px-4">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {w.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: All Schools Overview (Super Admin) */}
      {activeTab === 'all_schools' && isSuperAdmin && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                  <th className="py-3 px-4">Maktab</th>
                  <th className="py-3 px-4 text-center">1-4 / 5-11 Sinflar</th>
                  <th className="py-3 px-4 text-center">Oʻqituvchilar</th>
                  <th className="py-3 px-4 text-center">1-4 Soat</th>
                  <th className="py-3 px-4 text-center">5-11 Soat</th>
                  <th className="py-3 px-4 text-center">Vakant Soat</th>
                  <th className="py-3 px-4 text-center">Qamrov</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allSchoolsOverview.map(({ school, primaryClasses, upperClasses, res }) => (
                  <tr key={school.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{school.name}</div>
                      <div className="text-[10px] text-slate-500">
                        {school.region}, {school.district}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono">
                      <span className="text-sky-700 font-bold">{primaryClasses}</span> /{' '}
                      <span className="text-indigo-700 font-bold">{upperClasses}</span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold">
                      {res.stats.teachersCount}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-sky-700">
                      {res.stats.primaryAssignedHours} / {res.stats.primaryRequiredHours}h
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-indigo-700">
                      {res.stats.upperAssignedHours} / {res.stats.upperRequiredHours}h
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-rose-600">
                      {res.stats.totalUnassignedHours}h
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-black text-emerald-700">
                      {res.stats.assignedPercentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
