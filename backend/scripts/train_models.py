"""Train the detectors on a period you know was normal.
Usage: python -m scripts.train_models --start 2026-11-01T00:00:00+00:00 --end 2026-11-08T00:00:00+00:00"""
import argparse
from datetime import datetime

from app.detection import build_windows, train

ap = argparse.ArgumentParser()
ap.add_argument("--start", required=True, type=datetime.fromisoformat)
ap.add_argument("--end", required=True, type=datetime.fromisoformat)
a = ap.parse_args()
print(train(build_windows(a.start, a.end)))
