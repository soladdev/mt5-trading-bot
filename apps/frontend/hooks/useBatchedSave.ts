import { useState, useEffect, useCallback, useRef } from 'react';

const useBatchedSave = (token: string) => {
  const [changes, setChanges] = useState({});
  const hasPendingChanges = useRef(false);

  const saveChanges = useCallback(async () => {
    if (hasPendingChanges.current) {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/profiles`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ settings: changes }),
        }
      );
      hasPendingChanges.current = false;
      setChanges({});
    }
  }, [changes]);

  useEffect(() => {
    const timer = setTimeout(() => {
      saveChanges();
    }, 1000);

    return () => clearTimeout(timer);
  }, [changes, saveChanges]);

  const queueChanges = useCallback((newChanges: any) => {
    hasPendingChanges.current = true;
    setChanges(prev => ({ ...prev, ...newChanges }));
  }, []);

  return { queueChanges };
};

export default useBatchedSave;
