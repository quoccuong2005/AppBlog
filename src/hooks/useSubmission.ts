import { useRef, useState } from 'react';
import { errorMessage } from '../api/client';

export function useSubmission() {
  const active = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(action: () => Promise<void>) {
    if (active.current) {
      return;
    }
    active.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      active.current = false;
      setBusy(false);
    }
  }

  return { busy, error, setError, submit };
}
