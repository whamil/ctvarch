import { jellyfinConfig, isJellyfinEnabled } from './jellyfin-config';

export interface JellyfinItem {
  Id: string;
  Name: string;
  Path?: string;
  MediaType?: string;
  Container?: string;
  Size?: number;
  Streams?: Array<{
    Type: string;
    Codec?: string;
    Profile?: string;
  }>;
}

export interface JellyfinUploadResponse {
  Id?: string;
  Path?: string;
}

function jellyfinHeaders(extra: Record<string, string> = {}): Record<string, string> {
  if (!jellyfinConfig.apiKey) {
    throw new Error('Jellyfin API key is not configured');
  }

  return {
    'Content-Type': 'application/json',
    'X-MediaBrowser-Token': jellyfinConfig.apiKey,
    ...extra,
  };
}

function jellyfinUrl(path: string): string {
  const base = jellyfinConfig.url.replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function jellyfinPost<T = any>(path: string, body: any): Promise<T> {
  const response = await fetch(jellyfinUrl(path), {
    method: 'POST',
    headers: jellyfinHeaders(),
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => 'Unknown error');
    throw new Error(`Jellyfin POST ${path} failed (${response.status}): ${text}`);
  }

  return response.json().catch(() => ({} as T));
}

export async function jellyfinGet<T = any>(path: string): Promise<T> {
  const response = await fetch(jellyfinUrl(path), {
    method: 'GET',
    headers: jellyfinHeaders(),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => 'Unknown error');
    throw new Error(`Jellyfin GET ${path} failed (${response.status}): ${text}`);
  }

  return response.json().catch(() => ({} as T));
}

export async function uploadToJellyfin(params: {
  file: File | Blob;
  filename: string;
  title?: string;
  client?: string;
  brand?: string;
  projectId?: string;
  sourcePath?: string;
}): Promise<{ jellyfinItemId?: string; streamUrl?: string }> {
  if (!isJellyfinEnabled()) {
    return {};
  }

  const { file, filename, sourcePath } = params;
  const jellyfinPath = sourcePath || filename;

  const uploadPath = `/Items/Upload?SourcePath=${encodeURIComponent(jellyfinPath)}&UserId=&ApiKey=${encodeURIComponent(jellyfinConfig.apiKey)}`;

  const response = await fetch(jellyfinUrl(uploadPath), {
    method: 'POST',
    headers: jellyfinHeaders(),
    body: file,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => 'Unknown error');
    throw new Error(`Jellyfin upload failed (${response.status}): ${text}`);
  }

  const data = (await response.json().catch(() => ({}))) as JellyfinUploadResponse;
  const itemId = data.Id;

  if (!itemId) {
    return {};
  }

  const streamUrl = `${jellyfinConfig.url}/Videos/${itemId}/stream?static=true&ApiKey=${jellyfinConfig.apiKey}`;

  return { jellyfinItemId: itemId, streamUrl };
}

export async function refreshJellyfinLibraryItem(itemId: string): Promise<void> {
  if (!isJellyfinEnabled() || !itemId) {
    return;
  }

  await jellyfinPost(`/Items/${itemId}/Refresh`, {});
}

export async function getJellyfinStreamUrl(itemId: string): Promise<string | null> {
  if (!isJellyfinEnabled() || !itemId) {
    return null;
  }

  return `${jellyfinConfig.url}/Videos/${itemId}/stream?static=true&ApiKey=${jellyfinConfig.apiKey}`;
}

export async function findJellyfinItemByPath(filePath: string): Promise<JellyfinItem | null> {
  if (!isJellyfinEnabled()) {
    return null;
  }

  const normalizedPath = normalizePathForJellyfin(filePath);
  if (!normalizedPath) {
    return null;
  }

  try {
    const items = await jellyfinGet<{ Items: JellyfinItem[] }>(`/Items?Filters=IsNotFolder&fields=Path&Limit=1000`);
    const matched = items.Items?.find((item) => normalizePathForJellyfin(item.Path || '') === normalizedPath);
    return matched || null;
  } catch (error) {
    console.error('Failed to search Jellyfin by path:', error);
    return null;
  }
}

export function getJellyfinDownloadUrl(itemId: string): string {
  return `${jellyfinConfig.url.replace(/\/$/, '')}/Items/${itemId}/Download?api_key=${jellyfinConfig.apiKey}`;
}

function normalizePathForJellyfin(filePath: string): string {
  if (!filePath) return '';
  
  let normalized = filePath.replace(/\\/g, '/').replace(/\/+/g, '/').replace(/\/$/, '');
  
  if (normalized.startsWith('/media/')) {
    normalized = normalized.slice('/media'.length);
  } else if (normalized.startsWith('server/upload/')) {
    normalized = normalized.slice('server/upload'.length);
  } else if (normalized.startsWith('/Users/ctvinc/Desktop/ctvarch/server/upload/')) {
    normalized = normalized.slice('/Users/ctvinc/Desktop/ctvarch/server/upload'.length);
  } else if (normalized.startsWith('/server/upload/')) {
    normalized = normalized.slice('/server/upload'.length);
  }
  
  if (!normalized.startsWith('/')) {
    normalized = '/' + normalized;
  }
  
  return normalized.toLowerCase();
}

export function getJellyfinLibraryPath(): string {
  return '/media';
}

export interface JellyfinItemsResponse {
  Items?: JellyfinItem[];
  TotalRecordCount?: number;
  StartIndex?: number;
}

export interface JellyfinLibraryFolder {
  Id: string;
  Name: string;
  Path?: string;
  CollectionType?: string;
  MediaType?: string;
}

export async function getJellyfinLibraryFolders(): Promise<JellyfinLibraryFolder[]> {
  if (!isJellyfinEnabled()) {
    return [];
  }

  try {
    const data = await jellyfinGet<{ Items: JellyfinLibraryFolder[] }>('/Library/MediaFolders');
    return data.Items || [];
  } catch (error) {
    console.error('Failed to load Jellyfin library folders:', error);
    return [];
  }
}

export async function getJellyfinItems(params: {
  searchTerm?: string;
  mediaType?: string;
  libraryFolderId?: string;
  startIndex?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'Ascending' | 'Descending';
}): Promise<{ items: JellyfinItem[]; totalRecordCount: number }> {
  if (!isJellyfinEnabled()) {
    return { items: [], totalRecordCount: 0 };
  }

  const {
    searchTerm,
    mediaType,
    libraryFolderId,
    startIndex = 0,
    limit = 50,
    sortBy = 'SortName',
    sortOrder = 'Ascending',
  } = params;

  const queryParams = new URLSearchParams();
  queryParams.set('startIndex', String(startIndex));
  queryParams.set('limit', String(limit));
  queryParams.set('sortBy', sortBy);
  queryParams.set('sortOrder', sortOrder);
  queryParams.set('fields', 'Path,MediaType,Container,Size,Streams');

  if (searchTerm) {
    queryParams.set('searchTerm', searchTerm);
  }
  if (mediaType) {
    queryParams.set('mediaType', mediaType);
  }
  if (libraryFolderId) {
    queryParams.set('parentId', libraryFolderId);
  }

  try {
    const data = await jellyfinGet<JellyfinItemsResponse>(`/Items?${queryParams.toString()}`);
    return {
      items: data.Items || [],
      totalRecordCount: data.TotalRecordCount || 0,
    };
  } catch (error) {
    console.error('Failed to load Jellyfin items:', error);
    return { items: [], totalRecordCount: 0 };
  }
}

export async function getJellyfinItemById(id: string): Promise<JellyfinItem | null> {
  if (!isJellyfinEnabled() || !id) {
    return null;
  }

  try {
    const data = await jellyfinGet<JellyfinItem>(`/Items/${encodeURIComponent(id)}`);
    return data || null;
  } catch (error) {
    console.error('Failed to load Jellyfin item:', error);
    return null;
  }
}
