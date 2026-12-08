import json

from app.parsers import parse_firewall, parse_linux, parse_network, parse_windows


def test_windows_failed_logon():
    raw = json.dumps({"@timestamp": "2026-12-01T10:00:00Z", "host": {"name": "DC01"},
                      "winlog": {"event_id": 4625, "event_data": {"TargetUserName": "bob", "IpAddress": "10.0.0.9"}}})
    ev = parse_windows(raw)
    assert ev["event_type"] == "auth_failure" and ev["user"] == "bob" and ev["src_ip"] == "10.0.0.9"
    assert ev["host"] == "DC01" and ev["timestamp"].year == 2026


def test_windows_bad_json():
    assert parse_windows("not json") is None
    assert parse_windows('{"winlog": {}}') is None


def test_linux_ssh_and_sudo():
    ev = parse_linux("2026-12-01T10:00:00+00:00 web1 sshd[22]: Failed password for invalid user admin from 1.2.3.4 port 5 ssh2")
    assert ev["event_type"] == "auth_failure" and ev["user"] == "admin" and ev["src_ip"] == "1.2.3.4"
    ev = parse_linux("Dec  1 10:00:00 web1 sudo:    alice : TTY=pts/0 ; PWD=/ ; USER=root ; COMMAND=/bin/ls")
    assert ev["event_type"] == "privilege" and ev["user"] == "alice" and ev["host"] == "web1"
    assert parse_linux("garbage") is None


def test_firewall_ufw_block():
    ev = parse_firewall("2026-12-01T10:00:00Z fw1 kernel: [UFW BLOCK] IN=eth0 SRC=5.6.7.8 DST=10.0.0.1 LEN=60 PROTO=TCP SPT=4 DPT=22")
    assert ev["event_type"] == "conn_denied" and ev["dst_port"] == 22 and ev["bytes"] == 60 and ev["src_ip"] == "5.6.7.8"
    assert parse_firewall("2026-12-01T10:00:00Z fw1 kernel: hello") is None


def test_cisco_acl_and_login():
    ev = parse_network("rtr1: *Dec  1 10:00:00.123 UTC: %SEC-6-IPACCESSLOGP: list 101 denied tcp 9.9.9.9(1234) -> 10.0.0.1(23), 1 packet")
    assert ev["event_type"] == "conn_denied" and ev["dst_port"] == 23 and ev["host"] == "rtr1"
    ev = parse_network("*Dec  1 10:00:00: %SEC_LOGIN-4-LOGIN_FAILED: Login failed [user: admin] [Source: 9.9.9.9] [localport: 22]")
    assert ev["event_type"] == "auth_failure" and ev["user"] == "admin"
