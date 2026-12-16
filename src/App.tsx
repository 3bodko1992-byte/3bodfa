import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { Cloud, LogIn, LogOut } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FilterToolbar } from './components/FilterToolbar';
import { GoogleDrivePanel } from './components/GoogleDrivePanel';
import { PlaceForm } from './components/PlaceForm';
import { PlacesTable } from './components/PlacesTable';
import {
  auth,
  clearCachedDriveToken,
  createTouristPlaceDoc,
  db,
  deleteTouristPlaceDoc,
  getCachedDriveToken,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  toggleTouristPlaceVisitedDoc,
  TOURIST_PLACES_COLLECTION,
  updateTouristPlaceDoc,
} from './firebase';
import {
  BEST_TIMES,
  COUNTRIES,
  SAMPLE_LOCAL_PLACES,
  type BestTime,
  type Country,
  type PlaceType,
  type SortDirection,
  type SortField,
  type TouristPlace,
  type TouristPlaceInput,
} from './types';

const LOCAL_STORAGE_KEY = 'masar_tourist_places_v1';
const LOCAL_INIT_KEY = 'masar_asia_trip_init_v2';

function loadLocalPlaces(): TouristPlace[] {
  try {
    const asiaInitialized = localStorage.getItem(LOCAL_INIT_KEY);
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);

    if (!asiaInitialized) {
      let existingCustom: TouristPlace[] = [];
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            existingCustom = parsed
              .filter((item) => typeof item?.id === 'string' && !item.id.startsWith('place-'))
              .map((item) => ({
                ...item,
                country: COUNTRIES.includes(item.country) ? item.country : 'تايلند',
              }));
          }
        } catch {
          existingCustom = [];
        }
      }
      const nextInitial = existingCustom.length > 0 ? existingCustom : SAMPLE_LOCAL_PLACES;
      localStorage.setItem(LOCAL_INIT_KEY, '1');
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextInitial));
      return nextInitial;
    }

    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      country: COUNTRIES.includes(item.country) ? item.country : 'تايلند',
    }));
  } catch {
    return SAMPLE_LOCAL_PLACES;
  }
}

function saveLocalPlaces(items: TouristPlace[]) {
  try {
    localStorage.setItem(LOCAL_INIT_KEY, '1');
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function TouristPlannerApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(() => getCachedDriveToken());
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [cloudPlaces, setCloudPlaces] = useState<TouristPlace[]>([]);
  const [localPlaces, setLocalPlaces] = useState<TouristPlace[]>(() => loadLocalPlaces());
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSyncingLocal, setIsSyncingLocal] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editingPlace, setEditingPlace] = useState<TouristPlace | null>(null);

  const [activeCountryTab, setActiveCountryTab] = useState<Country | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<PlaceType | 'all'>('all');
  const [selectedTime, setSelectedTime] = useState<BestTime | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'visited' | 'planned'>('all');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const formSectionRef = useRef<HTMLDivElement | null>(null);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        clearCachedDriveToken();
        setDriveToken(null);
        setCloudPlaces([]);
        setIsLoadingData(false);
      } else {
        setDriveToken(getCachedDriveToken());
      }
    });
    return unsubscribe;
  }, []);

  // Firestore real-time listener when authenticated
  useEffect(() => {
    if (!authReady) return;
    const uid = user?.uid;
    if (!uid) {
      setIsLoadingData(false);
      return;
    }

    setIsLoadingData(true);
    const q = query(
      collection(db, TOURIST_PLACES_COLLECTION),
      where('ownerId', '==', uid),
      limit(200),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: TouristPlace[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const createdAtMs =
            typeof data.createdAt?.toMillis === 'function' ? data.createdAt.toMillis() : Date.now();
          const updatedAtMs =
            typeof data.updatedAt?.toMillis === 'function' ? data.updatedAt.toMillis() : createdAtMs;

          return {
            id: docSnap.id,
            ownerId: String(data.ownerId ?? uid),
            country: COUNTRIES.includes(data.country) ? (data.country as Country) : 'تايلند',
            placeName: String(data.placeName ?? ''),
            location: String(data.location ?? ''),
            placeType: data.placeType as PlaceType,
            bestTime: data.bestTime as BestTime,
            visited: Boolean(data.visited),
            notes: String(data.notes ?? ''),
            createdAtMs,
            updatedAtMs,
          };
        });
        setCloudPlaces(items);
        setIsLoadingData(false);
      },
      (error) => {
        setIsLoadingData(false);
        handleFirestoreError(error, OperationType.LIST, TOURIST_PLACES_COLLECTION);
      },
    );

    return unsubscribe;
  }, [authReady, user?.uid]);

  const activePlaces = user ? cloudPlaces : localPlaces;

  const countryCounts = useMemo(() => {
    return {
      all: activePlaces.length,
      تايلند: activePlaces.filter((p) => p.country === 'تايلند').length,
      الصين: activePlaces.filter((p) => p.country === 'الصين').length,
    };
  }, [activePlaces]);

  const hasActiveFilters =
    activeCountryTab !== 'all' ||
    searchQuery.trim().length > 0 ||
    selectedType !== 'all' ||
    selectedTime !== 'all' ||
    selectedStatus !== 'all';

  const filteredPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = activePlaces.filter((item) => {
      if (activeCountryTab !== 'all' && item.country !== activeCountryTab) return false;
      if (selectedType !== 'all' && item.placeType !== selectedType) return false;
      if (selectedTime !== 'all' && item.bestTime !== selectedTime) return false;
      if (selectedStatus === 'visited' && !item.visited) return false;
      if (selectedStatus === 'planned' && item.visited) return false;

      if (q) {
        const haystack = [
          item.country,
          item.placeName,
          item.location,
          item.placeType,
          item.bestTime,
          item.notes,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'placeName':
          comparison = a.placeName.localeCompare(b.placeName, 'ar');
          break;
        case 'bestTime':
          comparison = BEST_TIMES.indexOf(a.bestTime) - BEST_TIMES.indexOf(b.bestTime);
          break;
        case 'visited':
          comparison = Number(a.visited) - Number(b.visited);
          break;
        case 'createdAt':
        default:
          comparison = a.createdAtMs - b.createdAtMs;
          break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return sorted;
  }, [
    activePlaces,
    activeCountryTab,
    searchQuery,
    selectedType,
    selectedTime,
    selectedStatus,
    sortField,
    sortDirection,
  ]);

  const visitedCount = useMemo(() => {
    return activePlaces.filter((item) => item.visited).length;
  }, [activePlaces]);

  const remainingCount = Math.max(0, activePlaces.length - visitedCount);

  const handleResetFilters = () => {
    setActiveCountryTab('all');
    setSearchQuery('');
    setSelectedType('all');
    setSelectedTime('all');
    setSelectedStatus('all');
  };

  const handleToggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'createdAt' ? 'desc' : 'asc');
    }
  };

  const handleFormSubmit = async (input: TouristPlaceInput) => {
    setActionError(null);
    setIsSubmitting(true);

    try {
      if (user) {
        if (editingPlace) {
          await updateTouristPlaceDoc(editingPlace.id, input);
          setEditingPlace(null);
        } else {
          await createTouristPlaceDoc(user.uid, input);
        }
      } else {
        const now = Date.now();
        if (editingPlace) {
          const updated = localPlaces.map((item) =>
            item.id === editingPlace.id
              ? {
                  ...item,
                  ...input,
                  updatedAtMs: now,
                }
              : item,
          );
          setLocalPlaces(updated);
          saveLocalPlaces(updated);
          setEditingPlace(null);
        } else {
          const newEntry: TouristPlace = {
            id: `local-${now}-${Math.random().toString(36).slice(2, 7)}`,
            ownerId: 'local',
            ...input,
            createdAtMs: now,
            updatedAtMs: now,
          };
          const updated = [newEntry, ...localPlaces];
          setLocalPlaces(updated);
          saveLocalPlaces(updated);
        }
      }
    } catch (error) {
      console.error(error);
      setActionError('تعذر حفظ البيانات. يرجى التحقق من الاتصال والمحاولة مرة أخرى.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleVisited = async (place: TouristPlace) => {
    setActionError(null);
    const nextVisited = !place.visited;

    try {
      if (user) {
        await toggleTouristPlaceVisitedDoc(place.id, nextVisited);
      } else {
        const updated = localPlaces.map((item) =>
          item.id === place.id
            ? { ...item, visited: nextVisited, updatedAtMs: Date.now() }
            : item,
        );
        setLocalPlaces(updated);
        saveLocalPlaces(updated);
      }
    } catch (error) {
      console.error(error);
      setActionError('تعذر تحديث حالة الزيارة.');
    }
  };

  const handleDeletePlace = async (placeId: string) => {
    setActionError(null);
    if (editingPlace?.id === placeId) {
      setEditingPlace(null);
    }

    try {
      if (user) {
        await deleteTouristPlaceDoc(placeId);
      } else {
        const updated = localPlaces.filter((item) => item.id !== placeId);
        setLocalPlaces(updated);
        saveLocalPlaces(updated);
      }
    } catch (error) {
      console.error(error);
      setActionError('تعذر حذف المكان السياحي.');
    }
  };

  const handleEditPlace = (place: TouristPlace) => {
    setEditingPlace(place);
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFocusAddForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const input = document.getElementById('placeName');
    input?.focus();
  };

  const handleGoogleSignIn = async () => {
    if (isSigningIn) return;
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const { accessToken } = await signInWithGoogle();
      setDriveToken(accessToken);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(
          'تم إغلاق نافذة تسجيل الدخول قبل الإكمال. يرجى المحاولة مرة أخرى وإبقاء النافذة مفتوحة حتى يكتمل الدخول.',
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'حظر المتصفح نافذة تسجيل الدخول المنبثقة. يرجى السماح بالنوافذ المنبثقة ثم المحاولة مرة أخرى.',
        );
      } else {
        console.error('Auth error:', error);
        setAuthError('لم يكتمل تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setAuthError(null);
    setEditingPlace(null);
    setDriveToken(null);
    try {
      await signOutUser();
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const handleDriveTokenExpired = () => {
    clearCachedDriveToken();
    setDriveToken(null);
  };

  const handleImportFromDrive = async (
    items: TouristPlaceInput[],
    mode: 'append' | 'replace',
  ) => {
    setActionError(null);
    if (user) {
      if (mode === 'replace') {
        for (const existing of cloudPlaces) {
          await deleteTouristPlaceDoc(existing.id);
        }
      }
      for (const item of items.slice(0, 100)) {
        await createTouristPlaceDoc(user.uid, item);
      }
    } else {
      const now = Date.now();
      const mapped: TouristPlace[] = items.map((item, idx) => ({
        id: `drive-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        ownerId: 'local',
        ...item,
        createdAtMs: now + idx,
        updatedAtMs: now + idx,
      }));
      const next = mode === 'replace' ? mapped : [...mapped, ...localPlaces];
      setLocalPlaces(next);
      saveLocalPlaces(next);
    }
  };

  const handleSyncLocalToCloud = async () => {
    if (!user || localPlaces.length === 0) return;
    setIsSyncingLocal(true);
    setActionError(null);
    try {
      for (const item of localPlaces.slice(0, 20)) {
        await createTouristPlaceDoc(user.uid, {
          country: item.country,
          placeName: item.placeName,
          location: item.location,
          placeType: item.placeType,
          bestTime: item.bestTime,
          visited: item.visited,
          notes: item.notes,
        });
      }
      setLocalPlaces([]);
      saveLocalPlaces([]);
    } catch (error) {
      console.error(error);
      setActionError('تعذر نقل بعض الأماكن المحلية إلى حسابك السحابي.');
    } finally {
      setIsSyncingLocal(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'تمت الزيارة',
      'الدولة',
      'اسم المكان',
      'الموقع',
      'نوع المكان',
      'الوقت المناسب للزيارة',
      'ملاحظات',
    ];
    const rows = filteredPlaces.map((p) => [
      escapeCsvCell(p.visited ? 'تمت الزيارة' : 'مخطط لها'),
      escapeCsvCell(p.country),
      escapeCsvCell(p.placeName),
      escapeCsvCell(p.location),
      escapeCsvCell(p.placeType),
      escapeCsvCell(p.bestTime),
      escapeCsvCell(p.notes),
    ]);

    const csvContent =
      '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'asia-trip-places.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const defaultFormCountry: Country = activeCountryTab === 'الصين' ? 'الصين' : 'تايلند';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navigation Bar - Strict 3-Zone Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#schedule-overview"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            رحلة أسيا
          </a>

          {/* Primary Action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleGoogleSignOut}
                className="inline-flex items-center gap-2 min-h-[40px] px-3.5 sm:px-4 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>خروج ({user.displayName?.split(' ')[0] || 'حسابي'})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className="inline-flex items-center gap-2 min-h-[40px] px-3.5 sm:px-4 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{isSigningIn ? 'جاري الاتصال...' : 'حفظ سحابي (Google)'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-4 sm:space-y-6">
        {/* Hero / Workspace Intro + Summary Strip */}
        <section id="schedule-overview" className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1
                dir="ltr"
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-right [text-wrap:balance]"
              >
                Asia 26-27
              </h1>
            </div>

            <div className="text-xs text-slate-500 whitespace-nowrap shrink-0">
              {user ? (
                <span>متصل بحسابك · الحفظ السحابي مفعّل</span>
              ) : (
                <span>وضع المتصفح المحلي · سجّل الدخول للمزامنة السحابية</span>
              )}
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
            >
              {authError}
            </div>
          )}

          {actionError && (
            <div
              role="alert"
              className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
            >
              {actionError}
            </div>
          )}

          {user && localPlaces.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
              <div className="text-sm text-slate-700">
                لديك{' '}
                <span className="font-mono-nums font-semibold text-slate-900">
                  {localPlaces.length}
                </span>{' '}
                أماكن محفوظة محلياً في المتصفح قبل تسجيل الدخول. هل ترغب بنقلها إلى حسابك؟
              </div>
              <button
                type="button"
                onClick={handleSyncLocalToCloud}
                disabled={isSyncingLocal}
                className="inline-flex items-center gap-2 h-9 px-4 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Cloud className="w-4 h-4" />
                <span>{isSyncingLocal ? 'جاري النقل...' : 'مزامنة إلى حسابي'}</span>
              </button>
            </div>
          )}

          {/* 4-Column Flat KPI Strip */}
          <div className="bg-slate-200 border border-slate-200 rounded-xl overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-px">
            <div className="bg-white p-4 sm:p-5">
              <div className="text-xs font-medium text-slate-500">إجمالي الوجهات</div>
              <div className="mt-1.5 sm:mt-2 text-xl sm:text-2xl font-mono-nums font-bold text-slate-900">
                {activePlaces.length}
              </div>
            </div>

            <div className="bg-white p-4 sm:p-5">
              <div className="text-xs font-medium text-slate-500">وجهات تايلند / الصين</div>
              <div className="mt-1.5 sm:mt-2 text-base sm:text-lg font-mono-nums font-bold text-slate-900">
                {countryCounts['تايلند']} <span className="text-xs font-normal text-slate-500">تايلند</span>
                <span className="mx-1.5 sm:mx-2 text-slate-300">·</span>
                {countryCounts['الصين']} <span className="text-xs font-normal text-slate-500">الصين</span>
              </div>
            </div>

            <div className="bg-white p-4 sm:p-5">
              <div className="text-xs font-medium text-slate-500">تمت زيارتها</div>
              <div className="mt-1.5 sm:mt-2 text-xl sm:text-2xl font-mono-nums font-bold text-emerald-700">
                {visitedCount}
              </div>
            </div>

            <div className="bg-white p-4 sm:p-5">
              <div className="text-xs font-medium text-slate-500">متبقية للزيارة</div>
              <div className="mt-1.5 sm:mt-2 text-xl sm:text-2xl font-mono-nums font-bold text-slate-900">
                {remainingCount}
              </div>
            </div>
          </div>
        </section>

        {/* Asia Trip Entry Form */}
        <div ref={formSectionRef}>
          <PlaceForm
            defaultCountry={defaultFormCountry}
            editingPlace={editingPlace}
            onCancelEdit={() => setEditingPlace(null)}
            onSubmit={handleFormSubmit}
            isSubmitting={isSubmitting}
          />
        </div>

        {/* Country Tabs: All / Thailand / China */}
        <section
          id="country-tabs"
          aria-label="تبويب دول رحلة أسيا"
          className="bg-white border border-slate-200 rounded-xl p-1.5 sm:p-2 grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2"
        >
          <button
            type="button"
            onClick={() => setActiveCountryTab('all')}
            className={`min-h-[44px] px-2 sm:px-5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 ${
              activeCountryTab === 'all'
                ? 'bg-teal-700 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span>الكل</span>
            <span
              className={`text-xs font-mono-nums ${
                activeCountryTab === 'all' ? 'text-teal-100' : 'text-slate-500'
              }`}
            >
              ({countryCounts.all})
            </span>
          </button>

          {COUNTRIES.map((countryName) => {
            const isActive = activeCountryTab === countryName;
            return (
              <button
                key={countryName}
                type="button"
                onClick={() => setActiveCountryTab(countryName)}
                className={`min-h-[44px] px-2 sm:px-5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 ${
                  isActive
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{countryName}</span>
                <span
                  className={`text-xs font-mono-nums ${
                    isActive ? 'text-teal-100' : 'text-slate-500'
                  }`}
                >
                  ({countryCounts[countryName]})
                </span>
              </button>
            );
          })}
        </section>

        {/* Search & Filter Toolbar */}
        <FilterToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedType={selectedType}
          onSelectType={setSelectedType}
          selectedTime={selectedTime}
          onSelectTime={setSelectedTime}
          selectedStatus={selectedStatus}
          onSelectStatus={setSelectedStatus}
          sortField={sortField}
          sortDirection={sortDirection}
          onSortChange={(field, dir) => {
            setSortField(field);
            setSortDirection(dir);
          }}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
          onExportCsv={handleExportCsv}
          totalCount={activePlaces.length}
          filteredCount={filteredPlaces.length}
        />

        {/* Interactive Tourist Places Table with Green Visited Row Highlight */}
        <PlacesTable
          places={filteredPlaces}
          allPlacesCount={activePlaces.length}
          visitedAllCount={visitedCount}
          isLoading={isLoadingData}
          sortField={sortField}
          sortDirection={sortDirection}
          onToggleSort={handleToggleSort}
          onToggleVisited={handleToggleVisited}
          onEdit={handleEditPlace}
          onDelete={handleDeletePlace}
          onResetFilters={handleResetFilters}
          onFocusAddForm={handleFocusAddForm}
        />

        {/* Google Drive Backup, Browse & Restore */}
        <GoogleDrivePanel
          accessToken={driveToken}
          isSigningIn={isSigningIn}
          authNotice={authError}
          onConnectDrive={handleGoogleSignIn}
          onTokenExpired={handleDriveTokenExpired}
          places={activePlaces}
          onImportPlaces={handleImportFromDrive}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>رحلة أسيا — جدول أماكن تايلند والصين</span>
          <span>ضع علامة الصح أمام كل وجهة تمت زيارتها لتمييزها تلقائياً باللون الأخضر</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TouristPlannerApp />
    </ErrorBoundary>
  );
}
