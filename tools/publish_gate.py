#!/usr/bin/env python3
"""One gate before every push (2 Jan 2027; replaces running the checks one by one, see LESSONS L23 and L30).

Run from the repo root AFTER the build steps (make_public, make_pages, apply_menu ...):

    python3 tools/publish_gate.py --old OLD_full.json --new NEW_full.json --prov prov.json [--prices-only] [--full-qa]

It runs, in order, and stops nothing early so every problem is listed at once:
  1 preflight      the repository can be pushed and is not behind origin/main (Bug #23)
  2 changegate     every changed figure has dated, named evidence (tools/changegate.py)
  2b freeze        every IPO that moved to listed carries its frozen pre-listing score (tools/freeze_score.py)
  3 audit          tools/audit.py
  4 factcheck      tools/factcheck.py NEW
  5 issuecheck     tools/issuecheck.py
  6 explaincheck   node tools/explaincheck.js NEW
  7 changegate tests and calculator tests
  8 qa             tools/qa.py --quick (or the full crawl with --full-qa), on its own local server
  9 sweep          tools/sweep.py (--home with --prices-only)
Exit 0 only when every step passed. Each step's own last lines are printed, never filtered (a grep once hid a failed
check, LESSONS L23). Never edit this file to make a run pass: fix the data.
"""
import os, subprocess, sys, time, socket, signal

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def arg(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def run(label, cmd, timeout=900, ok_codes=(0,)):
    t0 = time.time()
    try:
        p = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=timeout)
        code, out = p.returncode, (p.stdout + p.stderr)
    except subprocess.TimeoutExpired:
        code, out = 124, f"timed out after {timeout}s"
    lines = [l for l in out.strip().splitlines() if "[agent-proxy]" not in l and "fonts.googleapis" not in l]
    ok = code in ok_codes
    print(f"\n[{'PASS' if ok else 'FAIL'}] {label}  ({time.time()-t0:.0f}s, exit {code})")
    for l in (lines[-25:] if not ok else lines[-4:]):
        print("    " + l)
    return ok


def preflight():
    ok = True
    r = subprocess.run(["git", "fetch", "-q", "origin", "main"], cwd=ROOT, capture_output=True, text=True)
    behind = subprocess.run(["git", "rev-list", "--count", "HEAD..origin/main"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    print(f"\n[{'PASS' if behind in ('0', '') else 'FAIL'}] preflight: behind origin/main by {behind or '?'} commit(s)")
    if behind not in ("0", ""):
        print("    pull --rebase first, rebuild, then run the gate again"); ok = False
    d = subprocess.run(["git", "-c", "push.negotiate=true", "push", "--dry-run", "origin", "HEAD:main"], cwd=ROOT,
                       capture_output=True, text=True, timeout=120)
    can = d.returncode == 0
    print(f"[{'PASS' if can else 'FAIL'}] preflight: push access")
    if not can:
        print("    " + " ".join((d.stderr or d.stdout).strip().splitlines()[-2:])[:300])
        print("    Needs owner: this task cannot push (Bug #23). Publish nothing to the site; log it; alert once.")
    return ok and can


def free_port_server():
    proc = subprocess.Popen([sys.executable, "-m", "http.server", "8765"], cwd=ROOT, stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL)
    time.sleep(1.5)
    return proc


def _free(port):
    with socket.socket() as s:
        return s.connect_ex(("127.0.0.1", port)) != 0


def main():
    old, new, prov = arg("--old"), arg("--new"), arg("--prov")
    if not (old and new and prov):
        print(__doc__); return 2
    results = []
    if "--no-push-check" not in sys.argv:
        results.append(("preflight", preflight()))
    py = sys.executable
    results.append(("changegate", run("changegate", [py, "tools/changegate.py", old, new, prov])))
    results.append(("freeze", run("freeze", [py, "tools/freeze_score.py", "--old", old, "--new", new, "--check"])))
    results.append(("audit", run("audit", [py, "tools/audit.py"])))
    results.append(("factcheck", run("factcheck", [py, "tools/factcheck.py", new])))
    results.append(("issuecheck", run("issuecheck", [py, "tools/issuecheck.py"])))
    results.append(("explaincheck", run("explaincheck", ["node", "tools/explaincheck.js", new])))
    results.append(("changegate tests", run("changegate tests", [py, "tools/test_changegate.py"])))
    server = None
    if not _free(8765):
        print("\n[INFO] a server is already on port 8765; using it")
    else:
        server = free_port_server()
    try:
        results.append(("calculator tests", run("calculator tests", [py, "tools/calctest.py"])))
        qa = [py, "tools/qa.py"] + ([] if "--full-qa" in sys.argv else ["--quick"])
        results.append(("qa", run("qa", qa, timeout=1500)))
        sw = [py, "tools/sweep.py"] + (["--home"] if "--prices-only" in sys.argv else [])
        results.append(("sweep", run("sweep", sw, timeout=1500)))
    finally:
        if server:
            server.send_signal(signal.SIGTERM)
    bad = [n for n, ok in results if not ok]
    print("\n" + "=" * 60)
    print("PUBLISH GATE: " + ("PASS, safe to push" if not bad else "FAIL, do not push: " + ", ".join(bad)))
    return 0 if not bad else 1


if __name__ == "__main__":
    sys.exit(main())
