'use client';

import React, { useState } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import type { AccountSelectionPreset } from '@gitroom/helpers/utils/account.selection.preset';
import { IntegrationAvatarToggle } from '@gitroom/frontend/components/new-launch/picks.socials.component';
import { useAccountSelectionPreference, useShortcutAccounts } from './account.selection.preference';
import clsx from 'clsx';

export const AccountSelectionSettings = () => {
  const t = useT();
  const { preset, save, ready } = useAccountSelectionPreference();
  const { data, error, mutate } = useShortcutAccounts();
  const [message, setMessage] = useState('');
  const accounts = (data || []).filter((account) => !account.disabled && !account.inBetweenSteps);
  const accountIds = accounts.map((account) => account.id);
  const update = (next: AccountSelectionPreset) => {
    setMessage(save(next) ? '' : t('shortcut_save_error', 'Could not save your shortcut in this browser.'));
  };
  const group = (kind: 'regular' | 'media', title: string) => {
    const selected = preset[kind];
    const visibleSelected = accountIds.filter((id) => selected.includes(id));
    const missing = selected.filter((id) => !accountIds.includes(id));
    const allSelected = accountIds.length > 0 && visibleSelected.length === accountIds.length;
    const visible = kind === 'regular' || preset.useDifferentForMedia;
    const disabled = !ready || !data || !!error;
    return (
      <div role="group" aria-label={title} className="flex flex-col gap-[6px] min-w-0">
        <div className="flex flex-wrap items-center gap-x-[10px] gap-y-[4px]">
          <span className="text-[13px] font-[600]">{title}</span>
          {kind === 'media' && (
            <button type="button" role="switch" aria-checked={preset.useDifferentForMedia}
              aria-label={t('shortcut_different_media_accounts', 'Use different accounts for media posts')}
              disabled={disabled}
              onClick={() => update({ ...preset, useDifferentForMedia: !preset.useDifferentForMedia })}
              className={clsx(
                'relative h-[20px] w-[36px] shrink-0 rounded-full border border-newBorder transition-colors focus-visible:outline focus-visible:outline-2 disabled:opacity-50',
                preset.useDifferentForMedia ? 'bg-[#622FF6]' : 'bg-btnSimple'
              )}>
              <span className={clsx(
                'absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white transition-transform',
                preset.useDifferentForMedia ? 'left-[18px]' : 'left-[2px]'
              )} />
            </button>
          )}
          {visible && (
            <>
              <span className="text-[12px] text-customColor18 tabular-nums"
                title={t('shortcut_selected_accounts', 'Selected accounts')}>
                {visibleSelected.length}/{accounts.length}
              </span>
              <div className="flex-1" />
              {kind === 'media' && !!accounts.length && (
                <button type="button" disabled={disabled}
                  className="text-[12px] underline disabled:opacity-50"
                  onClick={() => update({ ...preset, media: [...preset.regular] })}>
                  {t('shortcut_copy_default_accounts', 'Copy default')}
                </button>
              )}
              {!!accounts.length && (
                <button type="button" disabled={disabled}
                  className="text-[12px] underline disabled:opacity-50"
                  onClick={() => update({ ...preset, [kind]: allSelected ? [] : [...accountIds] })}>
                  {allSelected ? t('shortcut_select_none', 'None') : t('shortcut_select_all', 'All')}
                </button>
              )}
            </>
          )}
        </div>
        {visible && (
          <>
            <div className="flex flex-wrap gap-[10px] pb-[3px]">
              {accounts.map((account) => (
                <IntegrationAvatarToggle
                  key={account.id}
                  integration={account}
                  selected={selected.includes(account.id)}
                  disabled={disabled}
                  toolTip
                  onClick={() => update({
                    ...preset,
                    [kind]: selected.includes(account.id)
                      ? selected.filter((id) => id !== account.id)
                      : [...selected, account.id],
                  })}
                />
              ))}
            </div>
            {!!data && !accounts.length && kind === 'regular' && (
              <span className="text-[12px]">{t('shortcut_no_accounts', 'No active accounts available.')}</span>
            )}
            {!!missing.length && (
              <div className="text-[12px]">
                {t('shortcut_accounts_unavailable', 'Some saved accounts are no longer available.')}
                {' '}
                <button type="button" className="underline" disabled={disabled}
                  onClick={() => update({ ...preset, [kind]: selected.filter((id) => !missing.includes(id)) })}>
                  {t('shortcut_remove_unavailable', 'Remove unavailable accounts')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  };
  return (
    <div className="w-full border-t border-newBorder pt-[10px] flex flex-col gap-[10px]">
      {error ? (
        <div role="alert">{t('shortcut_accounts_load_failed', 'Could not load accounts.')} <button type="button" className="underline" onClick={() => void mutate()}>{t('retry', 'Retry')}</button></div>
      ) : !data || !ready ? <div>{t('loading', 'Loading...')}</div> : (
        <>
          {group('regular', t('shortcut_regular_accounts', 'Default accounts'))}
          {group('media', t('shortcut_media_accounts', 'Media post accounts'))}
        </>
      )}
      <div role="status" className={message ? 'text-[12px]' : 'sr-only'}>{message}</div>
    </div>
  );
};
