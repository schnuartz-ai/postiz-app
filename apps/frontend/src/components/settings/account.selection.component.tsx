'use client';

import React, { useState } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import type { AccountSelectionPreset } from '@gitroom/helpers/utils/account.selection.preset';
import { useAccountSelectionPreference, useShortcutAccounts } from './account.selection.preference';

export const AccountSelectionSettings = () => {
  const t = useT();
  const { preset, save, ready } = useAccountSelectionPreference();
  const { data, error, mutate } = useShortcutAccounts();
  const [message, setMessage] = useState('');
  const accounts = (data || []).filter((account) => !account.disabled && !account.inBetweenSteps);
  const update = (next: AccountSelectionPreset) => {
    setMessage(save(next) ? '' : t('shortcut_save_error', 'Could not save your shortcut in this browser.'));
  };
  const group = (kind: 'regular' | 'media', title: string) => {
    const selected = preset[kind];
    const missing = selected.filter((id) => !accounts.some((account) => account.id === id));
    return (
      <fieldset className="flex flex-col gap-[8px] min-w-0" disabled={!ready || !data || !!error}>
        <legend className="font-[600] mb-[8px]">{title}</legend>
        {accounts.map((account) => (
          <label key={account.id} className="flex items-center gap-[10px] cursor-pointer">
            <input type="checkbox" checked={selected.includes(account.id)}
              onChange={(event) => update({ ...preset, [kind]: event.target.checked
                ? [...selected, account.id] : selected.filter((id) => id !== account.id) })} />
            <img className="w-[28px] h-[28px] rounded-full object-cover" src={account.picture || '/no-picture.jpg'} alt="" />
            <span className="min-w-0 break-words">{account.name} <span className="text-[12px] text-customColor18">({account.identifier}{account.customer?.name ? ' · ' + account.customer.name : ''})</span></span>
          </label>
        ))}
        {!!data && !accounts.length && <span className="text-[13px]">{t('shortcut_no_accounts', 'No active accounts available.')}</span>}
        {!!data && !!missing.length && (
          <div className="text-[13px]">
            {t('shortcut_accounts_unavailable', 'Some saved accounts are no longer available.')}
            {' '}
            <button type="button" className="underline" onClick={() => update({ ...preset, [kind]: selected.filter((id) => !missing.includes(id)) })}>
              {t('shortcut_remove_unavailable', 'Remove unavailable accounts')}
            </button>
          </div>
        )}
      </fieldset>
    );
  };
  return (
    <div className="w-full border-t border-newBorder pt-[16px] flex flex-col gap-[18px]">
      <p className="text-[13px] text-customColor18">
        {t('shortcut_accounts_description', 'Replace the selected accounts with this group when you press the shortcut in a new post. An empty group leaves the current selection unchanged.')}
      </p>
      {error ? (
        <div role="alert">{t('shortcut_accounts_load_failed', 'Could not load accounts.')} <button type="button" className="underline" onClick={() => void mutate()}>{t('retry', 'Retry')}</button></div>
      ) : !data || !ready ? <div>{t('loading', 'Loading...')}</div> : (
        <>
          {group('regular', t('shortcut_regular_accounts', 'Default accounts'))}
          <label className="flex items-center gap-[10px] cursor-pointer">
            <input type="checkbox" role="switch" checked={preset.useDifferentForMedia}
              onChange={(event) => update({ ...preset, useDifferentForMedia: event.target.checked })} />
            <span>{t('shortcut_different_media_accounts', 'Use different accounts for media posts')}</span>
          </label>
          {preset.useDifferentForMedia && group('media', t('shortcut_media_accounts', 'Media post accounts'))}
        </>
      )}
      <div role="status" className="text-[13px]">{message}</div>
    </div>
  );
};
