/* eslint-disable */
// @ts-nocheck
const refreshUploads = async () => {
  try {
    const result = await api<{ items: UploadRow[] }>('/api/uploads');
    setUploads(result.items);
  } catch {
    /* the upload form remains usable */
  }
};
