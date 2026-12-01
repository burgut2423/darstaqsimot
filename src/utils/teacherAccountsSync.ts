import { School, Teacher, User } from '../types';

const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z',
  и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h',
};

export function slugifyNamePart(raw: string): string {
  const lower = (raw || '').toLowerCase().trim();
  let out = '';
  for (const ch of lower) {
    if (CYRILLIC_TO_LATIN[ch] !== undefined) {
      out += CYRILLIC_TO_LATIN[ch];
    } else if (/[a-z0-9]/.test(ch)) {
      out += ch;
    }
  }
  return out;
}

function stableHashDigits(seed: string): string {
  let hash = 5381;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) + hash + seed.charCodeAt(i)) >>> 0;
  }
  const num = 1000 + (hash % 9000);
  return String(num);
}

function getSchoolPrefix(school?: School): string {
  if (!school) return 'M';
  const digits = school.number.match(/\d+/);
  return digits ? `M${digits[0]}` : 'M1';
}

export function generateTeacherPassword(teacher: Teacher, schools: School[], randomSalt?: string): string {
  const school = schools.find((s) => s.id === teacher.schoolId);
  const prefix = getSchoolPrefix(school);
  const digits = randomSalt
    ? String(1000 + Math.floor(Math.random() * 9000))
    : stableHashDigits(`${teacher.id}-${teacher.lastName}-${teacher.firstName}`);
  return `${prefix}-${digits}`;
}

export function generateUniqueUsername(
  teacher: Teacher,
  schools: School[],
  usedUsernames: Set<string>
): string {
  const last = slugifyNamePart(teacher.lastName) || 'xodim';
  const firstInitial = slugifyNamePart(teacher.firstName).slice(0, 1) || 'o';
  const school = schools.find((s) => s.id === teacher.schoolId);
  const schoolDigits = school?.number.match(/\d+/)?.[0] || '';

  const base = `${last}.${firstInitial}`;
  if (!usedUsernames.has(base)) {
    usedUsernames.add(base);
    return base;
  }

  if (schoolDigits) {
    const withSchool = `${last}.${firstInitial}${schoolDigits}`;
    if (!usedUsernames.has(withSchool)) {
      usedUsernames.add(withSchool);
      return withSchool;
    }
  }

  let suffix = 2;
  while (usedUsernames.has(`${base}${suffix}`)) {
    suffix += 1;
  }
  const finalUsername = `${base}${suffix}`;
  usedUsernames.add(finalUsername);
  return finalUsername;
}

/**
 * Automatically ensures EVERY teacher in `teachers` has a linked `role: 'teacher'` User account
 * with a unique login & initial password, while preserving all existing admin/methodist/viewer accounts
 * and any manually customized passwords or usernames.
 */
export function syncTeacherUserAccounts(
  teachers: Teacher[],
  existingUsers: User[],
  schools: School[]
): { users: User[]; createdCount: number; updatedCount: number } {
  const teacherById = new Map<string, Teacher>();
  teachers.forEach((t) => teacherById.set(t.id, t));

  const nextUsers: User[] = [];
  const linkedTeacherIds = new Set<string>();
  const usedUsernames = new Set<string>();
  let updatedCount = 0;

  // Step 1: Keep all non-teacher users, and keep valid teacher users (updating name/school if changed)
  existingUsers.forEach((user) => {
    if (user.role !== 'teacher') {
      nextUsers.push(user);
      usedUsernames.add(user.username.toLowerCase());
      return;
    }

    if (!user.teacherId) {
      nextUsers.push(user);
      usedUsernames.add(user.username.toLowerCase());
      return;
    }

    const linkedTeacher = teacherById.get(user.teacherId);
    if (!linkedTeacher) {
      // Teacher was deleted -> drop orphaned auto-generated account
      return;
    }

    linkedTeacherIds.add(linkedTeacher.id);
    usedUsernames.add(user.username.toLowerCase());

    const expectedFullName = `${linkedTeacher.lastName} ${linkedTeacher.firstName}`.trim();
    if (user.fullName !== expectedFullName || user.schoolId !== linkedTeacher.schoolId) {
      updatedCount += 1;
      nextUsers.push({
        ...user,
        fullName: expectedFullName,
        schoolId: linkedTeacher.schoolId,
      });
    } else {
      nextUsers.push(user);
    }
  });

  // Step 2: Auto-create teacher accounts for any teacher lacking one
  let createdCount = 0;
  const today = new Date().toISOString().split('T')[0];

  teachers.forEach((teacher) => {
    if (linkedTeacherIds.has(teacher.id)) return;

    const username = generateUniqueUsername(teacher, schools, usedUsernames);
    const password = generateTeacherPassword(teacher, schools);
    const fullName = `${teacher.lastName} ${teacher.firstName}`.trim();

    nextUsers.push({
      id: `usr-t-${teacher.id}`,
      fullName,
      username,
      password,
      role: 'teacher',
      schoolId: teacher.schoolId,
      teacherId: teacher.id,
      permissions: ['teacher_portal'],
      active: teacher.status === 'faol',
      createdAt: today,
    });
    linkedTeacherIds.add(teacher.id);
    createdCount += 1;
  });

  return { users: nextUsers, createdCount, updatedCount };
}
