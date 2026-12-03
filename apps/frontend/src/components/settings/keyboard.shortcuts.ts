'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@gitroom/frontend/components/layout/user.context';

export type ShortcutAction = 'schedule' | 'scheduleNext';
export type Shortcut = {
  code: string;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  meta: boolean;
};
export type ShortcutSettings = Record<ShortcutAction, Shortcut>;
export const defaultShortcuts: ShortcutSettings = {
  schedule: { code: 'Enter', ctrl: true, alt: false, shift: false, meta: false },
  scheduleNext: { code: 'Enter', ctrl: true, alt: true, shift: false, meta: false },
};

type KeyEvent = Pick<KeyboardEvent, 'code' | 'key' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey' | 'isComposing' | 'repeat'>;
const allowedCode = /^(Enter|Key[A-Z]|Digit[0-9])$/;
const valid = (value: any): value is Shortcut =>
  !!value && allowedCode.test(value.code) &&
  ['ctrl', 'alt', 'shift', 'meta'].every((key) => typeof value[key] === 'boolean') &&
  (value.ctrl || value.meta);

export const sameShortcut = (a: Shortcut, b: Shortcut) =>
  a.code === b.code && a.ctrl === b.ctrl && a.alt === b.alt &&
  a.shift === b.shift && a.meta === b.meta;

export const readShortcut = (event: KeyEvent): Shortcut | null => {
  if (event.isComposing || event.repeat || event.key === 'Process') return null;
  const shortcut = {
    code: event.code === 'NumpadEnter' ? 'Enter' : event.code,
    ctrl: event.ctrlKey, alt: event.altKey,
    shift: event.shiftKey, meta: event.metaKey,
  };
  return valid(shortcut) ? shortcut : null;
};

export const matchesShortcut = (event: KeyEvent, shortcut: Shortcut) => {
  // Repeats are matched so the composer can suppress them without submitting.
  const key = readShortcut({ ...event, code: event.code, key: event.key,
    ctrlKey: event.ctrlKey, altKey: event.altKey, shiftKey: event.shiftKey,
    metaKey: event.metaKey, isComposing: event.isComposing, repeat: false });
  return !!key && sameShortcut(key, shortcut);
};

export const shortcutLabel = (shortcut: Shortcut, aria = false) =>
  [shortcut.ctrl && (aria ? 'Control' : 'Ctrl'), shortcut.alt && 'Alt',
    shortcut.shift && 'Shift', shortcut.meta && (aria ? 'Meta' : 'Cmd'),
    shortcut.code.replace(/^(Key|Digit)/, '')].filter(Boolean).join('+');

const storageKey = (userId?: string) => 'postiz.keyboard-shortcuts.v1.' + (userId || 'local');
const changedEvent = 'postiz-keyboard-shortcuts-changed';
const load = (userId?: string): ShortcutSettings => {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey(userId)) || 'null');
    if (valid(value?.schedule) && valid(value?.scheduleNext) &&
        !sameShortcut(value.schedule, value.scheduleNext)) return value;
  } catch {}
  return defaultShortcuts;
};

export const useKeyboardShortcuts = () => {
  const userId = useUser()?.id;
  const [shortcuts, setShortcuts] = useState(defaultShortcuts);
  useEffect(() => {
    const refresh = () => setShortcuts(load(userId));
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener(changedEvent, refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener(changedEvent, refresh);
    };
  }, [userId]);
  const save = (next: ShortcutSettings) => {
    try {
      localStorage.setItem(storageKey(userId), JSON.stringify(next));
      setShortcuts(next);
      window.dispatchEvent(new Event(changedEvent));
      return true;
    } catch { return false; }
  };
  return { shortcuts, save };
};
