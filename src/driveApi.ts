import {
  BEST_TIMES,
  COUNTRIES,
  PLACE_TYPES,
  type BestTime,
  type Country,
  type PlaceType,
  type TouristPlace,
  type TouristPlaceInput,
} from './types';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

export class DriveUnauthorizedError extends Error {
  constructor() {
    super('Drive access token expired or unauthorized');
    this.name = 'DriveUnauthorizedError';
  }
}

const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';

export const DEFAULT_TRIP_FILENAME = 'Asia-26-27-Schedule.json';

export async function listDriveFiles(
  accessToken: string,
  searchTerm = '',
): Promise<DriveFileItem[]> {
  const queryParts = ['trashed = false'];
  if (searchTerm.trim()) {
    const escaped = searchTerm.trim().replace(/'/g, "\\'");
    queryParts.push(`name contains '${escaped}'`);
  }

  const params = new URLSearchParams({
    q: queryParts.join(' and '),
    pageSize: '25',
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,modifiedTime,size,webViewLink)',
  });

  const res = await fetch(`${DRIVE_FILES_API}?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    throw new DriveUnauthorizedError();
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Drive list failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  return Array.isArray(data.files) ? data.files : [];
}

export async function createDriveScheduleFile(
  accessToken: string,
  fileName: string,
  places: TouristPlace[],
): Promise<DriveFileItem> {
  const cleanName = fileName.trim() || DEFAULT_TRIP_FILENAME;
  const payload = JSON.stringify(
    {
      title: 'Asia 26-27',
      exportedAt: new Date().toISOString(),
      places: places.map((p) => ({
        country: p.country,
        placeName: p.placeName,
        location: p.location,
        placeType: p.placeType,
        bestTime: p.bestTime,
        visited: p.visited,
        notes: p.notes,
      })),
    },
    null,
    2,
  );

  const boundary = `asia_trip_${Date.now()}`;
  const metadata = {
    name: cleanName.endsWith('.json') ? cleanName : `${cleanName}.json`,
    mimeType: 'application/json',
  };

  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${payload}\r\n` +
    `--${boundary}--`;

  const res = await fetch(
    `${DRIVE_UPLOAD_API}?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size,webViewLink`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    },
  );

  if (res.status === 401) {
    throw new DriveUnauthorizedError();
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Drive create failed (${res.status}): ${text}`);
  }

  return res.json();
}

export async function updateDriveScheduleFile(
  accessToken: string,
  fileId: string,
  places: TouristPlace[],
): Promise<DriveFileItem> {
  const payload = JSON.stringify(
    {
      title: 'Asia 26-27',
      exportedAt: new Date().toISOString(),
      places: places.map((p) => ({
        country: p.country,
        placeName: p.placeName,
        location: p.location,
        placeType: p.placeType,
        bestTime: p.bestTime,
        visited: p.visited,
        notes: p.notes,
      })),
    },
    null,
    2,
  );

  const res = await fetch(
    `${DRIVE_UPLOAD_API}/${encodeURIComponent(fileId)}?uploadType=media&fields=id,name,mimeType,modifiedTime,size,webViewLink`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: payload,
    },
  );

  if (res.status === 401) {
    throw new DriveUnauthorizedError();
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Drive update failed (${res.status}): ${text}`);
  }

  return res.json();
}

export async function downloadDriveSchedulePlaces(
  accessToken: string,
  fileId: string,
): Promise<TouristPlaceInput[]> {
  const res = await fetch(`${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?alt=media`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    throw new DriveUnauthorizedError();
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Drive download failed (${res.status}): ${text}`);
  }

  const parsed = await res.json();
  const rawList: unknown[] = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.places)
      ? parsed.places
      : [];

  return rawList
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({
      country: COUNTRIES.includes(item.country as Country) ? (item.country as Country) : 'تايلند',
      placeName: String(item.placeName ?? '').trim(),
      location: String(item.location ?? '').trim(),
      placeType: PLACE_TYPES.includes(item.placeType as PlaceType)
        ? (item.placeType as PlaceType)
        : PLACE_TYPES[0],
      bestTime: BEST_TIMES.includes(item.bestTime as BestTime)
        ? (item.bestTime as BestTime)
        : BEST_TIMES[0],
      visited: Boolean(item.visited),
      notes: String(item.notes ?? '').trim(),
    }))
    .filter((item: TouristPlaceInput) => item.placeName.length > 0 && item.location.length > 0);
}

export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  const res = await fetch(`${DRIVE_FILES_API}/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    throw new DriveUnauthorizedError();
  }
  if (!res.ok && res.status !== 204) {
    const text = await res.text().catch(() => '');
    throw new Error(`Drive delete failed (${res.status}): ${text}`);
  }
}
