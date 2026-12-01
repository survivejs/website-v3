"""Reproduce the SurviveJS Newsreader Regular webfont from the offline 18pt TTF.

Usage: python3 scripts/subset-newsreader.py SOURCE.ttf assets/fonts/newsreader
The shipped asset was built with fonttools 4.68.0 and brotli 1.2.1.
Source: https://fonts.gstatic.com/s/newsreader/v26/cY9qfjOCX1hbuyalUrK49dLac06G1ZGsZBt4BCzBDXXD9JVF438weI_ADA.ttf
Point the @font-face rule in site/styles.css at the printed filename.
Distribute the result alongside the Newsreader OFL.txt.
"""

import argparse
from collections import defaultdict
from hashlib import sha256
from io import BytesIO
from pathlib import Path

from fontTools import subset
from fontTools.otlLib.builder import buildPairPosClassesSubtable, buildValue
from fontTools.ttLib import TTFont
from fontTools.ttLib.woff2 import WOFF2FlavorData

SOURCE_SHA256 = "6e220f61b426d74ae73fb2c01e8aacbe94408edd3c28d2c371f8a61f1edaeec4"

# The published Latin webfont, plus the Central European letters used in the
# site's prose, their case partners, and combining caron for decomposed text.
UNICODES = """
0020-007E 00A0-00FF 0106-0107 010C-010D 011A-011B 0131 0141-0144 0152-0153
0158-0159 015E-0161 016E-016F 017D-017E 02BC 02C6 02DA 02DC 0300-0301
0303-0304 0308-0309 030C 0323 2013-2014 2018-201A 201C-201E 2022 2026
2032-2033 2039-203A 2044 20AC 2122 2212 2215
"""


def kerning_matrix(subtables, glyphs):
    """Expand first-matching OpenType pair adjustments, including explicit zeros."""
    pairs = {}
    for table in subtables:
        if (table.ValueFormat1, table.ValueFormat2) != (4, 0):
            raise ValueError("Expected horizontal advance on the first glyph only")
        if table.Format == 1:  # Explicit glyph pairs.
            for left, pair_set in zip(table.Coverage.glyphs, table.PairSet):
                for pair in pair_set.PairValueRecord:
                    pairs.setdefault((left, pair.SecondGlyph), pair.Value1.XAdvance)
        elif table.Format == 2:  # Unlisted glyphs belong to class zero.
            for left in table.Coverage.glyphs:
                row = table.Class1Record[table.ClassDef1.classDefs.get(left, 0)]
                for right in glyphs:
                    column = table.ClassDef2.classDefs.get(right, 0)
                    pairs.setdefault((left, right), row.Class2Record[column].Value1.XAdvance)
        else:
            raise ValueError(f"Unsupported pair positioning format {table.Format}")
    return [tuple(pairs.get((left, right), 0) for right in glyphs) for left in glyphs]


def glyph_classes(glyphs, adjustments):
    groups = defaultdict(list)
    for glyph, values in zip(glyphs, adjustments):
        if any(values):
            groups[values].append(glyph)
    return groups


def compact_kerning(font):
    layout = font["GPOS"].table
    features = [entry.Feature for entry in layout.FeatureList.FeatureRecord if entry.FeatureTag == "kern"]
    if len(features) != 1 or len(features[0].LookupListIndex) != 1:
        raise ValueError("Expected a single kerning lookup")
    lookup = layout.LookupList.Lookup[features[0].LookupListIndex[0]]
    if lookup.LookupType != 9 or any(table.ExtensionLookupType != 2 for table in lookup.SubTable):
        raise ValueError("Expected pair positioning in an extension lookup")

    glyphs = font.getGlyphOrder()
    glyph_ids = font.getReverseGlyphMap()
    original = kerning_matrix([table.ExtSubTable for table in lookup.SubTable], glyphs)
    left_classes = glyph_classes(glyphs, original)
    right_classes = glyph_classes(glyphs, zip(*original))
    adjustments = {}
    for row, left in left_classes.items():
        for right in right_classes.values():
            advance = row[glyph_ids[right[0]]]
            if advance:
                adjustments[tuple(left), tuple(right)] = (buildValue({"XAdvance": advance}), None)

    table = buildPairPosClassesSubtable(adjustments, glyph_ids, valueFormat1=4, valueFormat2=0)
    if kerning_matrix([table], glyphs) != original:
        raise ValueError("Compaction changed a kerning pair")
    lookup.LookupType = 2
    lookup.SubTable = [table]
    lookup.SubTableCount = 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output_directory", type=Path)
    args = parser.parse_args()
    data = args.source.read_bytes()
    if sha256(data).hexdigest() != SOURCE_SHA256:
        parser.error("Source SHA-256 differs from the documented static Newsreader 18pt TTF")
    font = TTFont(BytesIO(data), recalcTimestamp=False)
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.glyph_names = True
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=subset.parse_unicodes(UNICODES))
    subsetter.subset(font)
    compact_kerning(font)
    font.flavor = "woff2"
    font.flavorData = WOFF2FlavorData(transformedTables={"glyf", "loca", "hmtx"})
    output = BytesIO()
    font.save(output)
    result = output.getvalue()
    fingerprint = sha256(result).hexdigest()[:10]
    path = args.output_directory / f"latin-regular-opsz18-{fingerprint}.woff2"
    path.write_bytes(result)
    print(path)


if __name__ == "__main__":
    main()
