export const COUNTRIES = ['تايلند', 'الصين'] as const;

export type Country = (typeof COUNTRIES)[number];

export const PLACE_TYPES = [
  'تاريخي وأثري',
  'طبيعة وحدائق',
  'ثقافي ومتاحف',
  'ترفيهي',
  'مطاعم ومقاهي',
  'تسوق',
  'شواطئ وبحر',
] as const;

export type PlaceType = (typeof PLACE_TYPES)[number];

export const BEST_TIMES = [
  'الصباح الباكر',
  'فترة الظهيرة',
  'قبل الغروب',
  'المساء والليل',
  'طوال اليوم',
] as const;

export type BestTime = (typeof BEST_TIMES)[number];

export const FIELD_LIMITS = {
  placeNameMin: 1,
  placeNameMax: 120,
  locationMin: 1,
  locationMax: 150,
  notesMax: 300,
} as const;

export interface TouristPlace {
  id: string;
  ownerId: string;
  country: Country;
  placeName: string;
  location: string;
  placeType: PlaceType;
  bestTime: BestTime;
  visited: boolean;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface TouristPlaceInput {
  country: Country;
  placeName: string;
  location: string;
  placeType: PlaceType;
  bestTime: BestTime;
  visited: boolean;
  notes: string;
}

export type SortField = 'createdAt' | 'placeName' | 'bestTime' | 'visited';
export type SortDirection = 'asc' | 'desc';

export const SAMPLE_LOCAL_PLACES: TouristPlace[] = [
  {
    id: 'asia-1',
    ownerId: 'local',
    country: 'تايلند',
    placeName: 'القصر الكبير ومعبد وات فرا كايو',
    location: 'بانكوك، تايلند',
    placeType: 'تاريخي وأثري',
    bestTime: 'الصباح الباكر',
    visited: true,
    notes: 'يفضل الوصول باكراً لتجنب الزحام وحرارة الظهيرة',
    createdAtMs: 1734000000000,
    updatedAtMs: 1734000000000,
  },
  {
    id: 'asia-2',
    ownerId: 'local',
    country: 'تايلند',
    placeName: 'جزر في في وخليج مايا',
    location: 'بوكيت / كرابي، تايلند',
    placeType: 'شواطئ وبحر',
    bestTime: 'الصباح الباكر',
    visited: false,
    notes: 'رحلة بحرية بالقارب السريع مع جولة سنوركلينج',
    createdAtMs: 1734000100000,
    updatedAtMs: 1734000100000,
  },
  {
    id: 'asia-3',
    ownerId: 'local',
    country: 'تايلند',
    placeName: 'السوق الليلي تشاتوشاك',
    location: 'بانكوك، تايلند',
    placeType: 'تسوق',
    bestTime: 'المساء والليل',
    visited: false,
    notes: 'أجواء مسائية مميزة وهدايا ومأكولات محلية',
    createdAtMs: 1734000200000,
    updatedAtMs: 1734000200000,
  },
  {
    id: 'asia-4',
    ownerId: 'local',
    country: 'الصين',
    placeName: 'سور الصين العظيم (موتيان يو)',
    location: 'بكين، الصين',
    placeType: 'تاريخي وأثري',
    bestTime: 'الصباح الباكر',
    visited: true,
    notes: 'استخدام التلفريك للصعود ومناظر جبلية رائعة',
    createdAtMs: 1734000300000,
    updatedAtMs: 1734000300000,
  },
  {
    id: 'asia-5',
    ownerId: 'local',
    country: 'الصين',
    placeName: 'المدينة المحرمة',
    location: 'وسط بكين، الصين',
    placeType: 'ثقافي ومتاحف',
    bestTime: 'فترة الظهيرة',
    visited: false,
    notes: 'حجز التذاكر مسبقاً عبر الجواز',
    createdAtMs: 1734000400000,
    updatedAtMs: 1734000400000,
  },
  {
    id: 'asia-6',
    ownerId: 'local',
    country: 'الصين',
    placeName: 'ممشى البوند وحديقة يويوان',
    location: 'شنغهاي، الصين',
    placeType: 'طبيعة وحدائق',
    bestTime: 'قبل الغروب',
    visited: false,
    notes: 'إطلالة ناطحات السحاب المضاءة وقت الغروب والمساء',
    createdAtMs: 1734000500000,
    updatedAtMs: 1734000500000,
  },
];
