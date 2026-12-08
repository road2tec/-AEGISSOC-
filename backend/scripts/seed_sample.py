"""Seed sample normal + anomalous logs, train models, and run detection once.
Usage: python -m scripts.seed_sample
"""
from datetime import datetime, timedelta, timezone

from app.detection import build_windows, run_detection, train
from app.ingest import ingest


def main() -> None:
    now = datetime.now(timezone.utc).replace(second=0, microsecond=0)
    # Floor to 5-minute boundary
    now = now - timedelta(minutes=now.minute % 5)

    # 1. Generate 60 normal 5-minute windows (between 6h ago and 1h ago)
    train_start = now - timedelta(hours=6)
    train_end = now - timedelta(hours=1)
    linux_normal: list[str] = []
    fw_normal: list[str] = []

    for i in range(60):
        ts = (train_start + timedelta(minutes=5 * i + 1)).isoformat()
        user = ("alice", "bob", "charlie")[i % 3]
        src_ip = f"10.0.1.{10 + (i % 4)}"
        linux_normal.append(
            f"{ts} web-01 sshd[100{i % 10}]: Accepted publickey for {user} from {src_ip} port 51234 ssh2"
        )
        fw_normal.append(
            f"{ts} fw-01 kernel: ALLOW IN=eth0 OUT=eth1 SRC={src_ip} DST=93.184.216.34 PROTO=TCP DPT=443 LEN=1200"
        )

    print("Ingesting normal logs...")
    print("  linux:", ingest("linux", "web-01", linux_normal))
    print("  firewall:", ingest("firewall", "fw-01", fw_normal))

    # 2. Train Isolation Forest + Autoencoder on the normal baseline
    windows = build_windows(train_start, train_end)
    thresholds = train(windows)
    print(f"Trained models on {len(windows)} normal windows:", thresholds)

    # 3. Generate 2 anomalous windows (15m ago and 10m ago, already completed)
    brute_ts = now - timedelta(minutes=15)
    linux_attack = [
        f"{(brute_ts + timedelta(seconds=5 * j)).isoformat()} web-01 sshd[2201]: "
        f"Failed password for invalid user user{j % 8} from 185.220.101.4 port 44100 ssh2"
        for j in range(18)
    ]

    scan_ts = now - timedelta(minutes=10)
    fw_attack = [
        f"{(scan_ts + timedelta(seconds=3 * p)).isoformat()} fw-01 kernel: "
        f"BLOCK IN=eth0 OUT= SRC=198.51.100.77 DST=10.0.1.10 PROTO=TCP DPT={1000 + p} LEN=60"
        for p in range(25)
    ]

    print("Ingesting anomalous logs...")
    print("  linux attack:", ingest("linux", "web-01", linux_attack))
    print("  firewall attack:", ingest("firewall", "fw-01", fw_attack))

    # 4. Run detection to generate alerts for the dashboard
    result = run_detection()
    print("Detection result:", result)


if __name__ == "__main__":
    main()
