import { parseFmap } from './fmap';
import type { ParseResult } from './types';
import { parseWpilibField } from './wpilib';

/** Parse an imported file: WPILib 2027 field JSON or Limelight .fmap, told apart by content. */
export function parseMap(text: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['The file is not valid JSON.'] };
  }
  const has = (key: string) => typeof json === 'object' && json !== null && key in json;
  if (has('field-tags')) return parseWpilibField(json);
  // Same tag entries, but a different origin and axes: importing it as-is would misplace tags.
  if (has('tags') && has('field')) {
    return {
      ok: false,
      errors: [
        'This is a WPILib layout from 2026 or earlier, which uses the old blue-corner origin. ' +
          'Use the 2027 version of the file (with "field-tags").',
      ],
    };
  }
  if (has('fiducials')) return parseFmap(text);
  return {
    ok: false,
    errors: ['Not a WPILib field ("field-tags") or a Limelight .fmap ("fiducials").'],
  };
}
