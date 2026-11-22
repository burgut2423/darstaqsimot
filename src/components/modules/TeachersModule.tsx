import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Teacher, School, Subject, Requirement3271, TeacherRequirementScore, User } from '../../types';
import { exportTeachersToExcel, downloadTeacherSampleExcelTemplate } from '../../utils/excelExporter';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Edit,
  Trash2,
  Award,
  BookOpen,
  Check,
  X,
  GraduationCap,
  Sparkles,
  Calendar,
  RefreshCw,
  FileDown,
  Upload,
} from 'lucide-react';

interface TeachersModuleProps {
  school: School;
  teachers: Teacher[];
  subjects: Subject[];
  requirements: Requirement3271[];
  currentUser?: User;
  onSaveTeacher: (teacher: Teacher) => void;
  onDeleteTeacher: (id: string) => void;
  onGenerateSampleTeachers?: () => void;
  onClearSampleTeachers?: () => void;
}

export const TeachersModule: React.FC<TeachersModuleProps> = ({
  school,
  teachers,
  subjects,
  requirements,
  currentUser,
  onSaveTeacher,
  onDeleteTeacher,
  onGenerateSampleTeachers,
  onClearSampleTeachers,
}) => {
  const schoolTeachers = teachers.filter((t) => t.schoolId === school.id);

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'boshlangich' | 'yuqori'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Partial<Teacher> | null>(null);

  // Form State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [teacherType, setTeacherType] = useState<'boshlangich' | 'yuqori'>('yuqori');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [dualQualification, setDualQualification] = useState(false);
  const [dualSubjectIds, setDualSubjectIds] = useState<string[]>([]);
  const [canTakePrimaryClasses, setCanTakePrimaryClasses] = useState(false);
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

    // Merge missing requirements if any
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

  const calculateTotalScore = () => {
    return scores.reduce((sum, s) => sum + (Number(s.points) || 0), 0);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName) {
      alert('Iltimos, xodim ismi va familiyasini kiriting');
      return;
    }

    const totalScore = calculateTotalScore();

    const teacherData: Teacher = {
      id: editingTeacher?.id || `tch-${Date.now()}`,
      schoolId: school.id,
      firstName,
      lastName,
      middleName,
      type: teacherType,
      subjectIds: selectedSubjectIds,
      dualQualification,
      dualQualificationSubjectIds: dualQualification ? dualSubjectIds : [],
      canTakePrimaryClasses: teacherType === 'yuqori' && dualQualification ? canTakePrimaryClasses : false,
      scores,
      totalScore,
      maxHoursStandard: teacherType === 'boshlangich' ? 18 : 20,
      allowOverloadUpTo30: editingTeacher?.allowOverloadUpTo30 || false,
      categoryDate,
      phone,
      status: 'faol',
    };

    onSaveTeacher(teacherData);
    setIsModalOpen(false);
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
        // Start from row 4 (skipping headers)
        for (let i = 4; i < data.length; i++) {
          const row = data[i];
          if (!row || !row[0] || !row[1]) continue;

          const lastName = String(row[0]).trim();
          const firstName = String(row[1]).trim();
          const middleName = row[2] ? String(row[2]).trim() : '';
          const phone = row[3] ? String(row[3]).trim() : '';
          const typeRaw = String(row[4]).toLowerCase().includes('boshlang') ? 'boshlangich' : 'yuqori';
          const subjCodesStr = row[5] ? String(row[5]) : '';
          const scoreVal = Number(row[6]) || 0;
          const catDate = row[7] ? String(row[7]).trim() : '';

          const matchedSubjectIds = subjects
            .filter((s) =>
              subjCodesStr.toUpperCase().includes(s.code.toUpperCase()) ||
              subjCodesStr.toLowerCase().includes(s.name.toLowerCase())
            )
            .map((s) => s.id);

          const newTeacher: Teacher = {
            id: `tch-imp-${Date.now()}-${i}`,
            schoolId: school.id,
            firstName,
            lastName,
            middleName,
            type: typeRaw,
            subjectIds: matchedSubjectIds,
            dualQualification: false,
            dualQualificationSubjectIds: [],
            canTakePrimaryClasses: false,
            scores: requirements.map((r) => ({
              requirementId: r.id,
              points: r.id.includes('01') ? scoreVal : 0,
              note: 'Excel Yuklangan',
            })),
            totalScore: scoreVal,
            maxHoursStandard: typeRaw === 'boshlangich' ? 18 : 20,
            allowOverloadUpTo30: false,
            categoryDate: catDate,
            phone,
            status: 'faol',
          };

          onSaveTeacher(newTeacher);
          addedCount++;
        }
        alert(`${addedCount} ta xodim Excel faylidan muvaffaqiyatli yuklandi!`);
      } catch (err) {
        alert("Excel faylini o'qishda xatolik yuz berdi. Iltimos shablon bo'yicha .xlsx fayli yuklang.");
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
      {/* Super Admin Action Banner for 50 Sample Teachers */}
      {currentUser?.role === 'super_admin' && (
        <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-blue-900 border border-purple-700 p-4 rounded-xl text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-purple-800/80 rounded-xl border border-purple-600/50">
              <Sparkles className="w-6 h-6 text-purple-200 shrink-0 animate-pulse" />
            </div>
            <div>
              <div className="font-extrabold text-sm flex items-center gap-2">
                <span>Super Admin: 50 ta Namuna Xodimlarni Generatsiya Qilish</span>
                <span className="bg-purple-800 text-purple-200 text-[10px] px-2 py-0.5 rounded-full border border-purple-600 font-mono">
                  PQ-3271 Qoidalari
                </span>
              </div>
              <p className="text-xs text-purple-200 mt-0.5 max-w-2xl">
                Barcha fanlar bo'yicha 50 ta xodim (10 ta boshlang'ich va 40 ta yuqori sinf) hamda barcha toifa darajalari (Oliy yutuqli, Oliy, 1-toifa yutuqli, 1-toifa, 2-toifa, Mutaxassis, O'rta maxsus) bilan namuna dars taqsimoti.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onGenerateSampleTeachers && (
              <button
                onClick={onGenerateSampleTeachers}
                className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-lg transition flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>50 ta Namuna Xodim Qo'shish</span>
              </button>
            )}
            {onClearSampleTeachers && (
              <button
                onClick={() => {
                  if (confirm('Rostdan ham ushbu maktabning barcha xodimlarini tozalashni xohlaysizmi?')) {
                    onClearSampleTeachers();
                  }
                }}
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-lg transition flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Xodimlarni Tozalash</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Maktab Xodimlari / Oʻqituvchilar Boshqaruvi
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Xodimlar maʼlumotlari, dars beradigan fanlari, toifa sanasi va PQ-3271 baholash ballari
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
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-2 rounded-lg text-xs flex items-center space-x-1.5 transition cursor-pointer"
            title="Excel shablonini yuklab olish"
          >
            <FileDown className="w-3.5 h-3.5 text-slate-600" />
            <span>Shablon (.xlsx)</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-semibold px-3 py-2 rounded-lg text-xs flex items-center space-x-1.5 transition cursor-pointer"
            title="Excel faylidan xodimlarni yuklash"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-600" />
            <span>Excel Yuklash</span>
          </button>

          <button
            onClick={() => exportTeachersToExcel(school.name, schoolTeachers, subjects)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-2 rounded-lg text-xs flex items-center space-x-1.5 transition cursor-pointer shadow-xs"
            title="Xodimlarni Excel fayliga saqlash"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Excel Eksport</span>
          </button>

          <button
            onClick={openCreateModal}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-lg text-xs flex items-center space-x-1.5 transition shadow-xs cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Yangi Xodim</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Xodim Ismi va Familiyasi boʻyicha izlash..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-50 text-slate-900 text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>

        {/* Filter buttons */}
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterType === 'all'
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Barchasi ({schoolTeachers.length})
          </button>
          <button
            onClick={() => setFilterType('boshlangich')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterType === 'boshlangich'
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Boshlangʻich (1-4)
          </button>
          <button
            onClick={() => setFilterType('yuqori')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterType === 'yuqori'
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Yuqori sinf (5-11)
          </button>
        </div>
      </div>

      {/* Teachers Table / List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4">T/r</th>
                <th className="py-3.5 px-4">Xodim F.I.Sh.</th>
                <th className="py-3.5 px-4">Toifasi / Turi</th>
                <th className="py-3.5 px-4">Dars beradigan fanlari</th>
                <th className="py-3.5 px-4">Toifa Olingan Sanasi</th>
                <th className="py-3.5 px-4">Ikki Diplomi / Boshl. ruxsat</th>
                <th className="py-3.5 px-4 text-center">3271 Ball</th>
                <th className="py-3.5 px-4 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredTeachers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Hech qanday xodim topilmadi.
                  </td>
                </tr>
              ) : (
                filteredTeachers.map((teacher, idx) => {
                  const teacherSubjects = subjects.filter((s) =>
                    teacher.subjectIds.includes(s.id)
                  );
                  const dualSubjects = subjects.filter((s) =>
                    teacher.dualQualificationSubjectIds?.includes(s.id)
                  );

                  return (
                    <tr key={teacher.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono text-slate-400">{idx + 1}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">
                          {teacher.lastName} {teacher.firstName} {teacher.middleName}
                        </div>
                        <div className="text-[10px] text-slate-500">{teacher.phone || 'Tel: ko‘rsatilmadi'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                            teacher.type === 'boshlangich'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}
                        >
                          <GraduationCap className="w-3 h-3" />
                          {teacher.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori sinf (5-11)'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {teacherSubjects.map((subj) => (
                            <span
                              key={subj.id}
                              className="bg-slate-100 text-slate-700 text-[10px] px-2 py-0.5 rounded font-medium border border-slate-200"
                            >
                              {subj.name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {teacher.categoryDate ? (
                          <div className="text-[11px] font-mono text-slate-700 flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            {teacher.categoryDate}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[10px]">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {teacher.dualQualification ? (
                          <div className="space-y-1">
                            <span className="bg-amber-50 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded border border-amber-200 inline-block">
                              Ikki Diplomli
                            </span>
                            {teacher.canTakePrimaryClasses && (
                              <div className="text-[10px] text-blue-700 font-semibold">
                                ✓ Boshlangʻich soatlarini olishga ruxsat
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[10px]">Yoʻq</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="bg-blue-50 text-blue-700 font-mono font-bold px-2.5 py-1 rounded-lg text-xs border border-blue-200">
                          {teacher.totalScore} ball
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => openEditModal(teacher)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition"
                            title="Tahrirlash"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeleteTeacher(teacher.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="O'chirish"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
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
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 text-slate-900 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold flex items-center gap-2 text-blue-600">
                <Users className="w-5 h-5" />
                {editingTeacher ? 'Xodim Maʼlumotlarini Tahrirlash' : 'Yangi Xodimlarni Roʻyxatga Olish'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              {/* 1. Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Familiyasi *
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Masalan: Karimov"
                    className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ismi *
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Masalan: Jasur"
                    className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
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
                    placeholder="Masalan: Anvarovich"
                    className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Toifa Sanasi</span>
                    <span className="text-[10px] text-indigo-600 font-normal">Tenglik mezoni</span>
                  </label>
                  <input
                    type="date"
                    value={categoryDate}
                    onChange={(e) => setCategoryDate(e.target.value)}
                    className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* 2. Teacher Category & Main Subjects */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-2">
                    Oʻqituvchi Toifasi (Sinf Bosqichi)
                  </label>
                  <div className="flex space-x-3">
                    <label className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="teacherType"
                        value="boshlangich"
                        checked={teacherType === 'boshlangich'}
                        onChange={() => setTeacherType('boshlangich')}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <span>Boshlangʻich sinf (1-4 sinf)</span>
                    </label>
                    <label className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="teacherType"
                        value="yuqori"
                        checked={teacherType === 'yuqori'}
                        onChange={() => setTeacherType('yuqori')}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <span>Yuqori sinf (5-11 sinf)</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Dars beradigan asosiy fanlari (Multi-Select)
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
                            className="rounded text-blue-600"
                          />
                          <span>{subj.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Dual Qualification / Two Diplomas Feature (Req 2) */}
              <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      Ikki Diplomi (Dual Qualification) Mavjud Oʻqituvchi
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Ikki fandan diplomi boʻlgan yuqori sinf oʻqituvchisi (masalan: Chet tili, Matematika) uchun dars soatlarini toʻldirish imkoniyati.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    checked={dualQualification}
                    onChange={(e) => setDualQualification(e.target.checked)}
                    className="w-5 h-5 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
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
                          className="rounded text-blue-600 focus:ring-blue-500"
                        />
                        <span>
                          Boshlangʻich sinf darslaridan ham soat berilsin (20 yoki 30 soatgacha toʻldirish uchun)
                        </span>
                      </label>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Ikkinchi mutaxassislik fani (Multi-select)
                      </label>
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
                              className="rounded text-amber-600"
                            />
                            <span>{subj.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 4. PQ-3271 Requirement Scoring */}
              <div className="space-y-4 bg-slate-50/80 p-4 rounded-xl border border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-blue-600" />
                      PQ-3271 Qarori Talablari va Ballarini Kiritish
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Xodimga biriktirilgan toifa, sertifikat va yutuqlar boʻyicha PQ-3271 qarorida belgilangan ballar
                    </p>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const maxed = requirements.map((r) => ({
                          requirementId: r.id,
                          points: r.maxPoints,
                          note: 'Maksimal ball biriktirildi',
                        }));
                        setScores(maxed);
                      }}
                      className="text-[10px] bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold px-2.5 py-1 rounded-lg border border-blue-200 transition cursor-pointer"
                    >
                      Barchasi Maksimal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const reset = requirements.map((r) => ({
                          requirementId: r.id,
                          points: 0,
                          note: '',
                        }));
                        setScores(reset);
                      }}
                      className="text-[10px] bg-slate-200 text-slate-700 hover:bg-slate-300 font-bold px-2.5 py-1 rounded-lg transition cursor-pointer"
                    >
                      Tozalash
                    </button>
                    <div className="bg-blue-600 text-white font-mono font-bold px-3 py-1 rounded-lg text-xs shadow-xs">
                      Jami: {calculateTotalScore()} ball
                    </div>
                  </div>
                </div>

                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {requirements.length === 0 ? (
                    <div className="text-center py-4 text-slate-400 text-xs">
                      PQ-3271 talablari topilmadi.
                    </div>
                  ) : (
                    requirements.map((req) => {
                      const currentScore = scores.find((s) => s.requirementId === req.id) || {
                        requirementId: req.id,
                        points: 0,
                        note: '',
                      };

                      // Presets based on maxPoints
                      const presetSteps = [0];
                      if (req.maxPoints >= 10) presetSteps.push(Math.floor(req.maxPoints / 2));
                      if (req.maxPoints > 0) presetSteps.push(req.maxPoints);
                      const uniquePresets = Array.from(new Set(presetSteps)).sort((a, b) => a - b);

                      return (
                        <div
                          key={req.id}
                          className="bg-white p-3 rounded-xl border border-slate-200 space-y-2 shadow-2xs"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="bg-slate-100 text-slate-700 font-mono font-bold text-[10px] px-2 py-0.5 rounded border border-slate-200">
                                  {req.code}
                                </span>
                                <span className="text-xs font-bold text-slate-900">{req.title}</span>
                                <span className="text-[10px] bg-purple-50 text-purple-700 font-semibold px-2 py-0.5 rounded border border-purple-200">
                                  {req.category}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                                {req.description}
                              </p>
                            </div>

                            <div className="flex items-center space-x-2 shrink-0">
                              {/* Quick preset buttons */}
                              <div className="hidden sm:flex items-center space-x-1">
                                {uniquePresets.map((p) => (
                                  <button
                                    key={p}
                                    type="button"
                                    onClick={() => handleScoreChange(req.id, p, currentScore.note)}
                                    className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded border transition cursor-pointer ${
                                      currentScore.points === p
                                        ? 'bg-blue-600 text-white border-blue-600'
                                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border-slate-200'
                                    }`}
                                  >
                                    {p}b
                                  </button>
                                ))}
                              </div>

                              <div className="flex items-center space-x-1">
                                <input
                                  type="number"
                                  min={0}
                                  max={req.maxPoints}
                                  value={currentScore.points}
                                  onChange={(e) =>
                                    handleScoreChange(
                                      req.id,
                                      Math.min(req.maxPoints, Math.max(0, parseInt(e.target.value) || 0)),
                                      currentScore.note
                                    )
                                  }
                                  className="w-16 bg-slate-50 text-blue-700 font-mono font-black text-xs px-2 py-1 rounded-lg border border-slate-300 text-center focus:bg-white focus:outline-none focus:border-blue-500"
                                />
                                <span className="text-[10px] text-slate-500 font-medium">/ {req.maxPoints}b</span>
                              </div>
                            </div>
                          </div>

                          <input
                            type="text"
                            placeholder="Ixtiyoriy izoh (Masalan: Guvohnoma yoki sertifikat raqami)..."
                            value={currentScore.note || ''}
                            onChange={(e) => handleScoreChange(req.id, currentScore.points, e.target.value)}
                            className="w-full bg-slate-50 text-slate-800 text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-400 focus:bg-white"
                          />
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition"
                >
                  Bekor Qilish
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition shadow-xs"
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
