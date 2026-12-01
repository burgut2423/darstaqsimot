import * as XLSX from 'xlsx';
import {
  WorkloadAllocation,
  Teacher,
  SchoolClass,
  Subject,
  WaivedHoursLog,
  School,
  CurriculumPlanItem,
  DistributionSettings,
  Vacancy,
  Requirement3271,
  User,
} from '../types';
import {
  DistributionResult,
  TeacherSummaryItem,
  evaluateAllocationsSnapshot,
  getTeacherCategoryLabel,
} from './distributionEngine';

function safeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_\-ʻ’']/g, '_').replace(/_+/g, '_').slice(0, 60);
}

function buildAllocationsSheetRows(
  title: string,
  allocs: WorkloadAllocation[],
  teachers: Teacher[],
  classes: SchoolClass[],
  subjects: Subject[]
) {
  const rows: any[][] = [];
  rows.push([title]);
  rows.push([`Chop etilgan sana: ${new Date().toLocaleDateString('uz-UZ')} ${new Date().toLocaleTimeString('uz-UZ')}`]);
  rows.push([]);
  rows.push([
    'T/r',
    'Sinf',
    'Bosqich',
    'Fan nomi',
    'Guruh',
    'Haftalik soat',
    'Biriktirilgan oʻqituvchi',
    'Malaka toifasi',
    'PQ-3271 Balli',
    'Toifa sanasi',
    'Holati',
  ]);

  let totalH = 0;
  let assignedH = 0;

  allocs.forEach((alloc, idx) => {
    const cls = classes.find((c) => c.id === alloc.classId);
    const subj = subjects.find((s) => s.id === alloc.subjectId);
    const tch = teachers.find((t) => t.id === alloc.teacherId);
    const grade = cls?.grade ?? 5;
    const levelLabel = grade <= 4 ? '1-4 (Boshlangʻich)' : '5-11 (Yuqori)';
    const groupStr = alloc.groupIndex === 0 ? 'Butun sinf' : `${alloc.groupIndex}-guruh`;
    const teacherName = tch
      ? `${tch.lastName} ${tch.firstName} ${tch.middleName || ''}`.trim()
      : 'Biriktirilmagan (Vakansiya)';
    const toifa = tch ? getTeacherCategoryLabel(tch) : '-';
    const score = tch ? tch.totalScore : 0;
    const catDate = tch?.categoryDate || '-';
    const status = !alloc.teacherId
      ? 'Vakansiya'
      : alloc.isLocked
      ? 'Tasdiqlangan / Qulflangan'
      : 'Avto taqsimlangan (PQ-3271)';

    totalH += alloc.hours;
    if (alloc.teacherId) assignedH += alloc.hours;

    rows.push([
      idx + 1,
      cls?.name || alloc.classId,
      levelLabel,
      subj?.name || alloc.subjectId,
      groupStr,
      alloc.hours,
      teacherName,
      toifa,
      score,
      catDate,
      status,
    ]);
  });

  rows.push([]);
  rows.push(['JAMI SOAT:', '', '', '', '', totalH, `Taqsimlangan: ${assignedH} soat`, `Vakansiya: ${totalH - assignedH} soat`]);

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 10 },
    { wch: 18 },
    { wch: 28 },
    { wch: 13 },
    { wch: 13 },
    { wch: 30 },
    { wch: 16 },
    { wch: 13 },
    { wch: 14 },
    { wch: 24 },
  ];
  return ws;
}

function buildLevelTeachersSheet(
  title: string,
  level: '1-4' | '5-11',
  distResult: DistributionResult,
  classes: SchoolClass[],
  subjects: Subject[]
) {
  const rows: any[][] = [];
  rows.push([title]);
  rows.push([
    `Stavka meʼyori: ${level === '1-4' ? '18 soat (1.0 stavka), maksimal 27 soat (1.5 stavka)' : '20 soat (1.0 stavka), maksimal 30 soat (1.5 stavka)'}`,
  ]);
  rows.push([]);
  rows.push([
    'T/r',
    'Oʻqituvchi F.I.Sh.',
    'Asosiy yoʻnalishi',
    'Malaka toifasi',
    'PQ-3271 Ball',
    'Toifa sanasi',
    level === '1-4' ? '1-4 Sinf Soati' : '5-11 Sinf Soati',
    level === '1-4' ? '1-4 Stavka (/18)' : '5-11 Stavka (/20)',
    'Jami Maktab Soati',
    'Biriktirilgan Sinflar va Fanlar',
  ]);

  const classGradeMap = new Map<string, number>();
  classes.forEach((c) => classGradeMap.set(c.id, c.grade));

  const relevant = distResult.teacherSummary.filter((ts) => {
    if (level === '1-4') {
      return ts.primaryHours > 0 || ts.teacher.type === 'boshlangich';
    }
    return ts.upperHours > 0 || ts.teacher.type === 'yuqori';
  });

  let sumLevelHours = 0;

  relevant.forEach((ts, idx) => {
    const t = ts.teacher;
    const levelHours = level === '1-4' ? ts.primaryHours : ts.upperHours;
    const levelStavka = level === '1-4' ? ts.primaryStavka : ts.upperStavka;
    sumLevelHours += levelHours;

    const myLevelAllocs = distResult.allocations.filter((a) => {
      if (a.teacherId !== t.id) return false;
      const g = classGradeMap.get(a.classId) ?? 5;
      return level === '1-4' ? g >= 1 && g <= 4 : g >= 5;
    });

    const details = myLevelAllocs
      .map((a) => {
        const cls = classes.find((c) => c.id === a.classId);
        const subj = subjects.find((s) => s.id === a.subjectId);
        const grp = a.groupIndex > 0 ? ` (${a.groupIndex}-gur)` : '';
        return `${cls?.name || ''} ${subj?.name || ''}${grp} [${a.hours}h]`;
      })
      .join('; ');

    rows.push([
      idx + 1,
      `${t.lastName} ${t.firstName} ${t.middleName || ''}`.trim(),
      t.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori sinf (5-11)',
      getTeacherCategoryLabel(t),
      t.totalScore,
      t.categoryDate || '-',
      levelHours,
      levelStavka,
      ts.assignedHours,
      details || 'Ushbu bosqichda soat biriktirilmagan',
    ]);
  });

  rows.push([]);
  rows.push([
    'JAMI:',
    `${relevant.length} nafar oʻqituvchi`,
    '',
    '',
    '',
    '',
    sumLevelHours,
    Number((sumLevelHours / (level === '1-4' ? 18 : 20)).toFixed(2)),
  ]);

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 30 },
    { wch: 18 },
    { wch: 16 },
    { wch: 13 },
    { wch: 14 },
    { wch: 15 },
    { wch: 16 },
    { wch: 16 },
    { wch: 52 },
  ];
  return ws;
}

// 1. Complete School Workload Distribution Multi-Sheet Export (Separate 1-4 & 5-11 + Waived + Vacancies)
export function exportDistributionToExcel(
  schoolName: string,
  distResult: DistributionResult,
  teachers: Teacher[],
  classes: SchoolClass[],
  subjects: Subject[],
  waivedLogs: WaivedHoursLog[] = []
) {
  const wb = XLSX.utils.book_new();
  const classGradeMap = new Map<string, number>();
  classes.forEach((c) => classGradeMap.set(c.id, c.grade));

  const primaryAllocs = distResult.allocations.filter((a) => (classGradeMap.get(a.classId) ?? 5) <= 4);
  const upperAllocs = distResult.allocations.filter((a) => (classGradeMap.get(a.classId) ?? 5) >= 5);

  // SHEET 1: Umumiy Xulosa (1-4 vs 5-11)
  const summaryRows = [
    [`${schoolName.toUpperCase()} — DARS TAQSIMOTI YIGʻMA XULOSASI (PQ-3271)`],
    [`Sana: ${new Date().toLocaleDateString('uz-UZ')}`],
    [],
    ['Koʻrsatkich', '1-4 Sinflar (Boshlangʻich)', '5-11 Sinflar (Yuqori)', 'Umumiy Jami'],
    [
      'Jami talab qilinadigan soat',
      distResult.stats.primaryRequiredHours,
      distResult.stats.upperRequiredHours,
      distResult.stats.totalRequiredHours,
    ],
    [
      'Taqsimlangan dars soati',
      distResult.stats.primaryAssignedHours,
      distResult.stats.upperAssignedHours,
      distResult.stats.totalAssignedHours,
    ],
    [
      'Taqsimlanmagan (Vakansiya) soat',
      distResult.stats.primaryUnassignedHours,
      distResult.stats.upperUnassignedHours,
      distResult.stats.totalUnassignedHours,
    ],
    [
      'Taqsimot qamrovi (%)',
      `${distResult.stats.primaryAssignedPercentage}%`,
      `${distResult.stats.upperAssignedPercentage}%`,
      `${distResult.stats.assignedPercentage}%`,
    ],
    [
      'Oʻqituvchilar soni (shtat boʻyicha)',
      distResult.stats.primaryTeachersCount,
      distResult.stats.upperTeachersCount,
      distResult.stats.teachersCount,
    ],
    [
      '1.0 stavka meʼyori',
      '18 soat (maks. 27 soat)',
      '20 soat (maks. 30 soat)',
      'PQ-3271 Nizomi',
    ],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 34 }, { wch: 26 }, { wch: 26 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Umumiy_Xulosa');

  // SHEET 2: 1-4 Sinflar Taqsimoti (Alohida)
  const wsPrimaryAllocs = buildAllocationsSheetRows(
    `${schoolName.toUpperCase()} — 1-4 SINFLAR (BOSHLANGʻICH) DARS TAQSIMOTI`,
    primaryAllocs,
    teachers,
    classes,
    subjects
  );
  XLSX.utils.book_append_sheet(wb, wsPrimaryAllocs, '1-4_Sinf_Taqsimoti');

  // SHEET 3: 5-11 Sinflar Taqsimoti (Alohida)
  const wsUpperAllocs = buildAllocationsSheetRows(
    `${schoolName.toUpperCase()} — 5-11 SINFLAR (YUQORI) DARS TAQSIMOTI`,
    upperAllocs,
    teachers,
    classes,
    subjects
  );
  XLSX.utils.book_append_sheet(wb, wsUpperAllocs, '5-11_Sinf_Taqsimoti');

  // SHEET 4: 1-4 O'qituvchilar Yuklamasi (Alohida)
  const wsPrimaryTeachers = buildLevelTeachersSheet(
    `${schoolName.toUpperCase()} — 1-4 SINFLARDA DARS BERUVCHI OʻQITUVCHILAR YUKLAMASI`,
    '1-4',
    distResult,
    classes,
    subjects
  );
  XLSX.utils.book_append_sheet(wb, wsPrimaryTeachers, '1-4_Oqituvchilar');

  // SHEET 5: 5-11 O'qituvchilar Yuklamasi (Alohida)
  const wsUpperTeachers = buildLevelTeachersSheet(
    `${schoolName.toUpperCase()} — 5-11 SINFLARDA DARS BERUVCHI OʻQITUVCHILAR YUKLAMASI`,
    '5-11',
    distResult,
    classes,
    subjects
  );
  XLSX.utils.book_append_sheet(wb, wsUpperTeachers, '5-11_Oqituvchilar');

  // SHEET 6: Barcha O'qituvchilar To'liq Tarifikatsiyasi
  const allTeachersRows: any[][] = [
    [`${schoolName.toUpperCase()} — BARCHA OʻQITUVCHILAR TARIFIKATSIYASI (1-4 VA 5-11 ALOHIDA)`],
    [],
    [
      'T/r',
      'F.I.Sh.',
      'Yoʻnalishi',
      'Malaka toifasi',
      'PQ-3271 Ball',
      'Toifa sanasi',
      '1-4 Sinf Soati',
      '5-11 Sinf Soati',
      'Jami Soat',
      'Jami Stavka',
      'Meʼyor Limiti',
      'Holati',
    ],
  ];
  distResult.teacherSummary.forEach((ts, idx) => {
    allTeachersRows.push([
      idx + 1,
      `${ts.teacher.lastName} ${ts.teacher.firstName} ${ts.teacher.middleName || ''}`.trim(),
      ts.teacher.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori sinf (5-11)',
      getTeacherCategoryLabel(ts.teacher),
      ts.teacher.totalScore,
      ts.teacher.categoryDate || '-',
      ts.primaryHours,
      ts.upperHours,
      ts.assignedHours,
      ts.totalStavka,
      ts.maxHours,
      ts.status === 'optimal' ? 'Optimal' : ts.status === 'ortiqcha' ? 'Limitdan oshgan' : 'Kam yuklama',
    ]);
  });
  const wsAllTch = XLSX.utils.aoa_to_sheet(allTeachersRows);
  wsAllTch['!cols'] = [
    { wch: 6 },
    { wch: 30 },
    { wch: 18 },
    { wch: 15 },
    { wch: 13 },
    { wch: 14 },
    { wch: 14 },
    { wch: 15 },
    { wch: 12 },
    { wch: 13 },
    { wch: 14 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, wsAllTch, 'Barcha_Oqituvchilar_Tarif');

  // SHEET 7: Voz kechilgan soatlar
  if (waivedLogs.length > 0) {
    const waivedRows: any[][] = [
      [`${schoolName.toUpperCase()} — VOZ KECHILGAN SOATLAR VA PQ-3271 QAYTA TAQSIMOTI`],
      [],
      ['T/r', 'Sana', 'Sinf', 'Bosqich', 'Fan', 'Soat', 'Voz kechgan oʻqituvchi', 'Sababi', 'Yozma hujjat', 'Video-rolik', 'Qayta taqsimlangan oʻqituvchi', 'Usul', 'Holati'],
    ];
    waivedLogs.forEach((log, idx) => {
      const cls = classes.find((c) => c.id === log.classId);
      const subj = subjects.find((s) => s.id === log.subjectId);
      const fromT = teachers.find((t) => t.id === log.teacherId);
      const toT = teachers.find((t) => t.id === log.reassignedTeacherId);
      waivedRows.push([
        idx + 1,
        log.date,
        cls?.name || '-',
        cls && cls.grade <= 4 ? '1-4 (Boshlangʻich)' : '5-11 (Yuqori)',
        subj?.name || '-',
        log.hoursCount,
        fromT ? `${fromT.lastName} ${fromT.firstName}` : '-',
        log.reason,
        log.writtenDocument ? log.writtenDocument.fileName : 'Yuklanmagan',
        log.videoProof ? log.videoProof.fileName : 'Yuklanmagan',
        toT ? `${toT.lastName} ${toT.firstName} (${toT.totalScore}b)` : log.status === 'vakansiya' ? 'Vakansiyaga oʻtkazildi' : 'Kutilmoqda',
        log.redistributionMethod === 'avtomatik_3271' ? 'Avtomatik (PQ-3271)' : log.redistributionMethod === 'qolda' ? 'Qoʻlda' : '-',
        log.status,
      ]);
    });
    const wsWaived = XLSX.utils.aoa_to_sheet(waivedRows);
    wsWaived['!cols'] = [
      { wch: 6 }, { wch: 12 }, { wch: 9 }, { wch: 17 }, { wch: 24 }, { wch: 8 },
      { wch: 26 }, { wch: 30 }, { wch: 24 }, { wch: 24 }, { wch: 28 }, { wch: 20 }, { wch: 18 },
    ];
    XLSX.utils.book_append_sheet(wb, wsWaived, 'Voz_Kechilgan_Soatlar');
  }

  // SHEET 8: Vakansiyalar
  const vacRows: any[][] = [
    [`${schoolName.toUpperCase()} — BOʻSH DARS SOATLARI (VAKANSIYALAR)`],
    [],
    ['T/r', 'Sinf', 'Bosqich', 'Fan', 'Guruh', 'Boʻsh soat', 'Stavka'],
  ];
  distResult.unassignedItems.forEach((u, idx) => {
    const rateDiv = u.isPrimaryGrade ? 18 : 20;
    vacRows.push([
      idx + 1,
      u.className,
      u.isPrimaryGrade ? '1-4 (Boshlangʻich)' : '5-11 (Yuqori)',
      u.subjectName,
      u.groupIndex === 0 ? 'Butun sinf' : `${u.groupIndex}-guruh`,
      u.weeklyHours,
      Number((u.weeklyHours / rateDiv).toFixed(2)),
    ]);
  });
  const wsVac = XLSX.utils.aoa_to_sheet(vacRows);
  wsVac['!cols'] = [{ wch: 6 }, { wch: 10 }, { wch: 18 }, { wch: 28 }, { wch: 14 }, { wch: 12 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, wsVac, 'Vakansiyalar');

  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Tarifikatsiya_${safeFileName(schoolName)}_${dateStr}.xlsx`);
}

// 2. Dedicated 1-4 Sinflar (Boshlang'ich) Only Export
export function exportPrimaryOnlyToExcel(
  schoolName: string,
  distResult: DistributionResult,
  teachers: Teacher[],
  classes: SchoolClass[],
  subjects: Subject[]
) {
  const wb = XLSX.utils.book_new();
  const classGradeMap = new Map<string, number>();
  classes.forEach((c) => classGradeMap.set(c.id, c.grade));
  const primaryAllocs = distResult.allocations.filter((a) => (classGradeMap.get(a.classId) ?? 5) <= 4);

  const wsTeachers = buildLevelTeachersSheet(
    `${schoolName.toUpperCase()} — 1-4 SINF (BOSHLANGʻICH) OʻQITUVCHILARGA BERILGAN SOATLAR`,
    '1-4',
    distResult,
    classes,
    subjects
  );
  const wsAllocs = buildAllocationsSheetRows(
    `${schoolName.toUpperCase()} — 1-4 SINFLAR BOʻYICHA DARS TAQSIMOTI JADVALI`,
    primaryAllocs,
    teachers,
    classes,
    subjects
  );

  XLSX.utils.book_append_sheet(wb, wsTeachers, '1-4_Oqituvchilar');
  XLSX.utils.book_append_sheet(wb, wsAllocs, '1-4_Sinf_Taqsimoti');
  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `1_4_Boshlangich_Soatlar_${safeFileName(schoolName)}_${dateStr}.xlsx`);
}

// 3. Dedicated 5-11 Sinflar (Yuqori) Only Export
export function exportUpperOnlyToExcel(
  schoolName: string,
  distResult: DistributionResult,
  teachers: Teacher[],
  classes: SchoolClass[],
  subjects: Subject[]
) {
  const wb = XLSX.utils.book_new();
  const classGradeMap = new Map<string, number>();
  classes.forEach((c) => classGradeMap.set(c.id, c.grade));
  const upperAllocs = distResult.allocations.filter((a) => (classGradeMap.get(a.classId) ?? 5) >= 5);

  const wsTeachers = buildLevelTeachersSheet(
    `${schoolName.toUpperCase()} — 5-11 SINF (YUQORI) OʻQITUVCHILARGA BERILGAN SOATLAR`,
    '5-11',
    distResult,
    classes,
    subjects
  );
  const wsAllocs = buildAllocationsSheetRows(
    `${schoolName.toUpperCase()} — 5-11 SINFLAR BOʻYICHA DARS TAQSIMOTI JADVALI`,
    upperAllocs,
    teachers,
    classes,
    subjects
  );

  XLSX.utils.book_append_sheet(wb, wsTeachers, '5-11_Oqituvchilar');
  XLSX.utils.book_append_sheet(wb, wsAllocs, '5-11_Sinf_Taqsimoti');
  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `5_11_Yuqori_Soatlar_${safeFileName(schoolName)}_${dateStr}.xlsx`);
}

// 4. All Schools Consolidated Multi-Sheet Export
export function exportAllSchoolsMultiSheetExcel(
  schools: School[],
  teachers: Teacher[],
  classes: SchoolClass[],
  subjects: Subject[],
  curriculumPlan: CurriculumPlanItem[],
  allocations: WorkloadAllocation[],
  settingsMap: Record<string, DistributionSettings>,
  waivedLogs: WaivedHoursLog[]
) {
  const wb = XLSX.utils.book_new();

  const summaryRows: any[][] = [
    ['BARCHA MAKTABLAR BOʻYICHA YIGʻMA HISOBOT (1-4 VA 5-11 ALOHIDA)'],
    [`Chop etilgan sana: ${new Date().toLocaleDateString('uz-UZ')}`],
    [],
    [
      'T/r',
      'Maktab raqami',
      'Maktab nomi',
      'Hudud',
      '1-4 Sinflar',
      '5-11 Sinflar',
      '1-4 Oʻqituvchilar',
      '5-11 Oʻqituvchilar',
      '1-4 Taqsimlangan Soat',
      '5-11 Taqsimlangan Soat',
      'Jami Taqsimlangan Soat',
      'Vakant Soat',
      'Qamrov (%)',
    ],
  ];

  const schoolResults = schools.map((sch) => {
    const schSetting = settingsMap[sch.id] || {
      schoolId: sch.id,
      allow30HoursOverload: false,
      primaryMaxHours: 18,
      upperMaxHours: 20,
      customMaxHours: 30,
      autoPrioritizeScore: true,
    };
    const res = evaluateAllocationsSnapshot(
      sch.id,
      classes,
      subjects,
      teachers,
      curriculumPlan,
      schSetting,
      allocations
    );
    return { sch, res };
  });

  schoolResults.forEach(({ sch, res }, idx) => {
    const schClasses = classes.filter((c) => c.schoolId === sch.id);
    summaryRows.push([
      idx + 1,
      sch.number,
      sch.name,
      `${sch.region}, ${sch.district}`,
      schClasses.filter((c) => c.grade <= 4).length,
      schClasses.filter((c) => c.grade >= 5).length,
      res.stats.primaryTeachersCount,
      res.stats.upperTeachersCount,
      res.stats.primaryAssignedHours,
      res.stats.upperAssignedHours,
      res.stats.totalAssignedHours,
      res.stats.totalUnassignedHours,
      `${res.stats.assignedPercentage}%`,
    ]);
  });

  const wsMaster = XLSX.utils.aoa_to_sheet(summaryRows);
  wsMaster['!cols'] = [
    { wch: 6 }, { wch: 14 }, { wch: 36 }, { wch: 28 }, { wch: 12 }, { wch: 12 },
    { wch: 16 }, { wch: 16 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 13 }, { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsMaster, 'Barcha_Maktablar');

  // Individual Sheet per School
  schoolResults.forEach(({ sch, res }) => {
    const rows: any[][] = [
      [`${sch.name.toUpperCase()} — OʻQITUVCHILAR YUKLAMASI (1-4 VA 5-11)`],
      [],
      ['T/r', 'F.I.Sh.', 'Yoʻnalishi', 'Toifa', '3271 Ball', '1-4 Soat', '5-11 Soat', 'Jami Soat', 'Stavka', 'Holati'],
    ];
    res.teacherSummary.forEach((ts, idx) => {
      rows.push([
        idx + 1,
        `${ts.teacher.lastName} ${ts.teacher.firstName} ${ts.teacher.middleName || ''}`.trim(),
        ts.teacher.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori (5-11)',
        getTeacherCategoryLabel(ts.teacher),
        ts.teacher.totalScore,
        ts.primaryHours,
        ts.upperHours,
        ts.assignedHours,
        ts.totalStavka,
        ts.status === 'optimal' ? 'Optimal' : ts.status === 'ortiqcha' ? 'Yuqori' : 'Kam',
      ]);
    });
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
      { wch: 6 }, { wch: 30 }, { wch: 18 }, { wch: 15 }, { wch: 11 },
      { wch: 11 }, { wch: 11 }, { wch: 11 }, { wch: 10 }, { wch: 12 },
    ];
    const sheetName = `Maktab_${sch.number}`.replace(/[\\/*?:[\]]/g, '').slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  });

  // Global Waived Hours Sheet
  const waivedRows: any[][] = [
    ['BARCHA MAKTABLAR — VOZ KECHILGAN SOATLAR VA QAYTA TAQSIMOT JURNALI'],
    [],
    ['T/r', 'Maktab', 'Sana', 'Sinf', 'Fan', 'Soat', 'Voz kechgan', 'Qayta taqsimlangan', 'Holati', 'Sababi'],
  ];
  waivedLogs.forEach((w, idx) => {
    const sch = schools.find((s) => s.id === w.schoolId);
    const cls = classes.find((c) => c.id === w.classId);
    const subj = subjects.find((s) => s.id === w.subjectId);
    const fromT = teachers.find((t) => t.id === w.teacherId);
    const toT = teachers.find((t) => t.id === w.reassignedTeacherId);
    waivedRows.push([
      idx + 1,
      sch?.number || '-',
      w.date,
      cls?.name || '-',
      subj?.name || '-',
      w.hoursCount,
      fromT ? `${fromT.lastName} ${fromT.firstName}` : '-',
      toT ? `${toT.lastName} ${toT.firstName}` : w.status === 'vakansiya' ? 'Vakansiya' : 'Kutilmoqda',
      w.status,
      w.reason,
    ]);
  });
  const wsWaived = XLSX.utils.aoa_to_sheet(waivedRows);
  wsWaived['!cols'] = [
    { wch: 6 }, { wch: 12 }, { wch: 12 }, { wch: 9 }, { wch: 24 },
    { wch: 8 }, { wch: 24 }, { wch: 24 }, { wch: 18 }, { wch: 32 },
  ];
  XLSX.utils.book_append_sheet(wb, wsWaived, 'Voz_Kechilganlar');

  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Barcha_Maktablar_Hisobot_${dateStr}.xlsx`);
}

// 5. Export Teachers Full List (Separate 1-4 & 5-11 sheets included)
export function exportTeachersToExcel(
  schoolName: string,
  teachers: Teacher[],
  subjects: Subject[],
  teacherSummary?: TeacherSummaryItem[]
) {
  const wb = XLSX.utils.book_new();
  const summaryMap = new Map<string, TeacherSummaryItem>();
  teacherSummary?.forEach((ts) => summaryMap.set(ts.teacher.id, ts));

  const buildSheet = (title: string, list: Teacher[]) => {
    const data: any[][] = [
      [title],
      [`Chop etilgan sana: ${new Date().toLocaleDateString('uz-UZ')}`],
      [],
      [
        'T/r',
        'Familiyasi',
        'Ismi',
        'Otasining ismi',
        'Telefon',
        'Yoʻnalishi',
        'Malaka toifasi',
        'Dars beradigan fanlari',
        'Ikki diplom',
        'PQ-3271 Ball',
        'Toifa Sanasi',
        '1-4 Soat',
        '5-11 Soat',
        'Jami Soat',
        'Stavka',
        'Holati',
      ],
    ];

    list.forEach((t, i) => {
      const subjNames = t.subjectIds
        .map((sid) => subjects.find((s) => s.id === sid)?.name)
        .filter(Boolean)
        .join(', ');
      const ts = summaryMap.get(t.id);

      data.push([
        i + 1,
        t.lastName,
        t.firstName,
        t.middleName || '',
        t.phone || '-',
        t.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori sinf (5-11)',
        getTeacherCategoryLabel(t),
        subjNames || 'Belgilanmagan',
        t.dualQualification ? 'Mavjud' : 'Yoʻq',
        t.totalScore,
        t.categoryDate || '-',
        ts?.primaryHours ?? 0,
        ts?.upperHours ?? 0,
        ts?.assignedHours ?? 0,
        ts?.totalStavka ?? 0,
        t.status === 'faol' ? 'Faol' : t.status === 'tatilda' ? 'Taʼtilda' : 'Kasal',
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(data);
    ws['!cols'] = [
      { wch: 6 }, { wch: 16 }, { wch: 14 }, { wch: 16 }, { wch: 18 }, { wch: 18 },
      { wch: 14 }, { wch: 32 }, { wch: 12 }, { wch: 13 }, { wch: 14 },
      { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 12 },
    ];
    return ws;
  };

  XLSX.utils.book_append_sheet(
    wb,
    buildSheet(`${schoolName.toUpperCase()} — BARCHA PEDAGOG XODIMLAR`, teachers),
    'Barcha_Xodimlar'
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildSheet(
      `${schoolName.toUpperCase()} — BOSHLANGʻICH SINF (1-4) OʻQITUVCHILARI`,
      teachers.filter((t) => t.type === 'boshlangich')
    ),
    '1-4_Boshlangich'
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildSheet(
      `${schoolName.toUpperCase()} — YUQORI SINF (5-11) OʻQITUVCHILARI`,
      teachers.filter((t) => t.type === 'yuqori')
    ),
    '5-11_Yuqori'
  );

  XLSX.writeFile(wb, `Xodimlar_Royxati_${safeFileName(schoolName)}.xlsx`);
}

// 6. Export Waived Hours Log to Excel
export function exportWaivedHoursToExcel(
  schoolName: string,
  logs: WaivedHoursLog[],
  teachers: Teacher[],
  subjects: Subject[],
  classes: SchoolClass[] = []
) {
  const wb = XLSX.utils.book_new();
  const data: any[][] = [
    [`${schoolName.toUpperCase()} — VOZ KECHILGAN SOATLAR VA PQ-3271 QAYTA TAQSIMOT DAFTARI`],
    [`Chop etilgan sana: ${new Date().toLocaleDateString('uz-UZ')}`],
    [],
    [
      'T/r',
      'Sana',
      'Sinf',
      'Bosqich',
      'Fan',
      'Guruh',
      'Voz kechilgan soat',
      'Voz kechgan oʻqituvchi',
      'Sababi / Asos',
      'Yozma ariza hujjati',
      'Tasdiqlovchi video-rolik',
      'Qayta taqsimlangan oʻqituvchi',
      'Taqsimot usuli',
      'Holati',
      'PQ-3271 Asosnoma / Izoh',
    ],
  ];

  logs.forEach((log, i) => {
    const fromTch = teachers.find((t) => t.id === log.teacherId);
    const toTch = teachers.find((t) => t.id === log.reassignedTeacherId);
    const subj = subjects.find((s) => s.id === log.subjectId);
    const cls = classes.find((c) => c.id === log.classId);

    data.push([
      i + 1,
      log.date,
      cls?.name || '-',
      cls ? (cls.grade <= 4 ? '1-4 (Boshlangʻich)' : '5-11 (Yuqori)') : '-',
      subj?.name || 'Nomaʻlum fan',
      log.groupIndex ? `${log.groupIndex}-guruh` : 'Butun sinf',
      log.hoursCount,
      fromTch ? `${fromTch.lastName} ${fromTch.firstName} (${fromTch.totalScore}b)` : 'Nomaʻlum',
      log.reason,
      log.writtenDocument ? `Yuklangan (${log.writtenDocument.fileName})` : 'Yuklanmagan',
      log.videoProof ? `Yuklangan (${log.videoProof.fileName})` : 'Yuklanmagan',
      toTch
        ? `${toTch.lastName} ${toTch.firstName} (${toTch.totalScore}b)`
        : log.status === 'vakansiya'
        ? 'Vakansiyaga oʻtkazildi'
        : 'Hali taqsimlanmagan',
      log.redistributionMethod === 'avtomatik_3271'
        ? 'Avtomatik (PQ-3271 Nizom)'
        : log.redistributionMethod === 'qolda'
        ? 'Qoʻlda tanlangan'
        : log.redistributionMethod === 'vakansiya'
        ? 'Vakansiya'
        : '-',
      log.status === 'qayta_taqsimlangan'
        ? 'Qayta taqsimlangan'
        : log.status === 'vakansiya'
        ? 'Vakansiya'
        : log.status === 'tasdiqlangan'
        ? 'Tasdiqlangan'
        : 'Kutilmoqda',
      log.redistributionReason || log.notes || '-',
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [
    { wch: 6 }, { wch: 12 }, { wch: 9 }, { wch: 18 }, { wch: 24 }, { wch: 12 },
    { wch: 16 }, { wch: 28 }, { wch: 30 }, { wch: 26 }, { wch: 26 }, { wch: 28 }, { wch: 22 }, { wch: 18 }, { wch: 42 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Voz_Kechilgan_Soatlar');
  XLSX.writeFile(wb, `Voz_Kechilgan_Soatlar_${safeFileName(schoolName)}.xlsx`);
}

// 7. Export Vacancies to Excel
export function exportVacanciesToExcel(schoolName: string, vacancies: Vacancy[]) {
  const wb = XLSX.utils.book_new();
  const rows: any[][] = [
    [`${schoolName.toUpperCase()} — BOʻSH DARS SOATLARI VA VAKANSIYALAR ROʻYXATI`],
    [`Sana: ${new Date().toLocaleDateString('uz-UZ')}`],
    [],
    ['T/r', 'Fan nomi', 'Sinflar bosqichi', 'Boʻsh soat', 'Stavka hisobi', 'Malaka talabi', 'Holati', 'Eʼlon sanasi', 'Muddat'],
  ];

  vacancies.forEach((v, idx) => {
    rows.push([
      idx + 1,
      v.subjectName,
      v.gradeRange,
      v.vacantHours,
      v.rateEstimate,
      v.qualificationRequired,
      v.status === 'ochiq' ? 'Ochiq vakant' : v.status === 'e_konkurs' ? 'E-Konkurs' : v.status === 'jarayonda' ? 'Jarayonda' : 'Toʻldirilgan',
      v.postedDate,
      v.deadlineDate || '-',
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 }, { wch: 28 }, { wch: 16 }, { wch: 12 }, { wch: 22 }, { wch: 30 }, { wch: 16 }, { wch: 14 }, { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Vakansiyalar');
  XLSX.writeFile(wb, `Vakansiyalar_${safeFileName(schoolName)}.xlsx`);
}

// 8. Personal Teacher Workload Export (Teacher Portal)
export function exportSingleTeacherWorkloadToExcel(
  school: School,
  teacher: Teacher,
  summary: TeacherSummaryItem,
  myAllocations: WorkloadAllocation[],
  classes: SchoolClass[],
  subjects: Subject[],
  requirements: Requirement3271[]
) {
  const wb = XLSX.utils.book_new();
  const fullName = `${teacher.lastName} ${teacher.firstName} ${teacher.middleName || ''}`.trim();

  const rows: any[][] = [
    [`SHAXSIY DARS YUKLAMASI VARAQASI (TARIFIKATSIYA) — ${school.name.toUpperCase()}`],
    [`Oʻqituvchi: ${fullName}`],
    [
      `Yoʻnalishi: ${teacher.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori sinf (5-11)'}`,
      `Toifasi: ${getTeacherCategoryLabel(teacher)}`,
      `PQ-3271 Balli: ${teacher.totalScore} ball`,
    ],
    [
      `1-4 sinflarda: ${summary.primaryHours} soat (${summary.primaryStavka} stavka)`,
      `5-11 sinflarda: ${summary.upperHours} soat (${summary.upperStavka} stavka)`,
      `Jami: ${summary.assignedHours} soat (${summary.totalStavka} stavka)`,
    ],
    [],
    ['T/r', 'Sinf', 'Bosqich', 'Fan nomi', 'Guruh', 'Haftalik soat', 'Holati'],
  ];

  myAllocations.forEach((a, idx) => {
    const cls = classes.find((c) => c.id === a.classId);
    const subj = subjects.find((s) => s.id === a.subjectId);
    rows.push([
      idx + 1,
      cls?.name || '-',
      cls && cls.grade <= 4 ? '1-4 (Boshlangʻich)' : '5-11 (Yuqori)',
      subj?.name || '-',
      a.groupIndex === 0 ? 'Butun sinf' : `${a.groupIndex}-guruh`,
      a.hours,
      a.isLocked ? 'Tasdiqlangan' : 'PQ-3271 Avto',
    ]);
  });

  const ws1 = XLSX.utils.aoa_to_sheet(rows);
  ws1['!cols'] = [{ wch: 6 }, { wch: 10 }, { wch: 18 }, { wch: 30 }, { wch: 14 }, { wch: 14 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, ws1, 'Shaxsiy_Yuklama');

  // Sheet 2: PQ-3271 Score breakdown
  const scoreRows: any[][] = [
    [`PQ-3271 BAHOLASH MEZONLARI — ${fullName}`],
    [],
    ['Kod', 'Mezon nomi', 'Toʻplangan ball', 'Maksimal ball', 'Izoh'],
  ];
  requirements.forEach((r) => {
    const sc = teacher.scores.find((s) => s.requirementId === r.id);
    scoreRows.push([r.code, r.title, sc?.points || 0, r.maxPoints, sc?.note || '-']);
  });
  scoreRows.push(['', 'JAMI PQ-3271 BALL:', teacher.totalScore]);
  const ws2 = XLSX.utils.aoa_to_sheet(scoreRows);
  ws2['!cols'] = [{ wch: 14 }, { wch: 42 }, { wch: 16 }, { wch: 16 }, { wch: 32 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'PQ3271_Ballar');

  XLSX.writeFile(wb, `Yuklama_${safeFileName(fullName)}.xlsx`);
}

// 9. Export Curriculum Plan to Excel
export function exportCurriculumToExcel(curriculumPlan: CurriculumPlanItem[]) {
  const wb = XLSX.utils.book_new();
  const rows: any[][] = [
    ['UMUMTAʼLIM MAKTABLARI UCHUN TAYANCH OʻQUV REJA (1-11 SINFLAR)'],
    [],
    ['T/r', 'Kod', 'Fan nomi', 'Yoʻnalish', '1', '2', '3', '4', '1-4 Jami', '5', '6', '7', '8', '9', '10', '11', '5-11 Jami', 'Umumiy Jami'],
  ];

  curriculumPlan.forEach((item) => {
    const pSum = [1, 2, 3, 4].reduce((s, g) => s + (item.weeklyHoursByGrade[g] || 0), 0);
    const uSum = [5, 6, 7, 8, 9, 10, 11].reduce((s, g) => s + (item.weeklyHoursByGrade[g] || 0), 0);
    rows.push([
      item.orderNumber,
      item.code,
      item.subjectName,
      item.category,
      item.weeklyHoursByGrade[1] || 0,
      item.weeklyHoursByGrade[2] || 0,
      item.weeklyHoursByGrade[3] || 0,
      item.weeklyHoursByGrade[4] || 0,
      pSum,
      item.weeklyHoursByGrade[5] || 0,
      item.weeklyHoursByGrade[6] || 0,
      item.weeklyHoursByGrade[7] || 0,
      item.weeklyHoursByGrade[8] || 0,
      item.weeklyHoursByGrade[9] || 0,
      item.weeklyHoursByGrade[10] || 0,
      item.weeklyHoursByGrade[11] || 0,
      uSum,
      item.totalWeeklyHours,
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 5 }, { wch: 8 }, { wch: 30 }, { wch: 14 },
    { wch: 5 }, { wch: 5 }, { wch: 5 }, { wch: 5 }, { wch: 10 },
    { wch: 5 }, { wch: 5 }, { wch: 5 }, { wch: 5 }, { wch: 5 }, { wch: 5 }, { wch: 5 }, { wch: 10 }, { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Oquv_Reja');
  XLSX.writeFile(wb, 'Tayanch_Oquv_Reja_1_11.xlsx');
}

// 10. Download Sample Excel Template for importing Teachers
export function downloadTeacherSampleExcelTemplate() {
  const wb = XLSX.utils.book_new();
  const data: any[][] = [
    ['NAMUNA: PEDAGOG XODIMLARNI TIZIMGA SHABLON ORQALI YUKLASH'],
    ['Eslatma: Ustun nomlarini va tartibini oʻzgartirmang!'],
    [],
    [
      'Familiyasi',
      'Ismi',
      'Otasining ismi',
      'Telefon',
      'Turi (boshlangich / yuqori)',
      'Fan kodlari (vergul bilan: ONA, MAT, ENG)',
      '3271 Ball',
      'Toifa Olingan Sanasi (YYYY-MM-DD)',
    ],
    ['Karimov', 'Jasur', 'Anvarovich', '+998 90 123-45-67', 'yuqori', 'MAT, ALG, GEO', 85, '2020-03-15'],
    ['Rahimova', 'Malika', 'Tohirovna', '+998 91 987-65-43', 'boshlangich', 'ONA, OQS, MAT, BOSH', 100, '2019-05-10'],
  ];

  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [
    { wch: 16 }, { wch: 16 }, { wch: 18 }, { wch: 18 },
    { wch: 24 }, { wch: 35 }, { wch: 12 }, { wch: 24 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Xodimlar_Shablon');
  XLSX.writeFile(wb, 'Pedagog_Xodimlar_Shablon.xlsx');
}

// 11. Export Auto-Generated Teacher Login Credentials Sheet
export function exportTeacherCredentialsToExcel(
  schoolName: string,
  teachers: Teacher[],
  users: User[],
  subjects: Subject[]
) {
  const wb = XLSX.utils.book_new();
  const userByTeacherId = new Map<string, User>();
  users.forEach((u) => {
    if (u.role === 'teacher' && u.teacherId) {
      userByTeacherId.set(u.teacherId, u);
    }
  });

  const rows: any[][] = [
    [`${schoolName.toUpperCase()} — OʻQITUVCHILAR SHAXSIY KABINETI LOGIN VA PAROLLARI`],
    [`Sana: ${new Date().toLocaleDateString('uz-UZ')} | Eslatma: Har bir xodimga shaxsiy kirish maʼlumotini tarqating.`],
    [],
    ['T/r', 'F.I.Sh.', 'Bosqich', 'Fanlari', 'Login (Username)', 'Parol', 'Holati'],
  ];

  teachers.forEach((t, idx) => {
    const acc = userByTeacherId.get(t.id);
    const subjNames = subjects
      .filter((s) => t.subjectIds.includes(s.id))
      .map((s) => s.name)
      .join(', ');
    rows.push([
      idx + 1,
      `${t.lastName} ${t.firstName} ${t.middleName || ''}`.trim(),
      t.type === 'boshlangich' ? '1-4 (Boshlangʻich)' : '5-11 (Yuqori)',
      subjNames || '-',
      acc?.username || 'Yaratilmagan',
      acc?.password || '-',
      t.status === 'faol' ? 'Faol' : t.status,
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 }, { wch: 32 }, { wch: 18 }, { wch: 32 }, { wch: 22 }, { wch: 14 }, { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Xodimlar_Login_Parol');
  XLSX.writeFile(wb, `Login_Parollar_${safeFileName(schoolName)}.xlsx`);
}
