import { Link } from 'expo-router';
import { ChevronRight, Plus } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { ParentHeader } from '@/features/parent/parent-header';
import { type Kid, useKids } from '@/features/parent/queries';
import { cn } from '@/lib/cn';
import { coins } from '@/lib/format';
import { useSignedIn } from '@/session/session';
import { colors } from '@/theme/colors';

export default function ParentKids() {
  const { household } = useSignedIn();
  const kids = useKids();
  const add = household.is_admin ? (
    <Link href="/parent/kids/new" asChild>
      <Button
        label="Add a kid"
        variant="secondary"
        icon={<Plus size={18} color={colors.ink.DEFAULT} strokeWidth={2.6} />}
      />
    </Link>
  ) : null;

  return (
    <Screen
      tone="parent"
      header={<ParentHeader />}
      className="gap-4"
      refreshing={kids.isRefetching}
      onRefresh={() => void kids.refetch()}>
      <Text weight="extrabold" accessibilityRole="header" className="text-[28px]">
        Kids
      </Text>
      {kids.isPending ? (
        <Loading />
      ) : kids.error ? (
        <ErrorState message={kids.error.message} onRetry={() => void kids.refetch()} />
      ) : kids.data.length === 0 ? (
        <>
          <EmptyState
            title="No kids yet"
            text={household.is_admin ? 'Add a kid to give them tasks and coins.' : 'An admin can add kids.'}
          />
          {add}
        </>
      ) : (
        <>
          {kids.data.map((kid) => (
            <KidCard key={kid.id} kid={kid} />
          ))}
          {add}
        </>
      )}
    </Screen>
  );
}

function KidCard({ kid }: { kid: Kid }) {
  const logins = [
    kid.username ? `Username ${kid.username}` : null,
    kid.email ? `Email ${kid.email}` : null,
  ].filter((line): line is string => !!line);
  return (
    <Link href={{ pathname: '/parent/kids/[kidId]', params: { kidId: kid.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${kid.display_name}, ${coins(kid.available)} coins available`}
        className="gap-3 rounded-[20px] bg-white p-4 active:opacity-80">
        <View className="flex-row items-center gap-3">
          <Avatar id={kid.id} name={kid.display_name} size={44} />
          <View className="min-w-0 flex-1">
            <Text weight="extrabold" className="text-[17px]">
              {kid.display_name}
            </Text>
            {logins.map((line) => (
              <Text key={line} weight="semibold" numberOfLines={1} className="text-[13px] text-muted">
                {line}
              </Text>
            ))}
          </View>
          <ChevronRight size={20} color={colors.chevron} strokeWidth={2.2} />
        </View>
        <View>
          <Text
            weight="extrabold"
            className={cn('text-[28px] leading-9 tracking-tight', kid.available < 0 ? 'text-warn' : 'text-ink')}>
            {coins(kid.available)}
          </Text>
          <Text weight="semibold" className="text-[13px] text-muted">
            available{kid.reserved > 0 ? ` · ${kid.reserved} set aside` : ''}
          </Text>
        </View>
      </Pressable>
    </Link>
  );
}
