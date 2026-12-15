"""Build the terminal's Arabic fallback from Vazirmatn (requires fonttools[woff])."""

from pathlib import Path
from unicodedata import decomposition

from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont


SOURCE = Path(__file__).resolve().parents[1] / "apps/desktop/src/assets/fonts"
FAMILY = "VibeHub Terminal Arabic"
POSTSCRIPT = "VibeHubTerminalArabic-Regular"


def arabic_codepoint(code):
    return (
        0x0600 <= code <= 0x06FF
        or 0x0750 <= code <= 0x077F
        or 0x0870 <= code <= 0x08FF
        or 0xFB50 <= code <= 0xFDFF
        or 0xFE70 <= code <= 0xFEFC
    )


def adjust_glyph(recording, width, cell, joins_left, joins_right):
    scale = min(1, cell / width)
    margin = (cell - width * scale) / 2
    # Keep narrow glyph bodies centered. Extend the joining stroke into the
    # neighboring cell so fractional device pixels cannot open a gap.
    overlap = cell * 0.045
    edge = min(width / 4, cell * 0.14)
    pen = TTGlyphPen(None)
    for operation, points in recording.value:
        transformed = []
        for point in points:
            if point is None:
                transformed.append(None)
                continue
            x, y = point
            target = x * scale + margin
            if joins_left:
                target -= (margin + overlap) * max(0, 1 - max(0, x) / edge)
            if joins_right:
                target += (margin + overlap) * max(0, 1 - max(0, width - x) / edge)
            transformed.append((round(target), y))
        getattr(pen, operation)(*transformed)
    return pen.glyph()


def main():
    font = TTFont(SOURCE / "Vazirmatn-Regular.woff2", recalcTimestamp=False)
    forms = {code: name for code, name in font.getBestCmap().items() if arabic_codepoint(code)}
    cell = round(font["head"].unitsPerEm * 0.6)  # JetBrains Mono's advance
    glyphs = font.getGlyphSet()
    shapes = {}
    for code, name in forms.items():
        width, _ = font["hmtx"][name]
        if not width or name in shapes:
            continue
        form = decomposition(chr(code)).partition(" ")[0]
        recording = DecomposingRecordingPen(glyphs)
        glyphs[name].draw(recording)
        shapes[name] = adjust_glyph(
            recording, width, cell,
            form in ("<initial>", "<medial>"),
            form in ("<final>", "<medial>"),
        )
    for name, glyph in shapes.items():
        font["glyf"][name] = glyph
        glyph.recalcBounds(font["glyf"])
        font["hmtx"][name] = (cell, glyph.xMin if glyph.numberOfContours else 0)
    # The relay supplies contextual glyphs as visible, fixed-width cells.
    options = subset.Options(hinting=False, name_IDs=[0, 1, 2, 3, 4, 5, 6, 13, 14])
    options.drop_tables += ["GSUB", "GPOS", "GDEF"]
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=forms)
    subsetter.subset(font)
    replacements = {1: FAMILY, 3: POSTSCRIPT, 4: FAMILY + " Regular", 6: POSTSCRIPT}
    for record in font["name"].names:
        if record.nameID in replacements:
            record.string = replacements[record.nameID]
    font.save(SOURCE / "VibeHubTerminalArabic-Regular.woff2")


if __name__ == "__main__":
    main()
