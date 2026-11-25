import { Plus } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { Segmented } from '@/components/ui/segmented';
import { EmptyState, ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/cn';

import { ParentHeader } from './parent-header';

export type Show = 'active' | 'archived';

type ListState = {
  count: number;
  hasNextPage: boolean;
};

type Props = {
  heading: string;
  newLabel: string;
  onNew: () => void;
  show: Show;
  onShow: (show: Show) => void;
  active: ListState;
  archived: ListState;
  refreshing: boolean;
  onRefresh: () => void;
  children: ReactNode;
  sheet: ReactNode;
};

const count = ({ count, hasNextPage }: ListState) => `${count}${hasNextPage ? '+' : ''}`;

/** The tasks and prizes tabs: heading, new button, In use / Archived switch and the list. */
export function ManageScreen(props: Props) {
  return (
    <Screen tone="parent" className="gap-4 pt-3" refreshing={props.refreshing} onRefresh={props.onRefresh}>
      <ParentHeader />
      <View className="gap-3">
        <View className="flex-row items-center gap-2">
          <Text weight="extrabold" accessibilityRole="header" className="flex-1 text-[26px]">
            {props.heading}
          </Text>
          <Button
            label={props.newLabel}
            size="md"
            className="rounded-[14px]"
            icon={<Plus size={18} color="#FFFFFF" strokeWidth={2.6} />}
            onPress={props.onNew}
          />
        </View>
        <Segmented
          label="Show"
          options={[
            { value: 'active', label: `In use · ${count(props.active)}` },
            { value: 'archived', label: `Archived · ${count(props.archived)}` },
          ]}
          value={props.show}
          onChange={props.onShow}
        />
      </View>
      <View className="gap-3">
        {props.children}
        {props.show === 'archived' ? (
          <Text className="mx-1 text-[13px] leading-5 text-muted">
            Kids don't see archived items. Their history stays, and requests sent before archiving can still be
            reviewed.
          </Text>
        ) : null}
      </View>
      {props.sheet}
    </Screen>
  );
}

type QueryLike<T> = {
  isPending: boolean;
  error: Error | null;
  refetch: () => unknown;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
  items: T[];
};

/** The white card with the rows, or the loading, error and empty states. */
export function ManageList<T extends { id: string }>({
  query,
  empty,
  renderRow,
}: {
  query: QueryLike<T>;
  empty: { title: string; text?: string };
  renderRow: (item: T) => ReactNode;
}) {
  if (query.isPending) return <Loading />;
  if (query.error) return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
  if (query.items.length === 0) return <EmptyState title={empty.title} text={empty.text} />;
  return (
    <>
      <View className="overflow-hidden rounded-[18px] bg-white">
        {query.items.map((item, i) => (
          <View key={item.id} className={cn(i > 0 && 'border-t border-divider')}>
            {renderRow(item)}
          </View>
        ))}
      </View>
      {query.hasNextPage ? (
        <Button
          label="Show more"
          variant="secondary"
          size="md"
          loading={query.isFetchingNextPage}
          onPress={() => void query.fetchNextPage()}
        />
      ) : null}
    </>
  );
}

/** A tappable row: title, meta line and something on the right. */
export function ManageRow({
  title,
  meta,
  muted,
  right,
  onPress,
  label,
}: {
  title: string;
  meta: string;
  muted?: boolean;
  right: ReactNode;
  onPress?: () => void;
  label: string;
}) {
  const body = (
    <>
      <View className="min-w-0 flex-1 gap-[3px]">
        <Text weight="extrabold" className={cn('text-base', muted ? 'text-muted' : 'text-ink')}>
          {title}
        </Text>
        <Text weight="semibold" className="text-[13px] text-muted">
          {meta}
        </Text>
      </View>
      {right}
    </>
  );
  const box = 'min-h-16 flex-row items-center gap-3 px-3.5 py-[13px]';
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label} className={box}>
        {body}
      </View>
    );
  }
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} className={cn(box, 'active:bg-parent-soft')}>
      {body}
    </Pressable>
  );
}
