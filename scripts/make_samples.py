"""Builds the fictional broker submissions in samples/. Run: npm run samples"""
import json, os, random, subprocess, tempfile
from datetime import datetime
from openpyxl import Workbook
from openpyxl.styles import Font
from PIL import Image
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "samples")
S = getSampleStyleSheet()

def footer(c, d):
    c.setFont("Helvetica", 7)
    c.setFillColor(colors.grey)
    c.drawString(54, 30, "Fictional sample document made for the First Read demo")

def pdf(path, title, blocks):
    flow = [Paragraph(title, S["Title"]), Spacer(1, 10)]
    for b in blocks:
        if isinstance(b, str):
            flow += [Paragraph(b, S["BodyText"]), Spacer(1, 6)]
        else:
            t = Table(b, hAlign="LEFT")
            t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.4, colors.grey),
                                   ("FONTSIZE", (0, 0), (-1, -1), 9),
                                   ("VALIGN", (0, 0), (-1, -1), "TOP")]))
            flow += [t, Spacer(1, 10)]
    SimpleDocTemplate(path, pagesize=letter, title=title, invariant=1).build(flow, onFirstPage=footer, onLaterPages=footer)

def scan(path):
    """Turns a PDF into a slightly crooked picture of itself, so it has no readable text."""
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["pdftoppm", "-r", "110", "-gray", "-png", path, tmp + "/p"], check=True)
        pages = [Image.open(os.path.join(tmp, f)).rotate(0.8, fillcolor=245).convert("L") for f in sorted(os.listdir(tmp))]
        pages[0].save(path, "PDF", resolution=110, save_all=True, append_images=pages[1:])

def xlsx(path, rows, offset=1):
    wb = Workbook()
    ws = wb.active
    ws.title = "Locations"
    wb.properties.created = wb.properties.modified = datetime(2026, 12, 1)
    for i, row in enumerate(rows):
        for j, v in enumerate(row):
            c = ws.cell(row=i + offset, column=j + 1, value=v)
            if isinstance(v, (int, float)) and v > 100000: c.number_format = '"$"#,##0'
            if i == 0: c.font = Font(bold=True)
    for col, w in zip("ABCDEF", (12, 34, 20, 20, 20, 14)): ws.column_dimensions[col].width = w
    wb.save(path)

def case(slug, email, reply=None):
    d = os.path.join(ROOT, slug)
    os.makedirs(d, exist_ok=True)
    json.dump(email, open(os.path.join(d, "email.json"), "w"), indent=2)
    if reply: json.dump(reply, open(os.path.join(d, "reply.json"), "w"), indent=2)
    return lambda name: os.path.join(d, name)

# 1. Delmar Print Works: the example in the brief. Year built is missing until the broker replies.
p = case("delmar-print-works", {
    "broker": "Halden Brokerage", "from": "submissions@halden.example", "receivedAt": "2027-01-04T09:14:00Z",
    "subject": "New submission: Delmar Print Works",
    "body": "Hi team,\n\nPlease find attached a new submission for Delmar Print Works. Looking for property and GL.\n\nThanks,\nHalden Brokerage",
    "attachments": ["application.pdf", "locations.xlsx", "claims-history.pdf", "covering-note.pdf"]},
  {"from": "submissions@halden.example", "receivedAt": "2027-01-04T14:40:00Z", "subject": "Re: New submission: Delmar Print Works",
   "body": "Hi,\n\nYear built for the three buildings: Dayton 1998, Toledo 2004, Akron 1987.\n\nThanks,\nHalden Brokerage", "attachments": []})
pdf(p("application.pdf"), "Commercial Insurance Application", [
    [["Named insured", "Delmar Print Works"], ["Nature of business", "Commercial printing"], ["Coverage requested", "Property and general liability"],
     ["Number of locations", "3"], ["Total insured value", "$18,400,000"], ["Year built", ""]],
    "The applicant prints brochures, packaging inserts and catalogs for business customers. All work is done at the three listed locations."])
xlsx(p("locations.xlsx"), [["Location", "Address", "Building", "Contents", "Total insured value"],
    ["Dayton", "410 Foundry St, Dayton, OH", 4900000, 2300000, 7200000],
    ["Toledo", "88 Harbor Rd, Toledo, OH", 4000000, 2100000, 6100000],
    ["Akron", "1520 Mill Ave, Akron, OH", 3400000, 1700000, 5100000]])
pdf(p("claims-history.pdf"), "Claims History, Five Years", [
    [["Date of loss", "Location", "Cause", "Paid", "Status"], ["2024-02-11", "Toledo", "Water damage, burst pipe", "$42,300", "Closed"]],
    "Total claims in period: 1"])
pdf(p("covering-note.pdf"), "Covering Note", [
    "Delmar Print Works is a commercial printer with three locations in Ohio.", "Cover is needed from March 1, 2027.",
    "The client has been with the same insurer for six years and would like a quote by the end of the month."])

# 2. Tolland Furniture: the application and the schedule disagree, on either side of the $10M limit. Claims history is a scan.
p = case("tolland-furniture", {
    "broker": "Pike and Lowe", "from": "newbusiness@pikelowe.example", "receivedAt": "2027-01-04T10:02:00Z",
    "subject": "New business: Tolland Furniture",
    "body": "Morning,\n\nNew business for you. Tolland make and store furniture at two sites in Indiana. Documents attached.\n\nPike and Lowe",
    "attachments": ["application.pdf", "locations.xlsx", "claims-history-scan.pdf", "covering-note.pdf"]})
pdf(p("application.pdf"), "Commercial Insurance Application", [
    [["Named insured", "Tolland Furniture"], ["Nature of business", "Furniture manufacturing"], ["Coverage requested", "Property and general liability"],
     ["Number of locations", "2"], ["Total insured value", "$9,400,000"], ["Requested start date", "February 15, 2027"]]])
xlsx(p("locations.xlsx"), [["Site", "Address", "Year built", "Building", "Contents", "Insured value"],
    ["Fort Wayne", "2200 Coliseum Blvd, Fort Wayne, IN", 1994, 5200000, 2100000, 7300000],
    ["Muncie", "615 Kilgore Ave, Muncie, IN", 2001, 3300000, 1500000, 4800000]], offset=4)
pdf(p("claims-history-scan.pdf"), "Loss Run", [
    [["Date of loss", "Site", "Cause", "Paid", "Status"], ["2023-08-19", "Muncie", "Forklift damage to racking", "$18,750", "Closed"],
     ["2025-01-30", "Fort Wayne", "Visitor slip and fall", "$26,100", "Closed"]], "Claims in the last five years: 2"])
scan(p("claims-history-scan.pdf"))
pdf(p("covering-note.pdf"), "Covering Note", ["Tolland Furniture makes and stores wooden furniture at two sites in Indiana.",
    "A new storage extension opened at Muncie last year.", "Cover is needed from February 15, 2027."])

# 3. Kessler Machine Shop: $8.0M is within an underwriter's limit, but one building breaks an appetite rule.
p = case("kessler-machine-shop", {
    "broker": "Orchard Risk", "from": "quotes@orchardrisk.example", "receivedAt": "2027-01-04T11:25:00Z",
    "subject": "Kessler Machine Shop, please quote",
    "body": "Hello,\n\nPlease quote for Kessler Machine Shop. Two locations in Pennsylvania, one small claim.\n\nOrchard Risk",
    "attachments": ["application.pdf", "locations.xlsx"]})
pdf(p("application.pdf"), "Commercial Insurance Application", [
    [["Named insured", "Kessler Machine Shop"], ["Nature of business", "Machine shop, precision metal parts"], ["Coverage requested", "Property and general liability"],
     ["Number of locations", "2"], ["Total insured value", "$8,000,000"], ["Requested start date", "April 1, 2027"], ["Claims in the last five years", "1 (theft of tools, $9,400, closed)"]]])
xlsx(p("locations.xlsx"), [["Location", "Address", "Year built", "Insured value"],
    ["Erie", "77 Lakeside Dr, Erie, PA", 1931, 4600000], ["Scranton", "340 Railway St, Scranton, PA", 1989, 3400000]])
print("samples written to", ROOT)
