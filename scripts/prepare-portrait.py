"""
Prepare the homepage portrait and its eye layers.

The homepage currently keeps the portrait still and uses these layers only to
blink (the eyelid layer); the irises stay where they were painted. The iris
layers and travel limits are kept so eye movement can be brought back later.

Input:  design/charan-artistic-portrait-source.jpg  (the original artwork, 2000x1482,
        on a solid black background)
Output: src/assets/profile/charan-artistic-portrait.webp   base image, background
                                                           removed, irises filled in
        src/assets/profile/eye-{left,right}-iris.webp      each iris on its own layer
        src/assets/profile/eye-{left,right}-mask.png       each eye opening (aperture)
        src/assets/profile/eye-{left,right}-lid.webp       upper eyelid, for blinking
        src/components/hero/portrait/eyes.generated.ts     coordinates for the above

How the eyes work: each iris is lifted out of the original onto its own transparent
layer. Underneath it, the base image's iris is replaced by colours diffused in from
the surrounding eye white and eyelid, so when the iris layer moves a few pixels the
gap it reveals looks like eye white, not a second iris. The iris layer is clipped by
the eye-opening mask, so it can never cross the eyelids. At rest the composite matches
the original artwork.

Edges: the artwork was painted on black, so the soft pixels along its outline are
part artwork, part black. Kept as they are, they draw a dark rim on a light page.
Each edge pixel is unmixed instead: its true colour is taken from the solid artwork
just inside the outline, and how much of that colour it holds (against black) sets
its opacity. The outline then fades straight into the page, with no dark fringe.

Repairs: the darkest paint (black hair, black strokes) is as dark as the backdrop,
so the cut-out loses some of it, and stray paint floats around the figure. After
cutting out: specks not connected to the figure are removed (splatter dots, a stray
line above the hair); the hair beside the left ear, cut away with the backdrop, is
put back from the original; and the notch between the neck and the painted left
shoulder, backdrop in the original, is painted in with the surrounding paint along a
smooth shoulder line rising to the neck (as on the T-shirt side).

Blinking: the lid layer is the skin directly above each eye opening, ending in the
upper lash line. Slid down by the height of the opening (and clipped by the same
mask) it closes the eye with the person's own eyelid; it is hidden when not blinking.

Eye geometry below was measured on the source image (pupil centroids from the darkest
pixels, then iris edge and eyelid line read off 4x crops). Re-run after editing:

    python scripts/prepare-portrait.py
"""

import json
import math
import random
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'design' / 'charan-artistic-portrait-source.jpg'
ASSETS = ROOT / 'src' / 'assets' / 'profile'
CONFIG = ROOT / 'src' / 'components' / 'hero' / 'portrait' / 'eyes.generated.ts'

# Output: crop the empty band above the hair, scale 2000 -> 1400 px wide.
# (Offsets are multiples of 10 so every coordinate maps to whole output pixels.)
CROP_TOP = 60
SCALE = 0.7

# Measured in source pixels. "left"/"right" are as seen by the viewer:
# left = the painted half, right = the photographic half.
EYES = {
    'left': {
        'center': (869.5, 642.5),
        'radius': 27.0,
        # Visible eye opening, traced along the eyelid margins (clockwise from the
        # outer corner). The iris is hidden wherever it leaves this shape.
        'aperture': [
            (816, 658), (830, 641), (847, 629), (870, 623), (892, 625), (915, 634),
            (935, 651), (942, 660), (925, 666), (900, 669), (875, 671), (850, 669),
            (830, 664),
        ],
        # Largest iris travel from rest, in source pixels.
        'max': (9.0, 4.0),
    },
    'right': {
        'center': (1145.5, 644.5),
        'radius': 26.5,
        'aperture': [
            (1079, 658), (1096, 638), (1121, 625), (1146, 621), (1171, 624), (1196, 635),
            (1216, 650), (1221, 655), (1201, 661), (1181, 667), (1153, 670), (1124, 669),
            (1099, 665),
        ],
        'max': (9.0, 4.0),
    },
}

# Background removal: the backdrop is near-black (about RGB 1,3,2). Pixels darker
# than this (brightest channel) that connect to the image border are background.
BG_THRESHOLD = 16
# Pixels within this distance (source px) of the background are treated as edge:
# a mix of the artwork and the black backdrop, unmixed by `cut_out`. Wide enough
# for the softest edges (the T-shirt fades out over ~4px).
EDGE_BAND = 5
# Edge colours darker than this (brightest channel) are too dark to unmix
# reliably (black hair): they keep the brightness ramp below as their opacity.
UNMIX_MIN = 28
EDGE_SOFT = (6, 26)


# Repairs, in source pixels, measured on 4x brightened crops of the source.
# A point well inside the figure: everything not connected to it is a stray speck.
FIGURE_SEED = (1005, 800)
# Hair beside the left ear: dark (brightness ~10-15) but not backdrop (~1-5).
EAR_HAIR = [(588, 688), (642, 688), (662, 760), (664, 836), (646, 852), (614, 834),
            (604, 790), (598, 744), (590, 712)]
EAR_HAIR_RAMP = (6, 12)  # brightness from backdrop to hair, as opacity
# The painted left shoulder: its top line runs from the paint drips (x ~550) up to
# the neck's left edge (x ~765), mirroring the slope of the T-shirt side. Only the
# backdrop inside is painted; the polygon's lower part overlaps existing paint.
SHOULDER = [(440, 1150), (480, 1136), (520, 1122), (560, 1108), (600, 1093),
            (640, 1078), (680, 1062), (715, 1048), (745, 1037), (768, 1030),
            (792, 1030), (792, 1260), (440, 1260)]
# Only blue and light paint lends its colour (not the black stroke, the neck's dark
# outline or the orange flecks): at least this bright, and bluer than red or
# nearly white.
SHOULDER_MIN_BRIGHTNESS = 90
SHOULDER_WHITE = 205
# The neck's skin (right of this x, above the collar) is not used either.
SHOULDER_NECK_X = 762
SHOULDER_COLLAR_Y = 1125


def polygon_mask(size, points, offset=(0, 0), supersample=4):
    """Antialiased polygon mask (L) of `size`, points shifted by -offset."""
    w, h = size
    big = Image.new('L', (w * supersample, h * supersample), 0)
    pts = [((x - offset[0]) * supersample, (y - offset[1]) * supersample) for x, y in points]
    ImageDraw.Draw(big).polygon(pts, fill=255)
    return big.resize((w, h), Image.LANCZOS)


def disk_alpha(size, center, radius, feather, offset=(0, 0)):
    w, h = size
    cx, cy = center[0] - offset[0], center[1] - offset[1]
    mask = Image.new('L', (w, h), 0)
    px = mask.load()
    for y in range(h):
        for x in range(w):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            a = (radius + feather - d) / feather
            px[x, y] = int(255 * min(1.0, max(0.0, a)))
    return mask


def diffuse_fill(image, fill_mask, box, iterations=500):
    """Replace pixels where fill_mask > 0 (inside box) by smoothly diffusing the
    surrounding colours inwards (Laplace fill). Modifies `image` in place."""
    x0, y0, x1, y1 = box
    region = image.crop(box)
    w, h = region.size
    src = region.load()
    mpx = fill_mask.crop(box).load()
    inside = [[mpx[x, y] > 0 for x in range(w)] for y in range(h)]
    chans = [[[float(src[x, y][c]) for x in range(w)] for y in range(h)] for c in range(3)]
    # Start the hole at the mean of its border for faster convergence.
    for c in range(3):
        ring = [chans[c][y][x] for y in range(h) for x in range(w) if not inside[y][x]]
        mean = sum(ring) / len(ring)
        for y in range(h):
            for x in range(w):
                if inside[y][x]:
                    chans[c][y][x] = mean
    cells = [(x, y) for y in range(1, h - 1) for x in range(1, w - 1) if inside[y][x]]
    for _ in range(iterations):
        for c in range(3):
            g = chans[c]
            for x, y in cells:
                g[y][x] = (g[y - 1][x] + g[y + 1][x] + g[y][x - 1] + g[y][x + 1]) * 0.25
    for x, y in cells:
        src[x, y] = tuple(int(round(chans[c][y][x])) for c in range(3))
    image.paste(region, box)


def background_mask(image):
    """255 where the pixel is backdrop: dark and connected to the image border."""
    r, g, b = image.split()
    brightest = ImageChops.lighter(r, ImageChops.lighter(g, b))
    binary = brightest.point(lambda v: 0 if v < BG_THRESHOLD else 255)
    w, h = binary.size
    seeds = [(x, 0) for x in range(0, w, 25)] + [(x, h - 1) for x in range(0, w, 25)]
    seeds += [(0, y) for y in range(0, h, 25)] + [(w - 1, y) for y in range(0, h, 25)]
    for seed in seeds:
        if binary.getpixel(seed) == 0:
            ImageDraw.floodfill(binary, seed, 128, thresh=0)
    return binary.point(lambda v: 255 if v == 128 else 0)


def cut_out(image, background):
    """The artwork on a transparent background, with its edges unmixed from black.

    Interior pixels (more than EDGE_BAND from the backdrop) stay as they are. For
    each edge pixel, F is the average colour of the interior nearby (the closest
    interior found at growing radii). Over black, an edge pixel is a * F, so its
    opacity is a = (pixel . F) / (F . F), and its colour moves towards F as a
    falls (keeping the pixel's own detail where it is nearly opaque). Backdrop
    pixels next to the artwork take F too, at zero opacity, so resizing and
    compression blend the edge with the artwork's colour, never with black.
    """
    w, h = image.size
    near = background.filter(ImageFilter.MaxFilter(2 * EDGE_BAND + 1))
    interior = ImageChops.invert(near)
    premultiplied = ImageChops.multiply(image, interior.convert('RGB'))
    radii = (3, 8, 24)
    spread = [(premultiplied.filter(ImageFilter.GaussianBlur(r)).load(), interior.filter(ImageFilter.GaussianBlur(r)).load()) for r in radii]

    # Pixels to treat: the edge band, and the backdrop just outside the artwork.
    foreground = ImageChops.invert(background)
    zone = ImageChops.multiply(near, foreground.filter(ImageFilter.MaxFilter(2 * EDGE_BAND + 5)))
    out = image.convert('RGBA')
    out.putalpha(foreground)
    src, bg, dst = image.load(), background.load(), out.load()
    lo, hi = EDGE_SOFT
    zone_bytes = zone.tobytes()
    for i in (i for i, v in enumerate(zone_bytes) if v):
        x, y = i % w, i // w
        fill = None
        for colour, weight in spread:
            m = weight[x, y]
            if m >= 8:
                c = colour[x, y]
                fill = tuple(min(255.0, v * 255.0 / m) for v in c)
                break
        if bg[x, y]:
            dst[x, y] = (*(round(v) for v in fill), 0) if fill else (255, 255, 255, 0)
            continue
        pixel = src[x, y]
        if fill is None or max(fill) < UNMIX_MIN:
            # Too dark to unmix (black hair): opacity follows brightness.
            a = min(1.0, max(0.0, (max(pixel) - lo) / (hi - lo)))
            dst[x, y] = (*pixel, round(a * 255))
            continue
        a = sum(p * f for p, f in zip(pixel, fill)) / sum(f * f for f in fill)
        a = min(1.0, max(0.0, a))
        if a < 0.004:
            dst[x, y] = (*(round(v) for v in fill), 0)
            continue
        own = [min(255.0, p / a) for p in pixel]
        colour = tuple(round(f + (o - f) * a) for f, o in zip(fill, own))
        dst[x, y] = (*colour, round(a * 255))

    # Far from the artwork the backdrop's colour never shows: make it white.
    far = ImageChops.subtract(background, zone)
    out.paste((255, 255, 255, 0), mask=far)
    # A touch of smoothing on the opacity only, against jagged JPEG edges.
    alpha = out.getchannel('A').filter(ImageFilter.GaussianBlur(0.5))
    alpha = ImageChops.multiply(alpha, foreground.filter(ImageFilter.MaxFilter(3)))
    out.putalpha(alpha)
    return out


def remove_specks(portrait):
    """Clears everything not connected to the figure (FIGURE_SEED)."""
    alpha = portrait.getchannel('A')
    solid = alpha.point(lambda v: 255 if v > 8 else 0).filter(ImageFilter.MaxFilter(3))
    ImageDraw.floodfill(solid, FIGURE_SEED, 128, thresh=0)
    figure = solid.point(lambda v: 255 if v == 128 else 0)
    portrait.putalpha(ImageChops.multiply(alpha, figure))


def restore_ear_hair(portrait, original):
    """Puts back the hair beside the left ear, with its strands' own edges."""
    region = polygon_mask(original.size, EAR_HAIR).filter(ImageFilter.GaussianBlur(2))
    r, g, b = original.split()
    lo, hi = EAR_HAIR_RAMP
    hair = ImageChops.lighter(r, ImageChops.lighter(g, b)).point(
        lambda v: int(255 * min(1.0, max(0.0, (v - lo) / (hi - lo)))))
    hair = ImageChops.multiply(hair, region).filter(ImageFilter.GaussianBlur(0.6))
    alpha = portrait.getchannel('A')
    # Where the hair was missing, take the original's colour.
    missing = ImageChops.subtract(hair, alpha)
    rgb = Image.composite(original, portrait.convert('RGB'), missing.point(lambda v: 255 if v else 0))
    restored = rgb.convert('RGBA')
    restored.putalpha(ImageChops.lighter(alpha, hair))
    portrait.paste(restored, (0, 0))


def paint_shoulder(portrait):
    """Paints the backdrop inside SHOULDER with the paint around it.

    Colour is a smooth (Laplace) fill from the light and blue shoulder paint
    around the notch, solved on a quarter-size grid and scaled up, with a faint
    streaked texture along the shoulder so it reads as brushwork. The neck's
    skin is not used, so the shoulder does not pick up its colour. The new top
    edge is antialiased.
    """
    xs = [p[0] for p in SHOULDER]
    ys = [p[1] for p in SHOULDER]
    pad, cell = 80, 4
    box = (min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad)
    w, h = box[2] - box[0], box[3] - box[1]
    region = portrait.crop(box)
    rgb, alpha = region.convert('RGB'), region.getchannel('A')
    shape = polygon_mask((w, h), SHOULDER, offset=box[:2]).filter(ImageFilter.GaussianBlur(0.8))

    # Paint that may lend its colour: opaque, light enough, left of the neck.
    r, g, b = rgb.split()
    bright = ImageChops.lighter(r, ImageChops.lighter(g, b))
    source = ImageChops.multiply(alpha.point(lambda v: 255 if v == 255 else 0),
                                 bright.point(lambda v: 255 if v >= SHOULDER_MIN_BRIGHTNESS else 0))
    bluish = ImageChops.subtract(b, r).point(lambda v: 255 if v > 12 else 0)
    whitish = ImageChops.darker(r, ImageChops.darker(g, b)).point(lambda v: 255 if v >= SHOULDER_WHITE else 0)
    source = ImageChops.multiply(source, ImageChops.lighter(bluish, whitish))
    source = ImageChops.multiply(source, ImageChops.invert(shape.point(lambda v: 255 if v else 0)))
    ImageDraw.Draw(source).rectangle((SHOULDER_NECK_X - box[0], 0, w, SHOULDER_COLLAR_Y - box[1]), fill=0)

    # Quarter-size grid: cells mostly covered by source paint are fixed at its
    # mean colour; the rest are solved so colour varies smoothly between them.
    gw, gh = w // cell, h // cell
    src_px, rgb_px = source.load(), rgb.load()
    grid, fixed = [], []
    for gy in range(gh):
        for gx in range(gw):
            total, acc = 0, [0, 0, 0]
            for y in range(gy * cell, gy * cell + cell):
                for x in range(gx * cell, gx * cell + cell):
                    if src_px[x, y]:
                        total += 1
                        c = rgb_px[x, y]
                        acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2]
            is_fixed = total >= cell * cell // 2
            fixed.append(is_fixed)
            grid.append([v / total for v in acc] if is_fixed else None)
    known = [c for c in grid if c]
    mean = [sum(c[i] for c in known) / len(known) for i in range(3)]
    grid = [c if c else list(mean) for c in grid]
    free = [i for i, f in enumerate(fixed) if not f]
    for _ in range(300):  # successive over-relaxation
        for i in free:
            gx, gy = i % gw, i // gw
            nbrs = []
            if gx > 0: nbrs.append(grid[i - 1])
            if gx < gw - 1: nbrs.append(grid[i + 1])
            if gy > 0: nbrs.append(grid[i - gw])
            if gy < gh - 1: nbrs.append(grid[i + gw])
            c = grid[i]
            for k in range(3):
                avg = sum(n[k] for n in nbrs) / len(nbrs)
                c[k] += 1.8 * (avg - c[k])
    coarse = Image.new('RGB', (gw, gh))
    coarse.putdata([tuple(max(0, min(255, round(v))) for v in c) for c in grid])
    fill = coarse.resize((gw * cell, gh * cell), Image.BICUBIC).crop((0, 0, w, h))

    # Streaks along the shoulder line (rising towards the neck, ~22 degrees).
    rng = random.Random(7)
    small = Image.new('L', (max(2, w // 26), max(2, h // 2)))
    small.putdata([rng.randrange(256) for _ in range(small.size[0] * small.size[1])])
    streaks = small.resize((w * 2, h * 2), Image.BICUBIC).rotate(22, resample=Image.BICUBIC)
    streaks = streaks.crop((w // 2, h // 2, w // 2 + w, h // 2 + h)).filter(ImageFilter.GaussianBlur(1.2))

    px, ap, sp, tp, fp = rgb.load(), alpha.load(), shape.load(), streaks.load(), fill.load()
    for y in range(h):
        for x in range(w):
            cover = sp[x, y] / 255.0
            if cover <= 0 or ap[x, y] == 255:
                continue
            shade = 1.0 + 0.08 * (tp[x, y] - 128) / 128.0
            paint = [min(255.0, v * shade) for v in fp[x, y]]
            own = ap[x, y] / 255.0
            # Existing soft edges sit on top of the new paint.
            px[x, y] = tuple(round(px[x, y][i] * own + paint[i] * (1 - own)) for i in range(3))
            ap[x, y] = round(255 * max(own, cover))
    region = rgb.convert('RGBA')
    region.putalpha(alpha)
    portrait.paste(region, box[:2])


def to_output(value):
    return value * SCALE


def main():
    source = Image.open(SOURCE).convert('RGB')
    sw, sh = source.size
    base = source.copy()
    config = {'width': 0, 'height': 0, 'eyes': {}}
    ASSETS.mkdir(parents=True, exist_ok=True)

    for name, eye in EYES.items():
        cx, cy = eye['center']
        r = eye['radius']
        mx, my = eye['max']
        xs = [p[0] for p in eye['aperture']]
        ys = [p[1] for p in eye['aperture']]
        margin = 10
        # Layer box in source pixels, snapped to multiples of 10.
        bx0 = int(math.floor((min(xs) - margin) / 10) * 10)
        # Room above the opening for the iris top under the lid and for the eyelid
        # skin that slides down over the eye when it blinks.
        aperture_height = max(ys) - min(ys)
        by0 = int(math.floor((min(ys) - aperture_height - margin) / 10) * 10)
        bx1 = int(math.ceil((max(xs) + margin) / 10) * 10)
        by1 = int(math.ceil((max(ys) + margin) / 10) * 10)
        box = (bx0, by0, bx1, by1)
        size = (bx1 - bx0, by1 - by0)

        aperture = polygon_mask(size, eye['aperture'], offset=(bx0, by0))
        iris = disk_alpha(size, (cx, cy), r + 1.0, 1.5, offset=(bx0, by0))

        # 1. Iris layer: the original iris pixels, nothing else.
        layer = source.crop(box).convert('RGBA')
        layer.putalpha(iris)

        # 2. Base: fill the iris (inside the opening) with diffused eye colours.
        hole = ImageChops.multiply(disk_alpha(size, (cx, cy), r + 2.5, 0.01, offset=(bx0, by0)), aperture)
        full_hole = Image.new('L', (sw, sh), 0)
        full_hole.paste(hole.point(lambda v: 255 if v > 8 else 0), (bx0, by0))
        diffuse_fill(base, full_hole, (bx0 - 4, by0 - 4, bx1 + 4, by1 + 4))

        # Output scale.
        ow, oh = int(round(size[0] * SCALE)), int(round(size[1] * SCALE))
        layer.resize((ow, oh), Image.LANCZOS).save(ASSETS / f'eye-{name}-iris.webp', lossless=True)

        # 3. Mask: white, with the eye opening as its alpha (CSS masks use alpha).
        soft = aperture.filter(ImageFilter.GaussianBlur(0.6)).resize((ow, oh), Image.LANCZOS)
        mask = Image.new('RGBA', (ow, oh), (255, 255, 255, 0))
        mask.putalpha(soft)
        mask.save(ASSETS / f'eye-{name}-mask.png', optimize=True)

        # 4. Lid: everything in the box except the opening (from the original).
        lid = source.crop(box).convert('RGBA')
        lid.putalpha(ImageChops.invert(aperture))
        lid.resize((ow, oh), Image.LANCZOS).save(ASSETS / f'eye-{name}-lid.webp', quality=92, method=6)

        config['eyes'][name] = {
            'box': {'x': to_output(bx0), 'y': to_output(by0 - CROP_TOP), 'width': ow, 'height': oh},
            'center': {'x': round(to_output(cx), 2), 'y': round(to_output(cy - CROP_TOP), 2)},
            'irisRadius': round(to_output(r), 2),
            'maxOffset': {'x': round(to_output(mx), 2), 'y': round(to_output(my), 2)},
            # How far the lid slides down to close the eye.
            'blinkTravel': round(to_output(aperture_height + 3), 2),
        }

    portrait = cut_out(base, background_mask(source))
    remove_specks(portrait)
    restore_ear_hair(portrait, base)
    paint_shoulder(portrait)
    portrait = portrait.crop((0, CROP_TOP, sw, sh))
    out_w, out_h = int(round(sw * SCALE)), int(round((sh - CROP_TOP) * SCALE))
    portrait = portrait.resize((out_w, out_h), Image.LANCZOS)
    portrait.save(ASSETS / 'charan-artistic-portrait.webp', quality=90, method=6)
    config['width'], config['height'] = out_w, out_h

    CONFIG.parent.mkdir(parents=True, exist_ok=True)
    CONFIG.write_text(
        '// GENERATED by scripts/prepare-portrait.py. Do not edit by hand: change the\n'
        '// measurements in that script and re-run it.\n'
        '//\n'
        '// All values are pixels of charan-artistic-portrait.webp (its intrinsic size).\n'
        '// box: where each eye layer sits; center/irisRadius: the iris at rest;\n'
        '// maxOffset: the furthest the iris may travel from rest on each axis;\n'
        '// blinkTravel: how far the eyelid layer slides down to close the eye.\n\n'
        f'export const PORTRAIT_EYES = {json.dumps(config, indent=2)} as const;\n',
        encoding='utf-8',
    )
    print(json.dumps(config, indent=2))


if __name__ == '__main__':
    main()
