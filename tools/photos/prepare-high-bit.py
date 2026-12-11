"""Render the two high-bit photo sources to 16-bit sRGB TIFFs for prepare.ts.

uv run --python 3.13 --with numpy --with rawpy --with OpenEXR --with tifffile \
    tools/photos/prepare-high-bit.py chart-evening DSCF5798.RAF chart.tif
uv run --python 3.13 --with numpy --with rawpy --with OpenEXR --with tifffile \
    tools/photos/prepare-high-bit.py sky toposcope_sunset_4k.exr sky.tif
"""

import argparse

import numpy as np
import OpenEXR
import rawpy
from tifffile import imwrite


def chart(source):
    with rawpy.imread(source) as raw:
        # A daylight balance preserves the warm cast on the photographed chart.
        return raw.postprocess(
            half_size=True,
            use_camera_wb=False,
            use_auto_wb=False,
            no_auto_bright=True,
            exp_shift=2.2,
            gamma=(2.4, 12.92),
            output_color=rawpy.ColorSpace.sRGB,
            output_bps=16,
        )


def sky(source):
    with OpenEXR.File(source) as hdr:
        # OpenEXR defaults to linear sRGB primaries when the file does not
        # specify chromaticities. Crop to clear sky before encoding as sRGB.
        pixels = hdr.channels()["RGBA"].pixels
        linear = np.clip(pixels[190:990, 300:1900, :3] * 0.20, 0, 1)
        encoded = np.where(
            linear <= 0.0031308,
            linear * 12.92,
            1.055 * linear ** (1 / 2.4) - 0.055,
        )
        return np.rint(encoded * 65535).astype(np.uint16)


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("photo", choices=["chart-evening", "sky"])
parser.add_argument("input")
parser.add_argument("output")
args = parser.parse_args()
render = {"chart-evening": chart, "sky": sky}[args.photo]
imwrite(args.output, render(args.input), photometric="rgb", metadata=None)
