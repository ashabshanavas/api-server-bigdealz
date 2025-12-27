#!/usr/bin/env python3
"""
Import CV predictions JSON into Supabase flyer_page_predictions table.

Predictions JSON format (array):
[
  {
    "file": "2025-07-23_page_15.jpg",
    "path": "C:\\...\\public\\images\\al-meera-hypermarket\\Hyatt Plaza Deals_2025-07-10\\2025-07-23_page_15.jpg",
    "objects": [
      {
        "class_id": 0,
        "class_name": "item",
        "confidence": 0.9143,
        "bbox": {...},
        "item_path": "C:\\...\\cropped_items\\2025-07-23_page_15_item_1.webp"
      },
      ...
    ]
  },
  ...
]
"""

import json
import argparse
from pathlib import Path
from urllib.parse import quote
import requests

SUPABASE_URL = "https://api.bigdealz.org"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU"  # service_role key
BUCKET = "flyers"  # where flyer images live

REST_HEADERS = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
}

def infer_shop_offer_from_path(path_str: str) -> tuple[str, str]:
    """
    Expects Windows path like:
    C:\...\public\images\<shop>\<offer>\2025-07-23_page_15.jpg
    """
    p = Path(path_str)
    # .../public/images/<shop>/<offer>/<file>
    parts = p.parts
    # find 'images' segment
    if "images" in parts:
        idx = parts.index("images")
        try:
            shop = parts[idx + 1]
            offer = parts[idx + 2]
            return shop, offer
        except IndexError:
            pass
    # Fallback: use last 3 segments
    shop = parts[-3]
    offer = parts[-2]
    return shop, offer

def make_storage_path(shop: str, offer: str, file_name: str) -> str:
    return f"{shop}/{offer}/{file_name}"

def make_public_url(storage_path: str) -> str:
    clean = storage_path.lstrip("/")
    return f"{SUPABASE_URL}/storage/v1/object/public/{BUCKET}/{quote(clean)}"

def insert_predictions(rows: list[dict]) -> None:
    url = f"{SUPABASE_URL}/rest/v1/flyer_page_predictions"
    # Bulk insert in chunks to avoid payload too large
    CHUNK = 500
    for i in range(0, len(rows), CHUNK):
        chunk = rows[i:i+CHUNK]
        r = requests.post(
            url,
            headers={**REST_HEADERS, "Prefer": "return=minimal"},
            json=chunk,
            timeout=60,
        )
        if r.status_code not in (200, 201, 204):
            print(f"❌ insert chunk {i}-{i+len(chunk)} [{r.status_code}]: {r.text}")
        else:
            print(f"✅ inserted {len(chunk)} rows ({i+len(chunk)}/{len(rows)})")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("predictions_json", help="Path to predictions.json")
    args = ap.parse_args()

    pred_path = Path(args.predictions_json).resolve()
    if not pred_path.exists():
        print(f"❌ predictions file not found: {pred_path}")
        return

    with pred_path.open("r", encoding="utf-8") as f:
        data = json.load(f)

    if not isinstance(data, list):
        print("❌ predictions JSON must be an array of objects")
        return

    rows: list[dict] = []
    for entry in data:
        file_name = entry.get("file")
        path_str = entry.get("path")
        objects = entry.get("objects", [])

        if not file_name or not path_str:
            print(f"⚠️ skipping entry without file/path: {entry}")
            continue

        shop, offer = infer_shop_offer_from_path(path_str)
        storage_path = make_storage_path(shop, offer, file_name)
        public_url = make_public_url(storage_path)

        row = {
            "shop_name": shop,
            "offer_name": offer,
            "flyer_image_file": file_name,
            "flyer_storage_path": storage_path,
            "flyer_public_url": public_url,
            "objects": objects,
        }
        rows.append(row)

    print(f"Prepared {len(rows)} rows to insert")
    if not rows:
        return

    insert_predictions(rows)

if __name__ == "__main__":
    main()
