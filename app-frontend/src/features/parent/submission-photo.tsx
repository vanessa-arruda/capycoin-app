import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { View } from 'react-native';

import { api, call } from '@/api/client';
import { Text } from '@/components/ui/text';
import { useSignedIn } from '@/session/session';
import { colors } from '@/theme/colors';

import { parentKeys } from './queries';

function dataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Could not read the photo.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * A task submission's proof photo. The endpoint needs the Authorization header,
 * which the API client adds, so the photo is fetched and shown as a data URI.
 */
export function SubmissionPhoto({ submissionId, kidName }: { submissionId: string; kidName: string }) {
  const hid = useSignedIn().household.id;
  const photo = useQuery({
    queryKey: [...parentKeys.submission(hid, submissionId), 'photo'],
    queryFn: async () => {
      const blob = await call(
        api.GET('/households/{household_id}/task-submissions/{submission_id}/photo', {
          params: { path: { household_id: hid, submission_id: submissionId } },
          parseAs: 'blob',
        }),
      );
      return dataUri(blob);
    },
    staleTime: Infinity,
  });

  if (!photo.data) {
    return (
      <View className="h-[280px] items-center justify-center rounded-[18px] bg-segment">
        {photo.error ? (
          <Text weight="bold" className="text-sm text-muted">
            Could not load the photo
          </Text>
        ) : null}
      </View>
    );
  }
  return (
    <Image
      source={{ uri: photo.data }}
      accessibilityLabel={`${kidName}'s photo`}
      style={{ width: '100%', height: 280, borderRadius: 18, backgroundColor: colors.segment }}
      contentFit="contain"
    />
  );
}
