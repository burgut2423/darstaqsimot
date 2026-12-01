import React, { useState, useMemo } from 'react';
import {
  SchoolClass,
  Subject,
  Teacher,
  CurriculumPlanItem,
  WorkloadAllocation,
  DistributionSettings,
  WaivedHoursLog,
  User,
} from '../../types';
import {
  autoDistributeWorkload,
  evaluateAllocationsSnapshot,
  getTeacherCategoryLabel,
  isPrimaryCoreSubjectName,
} from '../../utils/distributionEngine';
import {
  exportDistributionToExcel,
  exportPrimaryOnlyToExcel,
  exportUpperOnlyToExcel,
} from '../../utils/excelExporter';
import {
  Play,
  FileDown,
  Printer,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Unlock,
  Layers,
  Users,
  GraduationCap,
  BookOpen,
  X,
  RotateCcw,
} from 'lucide-react';

interface DistributionModuleProps {
  schoolId: string;
  schoolName: string;
  classes: SchoolClass[];
  subjects: Subject[];
  teachers: Teacher[];
  curriculumPlan: CurriculumPlanItem[];
  currentAllocations: WorkloadAllocation[];
  waivedHours: WaivedHoursLog[];
  settings: DistributionSettings;
  currentUser: User;
  onUpdateSettings: (newSettings: DistributionSettings) => void;
  onSaveAllocations: (allocations: WorkloadAllocation[]) => void;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export const DistributionModule: React.FC<DistributionModuleProps> = ({
  schoolId,
  schoolName,
  classes,
  subjects,
  teachers,
  curriculumPlan,
  currentAllocations,
  waivedHours,
  settings,
  currentUser,
  onUpdateSettings,
  onSaveAllocations,
  onNotify,
}) => {
  const canEdit = currentUser.role !== 'viewer';

  const [activeTab, setActiveTab] = useState<'matrix' | 'teachers' | 'vacancies'>('matrix');
  const [levelFilter, setLevelFilter] = useState<'all' | '1-4' | '5-11'>('all');
  const [searchTeacher, setSearchTeacher] = useState('');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const schoolClasses = useMemo(
    () =>
      classes
        .filter((c) => c.schoolId === schoolId)
        .sort((a, b) => (a.grade !== b.grade ? a.grade - b.grade : a.letter.localeCompare(b.letter))),
    [classes, schoolId]
  );

  const schoolTeachers = useMemo(
    () => teachers.filter((t) => t.schoolId === schoolId),
    [teachers, schoolId]
  );

  const schoolWaived = useMemo(
    () => waivedHours.filter((w) => w.schoolId === schoolId),
    [waivedHours, schoolId]
  );

  // Honest snapshot evaluation (NEVER overwrites user's cleared or manual allocations!)
  const distResult = useMemo(
    () =>
      evaluateAllocationsSnapshot(
        schoolId,
        classes,
        subjects,
        teachers,
        curriculumPlan,
        settings,
        currentAllocations
      ),
    [schoolId, classes, subjects, teachers, curriculumPlan, settings, currentAllocations]
  );

  // Run Auto-Distribution (preserving locked items)
  const handleRunAutoDistribution = (resetLocks = false) => {
    const baseAllocs = resetLocks
      ? []
      : currentAllocations.filter((a) => a.schoolId === schoolId);

    const freshResult = autoDistributeWorkload(
      schoolId,
      classes,
      subjects,
      teachers,
      curriculumPlan,
      settings,
      baseAllocs
    );

    const otherSchoolsAllocs = currentAllocations.filter((a) => a.schoolId !== schoolId);
    onSaveAllocations([...otherSchoolsAllocs, ...freshResult.allocations]);
    onNotify?.(
      resetLocks
        ? `Toʻliq PQ-3271 qayta taqsimot bajarildi (${freshResult.stats.assignedPercentage}% qamrov).`
        : `PQ-3271 avtomatik taqsimot yangilandi (qulflangan soatlar saqlab qolindi, ${freshResult.stats.assignedPercentage}% qamrov).`,
      'success'
    );
  };

  const handleToggle30Hours = () => {
    const updatedSettings: DistributionSettings = {
      ...settings,
      allow30HoursOverload: !settings.allow30HoursOverload,
    };
    onUpdateSettings(updatedSettings);

    // Re-run distribution for unlocked items with the new limit
    const freshResult = autoDistributeWorkload(
      schoolId,
      classes,
      subjects,
      teachers,
      curriculumPlan,
      updatedSettings,
      currentAllocations.filter((a) => a.schoolId === schoolId)
    );
    const otherSchoolsAllocs = currentAllocations.filter((a) => a.schoolId !== schoolId);
    onSaveAllocations([...otherSchoolsAllocs, ...freshResult.allocations]);
    onNotify?.(
      updatedSettings.allow30HoursOverload
        ? '1.5 stavka (1-4: 27h / 5-11: 30h) rejimi yoqildi va taqsimot qayta hisoblandi.'
        : '1.0 stavka (1-4: 18h / 5-11: 20h) standart meʼyor rejimi yoqildi.',
      'info'
    );
  };

  // Manual teacher override on a single slot
  const handleManualOverride = (
    classId: string,
    subjectId: string,
    groupIndex: number,
    newTeacherId: string
  ) => {
    const tId = newTeacherId === '' ? null : newTeacherId;
    const otherSchoolsAllocs = currentAllocations.filter((a) => a.schoolId !== schoolId);
    const updatedSchoolAllocs = distResult.allocations.map((a) => {
      if (a.classId === classId && a.subjectId === subjectId && a.groupIndex === groupIndex) {
        return {
          ...a,
          teacherId: tId,
          isAutoAssigned: false,
          isLocked: Boolean(tId),
        };
      }
      return a;
    });

    onSaveAllocations([...otherSchoolsAllocs, ...updatedSchoolAllocs]);
  };

  // Toggle lock/unlock on a single slot
  const handleToggleLock = (classId: string, subjectId: string, groupIndex: number) => {
    const otherSchoolsAllocs = currentAllocations.filter((a) => a.schoolId !== schoolId);
    const updatedSchoolAllocs = distResult.allocations.map((a) => {
      if (a.classId === classId && a.subjectId === subjectId && a.groupIndex === groupIndex) {
        return { ...a, isLocked: !a.isLocked };
      }
      return a;
    });
    onSaveAllocations([...otherSchoolsAllocs, ...updatedSchoolAllocs]);
  };

  // Clear all assignments for this school
  const handleClearSchoolDistribution = () => {
    const otherSchoolsAllocs = currentAllocations.filter((a) => a.schoolId !== schoolId);
    onSaveAllocations(otherSchoolsAllocs);
    onNotify?.('Joriy maktab taqsimoti tozalandi. Avto-taqsimlash tugmasi orqali qayta yarating.', 'warning');
  };

  // Filtered classes for Matrix tab
  const visibleClasses = useMemo(() => {
    return schoolClasses.filter((c) => {
      if (levelFilter === '1-4') return c.grade <= 4;
      if (levelFilter === '5-11') return c.grade >= 5;
      return true;
    });
  }, [schoolClasses, levelFilter]);

  // Filtered teachers for Teachers tab
  const visibleTeacherSummary = useMemo(() => {
    return distResult.teacherSummary.filter((ts) => {
      if (levelFilter === '1-4' && ts.primaryHours === 0 && ts.teacher.type !== 'boshlangich') {
        return false;
      }
      if (levelFilter === '5-11' && ts.upperHours === 0 && ts.teacher.type !== 'yuqori') {
        return false;
      }
      if (searchTeacher.trim()) {
        const full = `${ts.teacher.lastName} ${ts.teacher.firstName} ${ts.teacher.middleName}`.toLowerCase();
        if (!full.includes(searchTeacher.toLowerCase())) return false;
      }
      return true;
    });
  }, [distResult.teacherSummary, levelFilter, searchTeacher]);

  // Filtered vacancies
  const visibleUnassigned = useMemo(() => {
    return distResult.unassignedItems.filter((u) => {
      if (levelFilter === '1-4') return u.isPrimaryGrade;
      if (levelFilter === '5-11') return !u.isPrimaryGrade;
      return true;
    });
  }, [distResult.unassignedItems, levelFilter]);

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-600" />
              <span>PQ-3271 Avtomatik Dars Taqsimoti — {schoolName}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              1-4 sinflar (18h/27h) va 5-11 sinflar (20h/30h) alohida meʼyor va PQ-3271 ustuvorligi boʻyicha taqsimlanadi
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canEdit && (
              <>
                <button
                  onClick={() => handleRunAutoDistribution(false)}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>PQ-3271 Avto-Taqsimlash</span>
                </button>

                <button
                  onClick={() => handleRunAutoDistribution(true)}
                  title="Barcha qulflarni ochib, noldan PQ-3271 bo'yicha qayta taqsimlash"
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-semibold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Noldan Qayta Hisoblash</span>
                </button>

                <button
                  onClick={handleClearSchoolDistribution}
                  className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Tozalash</span>
                </button>
              </>
            )}

            <button
              onClick={() => setIsPrintModalOpen(true)}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              <span>Chop Etish</span>
            </button>
          </div>
        </div>

        {/* Second Row: 30h Toggle + Dedicated Excel Export Buttons */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <label className="inline-flex items-center gap-3 bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl cursor-pointer select-none">
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={settings.allow30HoursOverload}
              onChange={handleToggle30Hours}
              className="w-4 h-4 accent-blue-600 rounded"
            />
            <div className="text-xs">
              <span className="font-bold text-slate-900">1.5 Stavka Rejimi:</span>{' '}
              <span className="text-slate-600">
                1-4 sinf <strong>27 soatgacha</strong>, 5-11 sinf <strong>30 soatgacha</strong> toʻldirish
              </span>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                settings.allow30HoursOverload
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {settings.allow30HoursOverload ? 'YOQILGAN' : '1.0 STAVKA'}
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() =>
                exportPrimaryOnlyToExcel(schoolName, distResult, schoolTeachers, schoolClasses, subjects)
              }
              className="bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>1-4 Alohida (.xlsx)</span>
            </button>

            <button
              onClick={() =>
                exportUpperOnlyToExcel(schoolName, distResult, schoolTeachers, schoolClasses, subjects)
              }
              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>5-11 Alohida (.xlsx)</span>
            </button>

            <button
              onClick={() =>
                exportDistributionToExcel(
                  schoolName,
                  distResult,
                  schoolTeachers,
                  schoolClasses,
                  subjects,
                  schoolWaived
                )
              }
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Toʻliq Tarifikatsiya (8 varaq .xlsx)</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3 Separate KPI Summary Cards: 1-4 Primary, 5-11 Upper, Overall */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1-4 Sinflar */}
        <div className="bg-white border border-sky-200 rounded-2xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-sky-700 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4" />
              <span>1-4 Sinflar (Boshlangʻich)</span>
            </span>
            <span className="text-[11px] font-mono font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-lg border border-sky-200">
              {distResult.stats.primaryAssignedPercentage}%
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-black font-mono text-slate-900">
              {distResult.stats.primaryAssignedHours}{' '}
              <span className="text-xs font-sans text-slate-400">
                / {distResult.stats.primaryRequiredHours} soat
              </span>
            </div>
            <span className="text-xs font-semibold text-rose-600">
              Vakant: {distResult.stats.primaryUnassignedHours}h
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-500 rounded-full transition-all"
              style={{ width: `${distResult.stats.primaryAssignedPercentage}%` }}
            />
          </div>
          <div className="text-[11px] text-slate-500 flex justify-between">
            <span>Oʻqituvchilar: {distResult.stats.primaryTeachersCount} nafar</span>
            <span>Meʼyor: 18h / maks 27h</span>
          </div>
        </div>

        {/* 5-11 Sinflar */}
        <div className="bg-white border border-indigo-200 rounded-2xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-700 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" />
              <span>5-11 Sinflar (Yuqori)</span>
            </span>
            <span className="text-[11px] font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-200">
              {distResult.stats.upperAssignedPercentage}%
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-black font-mono text-slate-900">
              {distResult.stats.upperAssignedHours}{' '}
              <span className="text-xs font-sans text-slate-400">
                / {distResult.stats.upperRequiredHours} soat
              </span>
            </div>
            <span className="text-xs font-semibold text-rose-600">
              Vakant: {distResult.stats.upperUnassignedHours}h
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all"
              style={{ width: `${distResult.stats.upperAssignedPercentage}%` }}
            />
          </div>
          <div className="text-[11px] text-slate-500 flex justify-between">
            <span>Oʻqituvchilar: {distResult.stats.upperTeachersCount} nafar</span>
            <span>Meʼyor: 20h / maks 30h</span>
          </div>
        </div>

        {/* Umumiy Jami */}
        <div className="bg-white border border-emerald-200 rounded-2xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Umumiy Maktab Qamrovi</span>
            </span>
            <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
              {distResult.stats.assignedPercentage}%
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-black font-mono text-emerald-700">
              {distResult.stats.totalAssignedHours}{' '}
              <span className="text-xs font-sans text-slate-400">
                / {distResult.stats.totalRequiredHours} soat
              </span>
            </div>
            <span className="text-xs font-semibold text-rose-600">
              Vakant: {distResult.stats.totalUnassignedHours}h
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all"
              style={{ width: `${distResult.stats.assignedPercentage}%` }}
            />
          </div>
          <div className="text-[11px] text-slate-500 flex justify-between">
            <span>Jami sinflar: {schoolClasses.length} ta</span>
            <span>Jami pedagoglar: {distResult.stats.teachersCount} nafar</span>
          </div>
        </div>
      </div>

      {/* Tabs + Level Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'matrix'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Sinflar &amp; Fanlar Matritsasi</span>
          </button>

          <button
            onClick={() => setActiveTab('teachers')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'teachers'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Oʻqituvchilar Yuklamasi ({distResult.teacherSummary.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('vacancies')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'vacancies'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Taqsimlanmagan ({distResult.unassignedItems.length})</span>
          </button>
        </div>

        {/* 1-4 / 5-11 Level Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'teachers' && (
            <input
              type="text"
              value={searchTeacher}
              onChange={(e) => setSearchTeacher(e.target.value)}
              placeholder="O'qituvchi qidirish..."
              className="bg-slate-50 border border-slate-200 text-xs px-3 py-1.5 rounded-xl focus:outline-none focus:border-blue-500"
            />
          )}

          <div className="inline-flex bg-slate-100 border border-slate-200 rounded-xl p-0.5 text-xs font-bold">
            <button
              onClick={() => setLevelFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                levelFilter === 'all' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Barchasi
            </button>
            <button
              onClick={() => setLevelFilter('1-4')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                levelFilter === '1-4' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              1-4 Sinflar
            </button>
            <button
              onClick={() => setLevelFilter('5-11')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                levelFilter === '5-11' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              5-11 Sinflar
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: Matrix (Classes -> Subjects) */}
      {activeTab === 'matrix' && (
        <div className="space-y-4">
          {visibleClasses.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-400 text-sm">
              Tanlangan bosqichda sinflar mavjud emas.
            </div>
          ) : (
            visibleClasses.map((cls) => {
              const isPrimary = cls.grade <= 4;
              const classAllocs = distResult.allocations.filter((a) => a.classId === cls.id);
              const totalClassHours = classAllocs.reduce((sum, a) => sum + a.hours, 0);
              const assignedClassHours = classAllocs
                .filter((a) => a.teacherId)
                .reduce((sum, a) => sum + a.hours, 0);

              return (
                <div
                  key={cls.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`font-mono font-black text-base px-3 py-1 rounded-xl border ${
                          isPrimary
                            ? 'bg-sky-50 text-sky-800 border-sky-200'
                            : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                        }`}
                      >
                        {cls.name} sinfi
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                        {isPrimary ? '1-4 Boshlangʻich' : '5-11 Yuqori'}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {cls.studentCount} oʻquvchi • {cls.shift}-smena
                      </span>
                    </div>

                    <div className="text-xs font-mono">
                      <span className="font-bold text-emerald-700">{assignedClassHours}</span> /{' '}
                      <span className="text-slate-600">{totalClassHours} soat</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {classAllocs.map((alloc) => {
                      const subj = subjects.find((s) => s.id === alloc.subjectId);
                      const isCorePrimary = subj
                        ? isPrimaryCoreSubjectName(cls.grade, subj.name)
                        : false;

                      // Eligible teachers dropdown list
                      const compatibleTeachers = schoolTeachers.filter((t) => {
                        if (isPrimary) {
                          if (isCorePrimary) {
                            return t.type === 'boshlangich' || t.canTakePrimaryClasses;
                          }
                          return (
                            t.subjectIds.includes(alloc.subjectId) ||
                            (t.dualQualification &&
                              t.dualQualificationSubjectIds?.includes(alloc.subjectId))
                          );
                        } else {
                          return (
                            (t.type === 'yuqori' && t.subjectIds.includes(alloc.subjectId)) ||
                            (t.dualQualification &&
                              t.dualQualificationSubjectIds?.includes(alloc.subjectId))
                          );
                        }
                      });

                      // Ensure currently assigned teacher is always included in options
                      const currentTch = schoolTeachers.find((t) => t.id === alloc.teacherId);
                      const optionTeachers =
                        currentTch && !compatibleTeachers.some((t) => t.id === currentTch.id)
                          ? [currentTch, ...compatibleTeachers]
                          : compatibleTeachers;

                      return (
                        <div
                          key={alloc.id}
                          className={`p-3 rounded-xl border transition space-y-2 ${
                            !alloc.teacherId
                              ? 'bg-rose-50/70 border-rose-200'
                              : alloc.isLocked
                              ? 'bg-blue-50/50 border-blue-200'
                              : 'bg-slate-50/70 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {subj?.name || alloc.subjectId}
                              {alloc.groupIndex > 0 && (
                                <span className="text-blue-600 ml-1">({alloc.groupIndex}-gur)</span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="font-mono font-black text-xs text-emerald-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                                {alloc.hours}h
                              </span>
                              {canEdit && alloc.teacherId && (
                                <button
                                  onClick={() =>
                                    handleToggleLock(alloc.classId, alloc.subjectId, alloc.groupIndex)
                                  }
                                  title={alloc.isLocked ? 'Qulfni ochish' : 'Qulflash'}
                                  className={`p-1 rounded-lg border transition cursor-pointer ${
                                    alloc.isLocked
                                      ? 'bg-blue-600 text-white border-blue-600'
                                      : 'bg-white text-slate-400 border-slate-200 hover:text-slate-700'
                                  }`}
                                >
                                  {alloc.isLocked ? (
                                    <Lock className="w-3 h-3" />
                                  ) : (
                                    <Unlock className="w-3 h-3" />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>

                          <select
                            disabled={!canEdit}
                            value={alloc.teacherId || ''}
                            onChange={(e) =>
                              handleManualOverride(
                                alloc.classId,
                                alloc.subjectId,
                                alloc.groupIndex,
                                e.target.value
                              )
                            }
                            className={`w-full text-xs font-semibold rounded-lg px-2.5 py-1.5 border focus:outline-none focus:border-blue-500 ${
                              !alloc.teacherId
                                ? 'bg-white border-rose-300 text-rose-700'
                                : 'bg-white border-slate-200 text-slate-800'
                            }`}
                          >
                            <option value="">-- Biriktirilmagan (Vakansiya) --</option>
                            {optionTeachers
                              .sort((a, b) => b.totalScore - a.totalScore)
                              .map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.lastName} {t.firstName.charAt(0)}. ({t.totalScore}b •{' '}
                                  {getTeacherCategoryLabel(t)})
                                </option>
                              ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: Teachers Workload Breakdown (Separate 1-4 & 5-11 hours!) */}
      {activeTab === 'teachers' && (
        <div className="space-y-4">
          {visibleTeacherSummary.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-400 text-sm">
              Oʻqituvchilar topilmadi.
            </div>
          ) : (
            visibleTeacherSummary.map((ts, index) => {
              const t = ts.teacher;
              const myAllocs = distResult.allocations.filter((a) => a.teacherId === t.id);

              // Group allocations into 1-4 and 5-11 separately
              const classMap = new Map<string, SchoolClass>();
              schoolClasses.forEach((c) => classMap.set(c.id, c));

              const primaryAllocs = myAllocs.filter((a) => (classMap.get(a.classId)?.grade ?? 5) <= 4);
              const upperAllocs = myAllocs.filter((a) => (classMap.get(a.classId)?.grade ?? 5) >= 5);

              const pct = Math.min(100, Math.round((ts.assignedHours / ts.maxHours) * 100));

              return (
                <div
                  key={t.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 font-mono font-black text-xs flex items-center justify-center shrink-0">
                        #{index + 1}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-slate-900 text-sm">
                            {t.lastName} {t.firstName} {t.middleName}
                          </h3>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              t.type === 'boshlangich'
                                ? 'bg-sky-50 text-sky-700 border-sky-200'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}
                          >
                            {t.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori (5-11)'}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                            {getTeacherCategoryLabel(t)}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          PQ-3271 Ball: <strong className="text-blue-700 font-mono">{t.totalScore}</strong>
                          {t.categoryDate && ` • Toifa sanasi: ${t.categoryDate}`} • Sinflar:{' '}
                          <strong>{ts.assignedClassesCount} ta</strong>
                        </div>
                      </div>
                    </div>

                    {/* Separate 1-4, 5-11, and Total Stavka Pills */}
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-xl text-center">
                        <div className="text-[10px] font-bold text-sky-700 uppercase">1-4 Sinf</div>
                        <div className="font-mono font-black text-xs text-sky-900">
                          {ts.primaryHours}h ({ts.primaryStavka} st)
                        </div>
                      </div>

                      <div className="bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl text-center">
                        <div className="text-[10px] font-bold text-indigo-700 uppercase">5-11 Sinf</div>
                        <div className="font-mono font-black text-xs text-indigo-900">
                          {ts.upperHours}h ({ts.upperStavka} st)
                        </div>
                      </div>

                      <div className="bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl text-center min-w-[110px]">
                        <div className="text-[10px] font-bold text-emerald-700 uppercase">
                          Jami ({ts.totalStavka} st)
                        </div>
                        <div className="font-mono font-black text-xs text-emerald-900">
                          {ts.assignedHours} / {ts.maxHours} soat
                        </div>
                        <div className="w-full h-1 bg-emerald-200 rounded-full mt-1 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              ts.status === 'ortiqcha'
                                ? 'bg-rose-500'
                                : ts.status === 'optimal'
                                ? 'bg-emerald-600'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Separate 1-4 and 5-11 Chips */}
                  {myAllocs.length === 0 ? (
                    <div className="text-xs text-slate-400 italic">Dars soatlari biriktirilmagan.</div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {/* 1-4 List */}
                      {primaryAllocs.length > 0 && (
                        <div className="bg-sky-50/50 border border-sky-200/80 rounded-xl p-3 space-y-2">
                          <div className="text-[11px] font-bold text-sky-800 flex justify-between">
                            <span>1-4 Sinflardagi darslari</span>
                            <span className="font-mono">{ts.primaryHours} soat</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {primaryAllocs.map((a) => {
                              const c = classMap.get(a.classId);
                              const s = subjects.find((sb) => sb.id === a.subjectId);
                              return (
                                <span
                                  key={a.id}
                                  className="inline-flex items-center gap-1.5 bg-white border border-sky-200 text-slate-800 px-2.5 py-1 rounded-lg text-[11px]"
                                >
                                  <strong className="font-mono text-sky-700">{c?.name}</strong>
                                  <span>
                                    {s?.name}
                                    {a.groupIndex > 0 ? ` (${a.groupIndex}-g)` : ''}
                                  </span>
                                  <strong className="font-mono text-emerald-700">{a.hours}h</strong>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* 5-11 List */}
                      {upperAllocs.length > 0 && (
                        <div className="bg-indigo-50/50 border border-indigo-200/80 rounded-xl p-3 space-y-2">
                          <div className="text-[11px] font-bold text-indigo-800 flex justify-between">
                            <span>5-11 Sinflardagi darslari</span>
                            <span className="font-mono">{ts.upperHours} soat</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {upperAllocs.map((a) => {
                              const c = classMap.get(a.classId);
                              const s = subjects.find((sb) => sb.id === a.subjectId);
                              return (
                                <span
                                  key={a.id}
                                  className="inline-flex items-center gap-1.5 bg-white border border-indigo-200 text-slate-800 px-2.5 py-1 rounded-lg text-[11px]"
                                >
                                  <strong className="font-mono text-indigo-700">{c?.name}</strong>
                                  <span>
                                    {s?.name}
                                    {a.groupIndex > 0 ? ` (${a.groupIndex}-g)` : ''}
                                  </span>
                                  <strong className="font-mono text-emerald-700">{a.hours}h</strong>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: Unassigned (Vacancies) */}
      {activeTab === 'vacancies' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          {visibleUnassigned.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <div className="font-bold text-slate-900">Barcha dars soatlari 100% taqsimlangan!</div>
              <div className="text-xs text-slate-500">
                Ushbu bosqich boʻyicha boʻsh (vakant) soatlar mavjud emas.
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                    <th className="py-3 px-4">T/r</th>
                    <th className="py-3 px-4">Sinf</th>
                    <th className="py-3 px-4">Bosqich</th>
                    <th className="py-3 px-4">Fan nomi</th>
                    <th className="py-3 px-4 text-center">Guruh</th>
                    <th className="py-3 px-4 text-center">Boʻsh soat</th>
                    <th className="py-3 px-4 text-center">Stavka</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleUnassigned.map((u, i) => (
                    <tr key={`${u.classId}-${u.subjectId}-${u.groupIndex}`} className="hover:bg-rose-50/40">
                      <td className="py-2.5 px-4 font-mono text-slate-400">{i + 1}</td>
                      <td className="py-2.5 px-4 font-mono font-bold text-blue-700">{u.className}</td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            u.isPrimaryGrade
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-indigo-100 text-indigo-800'
                          }`}
                        >
                          {u.isPrimaryGrade ? '1-4 Boshlangʻich' : '5-11 Yuqori'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{u.subjectName}</td>
                      <td className="py-2.5 px-4 text-center text-slate-500">
                        {u.groupIndex === 0 ? 'Butun sinf' : `${u.groupIndex}-guruh`}
                      </td>
                      <td className="py-2.5 px-4 text-center font-mono font-black text-rose-600">
                        {u.weeklyHours} soat
                      </td>
                      <td className="py-2.5 px-4 text-center font-mono text-slate-700">
                        {(u.weeklyHours / (u.isPrimaryGrade ? 18 : 20)).toFixed(2)} st.
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* In-App Print Preview Modal (iFrame-safe, no window.open!) */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 print:hidden">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Tarifikatsiya — Chop Etish Koʻrinishi
                </h3>
                <p className="text-xs text-slate-500">
                  1-4 va 5-11 sinflar boʻyicha ajratilgan rasmiy jadval
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Printerga Yuborish / PDF</span>
                </button>
                <button
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 text-xs">
              <div className="text-center border-b border-slate-200 pb-4">
                <h2 className="text-base font-black uppercase text-slate-900">
                  {schoolName} — PQ-3271 Dars Taqsimoti Tarifikatsiyasi
                </h2>
                <p className="text-slate-500 mt-1">
                  1-4 sinflar: {distResult.stats.primaryAssignedHours}/{distResult.stats.primaryRequiredHours}{' '}
                  soat • 5-11 sinflar: {distResult.stats.upperAssignedHours}/
                  {distResult.stats.upperRequiredHours} soat • Sana: {new Date().toLocaleDateString('uz-UZ')}
                </p>
              </div>

              <table className="w-full text-left border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-slate-100 font-bold text-slate-800">
                    <th className="border border-slate-300 py-2 px-2.5">T/r</th>
                    <th className="border border-slate-300 py-2 px-2.5">Oʻqituvchi F.I.Sh.</th>
                    <th className="border border-slate-300 py-2 px-2.5">Toifa / Ball</th>
                    <th className="border border-slate-300 py-2 px-2.5 text-center">1-4 Soat</th>
                    <th className="border border-slate-300 py-2 px-2.5 text-center">5-11 Soat</th>
                    <th className="border border-slate-300 py-2 px-2.5 text-center">Jami Soat</th>
                    <th className="border border-slate-300 py-2 px-2.5 text-center">Stavka</th>
                  </tr>
                </thead>
                <tbody>
                  {distResult.teacherSummary.map((ts, idx) => (
                    <tr key={ts.teacher.id}>
                      <td className="border border-slate-300 py-1.5 px-2.5 font-mono">{idx + 1}</td>
                      <td className="border border-slate-300 py-1.5 px-2.5 font-semibold">
                        {ts.teacher.lastName} {ts.teacher.firstName} {ts.teacher.middleName}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2.5">
                        {getTeacherCategoryLabel(ts.teacher)} ({ts.teacher.totalScore}b)
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2.5 text-center font-mono">
                        {ts.primaryHours}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2.5 text-center font-mono">
                        {ts.upperHours}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2.5 text-center font-mono font-bold">
                        {ts.assignedHours}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2.5 text-center font-mono">
                        {ts.totalStavka}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
