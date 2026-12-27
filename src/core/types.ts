import type { Mat4 } from './math';

/** One AprilTag entry, matching the .fmap `fiducials[]` item plus optional app metadata. */
export interface Fiducial {
  id: number;
  /** Tag size in millimeters. */
  size: number;
  /** 4x4 row-major tag-to-field transform in the stored (.fmap) frame, see fieldFrame.ts; meters. */
  transform: Mat4;
  family: string;
  unique: number;
  /** Observations from the scan that last set this pose (app metadata, not written to .fmap). */
  observationCount?: number;
}

/** Result of parsing an imported map. `field` is set when the file describes its field. */
export type ParseResult =
  { ok: true; fiducials: Fiducial[]; field?: FieldInfo } | { ok: false; errors: string[] };

export interface FieldDimensions {
  lengthM: number;
  widthM: number;
}

/** Field size plus the labels written to WPILib field JSON. */
export interface FieldInfo extends FieldDimensions {
  season?: string;
  game?: string;
}

/** A saved (or built-in) tag set. */
export interface TagSet {
  schemaVersion: 1;
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  fiducials: Fiducial[];
  /** True for read-only sets that ship with the app. */
  builtin?: boolean;
  /** Field outline for the map view, and labels for the WPILib export, when known. */
  field?: FieldInfo;
}
