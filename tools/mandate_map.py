"""Rebuild the matched block samples and tabulate the readings in docs/mandate-map.md."""

import csv
import json
from io import BytesIO
from pathlib import Path

import numpy as np
import pymupdf
from PIL import Image, ImageDraw, ImageFont

import aerial


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".scratch/mandate-map/comparison"
ROWS = "ABCDEF"
READINGS = {
    "1917_sheet": ("0000", "0110", "1110", "1111", "1111", "1111"),
    "palestine_sheets": ("111?", "1111", "1111", "1111", "1111", "1111"),
    "1948_photo": ("1111", "1111", "1111", "1111", "1111", "1111"),
    "by_1918_hatching": ("1000", "0110", "1110", "1111", "1111", "1111"),
}


def strips(pdf, *refs):
    parts = [Image.open(BytesIO(pdf.extract_image(ref)["image"])) for ref in refs]
    image = Image.new("RGB", (parts[0].width, sum(p.height for p in parts)))
    y = 0
    for part in parts:
        image.paste(part, (0, y))
        y += part.height
    return image


def palestine(pdf):
    image = Image.new("RGB", (1345, 777), "white")
    image.paste(strips(pdf, 408).crop((0, 0, 695, 777)))
    east = strips(pdf, 410).crop((0, 53, 685, 716))
    image.paste(east.resize((650, 630)), (695, 70))
    return image


def register(image, garden, angle, pitch):
    radians = np.deg2rad(angle)
    c, s = np.cos(radians), np.sin(radians)
    step = np.array([[c, -s], [s, c]]) @ np.diag(pitch) / 80
    origin = garden - step @ [40, 360]
    return image.transform(
        (400, 480), Image.Transform.AFFINE, np.column_stack((step, origin)).ravel(),
        resample=Image.Resampling.BICUBIC, fillcolor="white",
    )


def panels(pdf):
    yield "June 1917 sheet", register(
        Image.open(ROOT / "archives/survey.jpg"), (1532, 1798), 34, (80, 82)
    )
    yield "Survey of Palestine, published 1930", register(
        palestine(pdf), (523, 370), 37, (77, 77)
    )
    yield "Aerial labeled 1948, p. 40", register(
        strips(pdf, 503, 506, 505), (422, 457), 176, (54, 57)
    )
    yield "Aerial 5093, 1945, p. 39", register(
        strips(pdf, 498, 497, 496, 495), (965, 615), 37, (30, 30)
    )
    yield "Construction periods, p. 28", register(
        strips(pdf, 420, 419, 418), (703, 625), 38, (61, 61)
    )


def march_photo():
    photo = aerial.photograph(ROOT / "archives/19566.pdf")
    roads = json.loads((ROOT / "data/town.json").read_text(encoding="utf-8"))["roads"]
    transform = aerial.fit({r["id"]: r["points"] for r in roads})
    draw = ImageDraw.Draw(photo)
    angle = np.deg2rad(34)
    c, s = np.cos(angle), np.sin(angle)
    for row, letter in enumerate(ROWS):
        for col in range(1, 5):
            xy = [1532, 1798] + np.array([[c, -s], [s, c]]) @ [80 * col, 82 * (row - 4)]
            u, v, w = transform @ [*xy, 1]
            draw.text((u / w, v / w), f"{letter}{col}", anchor="mm", fill="yellow",
                      font=ImageFont.load_default(15), stroke_width=2, stroke_fill="black")
    photo.save(OUT / "march-1917.png")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with (OUT / "cells.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(["cell", *READINGS])
        for row, letter in enumerate(ROWS):
            for col in range(4):
                writer.writerow([f"{letter}{col + 1}", *(r[row][col] for r in READINGS.values())])
    for source, rows in READINGS.items():
        print(source, "ABC", "".join(rows[:3]).count("1"), "DEF", "".join(rows[3:]).count("1"),
              "unresolved", "".join(rows).count("?"))
    with pymupdf.open(ROOT / "archives/19566.pdf") as pdf:
        for i, (title, panel) in enumerate(panels(pdf)):
            frame = Image.new("RGB", (448, 560), "white")
            frame.paste(panel, (28, 64))
            draw = ImageDraw.Draw(frame)
            draw.text((28, 9), title, font=ImageFont.load_default(20), fill="black")
            for col in range(1, 5):
                draw.text((68 + col * 80, 49), str(col), anchor="mm", fill="black",
                          font=ImageFont.load_default(16))
            for row, letter in enumerate(ROWS):
                draw.text((14, 104 + row * 80), letter, anchor="mm", fill="black",
                          font=ImageFont.load_default(16))
            draw.rectangle((108, 64, 427, 543), outline="#bf3e18", width=2)
            draw.line((108, 304, 427, 304), fill="#bf3e18", width=2)
            frame.save(OUT / f"panel-{i + 1}.png")
    march_photo()


if __name__ == "__main__":
    main()
