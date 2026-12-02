export const jellyfinConfig = {
  url: process.env.JELLYFIN_URL || '',
  apiKey: process.env.JELLYFIN_API_KEY || '',
  uploadLibraryId: process.env.JELLYFIN_UPLOAD_LIBRARY_ID || '',
};

export const isJellyfinEnabled = () => {
  return Boolean(jellyfinConfig.url && jellyfinConfig.apiKey && jellyfinConfig.uploadLibraryId);
};
