# scripts/sanitize_text.py

with open('scripts/deep_chapters_data_v2.py', 'r', encoding='utf-8') as f:
    text = f.read()

replacements = {
    '\u2014': ' - ',
    '\u2013': '-',
    '\u2018': "'",
    '\u2019': "'",
    '\u201c': '"',
    '\u201d': '"',
    '\u2192': ' -> ',
    '\u2265': ' >= ',
    '\u2264': ' <= ',
    '\u00b0': ' deg ',
    '\u00b5': 'u',
}
for k, v in replacements.items():
    text = text.replace(k, v)

with open('scripts/deep_chapters_data_v2.py', 'w', encoding='utf-8') as f:
    f.write(text)

with open('scripts/build_full_35page_report_v2.py', 'r', encoding='utf-8') as f:
    btext = f.read()

for k, v in replacements.items():
    btext = btext.replace(k, v)

with open('scripts/build_full_35page_report_v2.py', 'w', encoding='utf-8') as f:
    f.write(btext)

print("Sanitization complete.")
