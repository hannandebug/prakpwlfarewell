# Partials Directory

Terinspirasi dari Laravel `@include('partials.navbar')`.

Dalam project ini, partials diintegrasikan langsung di `index.html`
dan dikontrol via JavaScript di `assets/js/main.js`.

## Available Partials

### Navbar
- File: Inline di `index.html` (bagian atas)
- Controller: `AppController.initNavbar()`
- Behavior: Glassmorphism saat scroll, hide on scroll down

### Mobile Menu
- File: Inline di `index.html` (dalam navbar)
- Controller: `AppController.initMobileMenu()`
- Behavior: Slide in/out dengan animasi smooth

### Easter Egg Toast
- File: Inline di `index.html` (fixed position)
- Controller: `AppController.initEasterEgg()`
- Trigger: Konami code / ketik "pwl" / triple click

## Jika Dikembangkan ke Laravel

```php
// resources/views/partials/navbar.blade.php
// resources/views/partials/mobile-menu.blade.php
// resources/views/partials/footer.blade.php

// Cara pakai di blade:
@include('partials.navbar')
@include('partials.footer')