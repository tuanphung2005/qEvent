#!/usr/bin/env bash
# Build quyển báo cáo tổng hợp qEvent Mobile (PDF qua Pandoc + WeasyPrint và DOCX cho Word).
set -euo pipefail
cd "$(dirname "$0")"

export PATH="$HOME/.local/bin:$PATH"
PANDOC="${PANDOC:-pandoc}"
WEASYPRINT="${WEASYPRINT:-weasyprint}"

base="BAO_CAO_CUOI_KY_MOBILE_QEVENT"
label="qEvent Mobile · Báo cáo cuối kỳ"

echo "→ ${base}.pdf"
"$PANDOC" "${base}.md" \
  -o "${base}.pdf" \
  --pdf-engine="$WEASYPRINT" \
  --from markdown+implicit_figures+fenced_divs+raw_html \
  --to html5 \
  --standalone \
  --template="templates/report.html" \
  --css="templates/report.css" \
  --lua-filter="templates/prose.lua" \
  --toc --toc-depth=2 \
  --metadata lang=vi-VN \
  --wrap=none \
  --resource-path=.
echo "  ✓ ${base}.pdf"

echo "→ ${base}.docx"
"$PANDOC" "${base}.md" \
  -o "${base}.docx" \
  --from markdown+implicit_figures+fenced_divs+raw_html \
  --to docx \
  --lua-filter="templates/prose.lua" \
  --metadata lang=vi-VN \
  --wrap=none \
  --resource-path=.

if command -v uv >/dev/null 2>&1; then
  uv run --with python-docx python3 templates/style_docx.py "${base}.docx" "$label"
elif python3 -c 'import docx' >/dev/null 2>&1; then
  python3 templates/style_docx.py "${base}.docx" "$label"
else
  echo "  ! Chưa có python-docx — DOCX vẫn dùng được nhưng chưa áp style."
fi
echo "  ✓ ${base}.docx"
