"""Email (SMTP) and Telegram notifications. Each channel is used only when fully configured;
failures are logged and never break the request."""
import logging
import smtplib
from email.message import EmailMessage

import httpx

from .config import get_settings

log = logging.getLogger("aegissoc.notify")


def _send(subject: str, body: str) -> None:
    s = get_settings()
    if s.smtp_host and s.alert_email_from and s.alert_email_to:
        try:
            msg = EmailMessage()
            msg["Subject"], msg["From"], msg["To"] = subject, s.alert_email_from, s.alert_email_to
            msg.set_content(body)
            with smtplib.SMTP(s.smtp_host, s.smtp_port, timeout=15) as smtp:
                smtp.starttls()
                if s.smtp_user:
                    smtp.login(s.smtp_user, s.smtp_password)
                smtp.send_message(msg)
        except Exception as e:
            log.warning("email notification failed: %s", type(e).__name__)
    if s.telegram_bot_token and s.telegram_chat_id:
        try:
            httpx.post(f"https://api.telegram.org/bot{s.telegram_bot_token}/sendMessage",
                       json={"chat_id": s.telegram_chat_id, "text": f"{subject}\n\n{body}"}, timeout=15).raise_for_status()
        except Exception as e:
            log.warning("telegram notification failed: %s", type(e).__name__)


def notify_new_alert(a: dict) -> None:
    _send(f"[AegisSOC] {a['severity'].upper()} alert: {a.get('category') or 'Unclassified anomaly'}",
          f"Source: {a['source']}  Host: {a.get('host')}  Source IP: {a.get('src_ip')}\n"
          f"Status: {a['status']}\nSuggested action: {a.get('suggested_action') or '-'}\nAlert id: {a['_id']}")


def notify_decision(a: dict) -> None:
    d = a.get("decision", {})
    _send(f"[AegisSOC] Alert {a['_id']} {a['status']}", f"Decision: {d.get('decision')} by {d.get('by')}\nNote: {d.get('note') or '-'}")
