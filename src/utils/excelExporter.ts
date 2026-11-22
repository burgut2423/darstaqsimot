import * as XLSX from 'xlsx';
import { WorkloadAllocation, Teacher, SchoolClass, Subject, WaivedHoursLog } from '../types';
import { DistributionResult } from './distributionEngine';

/**
 * High quality Excel Exporter helper for School Workload Distribution system
 */

// 1. Export Workload Distribution Matrix & Teacher List to XLSX
export function exportDistributionToExcel(
  schoolName: string,
  distResult: DistributionResult,
  teachers: Teacher[],
  classes: SchoolClass[],
  subjects: Subject[]
) {
  const wb = XLSX.utils.book_new();

  // --- SHEET 1: Sinf va Fanlar bo'yicha Taqsimot ---
  const sheet1Data: any[] = [];

  // Header rows
  sheet1Data.push([`${schoolName.toUpperCase()} - DARS SOATLARI TAQSIMOTI JADVALI (2026-2027)`]);
  sheet1Data.push([`Chop etilgan sana: ${new Date().toLocaleDateString('uz-UZ')} ${new Date().toLocaleTimeString('uz-UZ')}`]);
  sheet1Data.push([]); // Empty row
  sheet1Data.push([
    'T/r',
    'Sinf',
    'Fan nomi',
    'Guruh',
    'Dars soati',
    'Biriktirilgan o\'qituvchi',
    'O\'qituvchi toifasi',
    'PQ-3271 Balli',
    'Toifa sanasi',
    'Holati',
  ]);

  let index = 1;
  distResult.allocations.forEach((alloc) => {
    const cls = classes.find((c) => c.id === alloc.classId);
    const subj = subjects.find((s) => s.id === alloc.subjectId);
    const tch = teachers.find((t) => t.id === alloc.teacherId);

    const groupStr = alloc.groupIndex === 0 ? 'Butun sinf' : `${alloc.groupIndex}-guruh`;
    const teacherName = tch ? `${tch.lastName} ${tch.firstName} ${tch.middleName || ''}`.trim() : 'Biriktirilmagan';
    const toifa = tch
      ? tch.scores.find((s) => s.requirementId.includes('01'))?.note || (tch.type === 'boshlangich' ? "Boshlang'ich" : 'Mutaxassis')
      : '-';
    const score = tch ? tch.totalScore : 0;
    const catDate = tch?.categoryDate || '-';
    const status = alloc.isLocked ? 'Qulflangan (Qo\'lda)' : alloc.teacherId ? 'Avto taqsimlangan' : 'Vakansiya';

    sheet1Data.push([
      index++,
      cls?.name || 'Noma\'lum sinf',
      subj?.name || 'Noma\'lum fan',
      groupStr,
      alloc.hours,
      teacherName,
      toifa,
      score,
      catDate,
      status,
    ]);
  });

  // Add Summary Rows
  sheet1Data.push([]);
  sheet1Data.push(['UMUMIY XULOSA']);
  sheet1Data.push(['Jami dars soati', distResult.stats.totalRequiredHours]);
  sheet1Data.push(['Taqsimlangan soat', distResult.stats.totalAssignedHours]);
  sheet1Data.push(['Vakansiya (Taqsimlanmagan)', distResult.stats.totalUnassignedHours]);
  sheet1Data.push(['Qamrov foizi', `${distResult.stats.assignedPercentage}%`]);

  const ws1 = XLSX.utils.aoa_to_sheet(sheet1Data);

  // Set column widths for Sheet 1
  ws1['!cols'] = [
    { wch: 6 },  // T/r
    { wch: 12 }, // Sinf
    { wch: 30 }, // Fan
    { wch: 14 }, // Guruh
    { wch: 12 }, // Dars soati
    { wch: 32 }, // O'qituvchi
    { wch: 20 }, // Toifa
    { wch: 14 }, // PQ-3271 Ball
    { wch: 16 }, // Toifa sanasi
    { wch: 22 }, // Holati
  ];

  XLSX.utils.book_append_sheet(wb, ws1, 'Dars_Taqsimoti');

  // --- SHEET 2: O'qituvchilar Yuklamasi va Toifalari ---
  const sheet2Data: any[] = [];
  sheet2Data.push([`${schoolName} - O'QITUVCHILAR YUKLAMASI VA PQ-3271 NIZOMI SводI`]);
  sheet2Data.push([]);
  sheet2Data.push([
    'T/r',
    'F.I.Sh.',
    'Telefon',
    'Mutaxassisligi / Turi',
    '3271 Jami Ball',
    'Toifa Sanasi',
    'Biriktirilgan Soat',
    'Stavka Mezon Me\'yori',
    'Yuklama Holati',
  ]);

  distResult.teacherSummary.forEach((ts, idx) => {
    sheet2Data.push([
      idx + 1,
      `${ts.teacher.lastName} ${ts.teacher.firstName} ${ts.teacher.middleName || ''}`.trim(),
      ts.teacher.phone || '-',
      ts.teacher.type === 'boshlangich' ? "Boshlang'ich sinf" : "Yuqori sinf",
      ts.teacher.totalScore,
      ts.teacher.categoryDate || '-',
      ts.assignedHours,
      ts.maxHours,
      ts.status === 'optimal' ? 'Optimal (1 stavka)' : ts.status === 'ortiqcha' ? 'Yuqori yuklama' : 'Kam soat',
    ]);
  });

  const ws2 = XLSX.utils.aoa_to_sheet(sheet2Data);
  ws2['!cols'] = [
    { wch: 6 },  // T/r
    { wch: 32 }, // F.I.Sh.
    { wch: 18 }, // Tel
    { wch: 22 }, // Mutaxassislik
    { wch: 14 }, // Ball
    { wch: 16 }, // Sanasi
    { wch: 18 }, // Soat
    { wch: 20 }, // Mezon
    { wch: 20 }, // Holat
  ];

  XLSX.utils.book_append_sheet(wb, ws2, 'Oqituvchilar_Yuklamasi');

  // Trigger browser file download
  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Dars_Taqsimoti_${schoolName.replace(/\s+/g, '_')}_${dateStr}.xlsx`);
}

// 2. Export Teachers Full List to Excel
export function exportTeachersToExcel(schoolName: string, teachers: Teacher[], subjects: Subject[]) {
  const wb = XLSX.utils.book_new();
  const data: any[] = [];

  data.push([`${schoolName.toUpperCase()} - PEDAGOG XODIMLAR RO'YXATI VA PQ-3271 KO'RSATKICHLARI`]);
  data.push([`Chop etilgan sana: ${new Date().toLocaleDateString('uz-UZ')}`]);
  data.push([]);
  data.push([
    'T/r',
    'Familiyasi',
    'Ismi',
    'Otasining ismi',
    'Telefon',
    'O\'qituvchi turi',
    'Dars beradigan fanlari',
    'Ikki diplomliligi',
    '3271 Jami Ball',
    'Toifa Olingan Sanasi',
    'Holati',
  ]);

  teachers.forEach((t, i) => {
    const subjNames = t.subjectIds
      .map((sid) => subjects.find((s) => s.id === sid)?.name)
      .filter(Boolean)
      .join(', ');

    data.push([
      i + 1,
      t.lastName,
      t.firstName,
      t.middleName || '',
      t.phone || '-',
      t.type === 'boshlangich' ? "Boshlang'ich" : 'Yuqori sinf',
      subjNames || 'Barcha fanlar',
      t.dualQualification ? 'Mavjud' : 'Yo\'q',
      t.totalScore,
      t.categoryDate || '-',
      t.status === 'faol' ? 'Faol' : t.status === 'tatilda' ? 'Tatilda' : 'Kasal',
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 18 },
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 16 },
    { wch: 35 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 12 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Xodimlar');
  XLSX.writeFile(wb, `Xodimlar_Royxati_${schoolName.replace(/\s+/g, '_')}.xlsx`);
}

// 3. Export Waived Hours Log to Excel
export function exportWaivedHoursToExcel(schoolName: string, logs: WaivedHoursLog[], teachers: Teacher[], subjects: Subject[]) {
  const wb = XLSX.utils.book_new();
  const data: any[] = [];

  data.push([`${schoolName.toUpperCase()} - VOZ KECHILGAN DARS SOATLARI DAF TARI`]);
  data.push([`Chop etilgan sana: ${new Date().toLocaleDateString('uz-UZ')}`]);
  data.push([]);
  data.push([
    'T/r',
    'Sana',
    'Xodim F.I.Sh.',
    'Fan',
    'Voz kechilgan soat',
    'Sababi / Asos',
    'O\'tkazilgan xodim (Yangi)',
  ]);

  logs.forEach((log, i) => {
    const fromTch = teachers.find((t) => t.id === log.teacherId);
    const toTch = teachers.find((t) => t.id === log.reassignedTeacherId);
    const subj = subjects.find((s) => s.id === log.subjectId);

    data.push([
      i + 1,
      log.date,
      fromTch ? `${fromTch.lastName} ${fromTch.firstName}` : 'Noma\'lum',
      subj?.name || 'Noma\'lum fan',
      log.hoursCount,
      log.reason,
      toTch ? `${toTch.lastName} ${toTch.firstName}` : 'Vakansiyaga o\'tkazildi',
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [{ wch: 6 }, { wch: 14 }, { wch: 30 }, { wch: 25 }, { wch: 16 }, { wch: 35 }, { wch: 30 }];

  XLSX.utils.book_append_sheet(wb, ws, 'Voz_Kechilgan_Soatlar');
  XLSX.writeFile(wb, `Voz_Kechilgan_Soatlar_${schoolName.replace(/\s+/g, '_')}.xlsx`);
}

// 4. Download Sample Excel Template for importing Teachers
export function downloadTeacherSampleExcelTemplate() {
  const wb = XLSX.utils.book_new();
  const data: any[] = [];

  data.push(['NAMUNA: PEDAGOG XODIMLARNI TIZIMGA SHABLON ORQALI YUKLASH']);
  data.push(['Eslatma: Ustun nomlarini va tartibini o\'zgartirmang!']);
  data.push([]);
  data.push([
    'Familiyasi',
    'Ismi',
    'Otasining ismi',
    'Telefon',
    'Turi (boshlangich / yuqori)',
    'Fan kodlari (vergul bilan: ONA, MAT, ENG)',
    '3271 Ball',
    'Toifa Olingan Sanasi (YYYY-MM-DD)',
  ]);

  // Sample row 1
  data.push(['Karimov', 'Jasur', 'Anvarovich', '+998 90 123-45-67', 'yuqori', 'MAT, ALG, GEO', 85, '2020-03-15']);
  // Sample row 2
  data.push(['Rahimova', 'Malika', 'Tohirovna', '+998 91 987-65-43', 'boshlangich', 'ONA, MAT, BOSH', 100, '2019-05-10']);

  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 22 },
    { wch: 35 },
    { wch: 12 },
    { wch: 20 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Xodimlar_Shablon');
  XLSX.writeFile(wb, 'Pedagog_Xodimlar_Shablon.xlsx');
}
