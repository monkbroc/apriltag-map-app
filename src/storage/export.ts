import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { fmapFileName, serializeFmap } from '@/core/fmap';
import type { TagSet } from '@/core/types';
import { serializeWpilibField, wpilibFileName } from '@/core/wpilib';

export type ExportFormat = 'wpilib' | 'fmap';

/** Write the map to the cache and open the share sheet (R-5.9.1). */
export async function shareTagSet(set: TagSet, format: ExportFormat): Promise<void> {
  const [name, text] =
    format === 'wpilib'
      ? [wpilibFileName(set.name), serializeWpilibField(set)]
      : [fmapFileName(set.name), serializeFmap(set.fiducials)];
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(text);
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device.');
  }
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: `Export ${set.name}`,
    UTI: 'public.json',
  });
}
