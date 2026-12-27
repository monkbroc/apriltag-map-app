# Field map format and coordinates

The app shows and exports AprilTag maps in the **WPILib 2027 field JSON** format, which
PhotonVision takes as a custom field layout. It can also export Limelight `.fmap` files, and
imports both.

References:

- [WPILib `fields` README](https://github.com/wpilibsuite/allwpilib/blob/main/fields/README.md) (format and coordinates)
- [allwpilib#9590](https://github.com/wpilibsuite/allwpilib/pull/9590) (the 2027 coordinate change)
- [2026-rebuilt-welded.json](https://github.com/wpilibsuite/allwpilib/blob/main/fields/src/main/native/resources/org/wpilib/fields/frc/2026-rebuilt-welded.json) (example)
- [Limelight `.fmap` specification](https://docs.limelightvision.io/docs/docs-limelight/pipeline-apriltag/apriltag-map-specification)

## WPILib 2027 field JSON

```json
{
  "name": "Two-tag test layout",
  "season": "2027",
  "game": "Test",
  "program": "frc",
  "field-dimensions": { "length": 16.541, "width": 8.069 },
  "field-tags": [
    {
      "ID": 1,
      "pose": {
        "translation": { "x": 0, "y": 0, "z": 1 },
        "rotation": { "quaternion": { "W": 1, "X": 0, "Y": 0, "Z": 0 } }
      }
    }
  ]
}
```

- Lengths are in meters. The pose is the center of the tag.
- `season` and `game` are labels. The app keeps those of an imported file and otherwise writes
  `2027` and `BIOCORE`.
- Tag size is not in the format. Set it in PhotonVision. Imported tags get the app's default size
  (165.1 mm).
- `field-image` is optional. The app ignores it on import and does not write it.

## Coordinates (2027)

- The origin is the center of the field, on the floor.
- +X points toward the **blue** alliance wall, +Y to the left when facing +X, and +Z up.
- A tag with zero rotation is upright and faces +X. Positive yaw is counterclockwise from above.

The map, tag table, tag editor and reference poses in the app all use these coordinates.

## Compared with the other formats

|              | WPILib 2027                    | WPILib 2026 and earlier       | Limelight `.fmap`                           |
| ------------ | ------------------------------ | ----------------------------- | ------------------------------------------- |
| Tag list     | `field-tags[]`, `ID`           | `tags[]`, `ID`                | `fiducials[]`, `id`                         |
| Field size   | `field-dimensions`             | `field`                       | none                                        |
| Labels       | `name`, `season`, `game`, etc. | none                          | `type`                                      |
| Rotation     | quaternion `W X Y Z`           | quaternion `W X Y Z`          | 3×3 matrix inside a row-major 4×4 transform |
| Tag size     | none                           | none                          | `size` in millimeters, per tag              |
| Origin       | field center                   | blue corner                   | field center                                |
| +X direction | toward blue                    | away from blue                | toward red                                  |
| In the app   | import, export, JSON view      | import rejected with a reason | import, export                              |

For a field of length L and width W:

- From WPILib 2026: `x = L/2 − x₂₀₂₆`, `y = W/2 − y₂₀₂₆`, `z` unchanged, yaw + 180°.
- From `.fmap`: `x = −x`, `y = −y`, `z` unchanged, yaw + 180°.

The full rotation rule is to premultiply by a half turn about field Z, which also covers pitched
and rolled tags: `(W, X, Y, Z) → (−Z, −Y, X, W)`.

## In the code

Saved tag sets keep their poses in the `.fmap` frame, so sets saved by earlier versions of the app
stay valid with no migration. [`src/core/fieldFrame.ts`](../src/core/fieldFrame.ts) converts at the
edges: the screens and [`src/core/wpilib`](../src/core/wpilib/index.ts) use the 2027 frame, and
[`src/core/fmap`](../src/core/fmap/index.ts) writes the stored frame as is.
