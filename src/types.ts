export type ModuleKey =
  | 'dashboard'
  | 'teacher_portal'
  | 'teachers'
  | 'requirements'
  | 'waived'
  | 'users'
  | 'schools'
  | 'subjects'
  | 'classes'
  | 'curriculum'
  | 'distribution'
  | 'reports'
  | 'ustama823'
  | 'vacancies';

export type UserRole = 'super_admin' | 'school_admin' | 'methodist' | 'teacher' | 'viewer';

export interface User {
  id: string;
  fullName: string;
  username: string;
  password?: string;
  role: UserRole;
  schoolId: string | null; // null for super admin across all schools
  teacherId?: string | null; // linked teacher profile when role === 'teacher'
  permissions: ModuleKey[];
  active: boolean;
  createdAt: string;
}

export interface School {
  id: string;
  number: string; // e.g. "1-sonli"
  name: string; // e.g. "1-sonli umumta'lim maktabi"
  region: string;
  district: string;
  principalName: string;
  phone: string;
  email: string;
  studentCount: number;
  active: boolean;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  category: 'Filologiya' | 'Ijtimoiy' | 'Aniq' | 'Tabiiy' | 'Sanat_Sport';
  isSplitted: boolean; // Bo'linadigan fan (e.g., Chet tili, IT, Texnologiya)
}

export interface SchoolClass {
  id: string;
  schoolId: string;
  grade: number; // 1 to 11
  letter: string; // e.g. "A", "B", "V"
  name: string; // e.g. "1-A"
  studentCount: number;
  shift: 1 | 2;
}

export interface Requirement3271 {
  id: string;
  code: string; // e.g. "3271-T-01"
  title: string;
  description: string;
  maxPoints: number;
  category: 'Toifa va Sertifikat' | 'Olimpiada va Yutuqlar' | 'OTJ va Natijalar' | 'Kasbiy Mahorat';
  applicableSubjectId?: string | null; // null if applies to all subjects
}

export interface TeacherRequirementScore {
  requirementId: string;
  points: number; // Given points
  note?: string;
}

export interface Teacher {
  id: string;
  schoolId: string;
  firstName: string;
  lastName: string;
  middleName: string;
  type: 'boshlangich' | 'yuqori'; // Primary (1-4) or Upper (5-11)
  subjectIds: string[]; // Primary subject IDs taught

  // Dual qualification details
  dualQualification: boolean; // Has dual diploma / second qualification
  dualQualificationSubjectIds?: string[]; // E.g., English teacher or dual degree math teacher
  canTakePrimaryClasses: boolean; // Allow upper teacher with dual qualification to take 1-4 grade classes

  scores: TeacherRequirementScore[];
  totalScore: number; // Auto-calculated total PQ-3271 score points
  ustama823Score?: number; // Separate VMQ-823 Ustama score (0-100) so it does not overwrite PQ-3271

  maxHoursStandard: number; // 18 for primary, 20 for upper
  allowOverloadUpTo30: boolean; // Teacher allowed to take up to 1.5 stavka (27h primary / 30h upper)
  categoryDate?: string; // Malaka toifasi olingan sanasi (ballar teng kelganda ustuvorlik mezoni)
  phone?: string;
  email?: string;
  status: 'faol' | 'tatilda' | 'kasal';
}

export interface WaivedProofAttachment {
  mediaId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface WaivedHoursLog {
  id: string;
  schoolId: string;
  teacherId: string;
  subjectId: string;
  classId: string;
  groupIndex?: number; // 0 = full class, 1 or 2 if split group
  hoursCount: number;
  reason: string; // e.g., "Salomatlik sababli", "Malaka oshirish", "Shaxsiy ariza"
  date: string;
  status: 'kutilmoqda' | 'tasdiqlangan' | 'qayta_taqsimlangan' | 'vakansiya';
  reassignedTeacherId?: string;
  redistributionMethod?: 'avtomatik_3271' | 'qolda' | 'vakansiya';
  redistributionReason?: string;
  notes?: string;
  writtenDocument?: WaivedProofAttachment;
  videoProof?: WaivedProofAttachment;
  submittedByRole?: 'teacher' | 'admin';
  batchId?: string;
}

export interface CurriculumPlanItem {
  id: string;
  orderNumber: number;
  code: string;
  subjectName: string;
  category: 'Filologiya' | 'Ijtimoiy' | 'Aniq' | 'Tabiiy' | 'Sanat_Sport';
  weeklyHoursByGrade: Record<number, number>; // Grade 1..11 -> hours
  totalWeeklyHours: number;
}

export interface WorkloadAllocation {
  id: string;
  schoolId: string;
  classId: string;
  subjectId: string;
  groupIndex: number; // 0 for full class, 1 or 2 if split group (Bo'linadigan fan)
  teacherId: string | null; // null if unassigned (vacancy)
  hours: number;
  isAutoAssigned: boolean;
  isLocked?: boolean; // Manual override or waived-redistribution lock
}

export interface DistributionSettings {
  schoolId: string;
  allow30HoursOverload: boolean; // 1.5 stavkagacha (1-4: 27h, 5-11: 30h) to'ldirish rejimi
  primaryMaxHours: number; // Default 18 (1 stavka)
  upperMaxHours: number; // Default 20 (1 stavka)
  customMaxHours: number; // Default 30 (1.5 stavka max)
  autoPrioritizeScore: boolean; // PQ-3271 ball bo'yicha ketma-ketlik
}

export interface Vacancy {
  id: string;
  schoolId: string;
  subjectId: string;
  subjectName: string;
  gradeRange: string; // e.g. "5-11 sinflar" or "1-4 sinflar"
  vacantHours: number; // e.g. 18, 24, 12, 6
  qualificationRequired: string; // e.g. "Oliy toifali / Sertifikatli", "Oliy ma'lumotli"
  status: 'ochiq' | 'jarayonda' | 'toldirilgan' | 'e_konkurs'; // Status
  rateEstimate: string; // e.g. "1.0 stavka (18 soat)", "0.5 stavka (9 soat)"
  postedDate: string;
  deadlineDate?: string;
  description?: string;
  autoDetected?: boolean; // System generated from unassigned hours
}
