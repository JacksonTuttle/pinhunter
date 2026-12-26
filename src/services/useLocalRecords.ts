import { useState, useEffect, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAccount } from '@/features/account/AccountProvider';
import { localRecords, type RecordFormat } from './localRecords';
export function useLocalRecords<T>(format: RecordFormat<T>) {
  const { member } = useAccount();
  const prefix = member?.prefix ?? '';
  const repository = useMemo(() => localRecords(AsyncStorage, prefix, format), [format, prefix]);
  const [data, set] = useState<T>();
  const [error, warn] = useState('');
  const [busy, mark] = useState(false);
  const writing = useRef(false);
  useEffect(() => {
    let current = true;
    repository
      .read()
      .then((value) => {
        if (current) set(value);
      })
      .catch(() => {
        if (current) warn('Could not read local data. Your saved copy has been kept.');
      });
    return () => {
      current = false;
    };
  }, [repository]);
  async function save(value: T) {
    if (!data || writing.current) return false;
    writing.current = true;
    mark(true);
    try {
      await repository.write(value);
      set(value);
      warn('');
      return true;
    } catch {
      warn('Could not save. Reopen this screen and try again.');
      return false;
    } finally {
      writing.current = false;
      mark(false);
    }
  }
  return { data, busy, error, save };
}
