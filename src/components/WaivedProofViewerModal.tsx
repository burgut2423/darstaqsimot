import React, { useEffect, useState } from 'react';
import { WaivedHoursLog, Teacher, Subject, SchoolClass } from '../types';
import { getMediaFile, formatFileSize } from '../utils/waiveMediaStore';
import {
  X,
  FileText,
  Video,
  Download,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

interface WaivedProofViewerModalProps {
  log: WaivedHoursLog | null;
  teachers: Teacher[];
  subjects: Subject[];
  classes: SchoolClass[];
  onClose: () => void;
}

export const WaivedProofViewerModal: React.FC<WaivedProofViewerModalProps> = ({
  log,
  teachers,
  subjects,
  classes,
  onClose,
}) => {
  const [docUrl, setDocUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!log) return;
    let active = true;
    const createdUrls: string[] = [];

    const loadMedia = async () => {
      setLoading(true);
      setDocUrl(null);
      setVideoUrl(null);

      if (log.writtenDocument?.mediaId) {
        const blob = await getMediaFile(log.writtenDocument.mediaId);
        if (active && blob) {
          const url = URL.createObjectURL(blob);
          createdUrls.push(url);
          setDocUrl(url);
        }
      }

      if (log.videoProof?.mediaId) {
        const blob = await getMediaFile(log.videoProof.mediaId);
        if (active && blob) {
          const url = URL.createObjectURL(blob);
          createdUrls.push(url);
          setVideoUrl(url);
        }
      }

      if (active) setLoading(false);
    };

    loadMedia();

    return () => {
      active = false;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [log]);

  if (!log) return null;

  const fromTeacher = teachers.find((t) => t.id === log.teacherId);
  const toTeacher = teachers.find((t) => t.id === log.reassignedTeacherId);
  const subject = subjects.find((s) => s.id === log.subjectId);
  const cls = classes.find((c) => c.id === log.classId);

  const isDocImage = log.writtenDocument?.mimeType.startsWith('image/');
  const isDocPdf = log.writtenDocument?.mimeType === 'application/pdf';

  const triggerDownload = (url: string, fileName: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:hidden">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto">
        {/* Top Modal Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900">
              Voz Kechish Isbotlari — Yozma Hujjat va Video-Rolik
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
              <span className="font-mono font-bold text-blue-700">{cls?.name || 'Sinf'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-900">
                {subject?.name || 'Fan'}
                {log.groupIndex ? ` (${log.groupIndex}-guruh)` : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-bold text-amber-700">{log.hoursCount} soat/hafta</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-500">{log.date}</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-lg transition cursor-pointer"
            title="Yopish"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Redistribution Audit Strip */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/60 space-y-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-slate-700">
              <span>
                Voz kechgan xodim:{' '}
                <strong className="text-slate-900">
                  {fromTeacher
                    ? `${fromTeacher.lastName} ${fromTeacher.firstName} (${fromTeacher.totalScore} ball)`
                    : 'Nomaʻlum'}
                </strong>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              {toTeacher ? (
                <span className="text-emerald-700 font-bold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Qabul qildi: {toTeacher.lastName} {toTeacher.firstName} ({toTeacher.totalScore} ball)
                </span>
              ) : log.status === 'vakansiya' ? (
                <span className="text-rose-700 font-bold inline-flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Vakansiyaga oʻtkazilgan
                </span>
              ) : (
                <span className="text-amber-700 font-bold inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Kutilmoqda
                </span>
              )}
            </div>
            <div className="text-slate-600">
              <strong>Sabab:</strong> {log.reason}
              {log.redistributionReason && (
                <span className="block text-emerald-800 mt-1">
                  <strong>PQ-3271 Taqsimot Asosnomasi:</strong> {log.redistributionReason}
                </span>
              )}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="h-64 rounded-xl bg-slate-100 animate-pulse border border-slate-200" />
              <div className="h-64 rounded-xl bg-slate-100 animate-pulse border border-slate-200" />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Left: Written Document */}
              <div className="border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900">Yozma Ariza / Hujjat</div>
                      {log.writtenDocument && (
                        <div className="text-[11px] text-slate-500 truncate tabular-nums">
                          {log.writtenDocument.fileName} · {formatFileSize(log.writtenDocument.sizeBytes)}
                        </div>
                      )}
                    </div>
                  </div>

                  {docUrl && log.writtenDocument && (
                    <button
                      onClick={() => triggerDownload(docUrl, log.writtenDocument!.fileName)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Yuklab olish</span>
                    </button>
                  )}
                </div>

                <div className="p-4 flex-1 flex items-center justify-center bg-slate-50/40 min-h-[260px]">
                  {!log.writtenDocument ? (
                    <div className="text-center text-xs text-slate-400 space-y-1">
                      <FileText className="w-8 h-8 mx-auto text-slate-300" />
                      <p>Ushbu yozuvga yozma hujjat biriktirilmagan.</p>
                    </div>
                  ) : !docUrl ? (
                    <div className="text-center text-xs text-amber-700 space-y-1">
                      <AlertTriangle className="w-7 h-7 mx-auto text-amber-500" />
                      <p>Hujjat fayli ushbu brauzer xotirasida topilmadi.</p>
                      <p className="text-[11px] text-slate-500">{log.writtenDocument.fileName}</p>
                    </div>
                  ) : isDocImage ? (
                    <img
                      src={docUrl}
                      alt={log.writtenDocument.fileName}
                      className="max-h-72 w-auto rounded-lg border border-slate-200 object-contain shadow-xs"
                    />
                  ) : isDocPdf ? (
                    <iframe
                      src={docUrl}
                      title={log.writtenDocument.fileName}
                      className="w-full h-72 rounded-lg border border-slate-200 bg-white"
                    />
                  ) : (
                    <div className="text-center space-y-3">
                      <FileText className="w-10 h-10 text-blue-600 mx-auto" />
                      <div className="text-xs font-semibold text-slate-800">
                        {log.writtenDocument.fileName}
                      </div>
                      <button
                        onClick={() => triggerDownload(docUrl, log.writtenDocument!.fileName)}
                        className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Hujjatni Yuklab Olish</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Verification Video Clip */}
              <div className="border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Video className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900">Tasdiqlovchi Video-Rolik</div>
                      {log.videoProof && (
                        <div className="text-[11px] text-slate-500 truncate tabular-nums">
                          {log.videoProof.fileName} · {formatFileSize(log.videoProof.sizeBytes)}
                        </div>
                      )}
                    </div>
                  </div>

                  {videoUrl && log.videoProof && (
                    <button
                      onClick={() => triggerDownload(videoUrl, log.videoProof!.fileName)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Yuklab olish</span>
                    </button>
                  )}
                </div>

                <div className="p-4 flex-1 flex items-center justify-center bg-slate-950/95 min-h-[260px]">
                  {!log.videoProof ? (
                    <div className="text-center text-xs text-slate-400 space-y-1">
                      <Video className="w-8 h-8 mx-auto text-slate-600" />
                      <p>Ushbu yozuvga tasdiqlovchi video-rolik biriktirilmagan.</p>
                    </div>
                  ) : !videoUrl ? (
                    <div className="text-center text-xs text-amber-300 space-y-1">
                      <AlertTriangle className="w-7 h-7 mx-auto text-amber-400" />
                      <p>Video fayli ushbu brauzer xotirasida topilmadi.</p>
                      <p className="text-[11px] text-slate-400">{log.videoProof.fileName}</p>
                    </div>
                  ) : (
                    <video
                      src={videoUrl}
                      controls
                      className="w-full max-h-72 rounded-lg bg-black"
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            Yopish
          </button>
        </div>
      </div>
    </div>
  );
};
