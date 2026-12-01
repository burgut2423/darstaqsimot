import React, { useState } from 'react';
import { SchoolClass, School } from '../../types';
import { GraduationCap, Plus, Sparkles, Trash2, Edit, X, Layers } from 'lucide-react';

interface ClassesModuleProps {
  school: School;
  classes: SchoolClass[];
  onSaveClass: (cls: SchoolClass) => void;
  onBatchCreateClasses: (newClasses: SchoolClass[]) => void;
  onDeleteClass: (id: string) => void;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

const ALPHABET = ['A', 'B', 'V', 'G', 'D', 'E', 'J', 'Z', 'I', 'K', 'L', 'M', 'N'];

export const ClassesModule: React.FC<ClassesModuleProps> = ({
  school,
  classes,
  onSaveClass,
  onBatchCreateClasses,
  onDeleteClass,
  onNotify,
}) => {
  const schoolClasses = classes.filter((c) => c.schoolId === school.id);

  const [batchGrade, setBatchGrade] = useState<number>(1);
  const [batchCount, setBatchCount] = useState<number>(2);
  const [defaultStudentsPerClass, setDefaultStudentsPerClass] = useState<number>(28);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<Partial<SchoolClass> | null>(null);
  const [editGrade, setEditGrade] = useState<number>(1);
  const [editLetter, setEditLetter] = useState('A');
  const [editStudentCount, setEditStudentCount] = useState(26);
  const [editShift, setEditShift] = useState<1 | 2>(1);

  const handleBatchGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (batchCount <= 0 || batchCount > 10) {
      onNotify?.('Sinflar soni 1 dan 10 gacha boʻlishi lozim.', 'warning');
      return;
    }

    const generated: SchoolClass[] = [];
    for (let i = 0; i < batchCount; i++) {
      const letter = ALPHABET[i] || `${i + 1}`;
      const name = `${batchGrade}-${letter}`;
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
      onNotify?.(`${batchGrade}-sinf boʻyicha tanlangan parallel sinflar allaqachon mavjud.`, 'info');
      return;
    }

    onBatchCreateClasses(generated);
    onNotify?.(`${generated.length} ta yangi ${batchGrade}-sinf yaratildi!`, 'success');
  };

  // Quick 1-11 standard classes generator (fills any missing grades with at least "-A")
  const handleFillStandard1to11 = () => {
    const generated: SchoolClass[] = [];
    for (let g = 1; g <= 11; g++) {
      const name = `${g}-A`;
      if (!schoolClasses.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
        generated.push({
          id: `class-${school.id}-${g}-A-${Date.now()}`,
          schoolId: school.id,
          grade: g,
          letter: 'A',
          name,
          studentCount: 28,
          shift: 1,
        });
      }
    }
    if (generated.length === 0) {
      onNotify?.('1 dan 11-sinfgacha barcha asosiy sinflar allaqachon mavjud.', 'info');
      return;
    }
    onBatchCreateClasses(generated);
    onNotify?.(`1–11 sinflar boʻyicha ${generated.length} ta yetishmayotgan sinf qoʻshildi!`, 'success');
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
    const letterUp = editLetter.trim().toUpperCase() || 'A';
    const name = `${editGrade}-${letterUp}`;
    const newCls: SchoolClass = {
      id: editingClass?.id || `class-${school.id}-${editGrade}-${letterUp}-${Date.now()}`,
      schoolId: school.id,
      grade: editGrade,
      letter: letterUp,
      name,
      studentCount: Number(editStudentCount) || 25,
      shift: editShift,
    };
    onSaveClass(newCls);
    setIsEditModalOpen(false);
    onNotify?.(`${name} sinfi saqlandi.`, 'success');
  };

  const classesByGrade: Record<number, SchoolClass[]> = {};
  for (let g = 1; g <= 11; g++) {
    classesByGrade[g] = schoolClasses.filter((c) => c.grade === g);
  }

  const renderGradeSection = (title: string, subtitle: string, grades: number[], accent: 'sky' | 'indigo') => (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className={`text-sm font-bold flex items-center gap-2 ${accent === 'sky' ? 'text-sky-800' : 'text-indigo-800'}`}>
            {accent === 'sky' ? <GraduationCap className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
            <span>{title}</span>
          </h3>
          <p className="text-[11px] text-slate-500">{subtitle}</p>
        </div>
        <span className="text-xs font-mono font-bold text-slate-600 bg-white border border-slate-200 px-3 py-1 rounded-xl">
          {grades.reduce((s, g) => s + (classesByGrade[g]?.length || 0), 0)} ta sinf
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {grades.map((gradeNum) => {
          const list = classesByGrade[gradeNum] || [];
          return (
            <div
              key={gradeNum}
              className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-lg font-mono font-bold text-xs flex items-center justify-center ${
                      accent === 'sky'
                        ? 'bg-sky-50 text-sky-700 border border-sky-200'
                        : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    }`}
                  >
                    {gradeNum}
                  </span>
                  <span className="text-xs font-bold text-slate-900">
                    {gradeNum}-sinflar ({list.length} ta)
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono">
                  {list.reduce((a, b) => a + b.studentCount, 0)} oʻquvchi
                </span>
              </div>

              {list.length === 0 ? (
                <div className="text-[11px] text-slate-400 italic">Sinflar kiritilmagan</div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {list.map((cls) => (
                    <div
                      key={cls.id}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 flex items-center gap-3"
                    >
                      <div>
                        <div className="text-xs font-black font-mono text-blue-700">{cls.name}</div>
                        <div className="text-[10px] text-slate-500">
                          {cls.studentCount} oʻq. • {cls.shift}-sm
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <button
                          onClick={() => openEditModal(cls)}
                          className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteClass(cls.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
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
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-blue-600" />
            <span>Sinflar Boshqaruvi (1–4 Boshlangʻich va 5–11 Yuqori)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            25 va undan ortiq oʻquvchili sinflarda boʻlinadigan fanlar avtomatik 2 guruhga ajratiladi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleFillStandard1to11}
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>1–11 Standart Toʻldirish</span>
          </button>

          <button
            onClick={() => {
              setEditingClass(null);
              setEditGrade(1);
              setEditLetter('A');
              setEditStudentCount(26);
              setEditShift(1);
              setIsEditModalOpen(true);
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Bitta Sinf Qoʻshish</span>
          </button>
        </div>
      </div>

      {/* Batch Generator */}
      <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-5 space-y-3">
        <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-blue-600" />
          <span>Parallel Sinflarni Alfavit Tartibida Generatsiya Qilish (A, B, V...)</span>
        </div>

        <form onSubmit={handleBatchGenerate} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Sinf bosqichi</label>
            <select
              value={batchGrade}
              onChange={(e) => setBatchGrade(Number(e.target.value))}
              className="w-full bg-white text-slate-900 font-bold px-3 py-2 rounded-xl border border-slate-200"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((g) => (
                <option key={g} value={g}>
                  {g}-sinf ({g <= 4 ? 'Boshlangʻich' : 'Yuqori'})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Parallel soni</label>
            <input
              type="number"
              min={1}
              max={10}
              required
              value={batchCount}
              onChange={(e) => setBatchCount(Number(e.target.value))}
              className="w-full bg-white font-mono font-bold px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Oʻquvchilar soni</label>
            <input
              type="number"
              min={10}
              max={45}
              value={defaultStudentsPerClass}
              onChange={(e) => setDefaultStudentsPerClass(Number(e.target.value))}
              className="w-full bg-white font-mono px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl cursor-pointer"
          >
            Yaratish
          </button>
        </form>
      </div>

      {/* Grouped 1-4 and 5-11 Sections */}
      {renderGradeSection(
        '1–4 Sinflar (Boshlangʻich Taʼlim)',
        '1.0 stavka = 18 soat • Asosiy fanlar biriktirilgan boshlangʻich sinf oʻqituvchisiga yaxlit beriladi',
        [1, 2, 3, 4],
        'sky'
      )}

      {renderGradeSection(
        '5–11 Sinflar (Yuqori Bosqich)',
        '1.0 stavka = 20 soat • Fan mutaxassislariga PQ-3271 balli boʻyicha taqsimlanadi',
        [5, 6, 7, 8, 9, 10, 11],
        'indigo'
      )}

      {/* Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingClass ? 'Sinfni Tahrirlash' : 'Yangi Sinf'}
              </h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSingleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Bosqich</label>
                  <select
                    value={editGrade}
                    onChange={(e) => setEditGrade(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((g) => (
                      <option key={g} value={g}>
                        {g}-sinf
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Harfi</label>
                  <input
                    type="text"
                    required
                    value={editLetter}
                    onChange={(e) => setEditLetter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono uppercase font-bold"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Oʻquvchilar soni</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={editStudentCount}
                    onChange={(e) => setEditStudentCount(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Smena</label>
                  <select
                    value={editShift}
                    onChange={(e) => setEditShift(Number(e.target.value) as 1 | 2)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                  >
                    <option value={1}>1-smena</option>
                    <option value={2}>2-smena</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 text-white font-bold cursor-pointer"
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
