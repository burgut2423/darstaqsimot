import React, { useState } from 'react';
import { Subject } from '../../types';
import { BookOpen, Plus, Edit, Trash2, Split, X } from 'lucide-react';

interface SubjectsModuleProps {
  subjects: Subject[];
  onSaveSubject: (subj: Subject) => void;
  onDeleteSubject: (id: string) => void;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export const SubjectsModule: React.FC<SubjectsModuleProps> = ({
  subjects,
  onSaveSubject,
  onDeleteSubject,
  onNotify,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubj, setEditingSubj] = useState<Partial<Subject> | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Subject['category']>('Filologiya');
  const [isSplitted, setIsSplitted] = useState(false);

  const openCreateModal = () => {
    setEditingSubj(null);
    setCode('');
    setName('');
    setCategory('Filologiya');
    setIsSplitted(false);
    setIsModalOpen(true);
  };

  const openEditModal = (s: Subject) => {
    setEditingSubj(s);
    setCode(s.code);
    setName(s.name);
    setCategory(s.category);
    setIsSplitted(s.isSplitted);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      onNotify?.('Iltimos, fan nomi va kodini kiriting!', 'warning');
      return;
    }

    const newSubj: Subject = {
      id: editingSubj?.id || `subj-${Date.now()}`,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      category,
      isSplitted,
    };

    onSaveSubject(newSubj);
    setIsModalOpen(false);
    onNotify?.('Fan maʼlumotlari saqlandi.', 'success');
  };

  const visibleSubjects =
    categoryFilter === 'all'
      ? subjects
      : subjects.filter((s) => s.category === categoryFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600" />
            <span>Oʻquv Fanlari va Boʻlinadigan Fanlar ({subjects.length} ta)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            25+ oʻquvchili sinflarda 2 guruhga boʻlinadigan fanlar (Chet tili, Rus tili, Informatika, Texnologiya)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold px-3 py-2 rounded-xl"
          >
            <option value="all">Barcha yoʻnalishlar</option>
            <option value="Filologiya">Filologiya</option>
            <option value="Ijtimoiy">Ijtimoiy</option>
            <option value="Aniq">Aniq</option>
            <option value="Tabiiy">Tabiiy</option>
            <option value="Sanat_Sport">Sanʻat va Sport</option>
          </select>

          <button
            onClick={openCreateModal}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Yangi Fan</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">T/r</th>
                <th className="py-3 px-4">Kod</th>
                <th className="py-3 px-4">Fan Nomi</th>
                <th className="py-3 px-4">Yoʻnalish</th>
                <th className="py-3 px-4">Guruhlash (25+ oʻquvchi)</th>
                <th className="py-3 px-4 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {visibleSubjects.map((subj, idx) => (
                <tr key={subj.id} className="hover:bg-slate-50 transition">
                  <td className="py-2.5 px-4 font-mono text-slate-400">{idx + 1}</td>
                  <td className="py-2.5 px-4 font-mono font-bold text-blue-700">{subj.code}</td>
                  <td className="py-2.5 px-4 font-bold text-slate-900">{subj.name}</td>
                  <td className="py-2.5 px-4">
                    <span className="bg-slate-100 text-slate-700 border border-slate-200 text-[10px] px-2 py-0.5 rounded-lg font-semibold">
                      {subj.category}
                    </span>
                  </td>
                  <td className="py-2.5 px-4">
                    {subj.isSplitted ? (
                      <span className="inline-flex items-center gap-1 bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                        <Split className="w-3 h-3" />
                        Boʻlinadi (1- va 2-guruh)
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[11px]">Butun sinf</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <div className="flex items-center justify-end space-x-1">
                      <button
                        onClick={() => openEditModal(subj)}
                        className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-blue-600 cursor-pointer"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteSubject(subj.id)}
                        className="p-1.5 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 text-slate-900 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-blue-600">
                {editingSubj ? 'Fanni Tahrirlash' : 'Yangi Fan Qoʻshish'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fan Kodi *</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono uppercase font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fan Nomi *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Yoʻnalish</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                >
                  <option value="Filologiya">Filologiya fanlari</option>
                  <option value="Ijtimoiy">Ijtimoiy fanlar</option>
                  <option value="Aniq">Aniq fanlar</option>
                  <option value="Tabiiy">Tabiiy va iqtisodiy fanlar</option>
                  <option value="Sanat_Sport">Sanʻat va Sport fanlari</option>
                </select>
              </div>
              <label className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
                <div>
                  <div className="font-bold text-slate-800">Boʻlinadigan fan (2 guruh)</div>
                  <div className="text-[10px] text-slate-500">
                    25+ oʻquvchili sinflarda avtomatik 2 guruhga boʻlinadi
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isSplitted}
                  onChange={(e) => setIsSplitted(e.target.checked)}
                  className="w-4 h-4 accent-blue-600"
                />
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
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
