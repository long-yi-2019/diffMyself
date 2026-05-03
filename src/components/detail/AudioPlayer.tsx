import { useState, useEffect } from 'react';
import { getBlob } from '../../db/blobs';

export function AudioPlayer({ blobId }: { blobId: string }) {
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
      <div className="bg-gray-100 dark:bg-gray-800 rounded-lg h-12 flex items-center justify-center">
        <span className="text-sm text-gray-400">Loading audio...</span>
      </div>
    );
  }

  return (
    <audio controls src={url} className="w-full rounded-lg" />
  );
}
