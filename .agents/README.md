# Konfigurasi Agen Antigravity

Direktori ini berisi aturan proyek dan skill khusus workspace.

## Struktur

- `rules/`: aturan dengan YAML frontmatter `trigger` yang menentukan kapan aturan aktif.
- `skills/<nama-skill>/SKILL.md`: panduan prosedural dengan YAML frontmatter `name` dan `description`.

## Aturan

Setiap file `.md` langsung di dalam `rules/` wajib memiliki `trigger` yang valid: `always_on`, `model_decision`, `glob`, atau `manual`. Untuk `model_decision`, isi `description`; untuk `glob`, isi `globs`.

## Skills

Setiap `SKILL.md` wajib memiliki `description`. `name` disarankan diisi dengan huruf kecil dan tanda hubung. Antigravity menemukan skill dari folder `.agents/skills/` dan membaca instruksi lengkapnya ketika skill relevan.

`AGENTS.md` di root repository tidak memerlukan YAML frontmatter.
