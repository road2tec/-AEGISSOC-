"""LLM explanation (report section 3.7) using Claude via the Anthropic SDK.
Only used when ANTHROPIC_API_KEY is set; otherwise alerts keep explanation = null."""
import logging

from .config import get_settings

log = logging.getLogger("aegissoc.llm")

SYSTEM = ("You are a SOC analyst assistant. Explain in 3-5 plain sentences why this security alert is suspicious, "
          "using only the alert data and the reference documents given. Cite references by their id in brackets. "
          "If the data is not enough to say, say so.")


def explain(prompt: str) -> str | None:
    s = get_settings()
    if not s.anthropic_api_key:
        return None
    import anthropic

    client = anthropic.Anthropic(api_key=s.anthropic_api_key, timeout=60, max_retries=2)
    try:
        msg = client.messages.create(
            model=s.llm_model, max_tokens=1024, system=SYSTEM, messages=[{"role": "user", "content": prompt}]
        )
    except anthropic.APIError as e:
        log.warning("LLM explanation failed: %s", type(e).__name__)
        return None
    if msg.stop_reason == "refusal":
        return None
    text = "".join(b.text for b in msg.content if b.type == "text").strip()
    return text or None
