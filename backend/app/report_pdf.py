"""Incident report PDF (Report agent, report section 3.9)."""
from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table


def build_pdf(a: dict) -> bytes:
    buf = BytesIO()
    st = getSampleStyleSheet()
    p = lambda text, style="BodyText": Paragraph(escape(str(text)), st[style])  # noqa: E731
    tech = a.get("technique")
    dec = a.get("decision") or {}
    rows = [
        ["Alert id", str(a["_id"])], ["Created", a["created_at"].isoformat()], ["Source", a["source"]],
        ["Host", a.get("host") or "-"], ["Source IP", a.get("src_ip") or "-"], ["User", a.get("user") or "-"],
        ["Severity", a["severity"]], ["Status", a["status"]],
        ["Technique", f"{tech['id']} {tech['name']}" if tech else "-"],
        ["Isolation Forest score", str(a["if_score"])], ["Autoencoder error", str(a["ae_score"])],
        ["Decision", f"{dec.get('decision', '-')} by {dec.get('by', '-')}"],
    ]
    story = [p("AegisSOC incident report", "Title"), p(a.get("category") or "Unclassified anomaly", "Heading2"),
             Table([[p(k), p(v)] for k, v in rows], colWidths=[150, 330]), Spacer(1, 12)]
    if a.get("top_features"):
        story += [p("Most unusual features", "Heading3"),
                  p(", ".join(f"{f['name']} (z={f['value']})" for f in a["top_features"]))]
    story += [p("Explanation", "Heading3"), p(a.get("explanation") or "No LLM explanation was generated.")]
    if a.get("suggested_action"):
        story += [p("Suggested action", "Heading3"), p(a["suggested_action"])]
    if dec.get("note"):
        story += [p("Analyst note", "Heading3"), p(dec["note"])]
    if a.get("sources"):
        story += [p("References", "Heading3")] + [p(f"{s['ref']} - {s['title']}") for s in a["sources"]]
    SimpleDocTemplate(buf, pagesize=A4, title="AegisSOC incident report").build(story)
    return buf.getvalue()
