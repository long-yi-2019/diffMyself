import { useState, useEffect } from 'react';
import { getBlob } from '../../db/blobs';

export function PhotoViewer({ blobId }: { blobId: string }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    getBlob(blobId).then((blob) => {
      if (blob) {
        objectUrl = URL.createObjectURL(blob.data);
        setUrl(objectUrl);
      }
    });
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [blobId]);

  if (!url) {
    return (
      <div className="bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse h-48 flex items-center justify-center">
        <span className="text-sm text-gray-400">Loading photo...</span>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt="Recorded photo"
      className="rounded-lg max-h-96 w-auto object-contain"
    />
  );
}
