'use client';

import React, { useState } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  defaultShortcuts,
  readShortcut,
  hasShortcutConflict,
  actionShortcutLabel,
  ShortcutAction,
  useKeyboardShortcuts,
} from './keyboard.shortcuts';
import { AccountSelectionSettings } from './account.selection.component';

export const KeyboardShortcuts = () => {
  const t = useT();
  const { shortcuts, save } = useKeyboardShortcuts();
  const [recording, setRecording] = useState<ShortcutAction | null>(null);
  const [message, setMessage] = useState('');
  const actions: { id: ShortcutAction; title: string; description: string }[] = [
    { id: 'schedule', title: t('shortcut_schedule', 'Schedule post'),
      description: t('shortcut_schedule_description', 'Schedule the current post and close the editor.') },
    { id: 'scheduleNext', title: t('shortcut_schedule_next', 'Schedule and compose next'),
      description: t('shortcut_schedule_next_description', 'Schedule the post and open a blank editor at the next shared posting time.') },
    { id: 'selectAccounts', title: t('shortcut_select_accounts', 'Select account group'),
      description: t('shortcut_select_accounts_description', 'Select your configured accounts for a regular or media post.') },
    { id: 'calendarCut', title: t('shortcut_calendar_cut', 'Cut selected calendar posts'),
      description: t('shortcut_calendar_cut_description', 'Cut the selected movable posts in the weekly calendar.') },
    { id: 'calendarPaste', title: t('shortcut_calendar_paste', 'Paste calendar posts'),
      description: t('shortcut_calendar_paste_description', 'Move cut posts to the selected calendar slot.') },
  ];
  return (
    <div className="flex flex-col gap-[12px]">
      <h2 className="text-[20px] font-[600]">{t('keyboard_shortcuts', 'Keyboard shortcuts')}</h2>
      <p className="text-[13px] text-customColor18">
        {t('shortcut_local_preference', 'Shortcuts are saved for your user in this browser. Click a shortcut, then press a new combination with Ctrl or Cmd and a letter, number or Enter.')}
      </p>
      {actions.map(({ id, title, description }) => (
        <div key={id} className="flex flex-wrap items-center justify-between gap-[8px] border border-newBorder rounded-[8px] p-[12px]">
          <div className="flex-1 min-w-[180px]">
            <div className="font-[600]">{title}</div>
            {id !== 'selectAccounts' && <div className="text-[12px] text-customColor18">{description}</div>}
          </div>
          <button type="button" className="bg-btnSimple border border-newBorder rounded-[6px] px-[12px] py-[8px]"
            onClick={() => { setRecording(id); setMessage(''); }}
            onBlur={() => setRecording(null)}
            onKeyDown={(event) => {
              if (recording !== id) return;
              event.preventDefault();
              event.stopPropagation();
              if (event.key === 'Escape') { setRecording(null); return; }
              const next = readShortcut(event.nativeEvent);
              if (!next) return;
              const updated = { ...shortcuts, [id]: next };
              if (hasShortcutConflict(updated)) {
                setMessage(t('shortcut_duplicate', 'That shortcut is already assigned. Choose another.'));
                return;
              }
              if (!save(updated)) {
                setMessage(t('shortcut_save_error', 'Could not save your shortcut in this browser.'));
                return;
              }
              setRecording(null);
              setMessage(t('settings_updated', 'Settings updated'));
            }}
            aria-label={title + ': ' + actionShortcutLabel(id, shortcuts[id])}>
            {recording === id ? t('shortcut_press_keys', 'Press shortcut… (Esc to cancel)') : actionShortcutLabel(id, shortcuts[id])}
          </button>
          {id === 'selectAccounts' && <AccountSelectionSettings />}
        </div>
      ))}
      <div role="status" className={message ? "text-[13px]" : "sr-only"}>{message}</div>
      <div>
        <button type="button" className="bg-btnSimple rounded-[8px] px-[16px] py-[10px]"
          onClick={() => {
            setRecording(null);
            setMessage(save(defaultShortcuts)
              ? t('settings_updated', 'Settings updated')
              : t('shortcut_save_error', 'Could not save your shortcut in this browser.'));
          }}>
          {t('shortcut_reset', 'Reset to defaults')}
        </button>
      </div>
    </div>
  );
};
