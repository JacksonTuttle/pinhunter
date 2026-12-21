"""Refresh sites where the general basemap predates visible course features."""

import argparse
import json
from pathlib import Path

import numpy as np
import rasterio
import requests
from course_maps import CACHE, project
from PIL import Image
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
from rasterio.vrt import WarpedVRT

# USDA NAIP, 2025 Nebraska, via the public Planetary Computer STAC collection.
ITEMS = {
    "1550000596": [
        "ne_m_4209644_ne_14_030_20250925",
        "ne_m_4209636_se_14_030_20250925",
    ],
    "1576864104": [
        "ne_m_4110053_nw_14_030_20250819",
        "ne_m_4110052_ne_14_030_20250819",
    ],
    "1350301893": ["ne_m_4210004_se_14_030_20250814"],
}
COURSES = {
    "quarry-oaks": ["ne_m_4109662_se_14_030_20250915"],
    "river-wilds": ["ne_m_4109631_ne_14_030_20250915"],
    "indian-creek": ["ne_m_4109647_sw_14_030_20250926"],
    "tiburon": [
        "ne_m_4109655_sw_14_030_20250926",
        "ne_m_4109655_se_14_030_20250926",
    ],
    "eagle-run": ["ne_m_4109648_sw_14_030_20250913"],
    "stone-creek": [
        "ne_m_4109647_se_14_030_20250926",
        "ne_m_4109647_ne_14_030_20250926",
    ],
    "willow-lakes": [
        "ne_m_4109557_nw_15_030_20250913",
        "ne_m_4109557_ne_15_030_20250913",
        "ne_m_4109549_sw_15_030_20250913",
        "ne_m_4109549_se_15_030_20250913",
    ],
    "benson-park": ["ne_m_4109648_se_14_030_20250913"],
    "bay-hills": ["ne_m_4109557_sw_15_030_20250913"],
    "ashland": [
        "ne_m_4109661_se_14_030_20250915",
        "ne_m_4009605_ne_14_030_20250915",
    ],
}
API = "https://planetarycomputer.microsoft.com/api"


def refresh(site, items, bounds, size=2048):
    transform = from_bounds(*bounds, size, size)
    pixels = np.zeros((3, size, size), dtype=np.uint8)
    for item in items:
        response = requests.get(
            f"{API}/stac/v1/collections/naip/items/{item}", timeout=30
        )
        response.raise_for_status()
        url = response.json()["assets"]["image"]["href"]
        response = requests.get(f"{API}/sas/v1/sign", params={"href": url}, timeout=30)
        response.raise_for_status()
        with (
            rasterio.open(response.json()["href"]) as src,
            WarpedVRT(
                src,
                crs="EPSG:3857",
                transform=transform,
                width=size,
                height=size,
                resampling=Resampling.bilinear,
            ) as vrt,
        ):
            rgb = vrt.read((1, 2, 3))
            mask = rgb.any(axis=0)
            pixels[:, mask] = rgb[:, mask]
        print(item, flush=True)
    if not pixels.any(axis=0).all():
        raise ValueError("Incomplete image mosaic")
    Image.fromarray(pixels.transpose(1, 2, 0)).save(
        CACHE / (site + "-naip.jpg"), quality=94
    )


def course_bounds(slug):
    area = json.loads(Path(f"assets/course/{slug}.json").read_text())["area"]
    west, north = project(area["west"], area["north"])
    east, south = project(
        area["west"] + area["longitude"], area["north"] - area["latitude"]
    )
    return west, south, east, north


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--playable", action="store_true", help="Build 4096 px course photos"
    )
    playable = parser.parse_args().playable
    CACHE.mkdir(parents=True, exist_ok=True)
    frames = (
        {slug: course_bounds(slug) for slug in COURSES}
        if playable
        else json.loads((CACHE / "boxes.json").read_text())
    )
    failed = []
    with rasterio.Env(
        CPL_VSIL_CURL_USE_HEAD="NO",
        GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
        GDAL_HTTP_TIMEOUT=45,
        GDAL_HTTP_MAX_RETRY=2,
    ):
        for key, items in (COURSES if playable else ITEMS).items():
            if key not in frames:
                continue
            try:
                photo = CACHE / (key + "-naip.jpg")
                if not photo.exists():
                    refresh(key, items, frames[key], 4096 if playable else 2048)
                if playable:
                    with Image.open(photo) as image:
                        image.save(CACHE / (key + ".jpg"), quality=85, optimize=True)
            except (
                OSError,
                requests.RequestException,
                rasterio.errors.RasterioError,
                ValueError,
            ) as error:
                # Suppress provider URLs, which can include temporary query parameters.
                print(key, type(error).__name__, flush=True)
                failed.append(key)
    if failed:
        raise RuntimeError(f"Missing NAIP coverage for {failed}")
