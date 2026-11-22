import React, { useState, useEffect } from 'react';
import {
  School,
  Teacher,
  SchoolClass,
  Subject,
  CurriculumPlanItem,
  WorkloadAllocation,
  DistributionSettings,
  Requirement3271,
} from '../../types';
import {
  autoDistributeWorkload,
  calculateRequiredHoursForSchool,
  DistributionResult,
} from '../../utils/distributionEngine';
import { exportDistributionToExcel } from '../../utils/excelExporter';
import {
  Sliders,
  Sparkles,
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  Award,
  Users,
  RefreshCw,
  RotateCcw,
  Trash2,
  Info,
  FileDown,
  Printer,
} from 'lucide-react';

interface DistributionModuleProps {
  school: School;
  teachers: Teacher[];
  classes: SchoolClass[];
  subjects: Subject[];
  curriculumPlan: CurriculumPlanItem[];
  allocations: WorkloadAllocation[];
  settings: DistributionSettings;
  requirements?: Requirement3271[];
  onEnsureRequirements?: () => Requirement3271[];
  onSaveAllocations: (allocations: WorkloadAllocation[]) => void;
  onUpdateSettings: (settings: DistributionSettings) => void;
}

export const DistributionModule: React.FC<DistributionModuleProps> = ({
  school,
  teachers,
  classes,
  subjects,
  curriculumPlan,
  allocations,
  settings,
  requirements = [],
  onEnsureRequirements,
  onSaveAllocations,
  onUpdateSettings,
}) => {
  const schoolTeachers = teachers
    .filter((t) => t.schoolId === school.id)
    .sort((a, b) => b.totalScore - a.totalScore); // Priority by 3271 score

  const schoolClasses = classes.filter((c) => c.schoolId === school.id);
  const schoolAllocations = allocations.filter((a) => a.schoolId === school.id);

  const [currentAllocations, setCurrentAllocations] =
    useState<WorkloadAllocation[]>(schoolAllocations);
  const [activeTab, setActiveTab] = useState<'matrix' | 'teachers'>('matrix');

  // Keep local allocations in sync with global state changes
  useEffect(() => {
    setCurrentAllocations(allocations.filter((a) => a.schoolId === school.id));
  }, [allocations, school.id]);

  // Recalculate distribution result
  const [distResult, setDistResult] = useState<DistributionResult>(() =>
    autoDistributeWorkload(
      school.id,
      classes,
      subjects,
      teachers,
      curriculumPlan,
      settings,
      schoolAllocations
    )
  );

  useEffect(() => {
    const res = autoDistributeWorkload(
      school.id,
      classes,
      subjects,
      teachers,
      curriculumPlan,
      settings,
      currentAllocations
    );
    setDistResult(res);
  }, [school.id, classes, subjects, teachers, curriculumPlan, settings, currentAllocations]);

  const handleRunAutoDistribution = (keepLocks: boolean = false) => {
    // If no 3271 requirements found, auto-seed default requirements
    if ((!requirements || requirements.length === 0) && onEnsureRequirements) {
      onEnsureRequirements();
    }

    const locksToKeep = keepLocks ? currentAllocations.filter((a) => a.isLocked) : [];

    const res = autoDistributeWorkload(
      school.id,
      classes,
      subjects,
      teachers,
      curriculumPlan,
      settings,
      locksToKeep
    );
    setCurrentAllocations(res.allocations);
    onSaveAllocations(res.allocations);
    alert(
      `PQ-3271 Qarori Asosida Qayta Taqsimot Muvaffaqiyatli Bajarildi!\n\n` +
      `• Jami dars soati: ${res.stats.totalRequiredHours} soat\n` +
      `• Taqsimlangan: ${res.stats.totalAssignedHours} soat (${res.stats.assignedPercentage}%)\n` +
      `• Taqsimlanmagan: ${res.stats.totalUnassignedHours} soat`
    );
  };

  const handleClearDistribution = () => {
    if (
      window.confirm(
        `Haqiqatan ham "${school.name}" maktabining barcha dars taqsimotlarini tozalab yubormoqchimisiz?\n\nBarcha oʻqituvchilarga biriktirilgan dars soatlari va qulflar nollashtiriladi.`
      )
    ) {
      setCurrentAllocations([]);
      onSaveAllocations([]);
    }
  };

  const handleManualReassign = (
    classId: string,
    subjectId: string,
    groupIndex: number,
    hours: number,
    newTeacherId: string | null
  ) => {
    const key = `${classId}_${subjectId}_${groupIndex}`;
    const updated = currentAllocations.map((alloc) => {
      if (
        alloc.classId === classId &&
        alloc.subjectId === subjectId &&
        alloc.groupIndex === groupIndex
      ) {
        return {
          ...alloc,
          teacherId: newTeacherId,
          isLocked: true, // Lock manual override
        };
      }
      return alloc;
    });

    // If item was not in allocations array yet
    const exists = updated.some(
      (a) => a.classId === classId && a.subjectId === subjectId && a.groupIndex === groupIndex
    );
    if (!exists) {
      updated.push({
        id: `alloc-${classId}-${subjectId}-${groupIndex}`,
        schoolId: school.id,
        classId,
        subjectId,
        groupIndex,
        teacherId: newTeacherId,
        hours,
        isAutoAssigned: false,
        isLocked: true,
      });
    }

    setCurrentAllocations(updated);
    onSaveAllocations(updated);
  };

  const handleToggle30Hours = (val: boolean) => {
    const newSettings = { ...settings, allow30HoursOverload: val };
    onUpdateSettings(newSettings);
  };

  const requiredSubjectHoursList = calculateRequiredHoursForSchool(
    school.id,
    classes,
    subjects,
    curriculumPlan
  );

  // Export Workload Allocation to Excel (.xlsx)
  const handleExportDistributionExcel = () => {
    exportDistributionToExcel(
      school.name,
      distResult,
      teachers,
      classes,
      subjects
    );
  };

  const handlePrintDistribution = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    let rowsHtml = '';
    let i = 1;
    distResult.allocations.forEach((alloc) => {
      const cls = schoolClasses.find((c) => c.id === alloc.classId);
      const subj = subjects.find((s) => s.id === alloc.subjectId);
      const teacher = schoolTeachers.find((t) => t.id === alloc.teacherId);

      rowsHtml += `
        <tr>
          <td style="border:1px solid #ddd;padding:6px;text-align:center;">${i++}</td>
          <td style="border:1px solid #ddd;padding:6px;"><strong>${cls?.name || alloc.classId}</strong></td>
          <td style="border:1px solid #ddd;padding:6px;">${subj?.name || alloc.subjectId}</td>
          <td style="border:1px solid #ddd;padding:6px;text-align:center;">${alloc.groupIndex === 0 ? "Butun sinf" : `${alloc.groupIndex}-guruh`}</td>
          <td style="border:1px solid #ddd;padding:6px;text-align:center;font-weight:bold;">${alloc.hours}</td>
          <td style="border:1px solid #ddd;padding:6px;">${teacher ? `${teacher.lastName} ${teacher.firstName}` : '<span style="color:red">Biriktirilmagan</span>'}</td>
          <td style="border:1px solid #ddd;padding:6px;text-align:center;">${teacher ? teacher.totalScore : '-'}</td>
        </tr>
      `;
    });

    printWindow.document.write(`
      <html>
        <head>
          <title>Dars Taqsimoti - ${school.name}</title>
          <style>
            body { font-family: sans-serif; margin: 25px; font-size: 12px; color: #111; }
            h1 { text-align: center; margin-bottom: 4px; font-size: 18px; }
            p { text-align: center; color: #666; font-size: 12px; margin-top: 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { border: 1px solid #bbb; padding: 8px; background: #f8f9fa; text-align: left; font-size: 11px; text-transform: uppercase; }
          </style>
        </head>
        <body>
          <h1>${school.name} - 2026-2027 O'quv Yili Dars Taqsimoti Jadvali</h1>
          <p>PQ-3271 Qarori va VMQ 823 tartibi bo'yicha rasmiy dars taqsimoti</p>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Sinf</th>
                <th>Fan</th>
                <th>Guruh</th>
                <th>Soat</th>
                <th>O'qituvchi F.I.Sh</th>
                <th>3271 Balli</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 400);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 border border-emerald-500/30 rounded-2xl p-6 text-white space-y-4 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-1">
              <Sliders className="w-4 h-4" />
              PQ-3271 Dars Soatlarini Taqsimlash Dvigateli
            </div>
            <h2 className="text-xl font-bold text-white">{school.name} - Taqsimot Boʻlimi</h2>
            <p className="text-slate-300 text-xs mt-1 leading-relaxed">
              Dars soatlari 1-4 sinf uchun 18 soat, 5-11 sinf uchun 20 soat hamda oʻqituvchining PQ-3271 baholash ballari boʻyicha avtomatlashtirilgan tartibda beriladi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => handleRunAutoDistribution(false)}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 transition shadow-lg shadow-emerald-900/50 cursor-pointer"
              title="PQ-3271 Qarori va o'qituvchi ballari asosida qayta taqsimlash"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Qayta Taqsimlash</span>
            </button>

            <button
              onClick={handleClearDistribution}
              className="bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/80 font-bold px-3.5 py-2.5 rounded-xl text-xs flex items-center space-x-1.5 transition cursor-pointer"
              title="Barcha dars taqsimotlarini va biriktirilgan soatlarni tozalash"
            >
              <Trash2 className="w-4 h-4 text-rose-400" />
              <span>Taqsimotni Tozalash</span>
            </button>

            <button
              onClick={handleExportDistributionExcel}
              className="bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/80 font-bold px-3.5 py-2.5 rounded-xl text-xs flex items-center space-x-1.5 transition cursor-pointer shadow-sm"
              title="Taqsimot jadvalini professional Excel (.xlsx) formatida yuklab olish"
            >
              <FileDown className="w-4 h-4 text-emerald-400" />
              <span>Excel (.xlsx)</span>
            </button>

            <button
              onClick={handlePrintDistribution}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold px-3 py-2.5 rounded-xl text-xs flex items-center space-x-1.5 transition cursor-pointer"
              title="Taqsimotni chop etish"
            >
              <Printer className="w-4 h-4" />
              <span>Chop Etish</span>
            </button>
          </div>
        </div>

        {/* Shortage Control Toggle (Req 10) */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-emerald-400 flex items-center gap-2">
              <span>Kadrlar yetishmovchiligi sababli 30 soatgacha toʻldirish rejimi</span>
              {settings.allow30HoursOverload && (
                <span className="bg-emerald-500 text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded">
                  FAOL
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Tashkilotda yetarlicha xodim boʻlmagan taqdirda, tanlanganda eng yuqori ball toʻplagan oʻqituvchiga dars soatlarini 30 soatgacha toʻldirib, keyin boshqa xodimga oʻtiladi.
            </p>
          </div>

          <button
            onClick={() => handleToggle30Hours(!settings.allow30HoursOverload)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              settings.allow30HoursOverload ? 'bg-emerald-500' : 'bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                settings.allow30HoursOverload ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Summary Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 font-medium">Jami Talab Soati</div>
            <div className="text-lg font-mono font-bold text-white mt-0.5">
              {distResult.stats.totalRequiredHours} <span className="text-xs font-normal text-slate-400">soat</span>
            </div>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 font-medium">Taqsimlangan Soat</div>
            <div className="text-lg font-mono font-bold text-emerald-400 mt-0.5">
              {distResult.stats.totalAssignedHours} <span className="text-xs font-normal text-slate-400">soat</span>
            </div>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 font-medium">Taqsimlanmagan Soat</div>
            <div className="text-lg font-mono font-bold text-amber-400 mt-0.5">
              {distResult.stats.totalUnassignedHours} <span className="text-xs font-normal text-slate-400">soat</span>
            </div>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 font-medium">Taqsimot Qamrovi</div>
            <div className="text-lg font-mono font-bold text-cyan-400 mt-0.5">
              {distResult.stats.assignedPercentage}%
            </div>
          </div>
        </div>
      </div>

      {currentAllocations.length === 0 && (
        <div className="bg-amber-950/60 border border-amber-800/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-200 text-xs">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <span className="font-bold block text-white">Dars taqsimoti tozalangan</span>
              <span>Oʻqituvchilarga dars soatlarini PQ-3271 tartibida avtomatik taqsimlash uchun quyidagi tugmani bosing.</span>
            </div>
          </div>
          <button
            onClick={() => handleRunAutoDistribution(false)}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Qayta Taqsimlashni Boshlash</span>
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('matrix')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'matrix'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
              : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          Sinflar va Fanlar Taqsimot Matritsasi
        </button>
        <button
          onClick={() => setActiveTab('teachers')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'teachers'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
              : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          Oʻqituvchilar Yuklama va 3271 Ketma-ketligi ({schoolTeachers.length})
        </button>
      </div>

      {/* TAB 1: Class-Subject Matrix */}
      {activeTab === 'matrix' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-400" />
              Sinflar va Dars Soatlarining Oʻqituvchilarga Biriktirilishi
            </h3>
            <span className="text-xs text-slate-400">
              Ushbu boʻlimda har bir dars soatiga oʻqituvchini qoʻlda ham biriktirishingiz mumkin
            </span>
          </div>

          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
            {schoolClasses.map((cls) => {
              const classReqItems = requiredSubjectHoursList.filter((r) => r.classId === cls.id);

              return (
                <div
                  key={cls.id}
                  className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-base font-extrabold text-emerald-400 font-mono">
                        {cls.name} sinfi
                      </span>
                      <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                        {cls.studentCount} oʻquvchi
                      </span>
                    </div>

                    <span className="text-xs font-mono text-slate-400">
                      Jami soat: {classReqItems.reduce((a, b) => a + b.weeklyHours, 0)}h/hafta
                    </span>
                  </div>

                  {/* Grid of Subject Assignments for this Class */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {classReqItems.map((item) => {
                      const allocKey = `${item.classId}_${item.subjectId}_${item.groupIndex}`;
                      const currentAlloc = currentAllocations.find(
                        (a) =>
                          a.classId === item.classId &&
                          a.subjectId === item.subjectId &&
                          a.groupIndex === item.groupIndex
                      );

                      const assignedTeacherId = currentAlloc?.teacherId || null;
                      const isLocked = currentAlloc?.isLocked || false;

                      // Eligible candidate teachers for dropdown sorted by PQ-3271 score
                      let eligibleForSubj = schoolTeachers.filter(
                        (t) =>
                          t.subjectIds.includes(item.subjectId) ||
                          (t.dualQualification &&
                            t.dualQualificationSubjectIds?.includes(item.subjectId))
                      );

                      if (eligibleForSubj.length === 0) {
                        if (item.grade >= 1 && item.grade <= 4) {
                          eligibleForSubj = schoolTeachers.filter(
                            (t) => t.type === 'boshlangich' || t.canTakePrimaryClasses
                          );
                        } else {
                          eligibleForSubj = schoolTeachers;
                        }
                      }

                      return (
                        <div
                          key={allocKey}
                          className={`p-2.5 rounded-lg border text-xs flex flex-col justify-between space-y-2 transition ${
                            assignedTeacherId
                              ? 'bg-slate-900 border-slate-800'
                              : 'bg-amber-950/20 border-amber-500/30'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-200">
                              {item.subjectName}
                              {item.groupIndex > 0 && (
                                <span className="text-[10px] text-teal-400 font-mono ml-1">
                                  ({item.groupIndex}-guruh)
                                </span>
                              )}
                            </span>
                            <span className="font-mono font-bold text-emerald-400 text-[11px]">
                              {item.weeklyHours} soat
                            </span>
                          </div>

                          {/* Teacher Selection Dropdown */}
                          <div className="flex items-center space-x-1">
                            <select
                              value={assignedTeacherId || ''}
                              onChange={(e) =>
                                handleManualReassign(
                                  item.classId,
                                  item.subjectId,
                                  item.groupIndex,
                                  item.weeklyHours,
                                  e.target.value || null
                                )
                              }
                              className={`w-full text-xs px-2 py-1 rounded border focus:outline-none ${
                                assignedTeacherId
                                  ? 'bg-slate-950 text-emerald-300 border-slate-700'
                                  : 'bg-amber-950 text-amber-300 border-amber-500/40'
                              }`}
                            >
                              <option value="">-- Biriktirilmagan --</option>
                              {eligibleForSubj.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.lastName} {t.firstName.charAt(0)}. ({t.totalScore}b)
                                </option>
                              ))}
                            </select>

                            {isLocked && (
                              <Lock
                                className="w-3.5 h-3.5 text-amber-400 shrink-0"
                                title="Qo'lda tahrirlangan (Qulflangan)"
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Teachers Workload Queue, Assigned Classes & 3271 Scores */}
      {activeTab === 'teachers' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                Xodimlar (Oʻqituvchilar) Kesimida Taqsimot va Biriktirilgan Sinflar
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                PQ-3271 tartibi bo'yicha har bir xodimga biriktirilgan sinflar va dars soatlarining batafsil ko'rinishi
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs font-mono font-bold px-3 py-1 bg-slate-950 text-emerald-400 rounded-lg border border-slate-800">
                {distResult.teacherSummary.length} nafar o'qituvchi
              </span>
            </div>
          </div>

          {/* Primary Core Rules Explanation Banner */}
          <div className="bg-gradient-to-r from-emerald-950/60 to-slate-950 border border-emerald-500/30 p-3.5 rounded-xl text-xs space-y-1">
            <div className="font-bold text-emerald-400 flex items-center gap-2">
              <Info className="w-4 h-4 shrink-0" />
              <span>PQ-3271 Boshlang'ich Sinf Dars Soatlarini Taqsimlash Talabi:</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed pl-6">
              Boshlang'ich sinflarda (1-4 sinf) <strong>Ona tili, O'qish savodxonligi va Matematika</strong> fanlari YAGONA (bir) boshlang'ich sinf o'qituvchisiga yaxlit biriktiriladi. O'qituvchining dars yuklama limiti yetmagan taqdirda (18/30 soatgacha), qolgan soatlar boshqa fanlardan (Tarbiya, Texnologiya, Tasviriy san'at va h.k.) to'ldiriladi.
            </p>
          </div>

          {/* Teacher List Cards */}
          <div className="space-y-4">
            {distResult.teacherSummary.map((item, idx) => {
              const { teacher, assignedHours, maxHours, status, assignedClassesCount } = item;
              const percent = Math.min(100, Math.round((assignedHours / maxHours) * 100));

              // Find all allocations for this teacher
              const tAllocations = currentAllocations.filter((a) => a.teacherId === teacher.id);

              // Group allocations by Class
              const classAllocMap = new Map<string, typeof tAllocations>();
              tAllocations.forEach((alloc) => {
                const existing = classAllocMap.get(alloc.classId) || [];
                existing.push(alloc);
                classAllocMap.set(alloc.classId, existing);
              });

              return (
                <div
                  key={teacher.id}
                  className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-3 transition hover:border-slate-700"
                >
                  {/* Teacher Header Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-950 text-emerald-400 font-extrabold text-xs flex items-center justify-center border border-emerald-500/30 shrink-0">
                        #{idx + 1}
                      </div>

                      <div>
                        <div className="text-sm font-bold text-white flex items-center gap-2">
                          <span>
                            {teacher.lastName} {teacher.firstName} {teacher.middleName}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              teacher.type === 'boshlangich'
                                ? 'bg-cyan-950 text-cyan-400 border-cyan-800'
                                : 'bg-purple-950 text-purple-300 border-purple-800'
                            }`}
                          >
                            {teacher.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori sinf (5-11)'}
                          </span>
                          {teacher.dualQualification && (
                            <span className="bg-amber-950 text-amber-400 text-[9px] font-bold px-1.5 py-0.5 rounded border border-amber-500/30">
                              Ikki Diplom
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-3">
                          <span>
                            PQ-3271 Balli: <strong className="text-emerald-400">{teacher.totalScore} ball</strong>
                          </span>
                          <span>•</span>
                          <span>
                            Biriktirilgan Sinflar Soni: <strong className="text-slate-200">{classAllocMap.size} ta sinf</strong>
                          </span>
                          <span>•</span>
                          <span>
                            Jami dars: <strong className="text-slate-200">{tAllocations.length} ta fan/guruh</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar & Workload Indicators */}
                    <div className="flex items-center space-x-4 shrink-0">
                      <div className="w-36">
                        <div className="flex justify-between text-[10px] text-slate-400 mb-1 font-mono">
                          <span>{assignedHours} soat</span>
                          <span>{maxHours}h limit</span>
                        </div>
                        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              assignedHours >= maxHours
                                ? 'bg-emerald-400'
                                : assignedHours >= 18
                                ? 'bg-teal-400'
                                : 'bg-amber-400'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>

                      <div className="text-right font-mono">
                        <div className="text-xs font-bold text-emerald-400">
                          {assignedHours} / {maxHours} soat
                        </div>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded border ${
                            assignedHours >= maxHours
                              ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                              : 'bg-amber-950 text-amber-400 border-amber-800'
                          }`}
                        >
                          {assignedHours >= maxHours ? 'Maksimal Toʻliq' : 'Toʻldirish mumkin'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Assigned Classes and Subject Breakdown */}
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 mb-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Xodimga Biriktirilgan Sinflar va Fanlar Ro'yxati:</span>
                    </div>

                    {tAllocations.length === 0 ? (
                      <div className="text-xs text-amber-400/80 italic p-2 bg-amber-950/20 border border-amber-500/20 rounded-lg">
                        ⚠️ Ushbu xodimga hali dars soati biriktirilmagan
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {Array.from(classAllocMap.entries()).map(([classId, allocs]) => {
                          const cls = schoolClasses.find((c) => c.id === classId);
                          const classTotalHours = allocs.reduce((sum, a) => sum + a.hours, 0);

                          // Check if core subjects are included
                          const hasCoreBlock = allocs.some((a) => {
                            const subj = subjects.find((s) => s.id === a.subjectId);
                            const nameLower = (subj?.name || '').toLowerCase();
                            return (
                              nameLower.includes('ona tili') ||
                              nameLower.includes('oʻqish') ||
                              nameLower.includes("o'qish") ||
                              nameLower.includes('matematika')
                            );
                          });

                          return (
                            <div
                              key={classId}
                              className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl space-y-1.5 text-xs"
                            >
                              <div className="flex items-center justify-between border-b border-slate-800/80 pb-1">
                                <span className="font-extrabold text-emerald-400 font-mono">
                                  {cls?.name || classId} sinfi
                                </span>
                                <span className="text-[10px] bg-slate-950 text-slate-300 font-mono font-bold px-2 py-0.5 rounded border border-slate-800">
                                  {classTotalHours} soat
                                </span>
                              </div>

                              <div className="space-y-1">
                                {allocs.map((a) => {
                                  const subj = subjects.find((s) => s.id === a.subjectId);
                                  const isCore =
                                    (subj?.name || '').toLowerCase().includes('ona tili') ||
                                    (subj?.name || '').toLowerCase().includes('oʻqish') ||
                                    (subj?.name || '').toLowerCase().includes("o'qish") ||
                                    (subj?.name || '').toLowerCase().includes('matematika');

                                  return (
                                    <div
                                      key={a.id}
                                      className="flex items-center justify-between bg-slate-950 px-2 py-1 rounded border border-slate-800/60 text-[11px]"
                                    >
                                      <span className="text-slate-200 font-medium truncate max-w-[170px]">
                                        {subj?.name}
                                        {a.groupIndex > 0 && (
                                          <span className="text-[9px] text-teal-400 font-mono ml-1">
                                            ({a.groupIndex}-guruh)
                                          </span>
                                        )}
                                      </span>

                                      <div className="flex items-center space-x-1.5 shrink-0">
                                        {isCore && (
                                          <span className="text-[8px] font-bold px-1.5 py-0.5 bg-emerald-950 text-emerald-400 rounded border border-emerald-500/30">
                                            3271 Asosiy
                                          </span>
                                        )}
                                        <span className="font-mono font-bold text-emerald-400">
                                          {a.hours}h
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
