import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileJson,
  FolderOpen,
  HardDriveUpload,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  createDriveScheduleFile,
  DEFAULT_TRIP_FILENAME,
  deleteDriveFile,
  downloadDriveSchedulePlaces,
  DriveUnauthorizedError,
  listDriveFiles,
  updateDriveScheduleFile,
  type DriveFileItem,
} from '../driveApi';
import type { TouristPlace, TouristPlaceInput } from '../types';

interface GoogleDrivePanelProps {
  accessToken: string | null;
  isSigningIn: boolean;
  authNotice: string | null;
  onConnectDrive: () => void;
  onTokenExpired: () => void;
  places: TouristPlace[];
  onImportPlaces: (items: TouristPlaceInput[], mode: 'append' | 'replace') => Promise<void>;
}

type PendingAction =
  | { type: 'update'; file: DriveFileItem }
  | { type: 'delete'; file: DriveFileItem }
  | { type: 'import'; file: DriveFileItem; importedItems: TouristPlaceInput[] };

function formatDriveDate(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function GoogleDrivePanel({
  accessToken,
  isSigningIn,
  authNotice,
  onConnectDrive,
  onTokenExpired,
  places,
  onImportPlaces,
}: GoogleDrivePanelProps) {
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [driveSearch, setDriveSearch] = useState('');
  const [newFileName, setNewFileName] = useState(DEFAULT_TRIP_FILENAME);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveSuccess, setDriveSuccess] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const fetchFiles = useCallback(
    async (query = driveSearch) => {
      if (!accessToken) return;
      setIsLoadingFiles(true);
      setDriveError(null);
      try {
        const result = await listDriveFiles(accessToken, query);
        setFiles(result);
      } catch (err) {
        if (err instanceof DriveUnauthorizedError) {
          onTokenExpired();
          setDriveError('انتهت صلاحية جلسة Google Drive. يرجى إعادة الاتصال بالضغط على زر تسجيل الدخول.');
        } else {
          setDriveError('تعذر جلب الملفات من Google Drive. يرجى المحاولة مرة أخرى.');
        }
      } finally {
        setIsLoadingFiles(false);
      }
    },
    [accessToken, driveSearch, onTokenExpired],
  );

  useEffect(() => {
    if (accessToken) {
      fetchFiles('');
    } else {
      setFiles([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const handleSaveNewFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setIsWorking(true);
    setDriveError(null);
    setDriveSuccess(null);

    try {
      const created = await createDriveScheduleFile(accessToken, newFileName, places);
      setDriveSuccess(`تم حفظ الملف «${created.name}» في Google Drive بنجاح.`);
      await fetchFiles();
    } catch (err) {
      if (err instanceof DriveUnauthorizedError) {
        onTokenExpired();
        setDriveError('انتهت صلاحية جلسة Google Drive. يرجى إعادة تسجيل الدخول.');
      } else {
        setDriveError('تعذر حفظ الملف في Google Drive.');
      }
    } finally {
      setIsWorking(false);
    }
  };

  const handlePrepareImport = async (file: DriveFileItem) => {
    if (!accessToken) return;
    setIsWorking(true);
    setDriveError(null);
    setDriveSuccess(null);

    try {
      const importedItems = await downloadDriveSchedulePlaces(accessToken, file.id);
      if (importedItems.length === 0) {
        setDriveError(`الملف «${file.name}» لا يحتوي على وجهات صالحة للاستيراد.`);
        return;
      }
      setPendingAction({ type: 'import', file, importedItems });
    } catch (err) {
      if (err instanceof DriveUnauthorizedError) {
        onTokenExpired();
        setDriveError('انتهت صلاحية جلسة Google Drive. يرجى إعادة تسجيل الدخول.');
      } else {
        setDriveError(`تعذر قراءة الملف «${file.name}» كجدول رحلة.`);
      }
    } finally {
      setIsWorking(false);
    }
  };

  const handleConfirmPendingAction = async (importMode: 'append' | 'replace' = 'append') => {
    if (!pendingAction || !accessToken) return;
    setIsWorking(true);
    setDriveError(null);
    setDriveSuccess(null);

    try {
      if (pendingAction.type === 'update') {
        const updated = await updateDriveScheduleFile(accessToken, pendingAction.file.id, places);
        setDriveSuccess(`تم تحديث محتوى «${updated.name}» في Google Drive.`);
        await fetchFiles();
      } else if (pendingAction.type === 'delete') {
        await deleteDriveFile(accessToken, pendingAction.file.id);
        setDriveSuccess(`تم حذف الملف «${pendingAction.file.name}» من Google Drive.`);
        await fetchFiles();
      } else if (pendingAction.type === 'import') {
        await onImportPlaces(pendingAction.importedItems, importMode);
        setDriveSuccess(
          `تم استيراد ${pendingAction.importedItems.length} وجهة من «${pendingAction.file.name}».`,
        );
      }
      setPendingAction(null);
    } catch (err) {
      if (err instanceof DriveUnauthorizedError) {
        onTokenExpired();
        setPendingAction(null);
        setDriveError('انتهت صلاحية جلسة Google Drive. يرجى إعادة تسجيل الدخول.');
      } else {
        setDriveError('تعذر إتمام العملية على Google Drive.');
      }
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <section
      id="google-drive"
      aria-labelledby="drive-panel-heading"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h2 id="drive-panel-heading" className="text-base sm:text-lg font-semibold text-slate-900">
            حفظ واسترجاع عبر Google Drive
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            احفظ نسخة من جدول رحلة آسيا في حسابك على Google Drive أو استعرض ملفاتك واستوردها في
            أي وقت.
          </p>
        </div>

        {accessToken && (
          <button
            type="button"
            onClick={() => fetchFiles()}
            disabled={isLoadingFiles}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
            <span>تحديث الملفات</span>
          </button>
        )}
      </div>

      {authNotice && (
        <div
          role="alert"
          className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3"
        >
          {authNotice}
        </div>
      )}

      {driveError && (
        <div
          role="alert"
          className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3"
        >
          {driveError}
        </div>
      )}

      {driveSuccess && (
        <div
          role="status"
          className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3"
        >
          {driveSuccess}
        </div>
      )}

      {!accessToken ? (
        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-900">
              اربط حسابك في Google Drive للوصول إلى ملفاتك
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              يتيح لك الربط حفظ جدول رحلة آسيا كملف JSON في Google Drive وتحديثه أو استيراده عند
              الحاجة.
            </p>
          </div>

          <button
            type="button"
            onClick={onConnectDrive}
            disabled={isSigningIn}
            className="gsi-material-button shrink-0"
          >
            <div className="gsi-material-button-state" />
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  style={{ display: 'block' }}
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
              </div>
              <span className="gsi-material-button-contents">
                {isSigningIn ? 'جاري الاتصال...' : 'Sign in with Google'}
              </span>
            </div>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Save Current Schedule to Google Drive */}
          <form
            onSubmit={handleSaveNewFile}
            className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
          >
            <div className="flex-1">
              <label
                htmlFor="drive-file-name"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                اسم ملف النسخة الاحتياطية في Google Drive
              </label>
              <input
                id="drive-file-name"
                type="text"
                dir="ltr"
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder={DEFAULT_TRIP_FILENAME}
                className="w-full h-11 px-3.5 text-sm text-left text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
            </div>
            <button
              type="submit"
              disabled={isWorking || places.length === 0}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HardDriveUpload className="w-4 h-4" />
              <span>{isWorking ? 'جاري الحفظ...' : 'حفظ ملف جديد في Drive'}</span>
            </button>
          </form>

          {/* Search & List Live Drive Files */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900">
                ملفاتك في Google Drive
              </h3>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchFiles(driveSearch);
                }}
                className="flex items-center gap-2 w-full sm:w-80"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={driveSearch}
                    onChange={(e) => setDriveSearch(e.target.value)}
                    placeholder="ابحث في Google Drive..."
                    aria-label="بحث في ملفات Google Drive"
                    className="w-full h-10 pr-9 pl-3 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-700"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[40px] px-3.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  بحث
                </button>
              </form>
            </div>

            {isLoadingFiles ? (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {[1, 2, 3].map((row) => (
                  <div key={row} className="h-14 px-4 flex items-center justify-between gap-4">
                    <div className="h-4 w-48 bg-slate-200 rounded animate-pulse" />
                    <div className="h-4 w-24 bg-slate-100 rounded animate-pulse" />
                  </div>
                ))}
              </div>
            ) : files.length === 0 ? (
              <div className="border border-slate-200 rounded-lg px-4 py-8 text-center space-y-1.5">
                <FolderOpen className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-sm font-medium text-slate-700">
                  لا توجد ملفات مطابقة في Google Drive
                </p>
                <p className="text-xs text-slate-500">
                  احفظ أول نسخة من جدول رحلتك أعلاه أو جرّب البحث باسم مختلف.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                {files.map((file) => {
                  const isJson =
                    file.mimeType === 'application/json' ||
                    file.name.toLowerCase().endsWith('.json');

                  return (
                    <li
                      key={file.id}
                      className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <FileJson className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate" dir="ltr">
                            {file.name}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            آخر تعديل: {formatDriveDate(file.modifiedTime)}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {isJson && (
                          <>
                            <button
                              type="button"
                              onClick={() => handlePrepareImport(file)}
                              disabled={isWorking}
                              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>استيراد</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setPendingAction({ type: 'update', file })}
                              disabled={isWorking || places.length === 0}
                              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <HardDriveUpload className="w-3.5 h-3.5" />
                              <span>تحديث</span>
                            </button>
                          </>
                        )}

                        {file.webViewLink && (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 min-h-[40px] px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>فتح</span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => setPendingAction({ type: 'delete', file })}
                          disabled={isWorking}
                          aria-label={`حذف ${file.name}`}
                          className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Mandatory Explicit Confirmation Modal for Drive Mutations / Destructive Actions */}
      {pendingAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-confirm-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4">
            <h3 id="drive-confirm-title" className="text-base font-bold text-slate-900">
              {pendingAction.type === 'delete'
                ? 'تأكيد حذف الملف من Google Drive'
                : pendingAction.type === 'update'
                  ? 'تأكيد تحديث الملف في Google Drive'
                  : 'استيراد الوجهات من Google Drive'}
            </h3>

            <p className="text-sm text-slate-600 leading-relaxed">
              {pendingAction.type === 'delete' && (
                <>
                  هل أنت متأكد من حذف الملف <strong dir="ltr">{pendingAction.file.name}</strong>{' '}
                  نهائياً من Google Drive؟ لا يمكن التراجع عن هذا الإجراء.
                </>
              )}
              {pendingAction.type === 'update' && (
                <>
                  سيتم استبدال محتوى الملف <strong dir="ltr">{pendingAction.file.name}</strong> في
                  Google Drive بجدول رحلتك الحالي ({places.length} وجهة). هل تريد المتابعة؟
                </>
              )}
              {pendingAction.type === 'import' && (
                <>
                  يحتوي الملف <strong dir="ltr">{pendingAction.file.name}</strong> على{' '}
                  <strong className="font-mono-nums">{pendingAction.importedItems.length}</strong>{' '}
                  وجهة. اختر كيفية إضافتها إلى جدولك الحالي:
                </>
              )}
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                disabled={isWorking}
                className="min-h-[44px] px-4 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                إلغاء
              </button>

              {pendingAction.type === 'delete' && (
                <button
                  type="button"
                  onClick={() => handleConfirmPendingAction()}
                  disabled={isWorking}
                  className="min-h-[44px] px-4 text-xs font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {isWorking ? 'جاري الحذف...' : 'تأكيد الحذف'}
                </button>
              )}

              {pendingAction.type === 'update' && (
                <button
                  type="button"
                  onClick={() => handleConfirmPendingAction()}
                  disabled={isWorking}
                  className="min-h-[44px] px-4 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {isWorking ? 'جاري التحديث...' : 'تأكيد التحديث'}
                </button>
              )}

              {pendingAction.type === 'import' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleConfirmPendingAction('append')}
                    disabled={isWorking}
                    className="min-h-[44px] px-4 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors cursor-pointer"
                  >
                    إضافة للجدول الحالي
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmPendingAction('replace')}
                    disabled={isWorking}
                    className="min-h-[44px] px-4 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
                  >
                    استبدال الجدول الحالي
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
