/* eslint-disable */
// @ts-nocheck
  const refreshUploads = async () => {
    try {
      const result = await api<{ items: UploadRow[]; canUpload: boolean }>('/api/uploads');
      setUploads(result.items);
      setUploadAllowed(result.canUpload);
    } catch {
      /* the upload form remains usable */
    }
  };
