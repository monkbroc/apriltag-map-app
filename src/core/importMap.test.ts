import { serializeFmap } from './fmap';
import { parseMap } from './importMap';
import { serializeWpilibField } from './wpilib';
import { builtinSets } from '@/data/builtinSets';

import wpilib2026 from '../../scripts/data/wpilib-2026-rebuilt-welded.json';

const set = builtinSets[0]!;

describe('parseMap', () => {
  it('reads both formats to the same poses', () => {
    const wpilib = parseMap(serializeWpilibField(set));
    const fmap = parseMap(serializeFmap(set.fiducials));
    if (!wpilib.ok || !fmap.ok) throw new Error('parse failed');
    expect(wpilib.field).toEqual(set.field);
    expect(fmap.field).toBeUndefined();
    expect(wpilib.fiducials).toHaveLength(32);
    wpilib.fiducials.forEach((f, i) => {
      expect(f.id).toBe(fmap.fiducials[i]!.id);
      f.transform.forEach((v, j) => expect(v).toBeCloseTo(fmap.fiducials[i]!.transform[j]!, 5));
    });
  });

  const reject: [string, string, RegExp][] = [
    ['invalid JSON', '{nope', /not valid JSON/],
    ['a pre-2027 WPILib layout', JSON.stringify(wpilib2026), /2026 or earlier/],
    ['other JSON', '{"a": 1}', /Not a WPILib field/],
    ['null', 'null', /Not a WPILib field/],
  ];
  it.each(reject)('rejects %s', (_name, text, message) => {
    const r = parseMap(text);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join()).toMatch(message);
  });
});
