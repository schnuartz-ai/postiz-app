'use client';

import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import type { Integrations } from '@gitroom/frontend/components/launches/calendar.context';
import {
  AccountSelectionPreset,
  defaultAccountSelection,
  normalizeAccountSelection,
} from '@gitroom/helpers/utils/account.selection.preset';

const eventName = 'postiz-account-selection-changed';

export const useAccountSelectionPreference = () => {
  const user = useUser();
  const key = user?.id && user?.orgId
    ? 'postiz.account-selection.v1.' + user.id + '.' + user.orgId
    : null;
  const [stored, setStored] = useState<{ key: string | null; preset: AccountSelectionPreset }>({
    key: null, preset: defaultAccountSelection,
  });
  const preset = stored.key === key ? stored.preset : defaultAccountSelection;

  useEffect(() => {
    const refresh = () => {
      let next = defaultAccountSelection;
      try {
        if (key) next = normalizeAccountSelection(JSON.parse(localStorage.getItem(key) || 'null'));
      } catch {}
      setStored({ key, preset: next });
    };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener(eventName, refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener(eventName, refresh);
    };
  }, [key]);

  const save = (next: AccountSelectionPreset) => {
    if (!key) return false;
    try {
      const normalized = normalizeAccountSelection(next);
      localStorage.setItem(key, JSON.stringify(normalized));
      setStored({ key, preset: normalized });
      window.dispatchEvent(new Event(eventName));
      return true;
    } catch { return false; }
  };

  return { preset, save, ready: !!key && stored.key === key };
};

export const useShortcutAccounts = () => {
  const fetch = useFetch();
  const orgId = useUser()?.orgId;
  return useSWR<Integrations[]>(orgId ? ['shortcut-accounts', orgId] : null, async () => {
    const response = await fetch('/integrations/list');
    if (!response.ok) throw new Error('Could not load accounts');
    const data = await response.json();
    if (!Array.isArray(data.integrations)) throw new Error('Invalid account list');
    return data.integrations;
  });
};
