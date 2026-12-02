import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { api, call, type Schemas } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Coin } from '@/components/ui/coin';
import { Notice } from '@/components/ui/notice';
import { Sheet } from '@/components/ui/sheet';
import { CoinStepper } from '@/components/ui/stepper';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { ManageList, ManageRow, ManageScreen, type Show } from '@/features/parent/manage-list';
import { parentKeys, type Prize, usePendingClaims, usePrizes } from '@/features/parent/queries';
import { dayIn } from '@/features/parent/task-labels';
import { calendarDay } from '@/lib/format';
import { useSignedIn } from '@/session/session';

// The prize being edited, or 'new'.
type Open = Prize | 'new' | null;

export default function ParentPrizes() {
  const { household } = useSignedIn();
  const active = usePrizes(false);
  const archived = usePrizes(true);
  const claims = usePendingClaims();
  const [show, setShow] = useState<Show>('active');
  const [open, setOpen] = useState<Open>(null);

  const activeItems = active.data?.pages.flatMap((page) => page.items) ?? [];
  const archivedItems = archived.data?.pages.flatMap((page) => page.items) ?? [];
  const query = show === 'active' ? active : archived;
  const items = show === 'active' ? activeItems : archivedItems;
  const waitingFor = (prize: Prize) => claims.data?.items.filter((c) => c.prize_id === prize.id).length ?? 0;

  const refresh = () => {
    void active.refetch();
    void archived.refetch();
    void claims.refetch();
  };

  const meta = (prize: Prize) => {
    if (prize.archived_at) return `Archived ${calendarDay(dayIn(prize.archived_at, household.timezone))}`;
    const waiting = waitingFor(prize);
    if (waiting) return `${waiting} waiting for a parent`;
    return prize.description || 'No details';
  };

  return (
    <ManageScreen
      heading="Prizes"
      newLabel="New prize"
      onNew={() => setOpen('new')}
      show={show}
      onShow={setShow}
      active={{ count: activeItems.length, hasNextPage: active.hasNextPage }}
      archived={{ count: archivedItems.length, hasNextPage: archived.hasNextPage }}
      refreshing={active.isRefetching || archived.isRefetching}
      onRefresh={refresh}
      sheet={
        <Sheet
          visible={open !== null}
          title={open === 'new' ? 'New prize' : 'Edit prize'}
          onClose={() => setOpen(null)}>
          {open ? (
            <PrizeForm
              key={open === 'new' ? 'new' : open.id}
              prize={open === 'new' ? null : open}
              waiting={open === 'new' ? 0 : waitingFor(open)}
              onDone={() => setOpen(null)}
            />
          ) : null}
        </Sheet>
      }>
      <ManageList
        query={{ ...query, items }}
        empty={
          show === 'active'
            ? { title: 'No prizes yet', text: 'Add prizes your kids can spend their coins on.' }
            : { title: 'Nothing archived' }
        }
        renderRow={(prize) => (
          <ManageRow
            title={prize.name}
            meta={meta(prize)}
            muted={!!prize.archived_at}
            label={`${prize.name}, ${meta(prize)}, costs ${prize.cost} coins`}
            onPress={prize.archived_at ? undefined : () => setOpen(prize)}
            right={
              <View className="flex-row items-center gap-[5px]">
                <Coin size={20} />
                <Text weight="extrabold" className="text-gold-dark">
                  {prize.cost}
                </Text>
              </View>
            }
          />
        )}
      />
    </ManageScreen>
  );
}

function PrizeForm({ prize, waiting, onDone }: { prize: Prize | null; waiting: number; onDone: () => void }) {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const [name, setName] = useState(prize?.name ?? '');
  const [cost, setCost] = useState(prize?.cost ?? 50);
  const [description, setDescription] = useState(prize?.description ?? '');
  const [tried, setTried] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const nameError = tried && !name.trim() ? 'Give the prize a name.' : null;

  const done = async () => {
    await queryClient.invalidateQueries({ queryKey: parentKeys.all(household.id) });
    onDone();
  };

  const save = useMutation({
    mutationFn: async () => {
      const after = { name: name.trim(), cost, description: description.trim() || null };
      if (!prize) {
        await call(
          api.POST('/households/{household_id}/prizes', {
            params: { path: { household_id: household.id } },
            body: after,
          }),
        );
        return;
      }
      const body: Schemas['PrizeUpdate'] = {};
      if (after.name !== prize.name) body.name = after.name;
      if (after.cost !== prize.cost) body.cost = after.cost;
      if (after.description !== prize.description) body.description = after.description;
      if (Object.keys(body).length === 0) return;
      await call(
        api.PATCH('/households/{household_id}/prizes/{prize_id}', {
          params: { path: { household_id: household.id, prize_id: prize.id } },
          body,
        }),
      );
    },
    onSuccess: done,
  });

  const archive = useMutation({
    mutationFn: (prizeId: string) =>
      call(
        api.DELETE('/households/{household_id}/prizes/{prize_id}', {
          params: { path: { household_id: household.id, prize_id: prizeId } },
        }),
      ),
    onSuccess: done,
  });

  if (prize && confirming) {
    return (
      <View className="gap-3">
        <Text weight="bold" className="text-[15px] leading-6">
          Archive {prize.name}? Kids stop seeing it in the store, and it cannot be changed or brought back.
          {waiting ? ' Requests already waiting can still be reviewed.' : ''}
        </Text>
        {archive.error ? <Notice text={archive.error.message} /> : null}
        <View className="flex-row gap-2.5">
          <Button label="Keep it" variant="secondary" className="flex-1" onPress={() => setConfirming(false)} />
          <Button
            label="Archive"
            variant="danger"
            className="flex-1"
            loading={archive.isPending}
            onPress={() => archive.mutate(prize.id)}
          />
        </View>
      </View>
    );
  }

  return (
    <View className="gap-3.5">
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="What can they get?"
        maxLength={200}
        error={nameError}
      />
      <View className="gap-1.5">
        <CoinStepper label="Cost" value={cost} onChange={setCost} step={5} min={1} />
        {prize && waiting ? (
          <Text className="text-[13px] leading-5 text-muted">
            A new cost applies to new requests.{' '}
            {waiting === 1 ? 'The one waiting keeps' : 'The ones waiting keep'} {prize.cost}.
          </Text>
        ) : null}
      </View>
      <TextField
        label="Details"
        optional
        multiline
        value={description}
        onChangeText={setDescription}
        maxLength={2000}
        inputClassName="min-h-[72px] text-base"
      />
      {save.error ? <Notice text={save.error.message} /> : null}
      <Button
        label={prize ? 'Save changes' : 'Add to the store'}
        className="h-[52px]"
        loading={save.isPending}
        onPress={() => {
          setTried(true);
          if (name.trim()) save.mutate();
        }}
      />
      {prize ? (
        <Button label="Archive prize" variant="ghost" className="h-12" onPress={() => setConfirming(true)} />
      ) : null}
    </View>
  );
}
