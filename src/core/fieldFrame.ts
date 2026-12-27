/**
 * Field frames. Both have their origin at field center on the floor with +Z up, and differ by a
 * half turn about Z:
 *
 * - Stored frame: +X toward the red alliance wall. Used by Limelight's .fmap files, and by every
 *   `Fiducial.transform` in the app (including tag sets already saved on phones).
 * - WPILib 2027 frame: +X toward the blue alliance wall (wpilibsuite/allwpilib#9590). Used by the
 *   WPILib field JSON and by everything the user sees or types.
 *
 * See docs/field-format.md.
 */
import { DEFAULT_FIELD } from './config';
import type { Mat4 } from './math';
import type { FieldInfo } from './types';

/** Field info for a set, falling back to the default FRC field. */
export function fieldOf(set: { field?: FieldInfo }): FieldInfo {
  return set.field ?? DEFAULT_FIELD;
}

/** Stored (.fmap) frame → WPILib 2027 frame: a half turn about field Z. */
export function toWpilib(t: Mat4): Mat4 {
  // Rz(180°) negates the first two rows. `0 - v` avoids -0, which would flip atan2 to -180°.
  return t.map((v, i) => (i < 8 ? 0 - v : v));
}

/** WPILib 2027 frame → stored (.fmap) frame. The half turn is its own inverse. */
export const fromWpilib = toWpilib;
