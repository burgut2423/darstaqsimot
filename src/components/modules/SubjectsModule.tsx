import React, { useState } from 'react';
import { Subject } from '../../types';
import { BookOpen, Plus, Edit, Trash2, Split, Check, X } from 'lucide-react';

interface SubjectsModuleProps {
  subjects: Subject[];
  onSaveSubject: (subj: Subject) => void;
  onDeleteSubject: (id: string) => void;
}

export const SubjectsModule: React.FC<SubjectsModuleProps> = ({
  subjects,
  onSaveSubject,
  onDeleteSubject,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubj, setEditingSubj] = useState<Partial<Subject> | null>(null);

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
    if (!name || !code) {
      alert('Iltimos, fan nomi va kodini kiriting!');
      return;
    }

    const newSubj: Subject = {
      id: editingSubj?.id || `subj-${Date.now()}`,
      code: code.toUpperCase(),
      name,
      category,
      isSplitted,
    };

    onSaveSubject(newSubj);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-400" />
            Oʻquv Fanlari va Boʻlinadigan Fanlar Boshqaruvi
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Davlat taʼlim standartidagi fanlar roʻyxati va sinf oʻquvchilari guruhlarga boʻlinadigan fanlarni belgilash
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 transition shadow-md shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Yangi Fan Qoʻshish</span>
        </button>
      </div>

      {/* Subjects Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4">T/r</th>
                <th className="py-3.5 px-4">Fan Kodi</th>
                <th className="py-3.5 px-4">Fan Nomi</th>
                <th className="py-3.5 px-4">Yoʻnalish / Kategoriya</th>
                <th className="py-3.5 px-4">Boʻlinadigan Fan (2 Guruh)</th>
                <th className="py-3.5 px-4 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {subjects.map((subj, idx) => (
                <tr key={subj.id} className="hover:bg-slate-800/40 transition">
                  <td className="py-3 px-4 font-mono text-slate-500">{idx + 1}</td>
                  <td className="py-3 px-4 font-mono font-bold text-emerald-400">{subj.code}</td>
                  <td className="py-3 px-4 font-semibold text-white">{subj.name}</td>
                  <td className="py-3 px-4">
                    <span className="bg-slate-800 text-slate-300 text-[10px] px-2.5 py-0.5 rounded font-medium">
                      {subj.category}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {subj.isSplitted ? (
                      <span className="inline-flex items-center gap-1 bg-teal-950 text-teal-300 border border-teal-500/30 text-[10px] font-semibold px-2.5 py-0.5 rounded-full">
                        <Split className="w-3 h-3 text-teal-400" />
                        Boʻlinadi (1- va 2-guruh)
                      </span>
                    ) : (
                      <span className="text-slate-500 text-[10px]">Boʻlinmaydi (Butun sinf)</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => openEditModal(subj)}
                        className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-emerald-400 transition"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteSubject(subj.id)}
                        className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-rose-400 transition"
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

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 text-white space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-emerald-400 flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                {editingSubj ? 'Fan Maʼlumotlarini Tahrirlash' : 'Yangi Fan Qoʻshish'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Fan Kodi (Qisqartmasi) *
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Masalan: MAT, ENG, ONA"
                  className="w-full bg-slate-950 text-emerald-400 font-mono font-bold text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500 uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Fan Toʻliq Nomi *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masalan: Ona tili, Chet tili (Ingliz tili)"
                  className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Yoʻnalishi / Kategoriya
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full bg-slate-950 text-slate-200 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-emerald-500"
                >
                  <option value="Filologiya">Filologiya fanlari</option>
                  <option value="Ijtimoiy">Ijtimoiy fanlar</option>
                  <option value="Aniq">Aniq fanlar</option>
                  <option value="Tabiiy">Tabiiy va iqtisodiy fanlar</option>
                  <option value="Sanat_Sport">Sanʻat va Sport fanlari</option>
                </select>
              </div>

              <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Split className="w-4 h-4 text-teal-400" />
                    Boʻlinadigan fan deb belgilash
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Darsda sinf oʻquvchilari 1- va 2-guruhga boʻlinadi (e.g. Chet tili, IT, Informatika).
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={isSplitted}
                  onChange={(e) => setIsSplitted(e.target.checked)}
                  className="w-5 h-5 rounded text-teal-500 focus:ring-teal-500 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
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
