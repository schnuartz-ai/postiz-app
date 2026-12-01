'use client';

import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { readGlobalPlugIds } from '@gitroom/helpers/utils/global.plug.selection';
import { useFormContext, useWatch } from 'react-hook-form';
import useSWR from 'swr';

type Definition = { identifier: string; plugs: { methodName: string; title: string }[] };
type Preset = { id: string; name?: string; plugFunction: string; activated: boolean };
type Option = Preset & { title: string };
const EMPTY: Definition[] = [];

export function useGlobalPlugDefinitions(): Definition[] {
  const fetch = useFetch();
  const { data } = useSWR('/integrations/plug/list', async (path: string) => {
    const response = await fetch(path);
    if (!response.ok) throw new Error('Could not load plug definitions');
    return response.json();
  });
  return Array.isArray(data?.plugs) ? data.plugs : EMPTY;
}

export function useGlobalPlugOptions(integrationId: string | undefined, identifier: string): Option[] {
  const fetch = useFetch();
  const definition = useGlobalPlugDefinitions().find((p) => p.identifier === identifier);
  const { data } = useSWR<Preset[]>(integrationId && definition ? `plugs-${integrationId}` : null, async () => {
    const response = await fetch(`/integrations/${integrationId}/plugs`);
    if (!response.ok) throw new Error('Could not load plug presets');
    return response.json();
  });
  return (Array.isArray(data) ? data : []).flatMap((preset) => {
    const method = definition?.plugs.find((p) => p.methodName === preset.plugFunction);
    return method ? [{ ...preset, title: method.title }] : [];
  });
}

export function GlobalPlugsSection({ options }: { options: Option[] }) {
  const { control, getValues, setValue } = useFormContext();
  const ids = useWatch({ control, name: 'globalPlugIds' });
  const selected = readGlobalPlugIds({ globalPlugIds: ids });
  return (
    <section className="flex flex-col gap-[8px] py-[12px]">
      <div className="font-[600] text-[14px]">Auto Plugs</div>
      <div className="text-[12px] opacity-70">Choose the account's presets for this post only. All are off by default.</div>
      {options.map((preset) => (
        <label key={preset.id} className="flex items-center gap-[8px] cursor-pointer">
          <input
            type="checkbox"
            checked={selected.has(preset.id)}
            disabled={!preset.activated && !selected.has(preset.id)}
            onChange={(event) => {
              const next = readGlobalPlugIds({ globalPlugIds: getValues('globalPlugIds') });
              if (event.target.checked && preset.activated) next.add(preset.id);
              else next.delete(preset.id);
              setValue('globalPlugIds', [...next], { shouldDirty: true });
            }}
          />
          <span className="min-w-0 break-words">
            {preset.name || preset.title}
            {!preset.activated && <span className="text-[12px] opacity-70"> (unavailable)</span>}
          </span>
        </label>
      ))}
    </section>
  );
}
