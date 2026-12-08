"""Turn raw log lines into the common schema from the report:
timestamp, source, host, src_ip, dst_ip, dst_port, user, event_type, event_id, process, severity, raw
(+ bytes, used for the bytes_out feature).

Supported formats:
  windows  - Winlogbeat JSON (event IDs 4624, 4625, 4672, 4688)
  linux    - syslog (RFC 3164 or ISO timestamp): sshd logins, sudo
  firewall - iptables / UFW kernel log lines (SRC= DST= DPT= LEN=)
  network  - Cisco IOS syslog (%SEC-6-IPACCESSLOGP, %SEC_LOGIN-4-LOGIN_FAILED / -5-LOGIN_SUCCESS)
Lines that do not match return None and are kept only as raw logs.
"""
import json
import re
from datetime import datetime, timezone

_ISO = r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?"
_BSD = r"[A-Z][a-z]{2}\s+\d{1,2}\s\d{2}:\d{2}:\d{2}"
_SYSLOG = re.compile(rf"^(?P<ts>{_ISO}|{_BSD})\s+(?P<host>\S+)\s+(?P<prog>[\w\-./]+)(?:\[\d+\])?:\s*(?P<msg>.*)$")


def _parse_ts(ts: str, now: datetime | None = None) -> datetime | None:
    try:
        if ts[0].isdigit():
            d = datetime.fromisoformat(ts.replace("Z", "+00:00"))
            return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
        # RFC 3164 has no year or zone: assume UTC and the current year (last year if that lands in the future).
        now = now or datetime.now(timezone.utc)
        d = datetime.strptime(f"{now.year} {' '.join(ts.split())}", "%Y %b %d %H:%M:%S").replace(tzinfo=timezone.utc)
        return d.replace(year=now.year - 1) if (d - now).days > 1 else d
    except ValueError:
        return None


def _base(source, raw, ts, host=None, **kw) -> dict:
    ev = dict(timestamp=ts, source=source, host=host, src_ip=None, dst_ip=None, dst_port=None, user=None,
              event_type="other", event_id=None, process=None, severity=None, bytes=0, raw=raw)
    ev.update(kw)
    return ev


_WIN_TYPES = {4624: "auth_success", 4625: "auth_failure", 4672: "privilege", 4688: "process_start"}


def parse_windows(raw: str) -> dict | None:
    try:
        d = json.loads(raw)
        eid = int(d["winlog"]["event_id"])
        ts = _parse_ts(d["@timestamp"])
    except (ValueError, KeyError, TypeError):
        return None
    if ts is None:
        return None
    data = d["winlog"].get("event_data") or {}
    ip = data.get("IpAddress")
    host = (d.get("host") or {}).get("name") or d["winlog"].get("computer_name")
    return _base("windows", raw, ts, host, event_id=str(eid), event_type=_WIN_TYPES.get(eid, "other"),
                 user=data.get("TargetUserName") or data.get("SubjectUserName"),
                 src_ip=ip if ip and ip not in ("-", "::1", "127.0.0.1") else None,
                 process=data.get("NewProcessName"), severity=d.get("log", {}).get("level"))


_SSH = re.compile(r"(?P<res>Failed|Accepted) \S+ for (?:invalid user )?(?P<user>\S+) from (?P<ip>[\d.:a-fA-F]+)")
_SUDO = re.compile(r"^\s*(?P<user>\S+) : .*COMMAND=(?P<cmd>.*)$")


def parse_linux(raw: str) -> dict | None:
    m = _SYSLOG.match(raw.strip())
    ts = m and _parse_ts(m["ts"])
    if not ts:
        return None
    ev = _base("linux", raw, ts, m["host"], process=m["prog"])
    if m["prog"] == "sshd" and (s := _SSH.search(m["msg"])):
        ev.update(event_type="auth_failure" if s["res"] == "Failed" else "auth_success", user=s["user"], src_ip=s["ip"])
    elif m["prog"] == "sudo" and (s := _SUDO.match(m["msg"])):
        ev.update(event_type="privilege", user=s["user"])
    return ev


_KV = re.compile(r"\b(SRC|DST|DPT|LEN|PROTO)=(\S+)")


def parse_firewall(raw: str) -> dict | None:
    m = _SYSLOG.match(raw.strip())
    ts = m and _parse_ts(m["ts"])
    if not ts:
        return None
    kv = dict(_KV.findall(m["msg"]))
    if "SRC" not in kv:
        return None
    denied = bool(re.search(r"BLOCK|DROP|DENY|REJECT", m["msg"], re.I))
    return _base("firewall", raw, ts, m["host"], src_ip=kv.get("SRC"), dst_ip=kv.get("DST"),
                 dst_port=int(kv["DPT"]) if kv.get("DPT", "").isdigit() else None,
                 bytes=int(kv["LEN"]) if kv.get("LEN", "").isdigit() else 0,
                 event_type="conn_denied" if denied else "conn_allowed")


_CISCO_TS = re.compile(r"^(?:<\d+>)?(?:\d+:\s*)?(?:(?P<host>[\w.\-]+):?\s+)?\*?(?P<ts>[A-Z][a-z]{2}\s+\d{1,2}\s\d{2}:\d{2}:\d{2})(?:\.\d+)?(?: \w+)?:\s*(?P<msg>%.*)$")
_ACL = re.compile(r"%SEC-6-IPACCESSLOGP: list \S+ (?P<act>denied|permitted) \w+ (?P<src>[\d.]+)\(\d+\) -> (?P<dst>[\d.]+)\((?P<dpt>\d+)\)")
_LOGIN = re.compile(r"%SEC_LOGIN-\d-LOGIN_(?P<res>FAILED|SUCCESS): Login \w+ \[user: (?P<user>[^\]]*)\] \[Source: (?P<ip>[\d.]+)\]")


def parse_network(raw: str) -> dict | None:
    m = _CISCO_TS.match(raw.strip())
    ts = m and _parse_ts(m["ts"])
    if not ts:
        return None
    ev = _base("network", raw, ts, m["host"])
    if a := _ACL.search(m["msg"]):
        ev.update(event_type="conn_denied" if a["act"] == "denied" else "conn_allowed",
                  src_ip=a["src"], dst_ip=a["dst"], dst_port=int(a["dpt"]))
    elif lg := _LOGIN.search(m["msg"]):
        ev.update(event_type="auth_failure" if lg["res"] == "FAILED" else "auth_success", user=lg["user"], src_ip=lg["ip"])
    return ev


PARSERS = {"windows": parse_windows, "linux": parse_linux, "firewall": parse_firewall, "network": parse_network}
