#!/usr/bin/env python3
"""重算全站 inline script 的 CSP sha256 hash，寫回 _headers 的 script-src。

改了任何 inline script（gtag stub、theme init、admin/account 內嵌程式等）
就要跑一次：python3 scripts/csp_hashes.py
否則 CSP 會擋下改過的 inline script。
"""
import base64
import hashlib
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def inline_hashes():
    contents = set()
    for root, dirs, files in os.walk(ROOT):
        if ".git" in root:
            continue
        for f in files:
            if not f.endswith(".html"):
                continue
            s = open(os.path.join(root, f), encoding="utf-8", errors="ignore").read()
            for m in re.finditer(
                r'<script(?![^>]*\bsrc=)(?![^>]*application/ld\+json)[^>]*>(.*?)</script>',
                s, re.S,
            ):
                if m.group(1).strip():
                    contents.add(m.group(1))
    return sorted(
        "'sha256-" + base64.b64encode(hashlib.sha256(c.encode()).digest()).decode() + "'"
        for c in contents
    )


def main():
    hashes = " ".join(inline_hashes())
    path = os.path.join(ROOT, "_headers")
    s = open(path, encoding="utf-8").read()
    new, n = re.subn(
        r"script-src 'self'(?: 'unsafe-inline'| 'sha256-[^']+')*",
        "script-src 'self' " + hashes,
        s,
    )
    assert n == 1, n
    open(path, "w", encoding="utf-8").write(new)
    print(f"{len(hashes.split())} hashes written to _headers")


if __name__ == "__main__":
    main()
