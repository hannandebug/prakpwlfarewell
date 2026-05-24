
---

## `views/README.md`

```markdown
# Views Directory

Terinspirasi dari Laravel `resources/views/`.

Dalam project ini, semua "views" ada di `index.html` sebagai single-page.

## Struktur View (jika dikembangkan ke Laravel)

resources/views/
├── layouts/
│ └── app.blade.php → Navbar + Footer wrapper
├── pages/
│ └── appreciation.blade.php → Main content
└── sections/
├── hero.blade.php
├── materi.blade.php
├── pesan.blade.php
├── galeri.blade.php
└── penutup.blade.php


## Section Mapping

| Section    | Element ID  | Deskripsi              |
|-----------|-------------|------------------------|
| Hero      | #hero       | Fullscreen opening     |
| Materi    | #materi     | Skill cards grid       |
| Pesan     | #pesan      | Open letter / surat    |
| Galeri    | #galeri     | Gallery masonry        |
| Penutup   | #penutup    | Closing + footer       |