"""Build the site's WOFF2 files with fonttools[woff] 4.69.1.

Download the named TTFs from https://github.com/google/fonts/tree/main/ofl/
(newsreader and ibmplexsans) into one directory, then run:
    python3 scripts/subset-fonts.py SOURCE_DIRECTORY
Keep each family's OFL.txt and update the filenames in site/styles.css.
"""

import argparse
from hashlib import sha256
from io import BytesIO
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONTS = [
    ("Newsreader[opsz,wght].ttf", "newsreader/latin-regular", {"wght": 400},
     "8a08d13f8a6c0d51be379a60af84f945f65369a67e509ee3c3bdcc421254d7c1"),
    ("IBMPlexSans[wdth,wght].ttf", "ibm-plex-sans/latin-normal", {"wdth": 100},
     "3b031aa4216174205bd8471f88a49b91f093169e9e87bd5262242bc5967fe2e3"),
    ("IBMPlexSans-Italic[wdth,wght].ttf", "ibm-plex-sans/latin-italic", {"wdth": 100},
     "0b94c5e981993764db32bf9c610ecc60cbd34ad77ec2f10ba03c64ab75124d8e"),
]

# Latin, the Central European letters used in the site's prose, and punctuation.
UNICODES = """
0020-007E 00A0-00FF 0106-0107 010C-010D 011A-011B 0131 0141-0144 0152-0153
0158-0159 015E-0161 016E-016F 017D-017E 02BC 02C6 02DA 02DC 0300-0301
0303-0304 0308-0309 030C 0323 2013-2014 2018-201A 201C-201E 2022 2026
2032-2033 2039-203A 2044 20AC 2122 2190-2193 2212 2215 2248
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    args = parser.parse_args()
    assets = Path(__file__).resolve().parents[1] / "assets/fonts"
    for filename, stem, axes, digest in FONTS:
        data = (args.source / filename).read_bytes()
        if sha256(data).hexdigest() != digest:
            parser.error(f"Unexpected SHA-256 for {filename}")
        font = TTFont(BytesIO(data), recalcTimestamp=False)
        options = subset.Options()
        options.layout_features.append("tnum")
        subsetter = subset.Subsetter(options=options)
        subsetter.populate(unicodes=subset.parse_unicodes(UNICODES))
        subsetter.subset(font)
        instantiateVariableFont(font, axes, inplace=True)
        # The IBM license reserves "Plex" for the original fonts.
        if "wdth" in axes:
            for record in font["name"].names:
                if record.nameID in (1, 3, 4, 6, 16, 25):
                    name = record.toUnicode().replace("IBM Plex Sans", "SurviveJS Sans")
                    record.string = name.replace("IBMPlexSans", "SurviveJSSans").encode(record.getEncoding())
        font.flavor = "woff2"
        output = BytesIO()
        font.save(output)
        result = output.getvalue()
        fingerprint = sha256(result).hexdigest()[:10]
        path = assets / f"{stem}-{fingerprint}.woff2"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(result)
        print(path)


if __name__ == "__main__":
    main()
