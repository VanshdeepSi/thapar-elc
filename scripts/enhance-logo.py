"""Render cleaned 4x PNG assets from the original ELC portal logo.

Requires Pillow, NumPy and OpenCV. Generated PNGs are committed, so the web
build needs no image-processing packages. No fonts or SVG assets are used.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'frontend' / 'public' / 'images'
SCALE = 4
DRAW_SCALE = SCALE * 2
PANELS = [
    ('e', (34, 32, 179, 205)),
    ('l', (194, 27, 328, 206)),
    ('c', (349, 35, 506, 209)),
]
WHITE = np.array([255., 255., 255.], dtype=np.float32)


def source_coverage(pixels, colour):
    direction = WHITE - colour
    return np.clip(
        np.sum((WHITE - pixels) * direction, axis=2) / np.sum(direction ** 2),
        0, 1,
    ).astype(np.float32)


def curved_outline(points):
    """Smooth the source C contour while retaining its sharp terminal corners."""
    points = np.asarray(points, dtype=float)
    tangents = []
    for index, current in enumerate(points):
        before = points[index - 1]
        after = points[(index + 1) % len(points)]
        incoming, outgoing = current - before, after - current
        cosine = np.dot(incoming, outgoing) / (
            np.linalg.norm(incoming) * np.linalg.norm(outgoing) + 1e-8
        )
        tangents.append((after - before) * .45 if cosine > .72 else np.zeros(2))
    outline = []
    for index, start in enumerate(points):
        following = (index + 1) % len(points)
        end = points[following]
        control_a = start + tangents[index] / 3
        control_b = end - tangents[following] / 3
        for t in np.linspace(0, 1, 16, endpoint=False):
            point = (
                (1 - t) ** 3 * start
                + 3 * (1 - t) ** 2 * t * control_a
                + 3 * (1 - t) * t ** 2 * control_b
                + t ** 3 * end
            )
            outline.append(point)
    return outline


def main():
    source = Image.open(ASSETS / 'elc-logo.png').convert('RGB')
    if source.size != (544, 291):
        raise ValueError('The original source must retain its 544 x 291 dimensions.')
    pixels = np.asarray(source, dtype=np.float32)
    navy_mask = (
        (pixels[:, :, 0] < 25) & (pixels[:, :, 1] < 60)
        & (pixels[:, :, 2] < 125) & (pixels[:, :, 2] > pixels[:, :, 1] + 25)
    )
    red_mask = (
        (pixels[:, :, 0] > 80) & (pixels[:, :, 0] > pixels[:, :, 1] + 60)
        & (pixels[:, :, 1] < 35) & (pixels[:, :, 2] < 35)
    )
    navy = np.median(pixels[navy_mask], axis=0)
    red = np.median(pixels[red_mask], axis=0)
    render_size = (source.width * DRAW_SCALE, source.height * DRAW_SCALE)
    canvas = Image.new('RGB', render_size, 'white')
    draw = ImageDraw.Draw(canvas)
    coverage = source_coverage(pixels, navy)
    coverage[210:, :] = 0

    for letter, box in PANELS:
        x1, y1, x2, y2 = box
        cropped = coverage[y1:y2, x1:x2]
        contours, _ = cv2.findContours(
            (cropped > .5).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )
        boundary = max(contours, key=cv2.contourArea)
        # The three original blue panels are quadrilaterals. Straighten their
        # compression-damaged edges using their own measured corner positions.
        corners = cv2.approxPolyDP(boundary, 3, True).reshape(-1, 2).astype(float)
        if len(corners) != 4:
            raise ValueError(f'Expected four corners for the {letter.upper()} panel.')
        corners += [x1, y1]
        draw.polygon(
            [tuple(point * DRAW_SCALE) for point in corners],
            fill=tuple(navy.astype(int)),
        )
        inside = np.zeros(cropped.shape, dtype=np.uint8)
        cv2.fillPoly(inside, [np.rint(corners - [x1, y1]).astype(np.int32)], 1)
        inside = cv2.erode(inside, np.ones((7, 7), dtype=np.uint8))
        if letter == 'c':
            smoothed = cv2.GaussianBlur(cropped, (0, 0), .75)
            smoothed = cv2.resize(smoothed, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)
            inner = cv2.resize(inside, None, fx=4, fy=4, interpolation=cv2.INTER_NEAREST)
            glyph = ((smoothed < .5) & (inner > 0)).astype(np.uint8)
            contours, _ = cv2.findContours(glyph, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            boundary = max(contours, key=cv2.contourArea)
            vertices = cv2.approxPolyDP(boundary, 2.6, True).reshape(-1, 2).astype(float)
            vertices = vertices / 4 + [x1, y1]
            draw.polygon(
                [tuple(point * DRAW_SCALE) for point in curved_outline(vertices)],
                fill='white',
            )
        else:
            # Retain the original E and L silhouettes rather than substituting
            # a typeface or introducing polygon simplification into the letters.
            glyph = cv2.GaussianBlur(1 - cropped, (0, 0), .3) * inside
            glyph = cv2.resize(
                glyph, None, fx=DRAW_SCALE, fy=DRAW_SCALE, interpolation=cv2.INTER_CUBIC
            )
            glyph = np.clip((glyph - .3) / .4, 0, 1)[:, :, None]
            scaled_box = tuple(coordinate * DRAW_SCALE for coordinate in box)
            region = np.asarray(canvas.crop(scaled_box), dtype=np.float32)
            region = region * (1 - glyph) + WHITE * glyph
            canvas.paste(
                Image.fromarray(np.rint(region).astype(np.uint8)),
                (x1 * DRAW_SCALE, y1 * DRAW_SCALE),
            )
            draw = ImageDraw.Draw(canvas)

    # Clean the original caption's ink coverage without retypesetting its text.
    caption_coverage = source_coverage(pixels, red)
    caption_coverage[:210, :] = 0
    caption_coverage = cv2.GaussianBlur(caption_coverage, (0, 0), .3)
    caption_coverage = cv2.resize(caption_coverage, render_size, interpolation=cv2.INTER_CUBIC)
    caption_coverage = np.clip((caption_coverage - .3) / .4, 0, 1)[:, :, None]
    pixels = np.asarray(canvas, dtype=np.float32)
    pixels = pixels * (1 - caption_coverage) + red * caption_coverage
    size = (source.width * SCALE, source.height * SCALE)
    logo = Image.fromarray(np.rint(pixels).astype(np.uint8)).resize(size, Image.Resampling.LANCZOS)
    logo.save(ASSETS / 'elc-logo-hires.png', optimize=True)
    # A compact version of the official blue blocks for the sticky header.
    header_crop = tuple(coordinate * SCALE for coordinate in (34, 27, 506, 209))
    logo.crop(header_crop).save(ASSETS / 'elc-header-mark.png', optimize=True)
    caption = logo.copy()
    for letter, box in PANELS:
        crop = tuple(coordinate * SCALE for coordinate in box)
        logo.crop(crop).save(ASSETS / f'elc-block-{letter}-hires.png', optimize=True)
        ImageDraw.Draw(caption).rectangle(
            (crop[0], crop[1], crop[2] - 1, crop[3] - 1), fill='white'
        )
    caption.save(ASSETS / 'elc-logo-caption-hires.png', optimize=True)
    print(f'Generated {size[0]} x {size[1]} logo and matching animated PNG panels.')


if __name__ == '__main__':
    main()
