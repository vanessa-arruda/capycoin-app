import { BackHeader } from '@/components/ui/back-header';
import { Screen } from '@/components/ui/screen';
import { CoinHistory } from '@/features/parent/coin-history';
import { useWide } from '@/lib/use-wide';

export default function History() {
  const wide = useWide();
  return (
    <Screen
      tone="parent"
      header={wide ? null : <BackHeader fallback="/parent" />}
      className={wide ? 'max-w-[1160px] px-10 pt-7' : undefined}>
      <CoinHistory table={wide} />
    </Screen>
  );
}
