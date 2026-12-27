/**
 * WPILib 2027 field JSON, the format PhotonVision takes for custom AprilTag layouts.
 * See docs/field-format.md.
 */
import { z } from 'zod';

import { DEFAULT_GAME, DEFAULT_SEASON, DEFAULT_TAG_SIZE_MM, PROGRAM, TAG_FAMILY } from '../config';
import { fieldOf, fromWpilib, toWpilib } from '../fieldFrame';
import { safeFileName } from '../fileName';
import {
  mat3FromQuat,
  mat4FromRT,
  quatFromMat3,
  rotationOf,
  translationOf,
  type Quat,
} from '../math';
import type { Fiducial, FieldInfo, ParseResult, TagSet } from '../types';

/** Quaternions further than this from unit length are rejected on import. */
export const UNIT_TOLERANCE = 1e-3;

const tagSchema = z.object({
  ID: z.number().int().nonnegative(),
  pose: z.object({
    translation: z.object({ x: z.number(), y: z.number(), z: z.number() }),
    rotation: z.object({
      quaternion: z.object({ W: z.number(), X: z.number(), Y: z.number(), Z: z.number() }),
    }),
  }),
});

const fieldSchema = z.object({
  season: z.string(),
  game: z.string(),
  program: z.string(),
  'field-dimensions': z.object({ length: z.number().positive(), width: z.number().positive() }),
  'field-tags': z.array(tagSchema),
});

/** Validate parsed WPILib field JSON and convert it to stored-frame fiducials (R-5.9.3). */
export function parseWpilibField(json: unknown): ParseResult {
  const parsed = fieldSchema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((i) => `${i.path.join('.') || 'file'}: ${i.message}`),
    };
  }
  const { season, game, program, 'field-dimensions': dims, 'field-tags': tags } = parsed.data;
  const errors: string[] = [];
  if (program !== PROGRAM) {
    errors.push(`Program "${program}" is not supported. Only "${PROGRAM}" fields can be imported.`);
  }

  const seen = new Set<number>();
  const fiducials: Fiducial[] = [];
  for (const { ID: id, pose } of tags) {
    if (seen.has(id)) errors.push(`Tag ${id}: duplicate tag ID.`);
    seen.add(id);
    const { W, X, Y, Z } = pose.rotation.quaternion;
    if (Math.abs(Math.hypot(W, X, Y, Z) - 1) > UNIT_TOLERANCE) {
      errors.push(`Tag ${id}: the rotation is not a unit quaternion.`);
      continue;
    }
    const { x, y, z: up } = pose.translation;
    fiducials.push({
      id,
      size: DEFAULT_TAG_SIZE_MM,
      family: TAG_FAMILY,
      unique: 1,
      transform: fromWpilib(mat4FromRT(mat3FromQuat([W, X, Y, Z]), [x, y, up])),
    });
  }

  if (errors.length) return { ok: false, errors };
  const field: FieldInfo = { lengthM: dims.length, widthM: dims.width, season, game };
  return { ok: true, fiducials, field };
}

function round(v: number, decimals: number): number {
  const k = 10 ** decimals;
  return Math.round(v * k) / k + 0; // + 0 turns -0 into 0
}

/** q and -q are the same rotation; write the one whose first non-zero component is positive. */
function canonical(q: Quat): number[] {
  const rounded = q.map((v) => round(v, 9));
  const lead = rounded.find((v) => v !== 0) ?? 1;
  return lead < 0 ? rounded.map((v) => 0 - v) : rounded;
}

/** Serialize a tag set to WPILib 2027 field JSON (R-3.4). Tag sizes are not part of the format. */
export function serializeWpilibField(set: Pick<TagSet, 'name' | 'fiducials' | 'field'>): string {
  const field = fieldOf(set);
  const tags = [...set.fiducials]
    .sort((a, b) => a.id - b.id)
    .map((f) => {
      const t = toWpilib(f.transform);
      const [x, y, z] = translationOf(t).map((v) => round(v, 6));
      const [W, X, Y, Z] = canonical(quatFromMat3(rotationOf(t)));
      return {
        ID: f.id,
        pose: { translation: { x, y, z }, rotation: { quaternion: { W, X, Y, Z } } },
      };
    });
  const doc = {
    name: set.name,
    season: field.season ?? DEFAULT_SEASON,
    game: field.game ?? DEFAULT_GAME,
    program: PROGRAM,
    'field-dimensions': { length: field.lengthM, width: field.widthM },
    'field-tags': tags,
  };
  return JSON.stringify(doc, null, 2) + '\n';
}

/** File-system-safe file name for the exported field JSON (R-5.9.1). */
export function wpilibFileName(name: string): string {
  return `${safeFileName(name)}.json`;
}
