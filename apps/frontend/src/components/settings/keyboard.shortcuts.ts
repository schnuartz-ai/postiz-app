'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@gitroom/frontend/components/layout/user.context';

export type ShortcutAction = 'schedule' | 'scheduleNext' | 'calendarCut' | 'calendarPaste' | 'selectAccounts';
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
  calendarCut: { code: 'KeyX', ctrl: true, alt: false, shift: false, meta: false },
  calendarPaste: { code: 'KeyV', ctrl: true, alt: false, shift: false, meta: false },
  selectAccounts: { code: 'KeyÜ', ctrl: true, alt: false, shift: false, meta: false },
};

type KeyEvent = Pick<KeyboardEvent, 'code' | 'key' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey' | 'isComposing' | 'repeat'>;
const allowedCode = /^(Enter|Key[A-ZÜÄÖ]|Digit[0-9])$/;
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
    // Umlauts are logical keys: on a German keyboard Ü has code BracketLeft.
    code: /^[üäö]$/i.test(event.key)
      ? 'Key' + event.key.toUpperCase()
      : event.code === 'NumpadEnter' ? 'Enter' : event.code,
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

// Preserve the existing Cmd+X / Cmd+V alternatives for default calendar keys.
const alternatives = (action: ShortcutAction, shortcut: Shortcut) =>
  (action === 'calendarCut' || action === 'calendarPaste') &&
  sameShortcut(shortcut, defaultShortcuts[action])
    ? [shortcut, { ...shortcut, ctrl: false, meta: true }]
    : [shortcut];

export const matchesAction = (event: KeyEvent, settings: ShortcutSettings, action: ShortcutAction) =>
  alternatives(action, settings[action]).some((shortcut) => matchesShortcut(event, shortcut));

export const actionShortcutLabel = (action: ShortcutAction, shortcut: Shortcut) =>
  alternatives(action, shortcut).length > 1
    ? 'Ctrl/Cmd+' + shortcut.code.replace(/^(Key|Digit)/, '')
    : shortcutLabel(shortcut);

export const hasShortcutConflict = (settings: ShortcutSettings) => {
  const keys = Object.keys(defaultShortcuts) as ShortcutAction[];
  return keys.some((a, i) => keys.slice(i + 1).some((b) =>
    alternatives(a, settings[a]).some((x) =>
      alternatives(b, settings[b]).some((y) => sameShortcut(x, y)))));
};

const storageKey = (userId?: string) => 'postiz.keyboard-shortcuts.v1.' + (userId || 'local');
const changedEvent = 'postiz-keyboard-shortcuts-changed';
const load = (userId?: string): ShortcutSettings => {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey(userId)) || 'null');
    const next = Object.fromEntries(
      (Object.keys(defaultShortcuts) as ShortcutAction[]).map((action) =>
        [action, valid(value?.[action]) ? value[action] : defaultShortcuts[action]])
    ) as ShortcutSettings;
    if (!hasShortcutConflict(next)) return next;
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
