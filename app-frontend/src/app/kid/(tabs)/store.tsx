import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { api, type Schemas, call } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Coin } from '@/components/ui/coin';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Sheet } from '@/components/ui/sheet';
import { EmptyState, ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { kidKeys, useStorePrizes, useWallet } from '@/features/kid/queries';
import { avatarColors } from '@/lib/avatar';
import { coins, initial } from '@/lib/format';
import { useSignedIn } from '@/session/session';

type Prize = Schemas['StorePrizeResponse'];

export default function KidStore() {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const wallet = useWallet();
  const prizes = useStorePrizes();
  const [chosen, setChosen] = useState<Prize | null>(null);
  const available = wallet.data?.available ?? 0;

  const claim = useMutation({
    mutationFn: (prize: Prize) =>
      call(
        api.POST('/households/{household_id}/me/prizes/{prize_id}/claims', {
          params: { path: { household_id: household.id, prize_id: prize.id } },
        }),
      ),
    onSuccess: async () => {
      setChosen(null);
      await queryClient.invalidateQueries({ queryKey: kidKeys.all(household.id) });
    },
  });

  const refresh = () => {
    void wallet.refetch();
    void prizes.refetch();
  };

  return (
    <Screen className="gap-[18px] pt-5" refreshing={prizes.isRefetching} onRefresh={refresh}>
      <View className="flex-row items-center justify-between">
        <Text weight="extrabold" accessibilityRole="header" className="text-[28px]">
          Store
        </Text>
        <View className="flex-row items-center gap-1.5 rounded-full bg-white py-2 pl-2 pr-3.5">
          <Coin size={26} />
          <Text weight="extrabold" className="text-lg">
            {wallet.data ? coins(available) : '…'}
          </Text>
          <Text weight="bold" className="text-sm text-muted">
            to spend
          </Text>
        </View>
      </View>

      {prizes.isPending ? (
        <Loading />
      ) : prizes.error ? (
        <ErrorState message={prizes.error.message} onRetry={refresh} />
      ) : prizes.data.length === 0 ? (
        <EmptyState title="No prizes yet" text="Ask a parent to add some prizes to the store." />
      ) : (
        <View className="flex-row flex-wrap gap-3">
          {prizes.data.map((prize) => (
            <PrizeCard key={prize.id} prize={prize} available={available} onGet={() => setChosen(prize)} />
          ))}
        </View>
      )}

      <Sheet
        visible={!!chosen}
        title={chosen ? `Get ${chosen.name}?` : ''}
        onClose={() => {
          claim.reset();
          setChosen(null);
        }}>
        {chosen ? (
          <>
            <View className="flex-row gap-2">
              <Figure label="You have" value={coins(available)} tone="plain" />
              <Figure label="It costs" value={coins(chosen.cost)} tone="gold" />
              <Figure label="Left after" value={coins(available - chosen.cost)} tone="teal" />
            </View>
            <Text className="text-[15px] leading-6 text-ink-2">
              We set the coins aside and ask a parent. If they say no, the coins come back to you.
            </Text>
            {claim.error ? <Notice text={claim.error.message} /> : null}
            <View className="flex-row gap-2.5">
              <Button label="Not now" variant="secondary" className="flex-1" onPress={() => setChosen(null)} />
              <Button
                label="Ask a parent"
                className="flex-1"
                loading={claim.isPending}
                onPress={() => claim.mutate(chosen)}
              />
            </View>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

function PrizeCard({ prize, available, onGet }: { prize: Prize; available: number; onGet: () => void }) {
  const { bg, fg } = avatarColors(prize.id);
  const waiting = !!prize.pending_claim_id;
  const canGet = !waiting && prize.cost <= available;
  const progress = Math.max(0, Math.min(1, available / prize.cost));
  return (
    <View className="min-w-[140px] flex-1 basis-[40%] gap-2.5 rounded-[22px] bg-white p-3.5">
      <View className="h-[76px] items-center justify-center rounded-2xl" style={{ backgroundColor: bg }}>
        <Text weight="extrabold" className="text-[30px]" style={{ color: fg }}>
          {initial(prize.name)}
        </Text>
      </View>
      <Text weight="extrabold" className="min-h-10 text-base leading-5">
        {prize.name}
      </Text>
      <View className="flex-row items-center gap-1.5">
        <Coin size={20} />
        <Text weight="extrabold" className="text-base text-gold-text">
          {prize.cost}
        </Text>
      </View>
      {waiting ? (
        <View className="h-11 items-center justify-center rounded-[14px] bg-warn-light">
          <Text weight="extrabold" className="text-sm text-warn-text">
            Waiting for a parent
          </Text>
        </View>
      ) : canGet ? (
        <Button label="Get it" size="md" className="rounded-[14px]" onPress={onGet} />
      ) : (
        <View
          className="h-11 justify-center gap-1.5"
          accessibilityLabel={`${prize.cost - available} more coins to go`}>
          <View className="h-2 overflow-hidden rounded bg-[#E6ECEF]">
            <View className="h-full rounded bg-gold" style={{ width: `${progress * 100}%` }} />
          </View>
          <Text weight="bold" className="text-[13px] text-muted">
            {prize.cost - available} more to go
          </Text>
        </View>
      )}
    </View>
  );
}

const FIGURE_TONES = {
  plain: { box: 'bg-[#F2F5F7]', label: 'text-muted', value: 'text-ink' },
  gold: { box: 'bg-gold-light', label: 'text-gold-dark', value: 'text-gold-text' },
  teal: { box: 'bg-teal-light', label: 'text-teal-dark', value: 'text-teal-dark' },
};

function Figure({ label, value, tone }: { label: string; value: string; tone: keyof typeof FIGURE_TONES }) {
  const t = FIGURE_TONES[tone];
  return (
    <View className={`flex-1 items-center rounded-2xl px-1.5 py-3 ${t.box}`}>
      <Text weight="bold" className={`text-[13px] ${t.label}`}>
        {label}
      </Text>
      <Text weight="extrabold" className={`text-[22px] ${t.value}`}>
        {value}
      </Text>
    </View>
  );
}
