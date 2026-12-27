/**
 * Built-in, read-only tag sets (R-4). To add a season:
 *   1. copy WPILib's 2027-format field JSON (allwpilib `fields/`) to <name>.wpilib.json here
 *   2. add an entry below.
 */
import type { TagSet } from '@/core/types';
import { parseWpilibField } from '@/core/wpilib';

import frc2026 from './frc2026.wpilib.json';

interface BuiltinSource {
  id: string;
  name: string;
  json: unknown;
}

const sources: BuiltinSource[] = [
  {
    // Source: WPILib `main` 2026-rebuilt-welded.json (BSD-3-Clause), in the 2027 field frame
    // (wpilibsuite/allwpilib#9590). Copied unchanged.
    id: 'builtin-frc2026',
    name: 'FRC 2026',
    json: frc2026,
  },
];

const EPOCH = '2026-01-01T00:00:00.000Z';

function load(source: BuiltinSource): TagSet {
  const parsed = parseWpilibField(source.json);
  if (!parsed.ok) {
    throw new Error(`Built-in set ${source.name} is invalid: ${parsed.errors.join('; ')}`);
  }
  return {
    schemaVersion: 1,
    id: source.id,
    name: source.name,
    createdAt: EPOCH,
    updatedAt: EPOCH,
    builtin: true,
    field: parsed.field,
    fiducials: parsed.fiducials,
  };
}

export const builtinSets: readonly TagSet[] = sources.map(load);

export function isBuiltinId(id: string): boolean {
  return builtinSets.some((s) => s.id === id);
}
