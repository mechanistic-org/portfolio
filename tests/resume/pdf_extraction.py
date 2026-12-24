# /// script
# dependencies = ["pypdf==6.9.2"]
# ///
"""Check the actual three-page R8 download with a reader sensitive to split letters."""

import argparse

import pypdf


def check_pdf(path):
    if pypdf.__version__ != "6.9.2":
        raise SystemExit("Run with uv run tests/resume/pdf_extraction.py <candidate.pdf>")
    pages = pypdf.PdfReader(path).pages
    checks = (
        ("Staff Mechanical Engineer", "Product Architecture"),
        ("Noon Home", "Head of Mechanical Engineering"),
        ("Digidesign Avid", "Creo", "Windchill"),
    )
    if len(pages) != len(checks):
        raise SystemExit(f"Expected {len(checks)} pages, got {len(pages)}")
    missing = []
    for number, (page, terms) in enumerate(zip(pages, checks), start=1):
        text = " ".join(page.extract_text().split()).casefold()
        missing.extend(f"page {number}: {term}" for term in terms if term.casefold() not in text)
    if missing:
        raise SystemExit("Missing readable text in PDF:\n" + "\n".join(missing))
    print("PASS: pypdf 6.9.2 found the R8 headline, roles and tools on all three pages.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf")
    check_pdf(parser.parse_args().pdf)
