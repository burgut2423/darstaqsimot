import React, { useState } from 'react';
import { SchoolClass, School } from '../../types';
import { GraduationCap, Plus, Sparkles, Trash2, Edit, X } from 'lucide-react';

interface ClassesModuleProps {
  school: School;
  classes: SchoolClass[];
  onSaveClass: (cls: SchoolClass) => void;
  onBatchCreateClasses: (newClasses: SchoolClass[]) => void;
  onDeleteClass: (id: string) => void;
}

const ALPHABET = ['A', 'B', 'V', 'G', 'D', 'E', 'J', 'Z', 'I', 'K', 'L', 'M', 'N'];

export const ClassesModule: React.FC<ClassesModuleProps> = ({
  school,
  classes,
  onSaveClass,
  onBatchCreateClasses,
  onDeleteClass,
}) => {
  const schoolClasses = classes.filter((c) => c.schoolId === school.id);

  // Batch generator state
  const [batchGrade, setBatchGrade] = useState<number>(1);
  const [batchCount, setBatchCount] = useState<number>(2);
  const [defaultStudentsPerClass, setDefaultStudentsPerClass] = useState<number>(28);

  // Single edit modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<Partial<SchoolClass> | null>(null);
  const [editGrade, setEditGrade] = useState<number>(1);
  const [editLetter, setEditLetter] = useState('A');
  const [editStudentCount, setEditStudentCount] = useState(25);
  const [editShift, setEditShift] = useState<1 | 2>(1);

  const handleBatchGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (batchCount <= 0 || batchCount > 10) {
      alert('Sinflar soni 1 dan 10 gacha boʻlishi lozim');
      return;
    }

    const generated: SchoolClass[] = [];
    for (let i = 0; i < batchCount; i++) {
      const letter = ALPHABET[i] || `${i + 1}`;
      const name = `${batchGrade}-${letter}`;

      // Check if class already exists
      const existing = schoolClasses.find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (!existing) {
        generated.push({
          id: `class-${school.id}-${batchGrade}-${letter}-${Date.now()}-${i}`,
          schoolId: school.id,
          grade: batchGrade,
          letter,
          name,
          studentCount: defaultStudentsPerClass,
          shift: 1,
        });
      }
    }

    if (generated.length === 0) {
      alert(`${batchGrade}-sinf boʻyicha tanlangan parallel sinflar allaqachon mavjud!`);
      return;
    }

    onBatchCreateClasses(generated);
    alert(`${generated.length} ta yangi sinf (${batchGrade}-sinflar) muvaffaqiyatli yaratildi!`);
  };

  const openEditModal = (c: SchoolClass) => {
    setEditingClass(c);
    setEditGrade(c.grade);
    setEditLetter(c.letter);
    setEditStudentCount(c.studentCount);
    setEditShift(c.shift);
    setIsEditModalOpen(true);
  };

  const handleSingleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const name = `${editGrade}-${editLetter}`;

    const newCls: SchoolClass = {
      id: editingClass?.id || `class-${school.id}-${editGrade}-${editLetter}-${Date.now()}`,
      schoolId: school.id,
      grade: editGrade,
      letter: editLetter.toUpperCase(),
      name,
      studentCount: Number(editStudentCount) || 25,
      shift: editShift,
    };

    onSaveClass(newCls);
    setIsEditModalOpen(false);
  };

  // Group classes by grade
  const classesByGrade: Record<number, SchoolClass[]> = {};
  for (let g = 1; g <= 11; g++) {
    classesByGrade[g] = schoolClasses.filter((c) => c.grade === g);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-emerald-400" />
            Sinflar Boshqaruvi (1-11 Sinflar)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Sinflar parallel sonini kiritish va alfavit tartibida nomlash (1-A, 1-B, 2-A, 2-B ...)
          </p>
        </div>

        <button
          onClick={() => {
            setEditingClass(null);
            setEditGrade(1);
            setEditLetter('A');
            setEditStudentCount(25);
            setEditShift(1);
            setIsEditModalOpen(true);
          }}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 transition shadow-md shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Bitta Sinf Qoʻshish</span>
        </button>
      </div>

      {/* Batch Generator Box (Requirement 8) */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950/40 to-slate-900 border border-emerald-500/30 rounded-2xl p-5 shadow-lg space-y-4">
        <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
          <Sparkles className="w-5 h-5 text-emerald-400" />
          <span>Sinflarni Avtomatik Alfavit Tartibida Generatsiya Qilish</span>
        </div>

        <form
          onSubmit={handleBatchGenerate}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Sinf Bosqichi (1-11)
            </label>
            <select
              value={batchGrade}
              onChange={(e) => setBatchGrade(Number(e.target.value))}
              className="w-full bg-slate-950 text-slate-200 font-mono font-bold text-xs px-3 py-2 rounded-xl border border-slate-800 focus:outline-none focus:border-emerald-500"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((g) => (
                <option key={g} value={g}>
                  {g}-sinf
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Parallel Sinflar Soni
            </label>
            <input
              type="number"
              min={1}
              max={10}
              required
              value={batchCount}
              onChange={(e) => setBatchCount(Number(e.target.value))}
              placeholder="Masalan: 3 (1-A, 1-B, 1-V)"
              className="w-full bg-slate-950 text-emerald-400 font-mono font-bold text-xs px-3 py-2 rounded-xl border border-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Oʻquvchilar Soni (Sinf boshiga)
            </label>
            <input
              type="number"
              min={10}
              max={45}
              value={defaultStudentsPerClass}
              onChange={(e) => setDefaultStudentsPerClass(Number(e.target.value))}
              className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-xl border border-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs transition shadow-md shadow-emerald-900/50"
          >
            Alfavit Tartibida Saqlash (1-A, 1-B...)
          </button>
        </form>
      </div>

      {/* Grade Accordion / Grid */}
      <div className="space-y-4">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((gradeNum) => {
          const list = classesByGrade[gradeNum] || [];

          return (
            <div
              key={gradeNum}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 rounded-md bg-emerald-950 text-emerald-400 font-bold text-xs flex items-center justify-center font-mono border border-emerald-500/30">
                    {gradeNum}
                  </div>
                  <h3 className="text-xs font-bold text-white">
                    {gradeNum}-sinf parallellari ({list.length} ta sinf)
                  </h3>
                </div>

                <span className="text-[10px] text-slate-400">
                  Jami: {list.reduce((a, b) => a + b.studentCount, 0)} nafar oʻquvchi
                </span>
              </div>

              {list.length === 0 ? (
                <div className="text-[11px] text-slate-500 italic py-2">
                  {gradeNum}-sinf uchun sinflar hali kiritilmagan.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                  {list.map((cls) => (
                    <div
                      key={cls.id}
                      className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between hover:border-slate-700 transition"
                    >
                      <div>
                        <div className="text-sm font-extrabold text-emerald-400 font-mono">
                          {cls.name}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {cls.studentCount} oʻquvchi
                        </div>
                      </div>

                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => openEditModal(cls)}
                          className="p-1 text-slate-400 hover:text-emerald-400 transition"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteClass(cls.id)}
                          className="p-1 text-slate-400 hover:text-rose-400 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 text-white space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-emerald-400 flex items-center gap-2">
                <GraduationCap className="w-5 h-5" />
                {editingClass ? 'Sinf Maʼlumotlarini Tahrirlash' : 'Yangi Sinf Kiriting'}
              </h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSingleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Sinf Bosqichi (1-11)
                  </label>
                  <select
                    value={editGrade}
                    onChange={(e) => setEditGrade(Number(e.target.value))}
                    className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((g) => (
                      <option key={g} value={g}>
                        {g}-sinf
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Harfi (A, B, V...)
                  </label>
                  <input
                    type="text"
                    required
                    value={editLetter}
                    onChange={(e) => setEditLetter(e.target.value)}
                    className="w-full bg-slate-950 text-emerald-400 font-mono font-bold text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500 uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Oʻquvchilar Soni
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={editStudentCount}
                  onChange={(e) => setEditStudentCount(Number(e.target.value))}
                  className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Smena</label>
                <select
                  value={editShift}
                  onChange={(e) => setEditShift(Number(e.target.value) as 1 | 2)}
                  className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500"
                >
                  <option value={1}>1-smena (Ertalabki)</option>
                  <option value={2}>2-smena (Tushdan keyingi)</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 transition"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition"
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
