"""Export the website as one shareable HTML file."""
import argparse
import base64
from pathlib import Path
import subprocess


ROOT = Path(__file__).resolve().parent.parent


def export_html(output: Path, esbuild: str) -> None:
    script = subprocess.check_output(
        [esbuild, "scene.js", "--bundle", "--format=iife", "--target=es2022"],
        cwd=ROOT,
        text=True,
    )
    font = base64.b64encode((ROOT / "assets/GreatVibes-Regular.ttf").read_bytes()).decode("ascii")
    styles = (ROOT / "style.css").read_text().replace(
        "assets/GreatVibes-Regular.ttf", "data:font/ttf;base64," + font
    )
    html = (ROOT / "index.html").read_text()
    html = html.replace('<link rel="stylesheet" href="style.css">', f"<style>\n{styles}</style>")
    html = html.replace('  <script type="module" src="scene.js"></script>\n', "")
    html = html.replace(
        '      <a class="download-html" href="starlight.html" download="星光成树.html">下载 HTML</a>\n',
        "",
    )
    notices = "\n\n".join(
        (ROOT / name).read_text() for name in ("LICENSE", "assets/GreatVibes-OFL.txt")
    )
    escaped_script = script.replace("</script", "<\\/script")
    html = html.replace("</body>", f"<script>\n{escaped_script}</script>\n</body>")
    html = html.replace("</head>", f"<!--\n{notices.replace('--', '—')}\n-->\n</head>")
    output.write_text(html)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--esbuild", default="esbuild")
    args = parser.parse_args()
    export_html(args.output, args.esbuild)
