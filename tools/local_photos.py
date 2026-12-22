"""Prepare the local research views for the Vite development server."""

import json
import shutil

import pymupdf

from aerial import ROOT, photograph


def main():
    output = ROOT / "output" / "album"
    output.mkdir(exist_ok=True, parents=True)
    photograph(ROOT / "archives" / "19566.pdf").save(output / "march.png")
    with pymupdf.open(ROOT / "archives" / "ottoman.pdf") as book:
        # Photo rectangle on printed page 166. Retain its aspect and omit adjacent text.
        crop = pymupdf.Rect(111, 298.5, 480, 547.5)
        book[165].get_pixmap(matrix=pymupdf.Matrix(2, 2), clip=crop).save(output / "garden.png")
    scans = ["Beersheba_in_1917_03.jpg", "LOC-13709-00136v.jpg"]
    for image in scans:
        shutil.copyfile(ROOT / "archives" / image, output / image)
    (output / "local.json").write_text(json.dumps(["march.png", "garden.png", *scans]), encoding="utf-8")


if __name__ == "__main__":
    main()
