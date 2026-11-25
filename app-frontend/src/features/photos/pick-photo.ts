import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

// The backend keeps 2048 px on the long side and takes up to 5 MB, so shrink
// photos before uploading them.
const MAX_SIDE = 2048;

export type Photo = { uri: string; width: number; height: number };

async function shrink(asset: ImagePicker.ImagePickerAsset): Promise<Photo> {
  const long = Math.max(asset.width, asset.height);
  let context = ImageManipulator.manipulate(asset.uri);
  if (long > MAX_SIDE) {
    context =
      asset.width >= asset.height
        ? context.resize({ width: MAX_SIDE })
        : context.resize({ height: MAX_SIDE });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}

/** Take a photo with the camera, or pick one on the web. Null if cancelled. */
export async function pickPhoto(source: 'camera' | 'library'): Promise<Photo | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  if (source === 'camera' && Platform.OS !== 'web') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('Capycoin needs the camera to take a photo.');
  }
  const result =
    source === 'camera' && Platform.OS !== 'web'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets[0]) return null;
  return shrink(result.assets[0]);
}

/** The photo as a form field value: a Blob on the web, a file reference on phones. */
export async function photoFormValue(photo: Photo): Promise<Blob> {
  if (Platform.OS === 'web') return (await fetch(photo.uri)).blob();
  return { uri: photo.uri, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob;
}
