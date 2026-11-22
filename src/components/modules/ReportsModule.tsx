import React, { useState } from 'react';
import {
  School,
  Teacher,
  SchoolClass,
  Subject,
  CurriculumPlanItem,
  WorkloadAllocation,
} from '../../types';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Building2,
  Users,
  GraduationCap,
  Layers,
  Sparkles,
  CheckCircle2,
  FileCheck,
  Table,
} from 'lucide-react';

interface ReportsModuleProps {
  school: School;
  allSchools?: School[];
  teachers: Teacher[];
  classes: SchoolClass[];
  subjects: Subject[];
  curriculumPlan: CurriculumPlanItem[];
  allocations: WorkloadAllocation[];
}

export const ReportsModule: React.FC<ReportsModuleProps> = ({
  school,
  allSchools = [],
  teachers,
  classes,
  subjects,
  curriculumPlan,
  allocations,
}) => {
  const [reportType, setReportType] = useState<'teacher' | 'class' | 'summary' | 'multi_sheets'>('multi_sheets');

  const effectiveSchools = allSchools.length > 0 ? allSchools : [school];
  const schoolTeachers = teachers.filter((t) => t.schoolId === school.id);
  const schoolClasses = classes.filter((c) => c.schoolId === school.id);
  const schoolAllocations = allocations.filter((a) => a.schoolId === school.id);

  // Single School Excel export
  const exportSingleSchoolToExcel = (targetSchool: School) => {
    const tTeachers = teachers.filter((t) => t.schoolId === targetSchool.id);
    const tClasses = classes.filter((c) => c.schoolId === targetSchool.id);
    const tAllocations = allocations.filter((a) => a.schoolId === targetSchool.id);

    const fileName = `${targetSchool.number}_Maktab_Hisoboti_${Date.now()}.xlsx`;
    const workbook = XLSX.utils.book_new();

    // Sheet 1: Teachers
    const teacherData = tTeachers.map((t, idx) => {
      const myAllocations = tAllocations.filter((a) => a.teacherId === t.id);
      const assignedHours = myAllocations.reduce((sum, a) => sum + a.hours, 0);

      const assignedDetails = myAllocations
        .map((a) => {
          const cls = classes.find((c) => c.id === a.classId);
          const subj = subjects.find((s) => s.id === a.subjectId);
          return `${cls?.name || ''}-${subj?.name || ''} (${a.hours}h)`;
        })
        .join(', ');

      return {
        'T/r': idx + 1,
        'Xodim F.I.Sh.': `${t.lastName} ${t.firstName} ${t.middleName}`,
        Toifasi: t.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori sinf (5-11)',
        'PQ-3271 Balli': t.totalScore,
        'Biriktirilgan Soat (Jami)': assignedHours,
        'Maksimal Limit': t.maxHoursStandard,
        'Biriktirilgan Sinflar va Fanlar': assignedDetails || 'Biriktirilmagan',
      };
    });

    const teacherWS = XLSX.utils.json_to_sheet(teacherData);
    XLSX.utils.book_append_sheet(workbook, teacherWS, 'Oqituvchilar');

    // Sheet 2: Classes
    const classData = tClasses.flatMap((cls) => {
      const clsAllocations = tAllocations.filter((a) => a.classId === cls.id);
      return clsAllocations.map((a) => {
        const subj = subjects.find((s) => s.id === a.subjectId);
        const t = teachers.find((tch) => tch.id === a.teacherId);

        return {
          Sinf: cls.name,
          Fan: subj?.name || '',
          Guruh: a.groupIndex > 0 ? `${a.groupIndex}-guruh` : 'Butun sinf',
          'Haftalik Soat': a.hours,
          'Biriktirilgan Oʻqituvchi': t
            ? `${t.lastName} ${t.firstName} (${t.totalScore}b)`
            : 'Biriktirilmagan',
        };
      });
    });

    const classWS = XLSX.utils.json_to_sheet(classData);
    XLSX.utils.book_append_sheet(workbook, classWS, 'Sinflar');

    XLSX.writeFile(workbook, fileName);
  };

  // Special ALL SCHOOLS MULTI-SHEET Excel export
  const exportAllSchoolsMultiSheet = () => {
    const workbook = XLSX.utils.book_new();

    // 1. Master Consolidated Sheet (Barcha Maktablar Yig'masi)
    const summarySheetData = effectiveSchools.map((sch, idx) => {
      const schTeachers = teachers.filter((t) => t.schoolId === sch.id);
      const schClasses = classes.filter((c) => c.schoolId === sch.id);
      const schAllocations = allocations.filter((a) => a.schoolId === sch.id);
      const totalHours = schAllocations.reduce((sum, a) => (a.teacherId ? sum + a.hours : sum), 0);
      const avgScore =
        schTeachers.length > 0
          ? Math.round(
              (schTeachers.reduce((s, t) => s + t.totalScore, 0) / schTeachers.length) * 10
            ) / 10
          : 0;

      return {
        'T/r': idx + 1,
        'Maktab Nomi / kodi': sch.name,
        'Maktab Raqami': sch.number,
        Viloyat: sch.region,
        Tuman: sch.district,
        'Jami Oʻqituvchilar Soni': schTeachers.length,
        'Jami Sinflar Soni': schClasses.length,
        'Taqsimlangan Jami Dars Soati': totalHours,
        'Oʻrtacha PQ-3271 Balli': avgScore,
      };
    });

    const summaryWS = XLSX.utils.json_to_sheet(summarySheetData);
    XLSX.utils.book_append_sheet(workbook, summaryWS, '📊 Barcha Maktablar Yigmasi');

    // 2. Individual Sheet per School
    effectiveSchools.forEach((sch) => {
      const schTeachers = teachers.filter((t) => t.schoolId === sch.id);
      const schAllocations = allocations.filter((a) => a.schoolId === sch.id);

      const sheetData = schTeachers.map((t, idx) => {
        const tAllocations = schAllocations.filter((a) => a.teacherId === t.id);
        const assignedHours = tAllocations.reduce((sum, a) => sum + a.hours, 0);

        const assignedDetails = tAllocations
          .map((a) => {
            const cls = classes.find((c) => c.id === a.classId);
            const subj = subjects.find((s) => s.id === a.subjectId);
            return `${cls?.name || ''}-${subj?.name || ''} (${a.hours}h)`;
          })
          .join(', ');

        return {
          'T/r': idx + 1,
          'Oʻqituvchi F.I.Sh.': `${t.lastName} ${t.firstName} ${t.middleName}`,
          Toifa: t.type === 'boshlangich' ? 'Boshlangʻich' : 'Yuqori sinf',
          'PQ-3271 Ball': t.totalScore,
          'Taqsimlangan Soat': assignedHours,
          'Max Limit': t.maxHoursStandard,
          'Biriktirilgan Sinflar va Fanlar': assignedDetails || 'Biriktirilmagan',
        };
      });

      // Sheet name limit in Excel is 31 characters
      const rawSheetName = `Maktab ${sch.number}`.substring(0, 31);
      const schWS = XLSX.utils.json_to_sheet(sheetData);
      XLSX.utils.book_append_sheet(workbook, schWS, rawSheetName);
    });

    // 3. Global Teacher Master Register
    const allTeachersMasterData = teachers.map((t, idx) => {
      const sch = effectiveSchools.find((s) => s.id === t.schoolId);
      const tAllocations = allocations.filter((a) => a.teacherId === t.id);
      const assignedHours = tAllocations.reduce((sum, a) => sum + a.hours, 0);

      return {
        'T/r': idx + 1,
        'Maktab №': sch?.number || '-',
        'Maktab Nomi': sch?.name || '-',
        'Oʻqituvchi F.I.Sh.': `${t.lastName} ${t.firstName} ${t.middleName}`,
        Toifasi: t.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori sinf (5-11)',
        'PQ-3271 Balli': t.totalScore,
        'Jami Biriktirilgan Soat': assignedHours,
        'Maksimal Limit': t.maxHoursStandard,
      };
    });

    const masterTeachersWS = XLSX.utils.json_to_sheet(allTeachersMasterData);
    XLSX.utils.book_append_sheet(workbook, masterTeachersWS, '📋 Barcha Oqituvchilar');

    // 4. Global Classes Master Register
    const allClassesMasterData = classes.flatMap((cls) => {
      const sch = effectiveSchools.find((s) => s.id === cls.schoolId);
      const clsAllocations = allocations.filter((a) => a.classId === cls.id);

      return clsAllocations.map((a) => {
        const subj = subjects.find((s) => s.id === a.subjectId);
        const t = teachers.find((tch) => tch.id === a.teacherId);

        return {
          'Maktab №': sch?.number || '-',
          Sinf: cls.name,
          Fan: subj?.name || '',
          Guruh: a.groupIndex > 0 ? `${a.groupIndex}-guruh` : 'Butun sinf',
          'Haftalik Soat': a.hours,
          'Biriktirilgan Oʻqituvchi': t ? `${t.lastName} ${t.firstName}` : 'Biriktirilmagan',
        };
      });
    });

    const masterClassesWS = XLSX.utils.json_to_sheet(allClassesMasterData);
    XLSX.utils.book_append_sheet(workbook, masterClassesWS, '🎓 Barcha Sinflar');

    const fileName = `Barcha_Maktablar_MultiSheet_Hisobot_${Date.now()}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 dark:bg-slate-900 border border-slate-800 p-5 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-emerald-400" />
            Maktab va Xodim Kesimida Dars Soatlari Hisoboti
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Barcha maktablar ma'lumotlarini alohida Excel sheet-lar ko'rinishida mukammal shaklda yuklab olish
          </p>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <button
            onClick={() => window.print()}
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-2 transition border border-slate-700"
          >
            <Printer className="w-4 h-4" />
            <span>Chop Etish</span>
          </button>

          <button
            onClick={exportAllSchoolsMultiSheet}
            className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black px-4 py-2 rounded-xl text-xs flex items-center space-x-2 transition shadow-lg shadow-emerald-900/40 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>⚡ Maxsus Multi-Sheet Excel Yuklash</span>
          </button>
        </div>
      </div>

      {/* Special Multi-Sheet Banner Section */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 border border-emerald-500/30 rounded-2xl p-6 shadow-md relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-full text-[11px] font-bold">
              <Layers className="w-3.5 h-3.5" />
              <span>Maxsus Shakldagi Yuklash Tizimi</span>
            </div>
            <h3 className="text-lg font-extrabold text-white">
              Barcha Maktablar va Xodimlar Ma'lumotlari Alohida Sheetlarda (.xlsx)
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Ushbu maxsus yuklash funksiyasi orqali tizimdagi barcha <strong>{effectiveSchools.length} ta maktab</strong>,{' '}
              <strong>{teachers.length} nafar o'qituvchi</strong> va <strong>{classes.length} ta sinf</strong> ma'lumotlari
              bitta Excel fayl ichida har bir maktab uchun alohida varaq (sheet tab) bo'lib ajratilgan holda shakllanadi.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              onClick={() => exportSingleSchoolToExcel(school)}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Faqat {school.number}-Maktabni Yuklash</span>
            </button>

            <button
              onClick={exportAllSchoolsMultiSheet}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-5 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-500/20"
            >
              <FileCheck className="w-4 h-4" />
              <span>Barcha Maktablarni Sheetlarda Yuklash (.xlsx)</span>
            </button>
          </div>
        </div>

        {/* Quick Schools Pills Preview */}
        <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center gap-3 overflow-x-auto pb-1 text-xs">
          <span className="text-[11px] font-bold text-slate-400 shrink-0 flex items-center gap-1">
            <Table className="w-3.5 h-3.5 text-emerald-400" />
            Fayldagi Varaqlar (Sheet-lar):
          </span>
          <span className="bg-emerald-950 text-emerald-300 border border-emerald-500/40 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold shrink-0">
            📊 Barcha Maktablar Yig'masi
          </span>
          {effectiveSchools.map((s) => (
            <button
              key={s.id}
              onClick={() => exportSingleSchoolToExcel(s)}
              className="bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 px-2.5 py-1 rounded-lg text-[10px] font-mono shrink-0 flex items-center gap-1 group transition"
              title={`${s.name} alohida faylini yuklash`}
            >
              <span>🏫 Maktab {s.number}</span>
              <Download className="w-3 h-3 text-slate-400 group-hover:text-emerald-400" />
            </button>
          ))}
          <span className="bg-slate-800 text-slate-300 border border-slate-700 px-2.5 py-1 rounded-lg text-[10px] font-mono shrink-0">
            📋 Barcha O'qituvchilar
          </span>
          <span className="bg-slate-800 text-slate-300 border border-slate-700 px-2.5 py-1 rounded-lg text-[10px] font-mono shrink-0">
            🎓 Barcha Sinflar
          </span>
        </div>
      </div>

      {/* Report Type Selector Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setReportType('multi_sheets')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            reportType === 'multi_sheets'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
              : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          <Layers className="w-4 h-4" />
          Barcha Maktablar Yig'ma Hisoboti
        </button>

        <button
          onClick={() => setReportType('teacher')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            reportType === 'teacher'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
              : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          Oʻqituvchilar Kesimida Dars Yuklamasi ({school.number}-Maktab)
        </button>

        <button
          onClick={() => setReportType('class')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            reportType === 'class'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
              : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          Sinflar Kesimida Fanlar ({school.number}-Maktab)
        </button>

        <button
          onClick={() => setReportType('summary')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            reportType === 'summary'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
              : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Maktab Pasport Yig'masi
        </button>
      </div>

      {/* REPORT TYPE 0: All Schools Multi-Sheets Summary View */}
      {reportType === 'multi_sheets' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  <span>Tizimdagi Barcha Maktablar Yig'ma Jadvali</span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Excel yuklanganda ushbu har bir maktab alohida varaqlarda (sheet) jamlanadi
                </p>
              </div>

              <span className="text-xs font-mono font-bold px-3 py-1 bg-slate-800 text-emerald-400 rounded-lg border border-slate-700">
                {effectiveSchools.length} ta maktab
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 px-4">T/r</th>
                    <th className="py-3.5 px-4">Maktab Nomi</th>
                    <th className="py-3.5 px-4">Raqami</th>
                    <th className="py-3.5 px-4">Joylashuvi</th>
                    <th className="py-3.5 px-4 text-center">O'qituvchilar Soni</th>
                    <th className="py-3.5 px-4 text-center">Sinflar Soni</th>
                    <th className="py-3.5 px-4 text-center">Jami Soat</th>
                    <th className="py-3.5 px-4 text-right">Alohida Sheet Yuklash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {effectiveSchools.map((sch, idx) => {
                    const schTeachers = teachers.filter((t) => t.schoolId === sch.id);
                    const schClasses = classes.filter((c) => c.schoolId === sch.id);
                    const schAllocations = allocations.filter((a) => a.schoolId === sch.id);
                    const totalHours = schAllocations.reduce((sum, a) => (a.teacherId ? sum + a.hours : sum), 0);

                    return (
                      <tr key={sch.id} className="hover:bg-slate-800/40 transition">
                        <td className="py-3 px-4 font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-4 font-bold text-white flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-blue-400" />
                          <span>{sch.name}</span>
                          {sch.id === school.id && (
                            <span className="text-[9px] bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/30">
                              Faol
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                          № {sch.number}
                        </td>
                        <td className="py-3 px-4 text-slate-400">
                          {sch.region}, {sch.district}
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-slate-200">
                          {schTeachers.length} nafar
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-slate-200">
                          {schClasses.length} sinf
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-teal-400">
                          {totalHours} soat
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => exportSingleSchoolToExcel(sch)}
                            className="bg-slate-800 hover:bg-emerald-600 hover:text-white text-emerald-400 px-3 py-1.5 rounded-lg text-xs font-bold transition border border-slate-700 flex items-center gap-1.5 ml-auto"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Sheet (.xlsx)</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* REPORT 1: Teacher Workload Table */}
      {reportType === 'teacher' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <span>{school.name} — O'qituvchilar Dars Yuklamasi Ro'yxati</span>
            </h3>
            <span className="text-xs font-mono text-slate-400">{schoolTeachers.length} nafar o'qituvchi</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-4">T/r</th>
                  <th className="py-3.5 px-4">Xodim F.I.Sh.</th>
                  <th className="py-3.5 px-4">Toifasi</th>
                  <th className="py-3.5 px-4 text-center">3271 Ball</th>
                  <th className="py-3.5 px-4 text-center">Taqsimlangan Soat</th>
                  <th className="py-3.5 px-4">Biriktirilgan Sinflar va Fanlar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {schoolTeachers.map((t, idx) => {
                  const tAllocations = schoolAllocations.filter((a) => a.teacherId === t.id);
                  const assignedHours = tAllocations.reduce((sum, a) => sum + a.hours, 0);

                  return (
                    <tr key={t.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-mono text-slate-500">{idx + 1}</td>
                      <td className="py-3 px-4 font-bold text-white">
                        {t.lastName} {t.firstName} {t.middleName}
                      </td>
                      <td className="py-3 px-4 text-slate-400">
                        {t.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori sinf (5-11)'}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-emerald-400">
                        {t.totalScore}b
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="bg-emerald-950 text-emerald-400 font-mono font-bold px-2.5 py-1 rounded-lg border border-emerald-500/30">
                          {assignedHours} soat
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {tAllocations.length === 0 ? (
                            <span className="text-slate-500 text-[10px] italic">
                              Hali soat biriktirilmagan
                            </span>
                          ) : (
                            tAllocations.map((a) => {
                              const cls = classes.find((c) => c.id === a.classId);
                              const subj = subjects.find((s) => s.id === a.subjectId);

                              return (
                                <span
                                  key={a.id}
                                  className="bg-slate-950 text-slate-200 text-[10px] px-2 py-0.5 rounded border border-slate-800"
                                >
                                  <strong>{cls?.name}</strong>: {subj?.name} ({a.hours}h)
                                </span>
                              );
                            })
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORT 2: Class-Level Subject Breakdown */}
      {reportType === 'class' && (
        <div className="space-y-4">
          {schoolClasses.map((cls) => {
            const clsAllocations = schoolAllocations.filter((a) => a.classId === cls.id);

            return (
              <div
                key={cls.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-extrabold text-emerald-400 font-mono">
                      {cls.name} sinfi
                    </span>
                    <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                      {cls.studentCount} oʻquvchi
                    </span>
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    Jami: {clsAllocations.reduce((a, b) => a + b.hours, 0)} soat/hafta
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                  {clsAllocations.map((a) => {
                    const subj = subjects.find((s) => s.id === a.subjectId);
                    const tch = teachers.find((t) => t.id === a.teacherId);

                    return (
                      <div
                        key={a.id}
                        className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-bold text-slate-200">
                            {subj?.name}
                            {a.groupIndex > 0 && (
                              <span className="text-[10px] text-teal-400 font-mono ml-1">
                                ({a.groupIndex}-guruh)
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-emerald-400 mt-0.5">
                            Oʻqituvchi:{' '}
                            {tch
                              ? `${tch.lastName} ${tch.firstName.charAt(0)}.`
                              : 'Biriktirilmagan'}
                          </div>
                        </div>

                        <span className="bg-slate-900 text-slate-300 font-mono font-bold px-2 py-0.5 rounded text-[11px]">
                          {a.hours}h
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* REPORT 3: Overall School Summary */}
      {reportType === 'summary' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 max-w-2xl">
          <h3 className="text-base font-bold text-white border-b border-slate-800 pb-3">
            {school.name} Boʻyicha Umumiy Dars Taqsimoti Koʻrsatkichlari
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Maktab kodi / raqami:</span>
              <span className="font-bold text-white font-mono">{school.number}</span>
            </div>

            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Joylashuv:</span>
              <span className="font-medium text-slate-200">
                {school.region}, {school.district}
              </span>
            </div>

            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Jami xodimlar / oʻqituvchilar:</span>
              <span className="font-bold text-emerald-400 font-mono">
                {schoolTeachers.length} nafar
              </span>
            </div>

            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Jami sinflar:</span>
              <span className="font-bold text-teal-400 font-mono">
                {schoolClasses.length} ta sinf
              </span>
            </div>

            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Jami taqsimlangan dars soati:</span>
              <span className="font-extrabold text-emerald-400 font-mono text-sm">
                {schoolAllocations.reduce((sum, a) => (a.teacherId ? sum + a.hours : sum), 0)}{' '}
                soat/hafta
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
