import { parseWpilibField, serializeWpilibField, wpilibFileName } from '.';
import { DEFAULT_TAG_SIZE_MM, TAG_FAMILY } from '../config';
import { fromWpilib } from '../fieldFrame';
import { mat3FromEuler, mat4FromRT, translationOf } from '../math';
import type { Fiducial } from '../types';

const pose = (x: number, y: number, z: number, [W, X, Y, Z]: number[]) => ({
  translation: { x, y, z },
  rotation: { quaternion: { W, X, Y, Z } },
});

/** A layout PhotonVision accepted. */
const accepted = {
  name: 'Two-tag test layout',
  season: '2027',
  game: 'Test',
  program: 'frc',
  'field-dimensions': { length: 16.541, width: 8.069 },
  'field-tags': [
    { ID: 1, pose: pose(0, 0, 1, [0.999925069, 0.012043904, 0.002191166, 0]) },
    {
      ID: 2,
      pose: pose(
        -0.001146,
        0.216341,
        1.001145,
        [0.999751481, 0.019614622, 0.007378582, 0.007602641],
      ),
    },
  ],
};

/** An upright tag, given by its WPILib 2027 pose. */
function tag(id: number, yawDeg = 0, t: [number, number, number] = [0, 0, 1]): Fiducial {
  const r = mat3FromEuler({ yawDeg, pitchDeg: 0, rollDeg: 0 });
  return {
    id,
    size: 165.1,
    family: TAG_FAMILY,
    unique: 1,
    transform: fromWpilib(mat4FromRT(r, t)),
  };
}

const quatOf = (yawDeg: number) => {
  const json = JSON.parse(serializeWpilibField({ name: 'T', fiducials: [tag(1, yawDeg)] }));
  return json['field-tags'][0].pose.rotation.quaternion;
};

describe('serializeWpilibField', () => {
  it('reproduces a layout PhotonVision accepted', () => {
    const parsed = parseWpilibField(accepted);
    if (!parsed.ok) throw new Error(parsed.errors.join());
    const out = JSON.parse(serializeWpilibField({ name: accepted.name, ...parsed }));
    expect(Object.keys(out)).toEqual(Object.keys(accepted));
    expect({ ...out, 'field-tags': [] }).toEqual({ ...accepted, 'field-tags': [] });
    out['field-tags'].forEach((t: (typeof accepted)['field-tags'][number], i: number) => {
      const want = accepted['field-tags'][i]!;
      expect(t.ID).toBe(want.ID);
      expect(t.pose.translation).toEqual(want.pose.translation);
      const [q, w] = [t.pose.rotation.quaternion, want.pose.rotation.quaternion];
      for (const k of ['W', 'X', 'Y', 'Z'] as const) expect(q[k]).toBeCloseTo(w[k]!, 8);
    });
  });

  it('sorts tags, rounds, drops app metadata, and fills in default labels', () => {
    const text = serializeWpilibField({
      name: 'Mine',
      fiducials: [{ ...tag(5, 0, [1.23456789, -0.0000001, 2]), observationCount: 12 }, tag(2)],
    });
    const json = JSON.parse(text);
    expect(json).toMatchObject({ name: 'Mine', season: '2027', game: 'BIOCORE', program: 'frc' });
    expect(json['field-dimensions']).toEqual({ length: 16.541, width: 8.069 });
    expect(json['field-tags'].map((t: { ID: number }) => t.ID)).toEqual([2, 5]);
    expect(json['field-tags'][1].pose.translation).toEqual({ x: 1.234568, y: 0, z: 2 });
    expect(Object.keys(json['field-tags'][1])).toEqual(['ID', 'pose']);
    expect(text).not.toMatch(/-0[,\s]/);
  });

  it('writes one sign for each rotation', () => {
    expect(quatOf(0)).toEqual({ W: 1, X: 0, Y: 0, Z: 0 });
    expect(quatOf(180)).toEqual({ W: 0, X: 0, Y: 0, Z: 1 });
    expect(quatOf(-180)).toEqual({ W: 0, X: 0, Y: 0, Z: 1 });
    expect(quatOf(-90)).toEqual({ W: 0.707106781, X: 0, Y: 0, Z: -0.707106781 });
  });
});

describe('parseWpilibField', () => {
  const doc = (over: object) => ({ ...accepted, ...over });
  const withTag = (over: object) =>
    doc({ 'field-tags': [{ ...accepted['field-tags'][0], ...over }] });

  it('converts to the stored frame and keeps the field info', () => {
    const r = parseWpilibField(withTag({ pose: pose(3, 1, 0.5, [1, 0, 0, 0]) }));
    if (!r.ok) throw new Error(r.errors.join());
    expect(translationOf(r.fiducials[0]!.transform)).toEqual([-3, -1, 0.5]);
    expect(r.fiducials[0]).toMatchObject({ size: DEFAULT_TAG_SIZE_MM, family: TAG_FAMILY });
    expect(r.field).toEqual({ lengthM: 16.541, widthM: 8.069, season: '2027', game: 'Test' });
  });

  const reject: [string, unknown, RegExp][] = [
    ['a non-object', 3, /^file: /],
    ['missing dimensions', doc({ 'field-dimensions': undefined }), /field-dimensions/],
    ['another program', doc({ program: 'ftc' }), /"ftc" is not supported/],
    [
      'duplicate ids',
      doc({ 'field-tags': Array(2).fill(accepted['field-tags'][0]) }),
      /Tag 1: dup/,
    ],
    ['negative ids', withTag({ ID: -1 }), /field-tags\.0\.ID/],
    ['a non-unit quaternion', withTag({ pose: pose(0, 0, 0, [0, 0, 0, 0]) }), /unit quaternion/],
  ];
  it.each(reject)('rejects %s', (_name, json, message) => {
    const r = parseWpilibField(json);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join('\n')).toMatch(message);
  });
});

it('makes a safe .json file name', () => {
  expect(wpilibFileName('FRC 2026: refined/v2')).toBe('FRC 2026_ refined_v2.json');
});
