import {
  SchoolClass,
  Subject,
  Teacher,
  CurriculumPlanItem,
  WorkloadAllocation,
  DistributionSettings,
  WaivedHoursLog,
} from '../types';

export interface RequiredSubjectHours {
  classId: string;
  className: string;
  grade: number;
  subjectId: string;
  subjectName: string;
  groupIndex: number; // 0 = full class, 1 = 1-guruh, 2 = 2-guruh
  weeklyHours: number;
  isPrimaryGrade: boolean; // true for 1-4, false for 5-11
}

export interface TeacherSummaryItem {
  teacher: Teacher;
  assignedHours: number;
  primaryHours: number; // 1-4 sinflardagi soatlar
  upperHours: number; // 5-11 sinflardagi soatlar
  primaryStavka: number; // primaryHours / 18
  upperStavka: number; // upperHours / 20
  totalStavka: number; // primaryStavka + upperStavka
  maxHours: number;
  standardMaxHours: number;
  overloadMaxHours: number;
  status: 'optimal' | 'kam' | 'ortiqcha';
  assignedClassesCount: number;
  primaryClassesCount: number;
  upperClassesCount: number;
}

export interface DistributionStats {
  totalRequiredHours: number;
  totalAssignedHours: number;
  totalUnassignedHours: number;
  assignedPercentage: number;
  teachersCount: number;

  // 1-4 sinf (Boshlang'ich) alohida
  primaryRequiredHours: number;
  primaryAssignedHours: number;
  primaryUnassignedHours: number;
  primaryAssignedPercentage: number;
  primaryTeachersCount: number;

  // 5-11 sinf (Yuqori) alohida
  upperRequiredHours: number;
  upperAssignedHours: number;
  upperUnassignedHours: number;
  upperAssignedPercentage: number;
  upperTeachersCount: number;
}

export interface DistributionResult {
  allocations: WorkloadAllocation[];
  teacherSummary: TeacherSummaryItem[];
  unassignedItems: RequiredSubjectHours[];
  stats: DistributionStats;
}

export interface WaivedCandidateEvaluation {
  teacher: Teacher;
  priorityRank: number;
  currentTotalHours: number;
  currentPrimaryHours: number;
  currentUpperHours: number;
  newTotalHours: number;
  maxStandardLimit: number;
  maxOverloadLimit: number;
  matchType: 'asosiy_fan' | 'ikki_diplom' | 'boshlangich_asosiy';
  fitsStandard: boolean;
  fitsOverload: boolean;
  isEligible: boolean;
  reason: string;
}

export function getTeacherCategoryLabel(teacher: Teacher): string {
  const catScore = teacher.scores.find(
    (s) => s.requirementId === 'req-1' || s.requirementId.includes('01')
  );
  if (catScore) {
    if (catScore.note && catScore.note.trim()) return catScore.note;
    if (catScore.points >= 30) return 'Oliy toifa';
    if (catScore.points >= 20) return '1-toifa';
    if (catScore.points >= 10) return '2-toifa';
    return 'Mutaxassis';
  }
  if (teacher.totalScore >= 80) return 'Oliy toifa';
  if (teacher.totalScore >= 55) return '1-toifa';
  if (teacher.totalScore >= 30) return '2-toifa';
  return 'Mutaxassis';
}

export function getTeacherLimits(
  teacher: Teacher,
  settings: DistributionSettings
): { standardMax: number; overloadMax: number; effectiveMax: number } {
  const standardMax =
    teacher.type === 'boshlangich' ? settings.primaryMaxHours : settings.upperMaxHours;
  // 1.5 stavka limit: 1-4 sinf (18 * 1.5 = 27 soat), 5-11 sinf (20 * 1.5 = 30 soat)
  const overloadMax =
    teacher.type === 'boshlangich'
      ? Math.min(settings.customMaxHours, Math.round(settings.primaryMaxHours * 1.5))
      : settings.customMaxHours;

  const effectiveMax =
    settings.allow30HoursOverload || teacher.allowOverloadUpTo30 ? overloadMax : standardMax;

  return { standardMax, overloadMax, effectiveMax };
}

export function sortTeachersByPQ3271(teachers: Teacher[]): Teacher[] {
  return [...teachers].sort((a, b) => {
    // 1. PQ-3271 jami balli (yuqori ball ustuvor)
    if (b.totalScore !== a.totalScore) {
      return b.totalScore - a.totalScore;
    }
    // 2. Malaka toifasi olingan sanasi (ertaroq olgan ustuvor)
    if (a.categoryDate && b.categoryDate) {
      const diff = new Date(a.categoryDate).getTime() - new Date(b.categoryDate).getTime();
      if (diff !== 0) return diff;
    }
    if (a.categoryDate && !b.categoryDate) return -1;
    if (!a.categoryDate && b.categoryDate) return 1;
    // 3. Familiya bo'yicha barqaror tartib
    return a.lastName.localeCompare(b.lastName);
  });
}

export function isPrimaryCoreSubjectName(grade: number, subjectName: string): boolean {
  if (grade < 1 || grade > 4) return false;
  const nameLower = subjectName.toLowerCase();

  // 1-4 sinflarda mutaxassis o'qituvchilar o'tadigan fanlar
  const isSpecialistOnly =
    nameLower.includes('chet tili') ||
    nameLower.includes('ingliz') ||
    nameLower.includes('nemis') ||
    nameLower.includes('fransuz') ||
    nameLower.includes('rus tili') ||
    nameLower.includes('musiqa') ||
    nameLower.includes('jismoniy') ||
    nameLower.includes('informatika');

  return !isSpecialistOnly;
}

export function calculateRequiredHoursForSchool(
  schoolId: string,
  classes: SchoolClass[],
  subjects: Subject[],
  curriculumPlan: CurriculumPlanItem[]
): RequiredSubjectHours[] {
  const result: RequiredSubjectHours[] = [];
  const schoolClasses = classes
    .filter((c) => c.schoolId === schoolId)
    .sort((a, b) => (a.grade !== b.grade ? a.grade - b.grade : a.letter.localeCompare(b.letter)));

  schoolClasses.forEach((cls) => {
    const isPrimaryGrade = cls.grade >= 1 && cls.grade <= 4;

    curriculumPlan.forEach((currItem) => {
      const hoursForGrade = currItem.weeklyHoursByGrade[cls.grade] || 0;
      if (hoursForGrade <= 0) return;

      const matchedSubject = subjects.find(
        (s) => s.code === currItem.code || s.name === currItem.subjectName
      );
      if (!matchedSubject) return;

      // Bo'linadigan fanlar 25 va undan ortiq o'quvchi bo'lgan sinflarda 2 guruhga bo'linadi
      const shouldSplit = matchedSubject.isSplitted && cls.studentCount >= 25;

      if (shouldSplit) {
        result.push({
          classId: cls.id,
          className: cls.name,
          grade: cls.grade,
          subjectId: matchedSubject.id,
          subjectName: matchedSubject.name,
          groupIndex: 1,
          weeklyHours: hoursForGrade,
          isPrimaryGrade,
        });
        result.push({
          classId: cls.id,
          className: cls.name,
          grade: cls.grade,
          subjectId: matchedSubject.id,
          subjectName: matchedSubject.name,
          groupIndex: 2,
          weeklyHours: hoursForGrade,
          isPrimaryGrade,
        });
      } else {
        result.push({
          classId: cls.id,
          className: cls.name,
          grade: cls.grade,
          subjectId: matchedSubject.id,
          subjectName: matchedSubject.name,
          groupIndex: 0,
          weeklyHours: hoursForGrade,
          isPrimaryGrade,
        });
      }
    });
  });

  return result;
}

/**
 * Evaluates an existing allocations array against curriculum requirements without mutating or auto-assigning.
 * Separates 1-4 (Primary) and 5-11 (Upper) metrics cleanly.
 */
export function evaluateAllocationsSnapshot(
  schoolId: string,
  classes: SchoolClass[],
  subjects: Subject[],
  teachers: Teacher[],
  curriculumPlan: CurriculumPlanItem[],
  settings: DistributionSettings,
  allocations: WorkloadAllocation[]
): DistributionResult {
  const schoolClasses = classes.filter((c) => c.schoolId === schoolId);
  const classGradeMap = new Map<string, number>();
  schoolClasses.forEach((c) => classGradeMap.set(c.id, c.grade));

  const schoolTeachers = sortTeachersByPQ3271(
    teachers.filter((t) => t.schoolId === schoolId)
  );

  const requiredHours = calculateRequiredHoursForSchool(
    schoolId,
    classes,
    subjects,
    curriculumPlan
  );

  const schoolAllocs = allocations.filter((a) => a.schoolId === schoolId);
  const allocMap = new Map<string, WorkloadAllocation>();
  schoolAllocs.forEach((a) => {
    allocMap.set(`${a.classId}_${a.subjectId}_${a.groupIndex}`, a);
  });

  const normalizedAllocations: WorkloadAllocation[] = [];
  const unassignedItems: RequiredSubjectHours[] = [];

  requiredHours.forEach((req) => {
    const key = `${req.classId}_${req.subjectId}_${req.groupIndex}`;
    const existing = allocMap.get(key);
    if (existing && existing.teacherId) {
      normalizedAllocations.push({
        ...existing,
        hours: req.weeklyHours,
      });
    } else {
      normalizedAllocations.push({
        id: existing?.id || `alloc-${req.classId}-${req.subjectId}-${req.groupIndex}`,
        schoolId,
        classId: req.classId,
        subjectId: req.subjectId,
        groupIndex: req.groupIndex,
        teacherId: null,
        hours: req.weeklyHours,
        isAutoAssigned: false,
        isLocked: existing?.isLocked || false,
      });
      unassignedItems.push(req);
    }
  });

  const teacherSummary: TeacherSummaryItem[] = schoolTeachers.map((teacher) => {
    const myAllocs = normalizedAllocations.filter((a) => a.teacherId === teacher.id);
    let primaryHours = 0;
    let upperHours = 0;
    const primaryClassSet = new Set<string>();
    const upperClassSet = new Set<string>();
    const allClassSet = new Set<string>();

    myAllocs.forEach((a) => {
      const grade = classGradeMap.get(a.classId) || 5;
      allClassSet.add(a.classId);
      if (grade >= 1 && grade <= 4) {
        primaryHours += a.hours;
        primaryClassSet.add(a.classId);
      } else {
        upperHours += a.hours;
        upperClassSet.add(a.classId);
      }
    });

    const assignedHours = primaryHours + upperHours;
    const primaryStavka = Number((primaryHours / (settings.primaryMaxHours || 18)).toFixed(2));
    const upperStavka = Number((upperHours / (settings.upperMaxHours || 20)).toFixed(2));
    const totalStavka = Number((primaryStavka + upperStavka).toFixed(2));

    const { standardMax, overloadMax, effectiveMax } = getTeacherLimits(teacher, settings);

    let status: 'optimal' | 'kam' | 'ortiqcha' = 'optimal';
    if (assignedHours < standardMax) status = 'kam';
    else if (assignedHours > effectiveMax) status = 'ortiqcha';

    return {
      teacher,
      assignedHours,
      primaryHours,
      upperHours,
      primaryStavka,
      upperStavka,
      totalStavka,
      maxHours: effectiveMax,
      standardMaxHours: standardMax,
      overloadMaxHours: overloadMax,
      status,
      assignedClassesCount: allClassSet.size,
      primaryClassesCount: primaryClassSet.size,
      upperClassesCount: upperClassSet.size,
    };
  });

  const primaryReqs = requiredHours.filter((r) => r.isPrimaryGrade);
  const upperReqs = requiredHours.filter((r) => !r.isPrimaryGrade);

  const primaryRequiredHours = primaryReqs.reduce((sum, r) => sum + r.weeklyHours, 0);
  const upperRequiredHours = upperReqs.reduce((sum, r) => sum + r.weeklyHours, 0);
  const totalRequiredHours = primaryRequiredHours + upperRequiredHours;

  let primaryAssignedHours = 0;
  let upperAssignedHours = 0;
  normalizedAllocations.forEach((a) => {
    if (!a.teacherId) return;
    const grade = classGradeMap.get(a.classId) || 5;
    if (grade >= 1 && grade <= 4) primaryAssignedHours += a.hours;
    else upperAssignedHours += a.hours;
  });

  const totalAssignedHours = primaryAssignedHours + upperAssignedHours;
  const primaryUnassignedHours = Math.max(0, primaryRequiredHours - primaryAssignedHours);
  const upperUnassignedHours = Math.max(0, upperRequiredHours - upperAssignedHours);
  const totalUnassignedHours = Math.max(0, totalRequiredHours - totalAssignedHours);

  const assignedPercentage =
    totalRequiredHours > 0 ? Math.round((totalAssignedHours / totalRequiredHours) * 100) : 0;
  const primaryAssignedPercentage =
    primaryRequiredHours > 0 ? Math.round((primaryAssignedHours / primaryRequiredHours) * 100) : 0;
  const upperAssignedPercentage =
    upperRequiredHours > 0 ? Math.round((upperAssignedHours / upperRequiredHours) * 100) : 0;

  return {
    allocations: normalizedAllocations,
    teacherSummary,
    unassignedItems,
    stats: {
      totalRequiredHours,
      totalAssignedHours,
      totalUnassignedHours,
      assignedPercentage,
      teachersCount: schoolTeachers.length,

      primaryRequiredHours,
      primaryAssignedHours,
      primaryUnassignedHours,
      primaryAssignedPercentage,
      primaryTeachersCount: schoolTeachers.filter((t) => t.type === 'boshlangich').length,

      upperRequiredHours,
      upperAssignedHours,
      upperUnassignedHours,
      upperAssignedPercentage,
      upperTeachersCount: schoolTeachers.filter((t) => t.type === 'yuqori').length,
    },
  };
}

export function autoDistributeWorkload(
  schoolId: string,
  classes: SchoolClass[],
  subjects: Subject[],
  teachers: Teacher[],
  curriculumPlan: CurriculumPlanItem[],
  settings: DistributionSettings,
  existingAllocations: WorkloadAllocation[] = []
): DistributionResult {
  const schoolTeachers = sortTeachersByPQ3271(
    teachers.filter((t) => t.schoolId === schoolId && t.status === 'faol')
  );

  const requiredHours = calculateRequiredHoursForSchool(
    schoolId,
    classes,
    subjects,
    curriculumPlan
  );

  const teacherAssignedHoursMap = new Map<string, number>();
  schoolTeachers.forEach((t) => teacherAssignedHoursMap.set(t.id, 0));

  const assignedAllocationsMap = new Map<string, WorkloadAllocation>();

  // 1. Preserve Locked Allocations first
  existingAllocations
    .filter((a) => a.schoolId === schoolId)
    .forEach((alloc) => {
      if (alloc.isLocked) {
        const key = `${alloc.classId}_${alloc.subjectId}_${alloc.groupIndex}`;
        assignedAllocationsMap.set(key, alloc);
        if (alloc.teacherId) {
          const current = teacherAssignedHoursMap.get(alloc.teacherId) || 0;
          teacherAssignedHoursMap.set(alloc.teacherId, current + alloc.hours);
        }
      }
    });

  const unlockedItems = requiredHours.filter((item) => {
    const key = `${item.classId}_${item.subjectId}_${item.groupIndex}`;
    return !assignedAllocationsMap.has(key);
  });

  // 2. Process Primary Classes (1-4 sinf) Core Subjects Block (PQ-3271 Rule)
  // Bir 1-4 sinfning barcha asosiy boshlang'ich fanlari yaxlit bitta boshlang'ich sinf o'qituvchisiga biriktiriladi.
  const primaryClassIds = Array.from(
    new Set(unlockedItems.filter((i) => i.isPrimaryGrade).map((i) => i.classId))
  );

  const assignedPrimaryAnchorTeacherIds = new Set<string>();

  primaryClassIds.forEach((classId) => {
    const classItems = unlockedItems.filter((i) => i.classId === classId);
    const coreItems = classItems.filter((i) => isPrimaryCoreSubjectName(i.grade, i.subjectName));
    const totalCoreHours = coreItems.reduce((sum, item) => sum + item.weeklyHours, 0);

    const eligiblePrimaryTeachers = schoolTeachers.filter(
      (t) => t.type === 'boshlangich' || (t.type === 'yuqori' && t.canTakePrimaryClasses)
    );

    let chosenCoreTeacher: Teacher | null = null;

    // Pass 1: Fresh primary teacher who fits total core hours within effectiveMax
    for (const candidate of eligiblePrimaryTeachers) {
      if (assignedPrimaryAnchorTeacherIds.has(candidate.id)) continue;
      const currentHours = teacherAssignedHoursMap.get(candidate.id) || 0;
      const { effectiveMax } = getTeacherLimits(candidate, settings);

      if (currentHours + totalCoreHours <= effectiveMax) {
        chosenCoreTeacher = candidate;
        break;
      }
    }

    // Pass 2: Any primary teacher who fits within overloadMax (27h)
    if (!chosenCoreTeacher) {
      for (const candidate of eligiblePrimaryTeachers) {
        const currentHours = teacherAssignedHoursMap.get(candidate.id) || 0;
        const { overloadMax } = getTeacherLimits(candidate, settings);
        if (currentHours + totalCoreHours <= overloadMax) {
          chosenCoreTeacher = candidate;
          break;
        }
      }
    }

    // Pass 3: Primary teacher with most remaining space (>= 4h)
    if (!chosenCoreTeacher) {
      let maxSpace = -1;
      for (const candidate of eligiblePrimaryTeachers) {
        const currentHours = teacherAssignedHoursMap.get(candidate.id) || 0;
        const { overloadMax } = getTeacherLimits(candidate, settings);
        const space = overloadMax - currentHours;
        if (space > maxSpace && space >= 4) {
          maxSpace = space;
          chosenCoreTeacher = candidate;
        }
      }
    }

    if (chosenCoreTeacher) {
      assignedPrimaryAnchorTeacherIds.add(chosenCoreTeacher.id);
      const teacherId = chosenCoreTeacher.id;
      let currentHours = teacherAssignedHoursMap.get(teacherId) || 0;
      const { effectiveMax, overloadMax } = getTeacherLimits(chosenCoreTeacher, settings);
      const limitToUse = currentHours + totalCoreHours <= effectiveMax ? effectiveMax : overloadMax;

      coreItems.forEach((coreItem) => {
        const key = `${coreItem.classId}_${coreItem.subjectId}_${coreItem.groupIndex}`;
        if (assignedAllocationsMap.has(key)) return;

        if (currentHours + coreItem.weeklyHours <= limitToUse) {
          assignedAllocationsMap.set(key, {
            id: `alloc-${coreItem.classId}-${coreItem.subjectId}-${coreItem.groupIndex}`,
            schoolId,
            classId: coreItem.classId,
            subjectId: coreItem.subjectId,
            groupIndex: coreItem.groupIndex,
            teacherId,
            hours: coreItem.weeklyHours,
            isAutoAssigned: true,
          });
          currentHours += coreItem.weeklyHours;
          teacherAssignedHoursMap.set(teacherId, currentHours);
        }
      });
    }
  });

  // Helper to check grade level compatibility
  const isGradeCompatible = (
    teacher: Teacher,
    grade: number,
    subjectId: string,
    isCorePrimary: boolean
  ): boolean => {
    const isPrimaryGrade = grade >= 1 && grade <= 4;
    if (!isPrimaryGrade) {
      if (teacher.type === 'boshlangich') {
        return (
          teacher.dualQualification &&
          (teacher.dualQualificationSubjectIds?.includes(subjectId) ?? false)
        );
      }
      return true;
    } else {
      if (isCorePrimary) {
        return teacher.type === 'boshlangich' || teacher.canTakePrimaryClasses;
      }
      // 1-4 specialist subjects (Chet tili, Rus tili, Musiqa, Jismoniy tarbiya, Informatika)
      return true;
    }
  };

  // 3. Process All Remaining Unassigned Items (1-4 specialists + 5-11 upper classes)
  requiredHours.forEach((reqItem) => {
    const key = `${reqItem.classId}_${reqItem.subjectId}_${reqItem.groupIndex}`;
    if (assignedAllocationsMap.has(key)) return;

    const isCore = isPrimaryCoreSubjectName(reqItem.grade, reqItem.subjectName);

    // Primary specialists first (exact subjectIds), then dualQualification
    const primaryMatchTeachers = schoolTeachers.filter(
      (t) =>
        t.subjectIds.includes(reqItem.subjectId) &&
        isGradeCompatible(t, reqItem.grade, reqItem.subjectId, isCore)
    );
    const dualMatchTeachers = schoolTeachers.filter(
      (t) =>
        !t.subjectIds.includes(reqItem.subjectId) &&
        t.dualQualification &&
        (t.dualQualificationSubjectIds?.includes(reqItem.subjectId) ?? false) &&
        isGradeCompatible(t, reqItem.grade, reqItem.subjectId, isCore)
    );

    let eligibleTeachers = [...primaryMatchTeachers, ...dualMatchTeachers];

    // For core primary subjects if somehow still unassigned, any boshlangich teacher can cover
    if (eligibleTeachers.length === 0 && isCore) {
      eligibleTeachers = schoolTeachers.filter((t) =>
        isGradeCompatible(t, reqItem.grade, reqItem.subjectId, true)
      );
    }

    let assignedTeacherId: string | null = null;

    // Pass 1: Assign within effectiveMax (18h/20h standard, or 27h/30h if 30h toggle is ON)
    for (const candidate of eligibleTeachers) {
      const currentHours = teacherAssignedHoursMap.get(candidate.id) || 0;
      const { effectiveMax } = getTeacherLimits(candidate, settings);

      if (currentHours + reqItem.weeklyHours <= effectiveMax) {
        assignedTeacherId = candidate.id;
        teacherAssignedHoursMap.set(candidate.id, currentHours + reqItem.weeklyHours);
        break;
      }
    }

    // Pass 2: If still unassigned and overload is allowed or teacher permits up to 1.5 stavka
    if (!assignedTeacherId) {
      for (const candidate of eligibleTeachers) {
        const currentHours = teacherAssignedHoursMap.get(candidate.id) || 0;
        const { overloadMax } = getTeacherLimits(candidate, settings);

        if (currentHours + reqItem.weeklyHours <= overloadMax) {
          assignedTeacherId = candidate.id;
          teacherAssignedHoursMap.set(candidate.id, currentHours + reqItem.weeklyHours);
          break;
        }
      }
    }

    // If no qualified teacher with capacity exists -> leave as unassigned (real Vacancy!)
    assignedAllocationsMap.set(key, {
      id: `alloc-${reqItem.classId}-${reqItem.subjectId}-${reqItem.groupIndex}`,
      schoolId,
      classId: reqItem.classId,
      subjectId: reqItem.subjectId,
      groupIndex: reqItem.groupIndex,
      teacherId: assignedTeacherId,
      hours: reqItem.weeklyHours,
      isAutoAssigned: Boolean(assignedTeacherId),
    });
  });

  const finalAllocations = Array.from(assignedAllocationsMap.values());

  return evaluateAllocationsSnapshot(
    schoolId,
    classes,
    subjects,
    teachers,
    curriculumPlan,
    settings,
    finalAllocations
  );
}

/**
 * PQ-3271 Nizom bo'yicha voz kechilgan dars soati uchun eng munosib nomzod o'qituvchilarni baholash
 */
export function evaluateWaivedHourCandidates(
  log: WaivedHoursLog,
  teachers: Teacher[],
  classes: SchoolClass[],
  subjects: Subject[],
  allocations: WorkloadAllocation[],
  settings: DistributionSettings
): WaivedCandidateEvaluation[] {
  const targetClass = classes.find((c) => c.id === log.classId);
  const targetSubject = subjects.find((s) => s.id === log.subjectId);
  const grade = targetClass?.grade ?? 5;
  const isPrimaryGrade = grade >= 1 && grade <= 4;
  const isCorePrimary = targetSubject
    ? isPrimaryCoreSubjectName(grade, targetSubject.name)
    : false;

  const classGradeMap = new Map<string, number>();
  classes.filter((c) => c.schoolId === log.schoolId).forEach((c) => classGradeMap.set(c.id, c.grade));

  const schoolAllocs = allocations.filter((a) => a.schoolId === log.schoolId);

  const activeCandidates = teachers.filter(
    (t) => t.schoolId === log.schoolId && t.status === 'faol' && t.id !== log.teacherId
  );

  const evaluations: WaivedCandidateEvaluation[] = [];

  activeCandidates.forEach((teacher) => {
    let matchType: 'asosiy_fan' | 'ikki_diplom' | 'boshlangich_asosiy' | null = null;

    if (isPrimaryGrade) {
      if (isCorePrimary) {
        // Confirmed rule: for 1-4 core subjects, evaluate ALL qualified teachers (primary, subject specialists, dual-qualified) by PQ-3271 score
        if (teacher.type === 'boshlangich') {
          matchType = 'boshlangich_asosiy';
        } else if (teacher.subjectIds.includes(log.subjectId)) {
          matchType = 'asosiy_fan';
        } else if (
          teacher.dualQualification &&
          (teacher.canTakePrimaryClasses ||
            teacher.dualQualificationSubjectIds?.includes(log.subjectId))
        ) {
          matchType = 'ikki_diplom';
        }
      } else {
        if (teacher.subjectIds.includes(log.subjectId)) {
          matchType = 'asosiy_fan';
        } else if (
          teacher.dualQualification &&
          teacher.dualQualificationSubjectIds?.includes(log.subjectId)
        ) {
          matchType = 'ikki_diplom';
        }
      }
    } else {
      // 5-11 sinf
      if (teacher.type === 'yuqori' && teacher.subjectIds.includes(log.subjectId)) {
        matchType = 'asosiy_fan';
      } else if (
        teacher.dualQualification &&
        teacher.dualQualificationSubjectIds?.includes(log.subjectId)
      ) {
        matchType = 'ikki_diplom';
      }
    }

    if (!matchType) return;

    // Calculate teacher's current primary & upper hours
    const myAllocs = schoolAllocs.filter((a) => a.teacherId === teacher.id);
    let currentPrimaryHours = 0;
    let currentUpperHours = 0;
    myAllocs.forEach((a) => {
      const g = classGradeMap.get(a.classId) || 5;
      if (g >= 1 && g <= 4) currentPrimaryHours += a.hours;
      else currentUpperHours += a.hours;
    });
    const currentTotalHours = currentPrimaryHours + currentUpperHours;
    const newTotalHours = currentTotalHours + log.hoursCount;

    const { standardMax, overloadMax } = getTeacherLimits(teacher, settings);
    const fitsStandard = newTotalHours <= standardMax;
    const fitsOverload = newTotalHours <= overloadMax;
    const isEligible = fitsStandard || fitsOverload;

    const catLabel = getTeacherCategoryLabel(teacher);
    const matchLabel =
      matchType === 'asosiy_fan'
        ? 'Asosiy fan mutaxassisi'
        : matchType === 'boshlangich_asosiy'
        ? 'Boshlangʻich sinf (1-4) oʻqituvchisi'
        : 'Ikkinchi mutaxassislik (ikki diplom)';

    let reason = `${matchLabel} · ${catLabel} · PQ-3271: ${teacher.totalScore} ball`;
    if (teacher.categoryDate) {
      reason += ` · Toifa sanasi: ${teacher.categoryDate}`;
    }
    if (fitsStandard) {
      reason += ` · Yuklama: ${currentTotalHours}→${newTotalHours}h (1.0 stavka meʼyorida)`;
    } else if (fitsOverload) {
      reason += ` · Yuklama: ${currentTotalHours}→${newTotalHours}h (1.5 stavka/${overloadMax}h doirasida)`;
    } else {
      reason += ` · Limit oshib ketadi (${currentTotalHours}+${log.hoursCount}=${newTotalHours}h > ${overloadMax}h)`;
    }

    evaluations.push({
      teacher,
      priorityRank: 0,
      currentTotalHours,
      currentPrimaryHours,
      currentUpperHours,
      newTotalHours,
      maxStandardLimit: standardMax,
      maxOverloadLimit: overloadMax,
      matchType,
      fitsStandard,
      fitsOverload,
      isEligible,
      reason,
    });
  });

  // Sort strictly according to PQ-3271 Nizom (and score-first for all qualified 1-4 core candidates)
  evaluations.sort((a, b) => {
    // 1. Eligible (fits within max 1.5 stavka) comes first
    if (a.isEligible !== b.isEligible) return a.isEligible ? -1 : 1;

    // 2. For 1-4 core subjects: all qualified teachers compete directly by PQ-3271 score (within capacity).
    // For 5-11 / specialized subjects: primary specialist match beats dual qualification first.
    if (!(isPrimaryGrade && isCorePrimary)) {
      const matchPriority = (m: WaivedCandidateEvaluation['matchType']) =>
        m === 'asosiy_fan' || m === 'boshlangich_asosiy' ? 0 : 1;
      if (matchPriority(a.matchType) !== matchPriority(b.matchType)) {
        return matchPriority(a.matchType) - matchPriority(b.matchType);
      }
    }

    // 3. Highest PQ-3271 score (primary priority for 1-4 core, or after 1.0 stavka fit when overload mode is off)
    if (isPrimaryGrade && isCorePrimary) {
      if (b.teacher.totalScore !== a.teacher.totalScore) {
        return b.teacher.totalScore - a.teacher.totalScore;
      }
      if (!settings.allow30HoursOverload && a.fitsStandard !== b.fitsStandard) {
        return a.fitsStandard ? -1 : 1;
      }
    } else {
      if (!settings.allow30HoursOverload && a.fitsStandard !== b.fitsStandard) {
        return a.fitsStandard ? -1 : 1;
      }
      if (b.teacher.totalScore !== a.teacher.totalScore) {
        return b.teacher.totalScore - a.teacher.totalScore;
      }
    }

    // 4. Earliest categoryDate (tie-breaker)
    if (a.teacher.categoryDate && b.teacher.categoryDate) {
      const diff =
        new Date(a.teacher.categoryDate).getTime() - new Date(b.teacher.categoryDate).getTime();
      if (diff !== 0) return diff;
    }

    // 5. Lower current hours
    return a.currentTotalHours - b.currentTotalHours;
  });

  return evaluations.map((ev, index) => ({
    ...ev,
    priorityRank: index + 1,
  }));
}

/**
 * Applies a waived hour redistribution (automatic PQ-3271, manual, or vacancy fallback)
 * directly to the school's WorkloadAllocation list and returns the updated allocations + log.
 */
export function applyWaivedHourRedistribution(
  log: WaivedHoursLog,
  targetTeacherId: string | null,
  method: 'avtomatik_3271' | 'qolda' | 'vakansiya',
  redistributionReason: string,
  allAllocations: WorkloadAllocation[]
): { updatedAllocations: WorkloadAllocation[]; updatedLog: WaivedHoursLog } {
  const groupIdx = log.groupIndex ?? 0;

  // Try to find exact matching allocation (prefer matching waiving teacher first)
  let matchIndex = allAllocations.findIndex(
    (a) =>
      a.schoolId === log.schoolId &&
      a.classId === log.classId &&
      a.subjectId === log.subjectId &&
      a.groupIndex === groupIdx &&
      a.teacherId === log.teacherId
  );

  if (matchIndex < 0) {
    matchIndex = allAllocations.findIndex(
      (a) =>
        a.schoolId === log.schoolId &&
        a.classId === log.classId &&
        a.subjectId === log.subjectId &&
        a.groupIndex === groupIdx
    );
  }

  if (matchIndex < 0) {
    matchIndex = allAllocations.findIndex(
      (a) =>
        a.schoolId === log.schoolId &&
        a.classId === log.classId &&
        a.subjectId === log.subjectId
    );
  }

  const updatedAllocations = [...allAllocations];
  if (matchIndex >= 0) {
    updatedAllocations[matchIndex] = {
      ...updatedAllocations[matchIndex],
      teacherId: targetTeacherId,
      isAutoAssigned: method === 'avtomatik_3271',
      isLocked: true,
    };
  } else {
    updatedAllocations.push({
      id: `alloc-${log.classId}-${log.subjectId}-${groupIdx}`,
      schoolId: log.schoolId,
      classId: log.classId,
      subjectId: log.subjectId,
      groupIndex: groupIdx,
      teacherId: targetTeacherId,
      hours: log.hoursCount,
      isAutoAssigned: method === 'avtomatik_3271',
      isLocked: true,
    });
  }

  const updatedLog: WaivedHoursLog = {
    ...log,
    status: targetTeacherId ? 'qayta_taqsimlangan' : 'vakansiya',
    reassignedTeacherId: targetTeacherId || undefined,
    redistributionMethod: method,
    redistributionReason,
    notes: log.notes || redistributionReason,
  };

  return { updatedAllocations, updatedLog };
}

export interface InstantRedistributionOutcome {
  log: WaivedHoursLog;
  assignedTeacher: Teacher | null;
  candidateReason: string;
}

/**
 * Sequentially evaluates & immediately redistributes a batch of waived hour logs
 * so capacity accumulates accurately across multiple waived classes in one submission.
 */
export function redistributeWaivedLogsInstantly(
  pendingLogs: WaivedHoursLog[],
  teachers: Teacher[],
  classes: SchoolClass[],
  subjects: Subject[],
  currentAllocations: WorkloadAllocation[],
  settings: DistributionSettings
): {
  updatedAllocations: WorkloadAllocation[];
  processedLogs: WaivedHoursLog[];
  outcomes: InstantRedistributionOutcome[];
} {
  let runningAllocations = [...currentAllocations];
  const processedLogs: WaivedHoursLog[] = [];
  const outcomes: InstantRedistributionOutcome[] = [];

  pendingLogs.forEach((log) => {
    const candidates = evaluateWaivedHourCandidates(
      log,
      teachers,
      classes,
      subjects,
      runningAllocations,
      settings
    );
    const best = candidates.find((c) => c.isEligible);

    if (best) {
      const reasonText = `Darhol PQ-3271 avtomatik taqsimot (#1 nomzod): ${best.reason}`;
      const res = applyWaivedHourRedistribution(
        log,
        best.teacher.id,
        'avtomatik_3271',
        reasonText,
        runningAllocations
      );
      runningAllocations = res.updatedAllocations;
      processedLogs.push(res.updatedLog);
      outcomes.push({
        log: res.updatedLog,
        assignedTeacher: best.teacher,
        candidateReason: best.reason,
      });
    } else {
      const reasonText =
        'PQ-3271 meʼyorlari (stavka limiti va malaka) boʻyicha boʻsh nomzod topilmadi — avtomatik Vakansiyaga oʻtkazildi';
      const res = applyWaivedHourRedistribution(
        log,
        null,
        'vakansiya',
        reasonText,
        runningAllocations
      );
      runningAllocations = res.updatedAllocations;
      processedLogs.push(res.updatedLog);
      outcomes.push({
        log: res.updatedLog,
        assignedTeacher: null,
        candidateReason: reasonText,
      });
    }
  });

  return {
    updatedAllocations: runningAllocations,
    processedLogs,
    outcomes,
  };
}
