# Independent worked examples for the optics model (GOAL 03).
# Written separately from lib/domain/optics/eyeModel.ts: uses the Gaussian
# imaging equation n'/z' - n/z = F (Arizona slides) with image *distances*,
# and solves the spectacle lens as a separate imaging step (its image becomes
# the eye's object), instead of the step-along vergence used in the app.
import json, math, sys
F, NP, PF, PB = 59.94, 1.336, 1.595, 1.908   # D, -, mm, mm (Gullstrand-LeGrand cardinal points)

def image_distance_mm(obj_from_vertex_m, extra_power=0.0):
    """Image position behind the corneal vertex in mm, for an object in front of it."""
    power = F + extra_power
    if obj_from_vertex_m is None:
        z = -math.inf
    else:
        z = -(obj_from_vertex_m + PF / 1000)       # object distance from P (negative = in front)
    lhs = 0 if math.isinf(z) else 1 / z            # n/z with n = 1
    zp = NP / (power + lhs)                        # n'/z' = F + n/z
    return PB + zp * 1000

def with_spectacle(obj_m, lens_d, vertex_mm, accom=0.0):
    # Image formed by the thin spectacle lens (in air): 1/z' - 1/z = P
    z = -math.inf if obj_m is None else -(obj_m - vertex_mm / 1000)
    zi = 1 / (lens_d + (0 if math.isinf(z) else 1 / z)) if (lens_d + (0 if math.isinf(z) else 1 / z)) != 0 else math.inf
    # that image sits zi metres from the lens; convert to distance in front of the corneal vertex
    obj_for_eye = vertex_mm / 1000 - zi          # positive = in front of vertex (virtual image for minus lens)
    return image_distance_mm(obj_for_eye, accom)

def refraction(al_mm, vertex_mm=12):
    # far point: the object whose image falls on the retina (unaccommodated)
    zp = (al_mm - PB) / 1000
    z = 1 / (NP / zp - F)                          # from n'/z' - 1/z = F
    K = 1 / z                                      # ocular refraction at P
    far_from_vertex = -z - PF / 1000
    # spectacle lens must image infinity at the far point: focal length = distance lens->far point
    lens_to_far = far_from_vertex - vertex_mm / 1000
    spect = -1 / lens_to_far
    return K, spect

cases = []
for al in (24.197, 25.197, 23.197, 26.5, 22.0):
    K, sp = refraction(al)
    cases.append({"id": f"refraction-AL{al}", "axialLengthMm": al, "vertexMm": 12, "ocularD": round(K, 4), "spectacleD": round(sp, 4)})
img = []
for (al, obj, acc) in ((24.197, None, 0), (24.197, 0.4, 0), (24.197, 0.4, 2.49), (25.197, None, 0), (23.197, 1.0, 1.0)):
    img.append({"id": f"image-AL{al}-obj{obj}-A{acc}", "axialLengthMm": al, "objectDistanceM": obj, "accommodationD": acc, "imageFromVertexMm": round(image_distance_mm(obj, acc), 4)})
corr = []
for (al, obj, lens, v) in ((25.197, None, -2.6670, 12), (23.197, None, 2.7120, 12), (25.197, 0.5, -2.6670, 12)):
    corr.append({"id": f"corrected-AL{al}-obj{obj}-L{lens}", "axialLengthMm": al, "objectDistanceM": obj, "lensPowerD": lens, "vertexMm": v, "imageFromVertexMm": round(with_spectacle(obj, lens, v), 4)})
out = {"model": "Gullstrand-LeGrand cardinal points", "tolerance": {"D": 0.01, "mm": 0.01}, "refraction": cases, "image": img, "corrected": corr}
json.dump(out, open(sys.argv[1], "w"), indent=2)
for group in ("refraction", "image", "corrected"):
    for c in out[group]: print(group, c)
