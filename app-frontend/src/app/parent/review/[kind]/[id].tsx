import { BackHeader } from '@/components/ui/back-header';
import { Screen } from '@/components/ui/screen';

export default function Review() {
  return <Screen tone="parent" header={<BackHeader fallback="/parent" />}>{null}</Screen>;
}
