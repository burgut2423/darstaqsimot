import React, { useState, useRef, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  Teacher,
  School,
  Subject,
  Requirement3271,
  TeacherRequirementScore,
  User,
} from '../../types';
import {
  TeacherSummaryItem,
  getTeacherCategoryLabel,
} from '../../utils/distributionEngine';
import {
  exportTeachersToExcel,
  downloadTeacherSampleExcelTemplate,
  exportTeacherCredentialsToExcel,
} from '../../utils/excelExporter';
import {
  Users,
  UserPlus,
  Search,
  Edit,
  Trash2,
  Award,
  X,
  GraduationCap,
  Sparkles,
  Calendar,
  FileDown,
  Upload,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  RefreshCw,
} from 'lucide-react';

interface TeachersModuleProps {
  school: School;
  teachers: Teacher[];
  users?: User[];
  subjects: Subject[];
  requirements: Requirement3271[];
  teacherSummary?: TeacherSummaryItem[];
  currentUser?: User;
  onSaveTeacher: (teacher: Teacher) => void;
  onDeleteTeacher: (id: string) => void;
  onGenerateSampleTeachers?: () => void;
  onClearSampleTeachers?: () => void;
  onSyncTeacherAccounts?: () => void;
  onResetTeacherPassword?: (userId: string) => void;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export const TeachersModule: React.FC<TeachersModuleProps> = ({
  school,
  teachers,
  users = [],
  subjects,
  requirements,
  teacherSummary,
  currentUser,
  onSaveTeacher,
  onDeleteTeacher,
  onGenerateSampleTeachers,
  onClearSampleTeachers,
  onSyncTeacherAccounts,
  onResetTeacherPassword,
  onNotify,
}) => {
  const canEdit = currentUser?.role !== 'viewer';
  const schoolTeachers = useMemo(
    () => teachers.filter((t) => t.schoolId === school.id),
    [teachers, school.id]
  );

  const summaryMap = useMemo(() => {
    const map = new Map<string, TeacherSummaryItem>();
    teacherSummary?.forEach((ts) => map.set(ts.teacher.id, ts));
    return map;
  }, [teacherSummary]);

  const accountByTeacherId = useMemo(() => {
    const map = new Map<string, User>();
    users.forEach((u) => {
      if (u.role === 'teacher' && u.teacherId) {
        map.set(u.teacherId, u);
      }
    });
    return map;
  }, [users]);

  const missingAccountsCount = useMemo(
    () => schoolTeachers.filter((t) => !accountByTeacherId.has(t.id)).length,
    [schoolTeachers, accountByTeacherId]
  );

  const [showPasswords, setShowPasswords] = useState(false);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'boshlangich' | 'yuqori'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Partial<Teacher> | null>(null);

  const handleCopyCredentials = (username: string, password: string, fullName: string) => {
    const text = `${fullName} | Login: ${username} | Parol: ${password}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    onNotify?.(`Nusxalandi: @${username} / ${password}`, 'info');
  };

  // Form State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [teacherType, setTeacherType] = useState<'boshlangich' | 'yuqori'>('yuqori');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [dualQualification, setDualQualification] = useState(false);
  const [dualSubjectIds, setDualSubjectIds] = useState<string[]>([]);
  const [canTakePrimaryClasses, setCanTakePrimaryClasses] = useState(false);
  const [allowOverloadUpTo30, setAllowOverloadUpTo30] = useState(false);
  const [status, setStatus] = useState<'faol' | 'tatilda' | 'kasal'>('faol');
  const [scores, setScores] = useState<TeacherRequirementScore[]>([]);
  const [categoryDate, setCategoryDate] = useState('');
  const [phone, setPhone] = useState('');

  const openCreateModal = () => {
    setEditingTeacher(null);
    setFirstName('');
    setLastName('');
    setMiddleName('');
    setTeacherType('yuqori');
    setSelectedSubjectIds([]);
    setDualQualification(false);
    setDualSubjectIds([]);
    setCanTakePrimaryClasses(false);
    setAllowOverloadUpTo30(false);
    setStatus('faol');
    setScores(requirements.map((r) => ({ requirementId: r.id, points: 0, note: '' })));
    setCategoryDate('');
    setPhone('+998 ');
    setIsModalOpen(true);
  };

  const openEditModal = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setFirstName(teacher.firstName);
    setLastName(teacher.lastName);
    setMiddleName(teacher.middleName);
    setTeacherType(teacher.type);
    setSelectedSubjectIds(teacher.subjectIds || []);
    setDualQualification(teacher.dualQualification || false);
    setDualSubjectIds(teacher.dualQualificationSubjectIds || []);
    setCanTakePrimaryClasses(teacher.canTakePrimaryClasses || false);
    setAllowOverloadUpTo30(teacher.allowOverloadUpTo30 || false);
    setStatus(teacher.status || 'faol');

    const existingScoresMap = new Map(teacher.scores.map((s) => [s.requirementId, s]));
    const mergedScores = requirements.map((r) => {
      const existing = existingScoresMap.get(r.id);
      return existing || { requirementId: r.id, points: 0, note: '' };
    });
    setScores(mergedScores);
    setCategoryDate(teacher.categoryDate || '');
    setPhone(teacher.phone || '');
    setIsModalOpen(true);
  };

  const handleScoreChange = (requirementId: string, points: number, note?: string) => {
    setScores((prev) =>
      prev.map((s) => (s.requirementId === requirementId ? { ...s, points, note } : s))
    );
  };

  const calculateTotalScore = () =>
    scores.reduce((sum, s) => sum + (Number(s.points) || 0), 0);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      onNotify?.('Iltimos, xodim ismi va familiyasini kiriting!', 'warning');
      return;
    }

    const totalScore = calculateTotalScore();

    const teacherData: Teacher = {
      id: editingTeacher?.id || `tch-${Date.now()}`,
      schoolId: school.id,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      middleName: middleName.trim(),
      type: teacherType,
      subjectIds: selectedSubjectIds,
      dualQualification,
      dualQualificationSubjectIds: dualQualification ? dualSubjectIds : [],
      canTakePrimaryClasses:
        teacherType === 'yuqori' && dualQualification ? canTakePrimaryClasses : false,
      scores,
      totalScore,
      ustama823Score: editingTeacher?.ustama823Score,
      maxHoursStandard: teacherType === 'boshlangich' ? 18 : 20,
      allowOverloadUpTo30,
      categoryDate,
      phone: phone.trim(),
      status,
    };

    onSaveTeacher(teacherData);
    setIsModalOpen(false);
    onNotify?.(
      editingTeacher ? 'Xodim maʼlumotlari yangilandi.' : 'Yangi xodim roʻyxatga qoʻshildi.',
      'success'
    );
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportExcelFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const data: any[] = XLSX.utils.sheet_to_json(ws, { header: 1 });

        let addedCount = 0;
        const firstReqId = requirements[0]?.id;

        for (let i = 4; i < data.length; i++) {
          const row = data[i];
          if (!row || !row[0] || !row[1]) continue;

          const rowLast = String(row[0]).trim();
          const rowFirst = String(row[1]).trim();
          const rowMiddle = row[2] ? String(row[2]).trim() : '';
          const rowPhone = row[3] ? String(row[3]).trim() : '';
          const typeRaw = String(row[4] || '').toLowerCase().includes('boshlang')
            ? 'boshlangich'
            : 'yuqori';
          const subjCodesStr = row[5] ? String(row[5]) : '';
          const scoreVal = Number(row[6]) || 0;
          const catDate = row[7] ? String(row[7]).trim() : '';

          const matchedSubjectIds = subjects
            .filter(
              (s) =>
                subjCodesStr.toUpperCase().includes(s.code.toUpperCase()) ||
                subjCodesStr.toLowerCase().includes(s.name.toLowerCase())
            )
            .map((s) => s.id);

          const newTeacher: Teacher = {
            id: `tch-imp-${Date.now()}-${i}`,
            schoolId: school.id,
            firstName: rowFirst,
            lastName: rowLast,
            middleName: rowMiddle,
            type: typeRaw,
            subjectIds: matchedSubjectIds,
            dualQualification: false,
            dualQualificationSubjectIds: [],
            canTakePrimaryClasses: false,
            scores: requirements.map((r) => ({
              requirementId: r.id,
              points: r.id === firstReqId ? Math.min(r.maxPoints, scoreVal) : 0,
              note: r.id === firstReqId ? 'Excel orqali yuklangan' : '',
            })),
            totalScore: scoreVal,
            ustama823Score: Math.min(100, scoreVal),
            maxHoursStandard: typeRaw === 'boshlangich' ? 18 : 20,
            allowOverloadUpTo30: false,
            categoryDate: catDate,
            phone: rowPhone,
            status: 'faol',
          };

          onSaveTeacher(newTeacher);
          addedCount++;
        }
        onNotify?.(`${addedCount} ta xodim Excel faylidan muvaffaqiyatli yuklandi!`, 'success');
      } catch {
        onNotify?.(
          'Excel faylini oʻqishda xatolik yuz berdi. Shablon boʻyicha .xlsx yuklang.',
          'warning'
        );
      }
    };
    reader.readAsBinaryString(file);
    if (e.target) e.target.value = '';
  };

  const filteredTeachers = schoolTeachers.filter((t) => {
    const fullName = `${t.lastName} ${t.firstName} ${t.middleName}`.toLowerCase();
    const matchesSearch = fullName.includes(search.toLowerCase());
    const matchesType = filterType === 'all' || t.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Super Admin Action Banner */}
      {currentUser?.role === 'super_admin' && (
        <div className="bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 border border-indigo-700 p-4 rounded-2xl text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-white/10 rounded-xl border border-white/15">
              <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
            </div>
            <div>
              <div className="font-extrabold text-sm flex items-center gap-2">
                <span>Super Admin: Namuna Pedagoglarni Generatsiya Qilish</span>
                <span className="bg-white/15 text-blue-100 text-[10px] px-2 py-0.5 rounded-full font-mono">
                  PQ-3271
                </span>
              </div>
              <p className="text-xs text-blue-100/80 mt-0.5">
                Barcha fanlar boʻyicha 50 ta namuna oʻqituvchi (1-4 boshlangʻich va 5-11 fan mutaxassislari) bilan toʻldirish.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onGenerateSampleTeachers && (
              <button
                onClick={onGenerateSampleTeachers}
                className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>50 ta Namuna Xodim</span>
              </button>
            )}
            {onClearSampleTeachers && (
              <button
                onClick={() => setConfirmClearOpen(true)}
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Tozalash</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Inline Confirmation for Clear Teachers */}
      {confirmClearOpen && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="font-bold text-rose-800">
            Rostdan ham {school.name} maktabining barcha xodimlarini tozalamoqchimisiz?
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setConfirmClearOpen(false)}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold cursor-pointer"
            >
              Bekor qilish
            </button>
            <button
              onClick={() => {
                onClearSampleTeachers?.();
                setConfirmClearOpen(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
            >
              Ha, Tozalash
            </button>
          </div>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            <span>Maktab Xodimlari va Oʻqituvchilar (1-4 &amp; 5-11 Yuklamalar bilan)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Xodimlar maʼlumotlari, 1-4 va 5-11 biriktirilgan dars soatlari, toifa sanasi hamda PQ-3271 ballari
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2 shrink-0">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportExcelFile}
            accept=".xlsx, .xls"
            className="hidden"
          />

          <button
            onClick={() => downloadTeacherSampleExcelTemplate()}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Shablon</span>
          </button>

          {canEdit && (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-semibold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Excel Yuklash</span>
            </button>
          )}

          <button
            onClick={() =>
              exportTeacherCredentialsToExcel(school.name, schoolTeachers, users, subjects)
            }
            className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
            title="Barcha xodimlarning avtomatik login va parollarini Excelga yuklab olish"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Login/Parol Excel</span>
          </button>

          {canEdit && onSyncTeacherAccounts && missingAccountsCount > 0 && (
            <button
              onClick={onSyncTeacherAccounts}
              className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Login Yaratish ({missingAccountsCount})</span>
            </button>
          )}

          <button
            onClick={() =>
              exportTeachersToExcel(school.name, schoolTeachers, subjects, teacherSummary)
            }
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Excel (3 varaq)</span>
          </button>

          {canEdit && (
            <button
              onClick={openCreateModal}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Yangi Xodim</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Xodim F.I.Sh. boʻyicha izlash..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-50 text-slate-900 text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              filterType === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Barchasi ({schoolTeachers.length})
          </button>
          <button
            onClick={() => setFilterType('boshlangich')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              filterType === 'boshlangich'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            1-4 Boshlangʻich ({schoolTeachers.filter((t) => t.type === 'boshlangich').length})
          </button>
          <button
            onClick={() => setFilterType('yuqori')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              filterType === 'yuqori'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            5-11 Yuqori ({schoolTeachers.filter((t) => t.type === 'yuqori').length})
          </button>
        </div>
      </div>

      {/* Teachers Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-3">T/r</th>
                <th className="py-3 px-3">Xodim F.I.Sh.</th>
                <th className="py-3 px-3">Bosqich / Toifa</th>
                <th className="py-3 px-3">Fanlari</th>
                <th className="py-3 px-3">
                  <div className="flex items-center gap-1.5">
                    <span>Kabinet Login / Parol</span>
                    <button
                      type="button"
                      onClick={() => setShowPasswords((v) => !v)}
                      title={showPasswords ? 'Parollarni yashirish' : 'Parollarni koʻrsatish'}
                      className="text-slate-400 hover:text-blue-600 cursor-pointer"
                    >
                      {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </th>
                <th className="py-3 px-3 text-center">1-4 Soat</th>
                <th className="py-3 px-3 text-center">5-11 Soat</th>
                <th className="py-3 px-3 text-center">Jami / Stavka</th>
                <th className="py-3 px-3 text-center">3271 Ball</th>
                <th className="py-3 px-3 text-center">Holat</th>
                {canEdit && <th className="py-3 px-3 text-right">Amallar</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredTeachers.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400">
                    Hech qanday xodim topilmadi.
                  </td>
                </tr>
              ) : (
                filteredTeachers.map((teacher, idx) => {
                  const teacherSubjects = subjects.filter((s) =>
                    teacher.subjectIds.includes(s.id)
                  );
                  const ts = summaryMap.get(teacher.id);

                  return (
                    <tr key={teacher.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-3 font-mono text-slate-400">{idx + 1}</td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">
                          {teacher.lastName} {teacher.firstName} {teacher.middleName}
                        </div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-2">
                          <span>{teacher.phone || 'Tel yoʻq'}</span>
                          {teacher.categoryDate && (
                            <span className="inline-flex items-center gap-0.5 font-mono">
                              <Calendar className="w-2.5 h-2.5" />
                              {teacher.categoryDate}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 space-y-1">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            teacher.type === 'boshlangich'
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}
                        >
                          <GraduationCap className="w-3 h-3" />
                          {teacher.type === 'boshlangich' ? '1-4 Boshlangʻich' : '5-11 Yuqori'}
                        </span>
                        <div className="text-[10px] text-slate-500 font-semibold">
                          {getTeacherCategoryLabel(teacher)}
                          {teacher.dualQualification ? ' • Ikki diplom' : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {teacherSubjects.slice(0, 3).map((subj) => (
                            <span
                              key={subj.id}
                              className="bg-slate-100 text-slate-700 text-[10px] px-1.5 py-0.5 rounded font-medium border border-slate-200"
                            >
                              {subj.name}
                            </span>
                          ))}
                          {teacherSubjects.length > 3 && (
                            <span className="text-[10px] text-slate-400">
                              +{teacherSubjects.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {(() => {
                          const acc = accountByTeacherId.get(teacher.id);
                          if (!acc) {
                            return <span className="text-[11px] text-slate-400">Hisob yoʻq</span>;
                          }
                          return (
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-blue-700">
                                <span>@{acc.username}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyCredentials(
                                      acc.username,
                                      acc.password || '',
                                      `${teacher.lastName} ${teacher.firstName}`
                                    )
                                  }
                                  title="Login va parolni nusxalash"
                                  className="text-slate-400 hover:text-blue-600 cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                {canEdit && onResetTeacherPassword && (
                                  <button
                                    type="button"
                                    onClick={() => onResetTeacherPassword(acc.id)}
                                    title="Yangi parol generatsiya qilish"
                                    className="text-slate-400 hover:text-amber-600 cursor-pointer"
                                  >
                                    <RefreshCw className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                              <div className="font-mono text-[10px] text-slate-500 tabular-nums">
                                Parol: {showPasswords ? acc.password : '••••••'}
                              </div>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-sky-700">
                        {ts?.primaryHours ?? 0}h
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-indigo-700">
                        {ts?.upperHours ?? 0}h
                      </td>
                      <td className="py-3 px-3 text-center font-mono">
                        <div className="font-black text-emerald-700">{ts?.assignedHours ?? 0}h</div>
                        <div className="text-[10px] text-slate-500">{ts?.totalStavka ?? 0} st.</div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="bg-blue-50 text-blue-700 font-mono font-bold px-2 py-0.5 rounded-lg text-xs border border-blue-200">
                          {teacher.totalScore}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            teacher.status === 'faol'
                              ? 'bg-emerald-100 text-emerald-800'
                              : teacher.status === 'tatilda'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {teacher.status === 'faol'
                            ? 'Faol'
                            : teacher.status === 'tatilda'
                            ? 'Taʼtilda'
                            : 'Kasal'}
                        </span>
                      </td>
                      {canEdit && (
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => openEditModal(teacher)}
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                              title="Tahrirlash"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => onDeleteTeacher(teacher.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                              title="O'chirish"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Create / Edit Teacher */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 text-slate-900 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold flex items-center gap-2 text-blue-600">
                <Users className="w-5 h-5" />
                {editingTeacher ? 'Xodim Maʼlumotlarini Tahrirlash' : 'Yangi Xodim Roʻyxatga Olish'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              {/* 1. Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Familiyasi *
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Karimov"
                    className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ismi *</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Jasur"
                    className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Otasining ismi
                  </label>
                  <input
                    type="text"
                    value={middleName}
                    onChange={(e) => setMiddleName(e.target.value)}
                    placeholder="Anvarovich"
                    className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* 1b. Phone, Category Date, Status, Overload */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Telefon</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+998 90 123-45-67"
                    className="w-full bg-slate-50 text-slate-900 font-mono text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Toifa Olingan Sanasi
                  </label>
                  <input
                    type="date"
                    value={categoryDate}
                    onChange={(e) => setCategoryDate(e.target.value)}
                    className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ish Holati
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="faol">Faol (Dars taqsimotida qatnashadi)</option>
                    <option value="tatilda">Taʼtilda</option>
                    <option value="kasal">Kasallik varaqasida</option>
                  </select>
                </div>
              </div>

              {/* 2. Teacher Category & Main Subjects */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-2">
                      Oʻqituvchi Bosqichi
                    </label>
                    <div className="flex flex-col space-y-2">
                      <label className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="radio"
                          name="teacherType"
                          value="boshlangich"
                          checked={teacherType === 'boshlangich'}
                          onChange={() => setTeacherType('boshlangich')}
                        />
                        <span>Boshlangʻich sinf (1-4 • 18h/27h)</span>
                      </label>
                      <label className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="radio"
                          name="teacherType"
                          value="yuqori"
                          checked={teacherType === 'yuqori'}
                          onChange={() => setTeacherType('yuqori')}
                        />
                        <span>Yuqori sinf (5-11 • 20h/30h)</span>
                      </label>
                    </div>
                  </div>

                  <label className="flex items-center space-x-2 text-xs font-semibold text-emerald-700 pt-2 border-t border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowOverloadUpTo30}
                      onChange={(e) => setAllowOverloadUpTo30(e.target.checked)}
                      className="rounded accent-emerald-600"
                    />
                    <span>1.5 stavkagacha (27h / 30h) yuklama olishga ruxsat</span>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Asosiy fanlari
                  </label>
                  <div className="max-h-36 overflow-y-auto bg-white border border-slate-200 rounded-lg p-2 space-y-1">
                    {subjects.map((subj) => {
                      const isSelected = selectedSubjectIds.includes(subj.id);
                      return (
                        <label
                          key={subj.id}
                          className="flex items-center space-x-2 text-xs text-slate-700 hover:bg-slate-50 p-1 rounded cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedSubjectIds([...selectedSubjectIds, subj.id]);
                              } else {
                                setSelectedSubjectIds(
                                  selectedSubjectIds.filter((id) => id !== subj.id)
                                );
                              }
                            }}
                          />
                          <span>{subj.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Dual Qualification */}
              <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      Ikki Diplomi (Ikkinchi Mutaxassislik)
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Qoʻshimcha fandan yoki boshlangʻich sinflardan soat olish huquqi.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={dualQualification}
                    onChange={(e) => setDualQualification(e.target.checked)}
                    className="w-5 h-5 cursor-pointer accent-amber-600"
                  />
                </div>

                {dualQualification && (
                  <div className="pt-2 border-t border-amber-200 space-y-3">
                    {teacherType === 'yuqori' && (
                      <label className="flex items-center space-x-2 text-xs font-semibold text-blue-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={canTakePrimaryClasses}
                          onChange={(e) => setCanTakePrimaryClasses(e.target.checked)}
                        />
                        <span>1-4 boshlangʻich sinflardan ham dars olishga ruxsat</span>
                      </label>
                    )}

                    <div className="max-h-28 overflow-y-auto bg-white border border-slate-200 rounded-lg p-2 space-y-1">
                      {subjects.map((subj) => (
                        <label
                          key={subj.id}
                          className="flex items-center space-x-2 text-xs text-slate-700 hover:bg-slate-50 p-1 rounded cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={dualSubjectIds.includes(subj.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setDualSubjectIds([...dualSubjectIds, subj.id]);
                              } else {
                                setDualSubjectIds(dualSubjectIds.filter((id) => id !== subj.id));
                              }
                            }}
                          />
                          <span>{subj.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 4. PQ-3271 Scoring */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-blue-600" />
                    PQ-3271 Talablari va Ballari
                  </h4>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setScores(
                          requirements.map((r) => ({
                            requirementId: r.id,
                            points: r.maxPoints,
                            note: 'Maksimal',
                          }))
                        )
                      }
                      className="text-[10px] bg-blue-50 text-blue-700 font-bold px-2.5 py-1 rounded-lg border border-blue-200 cursor-pointer"
                    >
                      Barchasi Maksimal
                    </button>
                    <span className="bg-blue-600 text-white font-mono font-bold px-3 py-1 rounded-lg text-xs">
                      Jami: {calculateTotalScore()} ball
                    </span>
                  </div>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {requirements.map((req) => {
                    const sc = scores.find((s) => s.requirementId === req.id) || {
                      requirementId: req.id,
                      points: 0,
                      note: '',
                    };
                    return (
                      <div
                        key={req.id}
                        className="bg-white p-2.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900">{req.title}</div>
                          <div className="text-[10px] text-slate-500">{req.description}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            min={0}
                            max={req.maxPoints}
                            value={sc.points}
                            onChange={(e) =>
                              handleScoreChange(
                                req.id,
                                Math.min(req.maxPoints, Math.max(0, parseInt(e.target.value, 10) || 0)),
                                sc.note
                              )
                            }
                            className="w-16 bg-slate-50 text-blue-700 font-mono font-black text-xs px-2 py-1 rounded-lg border border-slate-300 text-center"
                          />
                          <span className="text-[10px] text-slate-500">/ {req.maxPoints}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                >
                  Saqlash
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
