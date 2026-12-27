import { fieldOf, fromWpilib, toWpilib } from './fieldFrame';
import { IDENTITY4, mat3FromEuler, mat4FromRT } from './math';
import { poseFromTransform } from './pose';
import { expectMatClose } from './testUtils';

describe('WPILib 2027 frame conversion', () => {
  it('turns poses half a turn about field center', () => {
    // Stored: red half, facing the blue wall (-X). WPILib 2027: red is -X, blue is +X.
    const r = mat3FromEuler({ yawDeg: 180, pitchDeg: 0, rollDeg: 0 });
    const p = poseFromTransform(toWpilib(mat4FromRT(r, [3.60748, 3.390276, 0.889])));
    expect([p.x, p.y, p.z]).toEqual([-3.60748, -3.390276, 0.889]);
    expect(p.yawDeg).toBeCloseTo(0, 9);
  });

  it('is undone by fromWpilib for a pitched and rolled tag', () => {
    const r = mat3FromEuler({ yawDeg: 35, pitchDeg: -20, rollDeg: 5 });
    const t = mat4FromRT(r, [1, -2, 0.5]);
    const p = poseFromTransform(toWpilib(t));
    expectMatClose([p.yawDeg, p.pitchDeg, p.rollDeg], [35 - 180, -20, 5]);
    expectMatClose(fromWpilib(toWpilib(t)), t, 1e-15);
  });

  it('gives +180° yaw, not -180°, and no negative zeros', () => {
    const t = toWpilib(IDENTITY4);
    expect(poseFromTransform(t).yawDeg).toBe(180);
    expect(t.some((v) => Object.is(v, -0))).toBe(false);
  });
});

it('falls back to the default field', () => {
  expect(fieldOf({})).toEqual({ lengthM: 16.541, widthM: 8.069 });
  expect(fieldOf({ field: { lengthM: 1, widthM: 2 } })).toEqual({ lengthM: 1, widthM: 2 });
});
