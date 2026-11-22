import {
  SchoolClass,
  Subject,
  Teacher,
  CurriculumPlanItem,
  WorkloadAllocation,
  DistributionSettings,
} from '../types';

export interface RequiredSubjectHours {
  classId: string;
  className: string;
  grade: number;
  subjectId: string;
  subjectName: string;
  groupIndex: number; // 0 = full class, 1 = 1-guruh, 2 = 2-guruh
  weeklyHours: number;
}

export interface DistributionResult {
  allocations: WorkloadAllocation[];
  teacherSummary: Array<{
    teacher: Teacher;
    assignedHours: number;
    maxHours: number;
    status: 'optimal' | 'kam' | 'ortiqcha';
    assignedClassesCount: number;
  }>;
  unassignedItems: RequiredSubjectHours[];
  stats: {
    totalRequiredHours: number;
    totalAssignedHours: number;
    totalUnassignedHours: number;
    assignedPercentage: number;
    teachersCount: number;
  };
}

export function calculateRequiredHoursForSchool(
  schoolId: string,
  classes: SchoolClass[],
  subjects: Subject[],
  curriculumPlan: CurriculumPlanItem[]
): RequiredSubjectHours[] {
  const result: RequiredSubjectHours[] = [];
  const schoolClasses = classes.filter((c) => c.schoolId === schoolId);

  schoolClasses.forEach((cls) => {
    curriculumPlan.forEach((currItem) => {
      const hoursForGrade = currItem.weeklyHoursByGrade[cls.grade] || 0;
      if (hoursForGrade <= 0) return;

      const matchedSubject = subjects.find(
        (s) => s.code === currItem.code || s.name === currItem.subjectName
      );
      if (!matchedSubject) return;

      // Check if subject is splitted into 2 groups (Bo'linadigan fan)
      if (matchedSubject.isSplitted) {
        result.push({
          classId: cls.id,
          className: cls.name,
          grade: cls.grade,
          subjectId: matchedSubject.id,
          subjectName: matchedSubject.name,
          groupIndex: 1,
          weeklyHours: hoursForGrade,
        });
        result.push({
          classId: cls.id,
          className: cls.name,
          grade: cls.grade,
          subjectId: matchedSubject.id,
          subjectName: matchedSubject.name,
          groupIndex: 2,
          weeklyHours: hoursForGrade,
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
        });
      }
    });
  });

  return result;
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
  const schoolTeachers = teachers
    .filter((t) => t.schoolId === schoolId && t.status === 'faol')
    .sort((a, b) => {
      // Priority 1: PQ-3271 Total Score
      if (b.totalScore !== a.totalScore) {
        return b.totalScore - a.totalScore;
      }
      // Priority 2: Category Date (Malaka toifasi olingan sanasi - qanchalik erta olingan bo'lsa shunchalik ustuvor)
      if (a.categoryDate && b.categoryDate) {
        return new Date(a.categoryDate).getTime() - new Date(b.categoryDate).getTime();
      }
      if (a.categoryDate) return -1;
      if (b.categoryDate) return 1;
      return 0;
    });

  const requiredHours = calculateRequiredHoursForSchool(
    schoolId,
    classes,
    subjects,
    curriculumPlan
  );

  const teacherAssignedHoursMap = new Map<string, number>();
  schoolTeachers.forEach((t) => teacherAssignedHoursMap.set(t.id, 0));

  const allocations: WorkloadAllocation[] = [];
  const unassignedItems: RequiredSubjectHours[] = [];

  // Helper to check if a subject is a Primary Core Subject (Ona tili, O'qish savodxonligi, Matematika, Tarbiya, etc.)
  const isPrimaryCoreSubject = (item: RequiredSubjectHours) => {
    if (item.grade < 1 || item.grade > 4) return false;
    const nameLower = item.subjectName.toLowerCase();

    // Specialist subjects in primary grades (Foreign languages, Russian, Music, IT, Physical Education)
    const isSpecialistOnly =
      nameLower.includes('chet tili') ||
      nameLower.includes('ingliz') ||
      nameLower.includes('nemis') ||
      nameLower.includes('fransuz') ||
      nameLower.includes('rus tili') ||
      nameLower.includes('musiqa') ||
      nameLower.includes('jismoniy') ||
      nameLower.includes('informatika');

    if (isSpecialistOnly) return false;

    // All core primary class subjects (Ona tili, O'qish, Matematika, Tarbiya, Tabiiy fanlar, Tasviriy san'at, Texnologiya, Musiqa, etc.)
    return true;
  };

  // Track assigned items map by key
  const assignedAllocationsMap = new Map<string, WorkloadAllocation>();

  // 1. Process Locked Allocations first
  existingAllocations.forEach((alloc) => {
    if (alloc.isLocked && alloc.teacherId) {
      const key = `${alloc.classId}_${alloc.subjectId}_${alloc.groupIndex}`;
      assignedAllocationsMap.set(key, alloc);
      const current = teacherAssignedHoursMap.get(alloc.teacherId) || 0;
      teacherAssignedHoursMap.set(alloc.teacherId, current + alloc.hours);
    }
  });

  // Get list of unlocked items
  const unlockedItems = requiredHours.filter((item) => {
    const key = `${item.classId}_${item.subjectId}_${item.groupIndex}`;
    return !assignedAllocationsMap.has(key);
  });

  // 2. Process Primary Classes (1-4 sinf) Core Subjects Block (PQ-3271 Requirement)
  // Rule: Bir sinfning (masalan 1-A sinfining) barcha boshlang'ich fanlari (Ona tili, O'qish, Matematika, Tarbiya va h.k.)
  // yaxlit bitta boshlang'ich sinf o'qituvchisiga biriktiriladi.
  const primaryClassIds = Array.from(
    new Set(unlockedItems.filter((i) => i.grade >= 1 && i.grade <= 4).map((i) => i.classId))
  );

  const assignedPrimaryAnchorTeacherIds = new Set<string>();

  primaryClassIds.forEach((classId) => {
    const classItems = unlockedItems.filter((i) => i.classId === classId);
    const coreItems = classItems.filter(isPrimaryCoreSubject);
    const secondaryItems = classItems.filter((i) => !isPrimaryCoreSubject(i));

    const totalCoreHours = coreItems.reduce((sum, item) => sum + item.weeklyHours, 0);

    // Eligible primary teachers sorted by PQ-3271 score
    const eligiblePrimaryTeachers = schoolTeachers.filter(
      (t) => t.type === 'boshlangich' || (t.type === 'yuqori' && t.canTakePrimaryClasses)
    );

    let chosenCoreTeacher: Teacher | null = null;

    // Pass 1: Find an unassigned primary teacher (not yet anchored to another class) who can fit total core hours
    for (const candidate of eligiblePrimaryTeachers) {
      if (assignedPrimaryAnchorTeacherIds.has(candidate.id)) continue;

      const currentHours = teacherAssignedHoursMap.get(candidate.id) || 0;
      let maxLimit = candidate.type === 'boshlangich' ? settings.primaryMaxHours : settings.upperMaxHours;
      if (settings.allow30HoursOverload || candidate.allowOverloadUpTo30) {
        maxLimit = settings.customMaxHours;
      }

      if (currentHours + totalCoreHours <= maxLimit) {
        chosenCoreTeacher = candidate;
        break;
      }
    }

    // Pass 2: If no fresh teacher fits full core hours, pick teacher with largest remaining available hours
    if (!chosenCoreTeacher) {
      let maxSpace = -1;
      for (const candidate of eligiblePrimaryTeachers) {
        const currentHours = teacherAssignedHoursMap.get(candidate.id) || 0;
        let maxLimit = candidate.type === 'boshlangich' ? settings.primaryMaxHours : settings.upperMaxHours;
        if (settings.allow30HoursOverload || candidate.allowOverloadUpTo30) {
          maxLimit = settings.customMaxHours;
        }

        const availableSpace = maxLimit - currentHours;
        if (availableSpace > maxSpace && availableSpace >= 4) {
          maxSpace = availableSpace;
          chosenCoreTeacher = candidate;
        }
      }
    }

    // Fallback: Pick first eligible primary teacher if still null
    if (!chosenCoreTeacher && eligiblePrimaryTeachers.length > 0) {
      chosenCoreTeacher = eligiblePrimaryTeachers[0];
    }

    // Assign Core Items to chosen Core Teacher for this specific primary class
    if (chosenCoreTeacher) {
      assignedPrimaryAnchorTeacherIds.add(chosenCoreTeacher.id);
      const teacherId = chosenCoreTeacher.id;
      let currentHours = teacherAssignedHoursMap.get(teacherId) || 0;
      let maxLimit = chosenCoreTeacher.type === 'boshlangich' ? settings.primaryMaxHours : settings.upperMaxHours;
      if (settings.allow30HoursOverload || chosenCoreTeacher.allowOverloadUpTo30) {
        maxLimit = settings.customMaxHours;
      }

      coreItems.forEach((coreItem) => {
        const key = `${coreItem.classId}_${coreItem.subjectId}_${coreItem.groupIndex}`;
        if (assignedAllocationsMap.has(key)) return;

        if (currentHours + coreItem.weeklyHours <= maxLimit) {
          assignedAllocationsMap.set(key, {
            id: `alloc-${coreItem.classId}-${coreItem.subjectId}-${coreItem.groupIndex}`,
            schoolId,
            classId: coreItem.classId,
            subjectId: coreItem.subjectId,
            groupIndex: coreItem.groupIndex,
            teacherId: teacherId,
            hours: coreItem.weeklyHours,
            isAutoAssigned: true,
          });
          currentHours += coreItem.weeklyHours;
          teacherAssignedHoursMap.set(teacherId, currentHours);
        }
      });

      // Next: Fill remaining workload gap for this core teacher using secondary items from same class
      secondaryItems.forEach((secItem) => {
        const key = `${secItem.classId}_${secItem.subjectId}_${secItem.groupIndex}`;
        if (assignedAllocationsMap.has(key)) return;

        // Only assign secondary item to chosenCoreTeacher if they teach that subject or if subject has no strict requirement
        const teachesSubject =
          chosenCoreTeacher.subjectIds.includes(secItem.subjectId) ||
          (chosenCoreTeacher.dualQualification && chosenCoreTeacher.dualQualificationSubjectIds?.includes(secItem.subjectId)) ||
          chosenCoreTeacher.subjectIds.length === 0;

        if (!teachesSubject) return;

        if (currentHours + secItem.weeklyHours <= maxLimit) {
          assignedAllocationsMap.set(key, {
            id: `alloc-${secItem.classId}-${secItem.subjectId}-${secItem.groupIndex}`,
            schoolId,
            classId: secItem.classId,
            subjectId: secItem.subjectId,
            groupIndex: secItem.groupIndex,
            teacherId: teacherId,
            hours: secItem.weeklyHours,
            isAutoAssigned: true,
          });
          currentHours += secItem.weeklyHours;
          teacherAssignedHoursMap.set(teacherId, currentHours);
        }
      });
    }
  });

  // Helper to check grade level compatibility for a teacher
  const isGradeCompatible = (
    teacher: Teacher,
    grade: number,
    subjectId: string,
    isCorePrimary: boolean
  ): boolean => {
    const isPrimaryGrade = grade >= 1 && grade <= 4;
    if (!isPrimaryGrade) {
      // Upper grade class (5-11 sinf):
      // Primary teachers ('boshlangich') CANNOT teach upper classes UNLESS they have dual qualification for upper subjects
      if (teacher.type === 'boshlangich') {
        return teacher.dualQualification && (teacher.dualQualificationSubjectIds?.includes(subjectId) ?? false);
      }
      return true; // Upper teachers ('yuqori') teach upper classes
    } else {
      // Primary grade class (1-4 sinf):
      if (isCorePrimary) {
        // Core primary subjects must be taught by primary teachers or upper teachers with canTakePrimaryClasses
        return teacher.type === 'boshlangich' || teacher.canTakePrimaryClasses;
      }
      // Specialist subjects in 1-4 grades (Foreign languages, IT, Physical Ed) can be taught by subject specialists
      return true;
    }
  };

  // 3. Process All Remaining Unassigned Items (remaining primary secondary items & upper grade items)
  requiredHours.forEach((reqItem) => {
    const key = `${reqItem.classId}_${reqItem.subjectId}_${reqItem.groupIndex}`;

    // Skip if already assigned
    if (assignedAllocationsMap.has(key)) {
      allocations.push(assignedAllocationsMap.get(key)!);
      return;
    }

    const isPrimaryGrade = reqItem.grade >= 1 && reqItem.grade <= 4;
    const isCore = isPrimaryCoreSubject(reqItem);

    // Find candidate teachers sorted by PQ-3271 score & categoryDate
    // Pass 1: Teachers who explicitly teach this subject (main or dual qualification) AND are grade compatible
    let eligibleTeachers = schoolTeachers.filter((t) => {
      const teachesSubject =
        t.subjectIds.includes(reqItem.subjectId) ||
        (t.dualQualification && t.dualQualificationSubjectIds?.includes(reqItem.subjectId));

      if (!teachesSubject) return false;

      return isGradeCompatible(t, reqItem.grade, reqItem.subjectId, isCore);
    });

    // Pass 2: If no explicit subject specialist is available, fallback to grade-level compatible teachers
    if (eligibleTeachers.length === 0) {
      eligibleTeachers = schoolTeachers.filter((t) => {
        return isGradeCompatible(t, reqItem.grade, reqItem.subjectId, isCore);
      });
    }

    let assignedTeacherId: string | null = null;

    // Pass 1: Try assigning within standard max limits (18h / 20h)
    for (const candidate of eligibleTeachers) {
      const currentHours = teacherAssignedHoursMap.get(candidate.id) || 0;

      let maxLimit = candidate.type === 'boshlangich' ? settings.primaryMaxHours : settings.upperMaxHours;
      if (settings.allow30HoursOverload || candidate.allowOverloadUpTo30) {
        maxLimit = settings.customMaxHours;
      }

      if (currentHours + reqItem.weeklyHours <= maxLimit) {
        assignedTeacherId = candidate.id;
        teacherAssignedHoursMap.set(candidate.id, currentHours + reqItem.weeklyHours);
        break;
      }
    }

    // Pass 2: If still unassigned, pick candidate with highest PQ-3271 score up to customMaxHours (30h overload ceiling)
    if (!assignedTeacherId) {
      for (const candidate of eligibleTeachers) {
        const currentHours = teacherAssignedHoursMap.get(candidate.id) || 0;
        const overloadLimit = settings.customMaxHours; // 30 soatgacha to'ldirish

        if (currentHours + reqItem.weeklyHours <= overloadLimit) {
          assignedTeacherId = candidate.id;
          teacherAssignedHoursMap.set(candidate.id, currentHours + reqItem.weeklyHours);
          break;
        }
      }
    }

    // Pass 3: Fallback across all active school teachers by PQ-3271 total score to prevent any unassigned hours
    if (!assignedTeacherId && schoolTeachers.length > 0) {
      // Pick teacher with highest score who has lowest current hours or space under 30h
      let bestCandidate: Teacher | null = null;
      let minHours = Infinity;

      for (const t of schoolTeachers) {
        // Grade compatibility check
        if (!isGradeCompatible(t, reqItem.grade, reqItem.subjectId, isCore)) continue;

        const currentHours = teacherAssignedHoursMap.get(t.id) || 0;
        if (currentHours + reqItem.weeklyHours <= settings.customMaxHours) {
          if (currentHours < minHours) {
            minHours = currentHours;
            bestCandidate = t;
          }
        }
      }

      // If still null, pick highest score teacher among grade compatible
      if (!bestCandidate) {
        bestCandidate = schoolTeachers.find((t) =>
          isGradeCompatible(t, reqItem.grade, reqItem.subjectId, isCore)
        ) || schoolTeachers[0];
      }

      if (bestCandidate) {
        assignedTeacherId = bestCandidate.id;
        const currentHours = teacherAssignedHoursMap.get(bestCandidate.id) || 0;
        teacherAssignedHoursMap.set(bestCandidate.id, currentHours + reqItem.weeklyHours);
      }
    }

    if (assignedTeacherId) {
      const newAlloc: WorkloadAllocation = {
        id: `alloc-${reqItem.classId}-${reqItem.subjectId}-${reqItem.groupIndex}`,
        schoolId,
        classId: reqItem.classId,
        subjectId: reqItem.subjectId,
        groupIndex: reqItem.groupIndex,
        teacherId: assignedTeacherId,
        hours: reqItem.weeklyHours,
        isAutoAssigned: true,
      };
      assignedAllocationsMap.set(key, newAlloc);
      allocations.push(newAlloc);
    } else {
      const unassignedAlloc: WorkloadAllocation = {
        id: `alloc-${reqItem.classId}-${reqItem.subjectId}-${reqItem.groupIndex}`,
        schoolId,
        classId: reqItem.classId,
        subjectId: reqItem.subjectId,
        groupIndex: reqItem.groupIndex,
        teacherId: null,
        hours: reqItem.weeklyHours,
        isAutoAssigned: false,
      };
      assignedAllocationsMap.set(key, unassignedAlloc);
      allocations.push(unassignedAlloc);
      unassignedItems.push(reqItem);
    }
  });

  const teacherSummary = schoolTeachers.map((teacher) => {
    const assignedHours = teacherAssignedHoursMap.get(teacher.id) || 0;
    let targetMax = teacher.type === 'boshlangich' ? settings.primaryMaxHours : settings.upperMaxHours;
    if (settings.allow30HoursOverload || teacher.allowOverloadUpTo30) {
      targetMax = settings.customMaxHours;
    }

    const assignedClassesCount = allocations.filter((a) => a.teacherId === teacher.id).length;

    let status: 'optimal' | 'kam' | 'ortiqcha' = 'optimal';
    if (assignedHours < targetMax) status = 'kam';
    if (assignedHours > targetMax) status = 'ortiqcha';

    return {
      teacher,
      assignedHours,
      maxHours: targetMax,
      status,
      assignedClassesCount,
    };
  });

  const totalRequiredHours = requiredHours.reduce((acc, curr) => acc + curr.weeklyHours, 0);
  const totalAssignedHours = allocations.reduce(
    (acc, curr) => (curr.teacherId ? acc + curr.hours : acc),
    0
  );
  const totalUnassignedHours = totalRequiredHours - totalAssignedHours;
  const assignedPercentage =
    totalRequiredHours > 0 ? Math.round((totalAssignedHours / totalRequiredHours) * 100) : 0;

  return {
    allocations,
    teacherSummary,
    unassignedItems,
    stats: {
      totalRequiredHours,
      totalAssignedHours,
      totalUnassignedHours,
      assignedPercentage,
      teachersCount: schoolTeachers.length,
    },
  };
}
