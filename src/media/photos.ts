import { Directory, File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/**
 * Family photos are resized and kept inside the app's private storage on the
 * phone. Only the file name is saved in the database, because the absolute
 * path of the app folder can change after an iOS update.
 */

const PHOTO_SIZE = 512;
const AI_SIZE = 384;

function photoDir(): Directory {
  const dir = new Directory(Paths.document, 'photos');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

export function photoUri(fileName: string): string {
  return new File(photoDir(), fileName).uri;
}

export type PhotoSource = 'camera' | 'library';

/** Ask for a photo, square-crop it, shrink it and store it. Returns the file name, or null if cancelled. */
export async function pickPhoto(source: PhotoSource): Promise<string | null> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return null;

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.9,
  };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.[0]) return null;

  const image = await ImageManipulator.manipulate(result.assets[0].uri)
    .resize({ width: PHOTO_SIZE })
    .renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });

  const fileName = `${randomUUID()}.jpg`;
  new File(saved.uri).copy(new File(photoDir(), fileName));
  return fileName;
}

export function deletePhoto(fileName: string) {
  const f = new File(photoDir(), fileName);
  if (f.exists) f.delete();
}

/** Small JPEG as base64, only for the AI label suggestion (sent on a caregiver's tap). */
export async function photoForAI(fileName: string): Promise<string> {
  const image = await ImageManipulator.manipulate(photoUri(fileName))
    .resize({ width: AI_SIZE })
    .renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  if (!saved.base64) throw new Error('Could not read photo');
  return saved.base64;
}
