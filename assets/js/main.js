/* ================================================================
   MUSIC PLAYER CONTROLLER
   Melodi piano instrumental generatif menggunakan Web Audio API.
   Nuansa: lembut, melankolis, hangat — cocok untuk momen perpisahan.
   Terinspirasi dari nuansa "River Flows in You" - Yiruma
================================================================ */
const MusicController = {

  ctx: null,
  isPlaying: false,
  gainNode: null,
  compressor: null,
  loopTimeoutId: null,
  currentLoopStart: 0,

  melody: [
    // ── Intro: lembut, seperti hujan ──
    { freq: 523.25, dur: 0.7,  vol: 0.16 }, // C5
    { freq: 659.25, dur: 0.5,  vol: 0.14 }, // E5
    { freq: 783.99, dur: 0.8,  vol: 0.17 }, // G5
    { freq: 1046.50,dur: 1.1,  vol: 0.19 }, // C6
    { freq: 987.77, dur: 0.5,  vol: 0.15 }, // B5
    { freq: 880.00, dur: 0.5,  vol: 0.14 }, // A5
    { freq: 783.99, dur: 1.3,  vol: 0.16 }, // G5
    { freq: 0,      dur: 0.45, vol: 0    }, // rest

    // ── Frase A: melodi utama ──
    { freq: 698.46, dur: 0.6,  vol: 0.16 }, // F5
    { freq: 783.99, dur: 0.6,  vol: 0.15 }, // G5
    { freq: 880.00, dur: 0.85, vol: 0.19 }, // A5
    { freq: 1046.50,dur: 0.65, vol: 0.18 }, // C6
    { freq: 987.77, dur: 0.55, vol: 0.16 }, // B5
    { freq: 880.00, dur: 0.55, vol: 0.15 }, // A5
    { freq: 783.99, dur: 1.5,  vol: 0.17 }, // G5
    { freq: 0,      dur: 0.5,  vol: 0    }, // rest

    // ── Frase B: naik, lebih emosional ──
    { freq: 659.25, dur: 0.5,  vol: 0.15 }, // E5
    { freq: 698.46, dur: 0.5,  vol: 0.15 }, // F5
    { freq: 783.99, dur: 0.5,  vol: 0.17 }, // G5
    { freq: 880.00, dur: 0.5,  vol: 0.18 }, // A5
    { freq: 987.77, dur: 0.5,  vol: 0.19 }, // B5
    { freq: 1046.50,dur: 1.1,  vol: 0.22 }, // C6 ← puncak
    { freq: 987.77, dur: 0.5,  vol: 0.18 }, // B5
    { freq: 880.00, dur: 0.5,  vol: 0.16 }, // A5
    { freq: 783.99, dur: 1.7,  vol: 0.18 }, // G5
    { freq: 0,      dur: 0.55, vol: 0    }, // rest

    // ── Frase C: counter melody ──
    { freq: 1174.66,dur: 0.55, vol: 0.17 }, // D6
    { freq: 1046.50,dur: 0.55, vol: 0.16 }, // C6
    { freq: 987.77, dur: 0.55, vol: 0.15 }, // B5
    { freq: 880.00, dur: 0.55, vol: 0.15 }, // A5
    { freq: 987.77, dur: 0.7,  vol: 0.16 }, // B5
    { freq: 1046.50,dur: 1.2,  vol: 0.19 }, // C6
    { freq: 880.00, dur: 0.5,  vol: 0.15 }, // A5
    { freq: 783.99, dur: 1.5,  vol: 0.17 }, // G5
    { freq: 0,      dur: 0.5,  vol: 0    }, // rest

    // ── Frase D: resolusi, turun pelan, damai ──
    { freq: 659.25, dur: 0.7,  vol: 0.15 }, // E5
    { freq: 587.33, dur: 0.7,  vol: 0.14 }, // D5
    { freq: 523.25, dur: 0.9,  vol: 0.16 }, // C5
    { freq: 587.33, dur: 0.6,  vol: 0.14 }, // D5
    { freq: 659.25, dur: 0.6,  vol: 0.14 }, // E5
    { freq: 698.46, dur: 0.6,  vol: 0.15 }, // F5
    { freq: 783.99, dur: 0.8,  vol: 0.17 }, // G5
    { freq: 523.25, dur: 2.2,  vol: 0.16 }, // C5 ← resolusi
    { freq: 0,      dur: 1.4,  vol: 0    }, // long rest sebelum loop
  ],

  // Akord bass — C | Am | F | G (progression universal, melankolis)
  chordProgression: [
    { freqs: [130.81, 164.81, 196.00], dur: 3.6 }, // C  major
    { freqs: [110.00, 130.81, 164.81], dur: 3.6 }, // A  minor
    { freqs: [87.31,  110.00, 130.81], dur: 3.6 }, // F  major
    { freqs: [98.00,  123.47, 146.83], dur: 3.6 }, // G  major
    { freqs: [130.81, 164.81, 196.00], dur: 3.6 }, // C  major
    { freqs: [110.00, 130.81, 164.81], dur: 3.6 }, // A  minor
    { freqs: [87.31,  110.00, 130.81], dur: 3.6 }, // F  major
    { freqs: [98.00,  123.47, 196.00], dur: 3.6 }, // G  major (sus2)
    { freqs: [130.81, 164.81, 196.00], dur: 3.6 }, // C  major
    { freqs: [110.00, 130.81, 164.81], dur: 3.6 }, // A  minor
    { freqs: [87.31,  110.00, 130.81], dur: 3.6 }, // F  major
    { freqs: [98.00,  123.47, 146.83], dur: 3.6 }, // G  major
  ],

  // ── Inisialisasi AudioContext ──
  initCtx() {
    if (this.ctx) return true;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();

      // Compressor — agar tidak clipping
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -18;
      this.compressor.knee.value      = 8;
      this.compressor.ratio.value     = 4;
      this.compressor.attack.value    = 0.003;
      this.compressor.release.value   = 0.18;

      // Master gain
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.setValueAtTime(0.0, this.ctx.currentTime);

      // Routing: gainNode → compressor → destination
      this.gainNode.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // Reverb (convolver)
      this._buildReverb();

      return true;
    } catch (e) {
      console.warn('Web Audio API not supported:', e);
      return false;
    }
  },

  // ── Bangun reverb (impulse response dari noise) ──
  _buildReverb() {
    const rate    = this.ctx.sampleRate;
    const length  = rate * 3.2;
    const impulse = this.ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.4);
      }
    }

    this.reverbConv = this.ctx.createConvolver();
    this.reverbConv.buffer = impulse;

    this.dryGain = this.ctx.createGain();
    this.wetGain = this.ctx.createGain();
    this.dryGain.gain.value = 0.62;
    this.wetGain.gain.value = 0.38;

    // gainNode → dryGain → compressor  (sudah tersambung via gainNode)
    // gainNode → reverbConv → wetGain → compressor
    this.gainNode.connect(this.reverbConv);
    this.reverbConv.connect(this.wetGain);
    this.wetGain.connect(this.compressor);
  },

  // ── Mainkan 1 nada piano (envelope ADSR) ──
  _playNote(freq, startTime, duration, volume) {
    if (!freq || freq === 0) return;

    const ctx = this.ctx;

    // Osilator utama — triangle (warm piano body)
    const osc1  = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, startTime);

    // Osilator 2 — sine oktaf atas (piano shimmer)
    const osc2  = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, startTime);
    gain2.gain.setValueAtTime(volume * 0.22, startTime);

    // Osilator 3 — sine sub (piano body low)
    const osc3  = ctx.createOscillator();
    const gain3 = ctx.createGain();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 0.5, startTime);
    gain3.gain.setValueAtTime(volume * 0.12, startTime);

    // ADSR
    const attack  = 0.012;
    const decay   = 0.14;
    const sustain = volume * 0.52;
    const release = Math.min(duration * 0.52, 0.85);

    gain1.gain.setValueAtTime(0, startTime);
    gain1.gain.linearRampToValueAtTime(volume, startTime + attack);
    gain1.gain.linearRampToValueAtTime(sustain, startTime + attack + decay);
    gain1.gain.setValueAtTime(sustain, startTime + duration - release);
    gain1.gain.linearRampToValueAtTime(0, startTime + duration);

    // Sambungkan ke gainNode
    osc1.connect(gain1); gain1.connect(this.gainNode);
    osc2.connect(gain2); gain2.connect(this.gainNode);
    osc3.connect(gain3); gain3.connect(this.gainNode);

    osc1.start(startTime); osc1.stop(startTime + duration);
    osc2.start(startTime); osc2.stop(startTime + duration);
    osc3.start(startTime); osc3.stop(startTime + duration);
  },

  // ── Mainkan 1 chord bass (arpeggiated lembut) ──
  _playChord(freqs, startTime, duration) {
    freqs.forEach((freq, idx) => {
      const noteStart = startTime + idx * 0.06; // arpeggio tipis
      const osc  = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, noteStart);

      const vol = 0.038;
      gain.gain.setValueAtTime(0, noteStart);
      gain.gain.linearRampToValueAtTime(vol, noteStart + 0.06);
      gain.gain.setValueAtTime(vol, noteStart + duration - 0.25);
      gain.gain.linearRampToValueAtTime(0, noteStart + duration);

      osc.connect(gain);
      gain.connect(this.gainNode);
      osc.start(noteStart);
      osc.stop(noteStart + duration);
    });
  },

  // ── Jadwalkan seluruh melodi & chord ──
  _scheduleMelody() {
    if (!this.isPlaying) return;

    const now = this.ctx.currentTime + 0.05;
    this.currentLoopStart = now;

    // Hitung total durasi melodi
    const totalDur = this.melody.reduce((s, n) => s + n.dur, 0);

    // --- Mainkan melodi ---
    let t = now;
    this.melody.forEach(note => {
      this._playNote(note.freq, t, note.dur, note.vol);
      t += note.dur;
    });

    // --- Mainkan chord progression ---
    let ct = now;
    this.chordProgression.forEach(chord => {
      this._playChord(chord.freqs, ct, chord.dur);
      ct += chord.dur;
    });

    // Loop setelah melodi selesai (minus 0.6s overlap agar tidak ada jeda)
    this.loopTimeoutId = setTimeout(() => {
      if (this.isPlaying) this._scheduleMelody();
    }, (totalDur - 0.6) * 1000);
  },

  // ── Fade in gain master ──
  _fadeIn() {
    if (!this.gainNode) return;
    this.gainNode.gain.cancelScheduledValues(this.ctx.currentTime);
    this.gainNode.gain.setValueAtTime(0, this.ctx.currentTime);
    this.gainNode.gain.linearRampToValueAtTime(0.88, this.ctx.currentTime + 1.2);
  },

  // ── Fade out gain master, lalu suspend ──
  _fadeOut(callback) {
    if (!this.gainNode) return;
    const now = this.ctx.currentTime;
    this.gainNode.gain.cancelScheduledValues(now);
    this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, now);
    this.gainNode.gain.linearRampToValueAtTime(0, now + 0.5);
    setTimeout(() => {
      if (typeof callback === 'function') callback();
    }, 520);
  },

  // ── Play ──
  play() {
    if (!this.initCtx()) return;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        this.isPlaying = true;
        this._fadeIn();
        this._scheduleMelody();
        this.updatePlayerUI(true);
      });
      return;
    }

    this.isPlaying = true;
    this._fadeIn();
    this._scheduleMelody();
    this.updatePlayerUI(true);
  },

  // ── Pause ──
  pause() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    clearTimeout(this.loopTimeoutId);

    this._fadeOut(() => {
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().then(() => {
          // Reset gain untuk resume berikutnya
          if (this.gainNode) {
            this.gainNode.gain.setValueAtTime(0, this.ctx.currentTime);
          }
        });
      }
    });

    this.updatePlayerUI(false);
  },

  // ── Toggle ──
  toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  },

  // ── Update UI tombol player ──
  updatePlayerUI(playing) {
    const btn    = document.getElementById('musicPlayBtn');
    const icon   = document.getElementById('musicPlayIcon');
    const status = document.getElementById('musicStatusText');
    const bars   = ['musicBar1','musicBar2','musicBar3','musicBar4','musicBar5']
                     .map(id => document.getElementById(id));

    if (!btn) return;

    if (playing) {
      if (icon)   icon.setAttribute('data-lucide', 'pause');
      if (status) status.textContent = 'Sedang diputar...';
      btn.classList.add('playing');
      bars.forEach(b => b && b.classList.add('animating'));
    } else {
      if (icon)   icon.setAttribute('data-lucide', 'play');
      if (status) status.textContent = 'Dijeda';
      btn.classList.remove('playing');
      bars.forEach(b => b && b.classList.remove('animating'));
    }

    if (typeof lucide !== 'undefined') lucide.createIcons();
  },

  // ── Stop & bersihkan ──
  stop() {
    this.isPlaying = false;
    clearTimeout(this.loopTimeoutId);
    if (this.ctx) {
      this.ctx.close();
      this.ctx        = null;
      this.gainNode   = null;
      this.compressor = null;
    }
  },
};


/* ================================================================
   MUSIC PLAYER UI CONTROLLER
================================================================ */
const MusicPlayerUI = {

  isVisible: false,

  inject() {
    if (document.getElementById('musicPlayer')) return;

    const player = document.createElement('div');
    player.id        = 'musicPlayer';
    player.className = 'music-player-float';
    player.setAttribute('aria-label', 'Music Player');

    player.innerHTML = `
      <div id="musicToast" class="music-toast">
        <span class="music-toast-emoji">🎵</span>
        <div class="music-toast-text">
          <p class="music-toast-title">Sebuah melodi kecil untuk kakak</p>
          <p class="music-toast-sub">Semoga semakin terbawa suasana ✨</p>
        </div>
        <button id="musicToastClose" class="music-toast-close" aria-label="Tutup notifikasi">
          <i data-lucide="x" class="w-3 h-3"></i>
        </button>
      </div>

      <div class="music-player-card">
        <div class="music-visualizer" aria-hidden="true">
          <div class="music-bar" id="musicBar1"></div>
          <div class="music-bar" id="musicBar2"></div>
          <div class="music-bar" id="musicBar3"></div>
          <div class="music-bar" id="musicBar4"></div>
          <div class="music-bar" id="musicBar5"></div>
        </div>
        <div class="music-info">
          <p class="music-title">Melodi Perpisahan</p>
          <p class="music-artist" id="musicStatusText">Sedang diputar...</p>
        </div>
        <button id="musicPlayBtn" class="music-play-btn playing" aria-label="Play atau Pause musik">
          <i data-lucide="pause" id="musicPlayIcon" class="w-4 h-4"></i>
        </button>
      </div>
    `;

    document.body.appendChild(player);

    // Tombol play / pause
    document.getElementById('musicPlayBtn')
      .addEventListener('click', () => MusicController.toggle());

    // Tutup toast
    document.getElementById('musicToastClose')
      .addEventListener('click', () => {
        const toast = document.getElementById('musicToast');
        if (!toast) return;
        toast.style.opacity   = '0';
        toast.style.transform = 'translateY(10px)';
        setTimeout(() => { toast.style.display = 'none'; }, 350);
      });

    // Render ulang icon lucide di dalam player
    setTimeout(() => {
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }, 60);

    // Animasi masuk
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        player.classList.add('visible');
      });
    });

    this.isVisible = true;
  },

  show() {
    this.inject();
  },
};


/* ================================================================
   EASTER EGG CONTROLLER
================================================================ */
const EasterEggController = {

  konamiSeq : ['ArrowUp','ArrowUp','ArrowDown','ArrowDown',
               'ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'],
  konamiIdx : 0,
  typed     : '',
  typingTimer: null,
  scrollBtnUsed: false,

  init() {
    this._listenScrollBtn();
    this._listenKonami();
    this._listenTyping();
  },

  // 1 — Klik Scroll Down → munculkan musik (hanya 1×)
  _listenScrollBtn() {
    const btn = document.querySelector('.scroll-down-btn');
    if (!btn) return;

    btn.addEventListener('click', () => {
      if (this.scrollBtnUsed) return;
      this.scrollBtnUsed = true;

      MusicPlayerUI.show();
      setTimeout(() => MusicController.play(), 350);
    });
  },

  // 2 — Konami Code
  _listenKonami() {
    document.addEventListener('keydown', e => {
      if (e.key === this.konamiSeq[this.konamiIdx]) {
        this.konamiIdx++;
        if (this.konamiIdx === this.konamiSeq.length) {
          this._showToast('🎮',
            '<span style="color:#fbbf24;font-weight:600;">Konami Code!</span>' +
            ' — 30 nyawa extra buat debugging Laravel! 🎉');
          this.konamiIdx = 0;
        }
      } else {
        this.konamiIdx = 0;
      }
    });
  },

  // 3 — Ketik "kom"
  _listenTyping() {
    document.addEventListener('keypress', e => {
      this.typed += e.key.toLowerCase();
      if (this.typed.includes('kom')) {
        this._showToast('🐣',
          '<code style="color:#60a5fa;font-size:11px;">' +
          'php artisan make:thanks --from="KOM C 25"</code> — Berhasil! 💙');
        this.typed = '';
      }
      clearTimeout(this.typingTimer);
      this.typingTimer = setTimeout(() => { this.typed = ''; }, 2800);
    });
  },

  // Toast easter egg (bukan musik)
  _showToast(emoji, msg) {
    const toast   = document.getElementById('easterEggToast');
    const emojiEl = document.getElementById('toastEmoji');
    const msgEl   = document.getElementById('toastMsg');
    if (!toast) return;

    if (emojiEl) emojiEl.textContent = emoji;
    if (msgEl)   msgEl.innerHTML = msg;

    toast.classList.add('show');
    clearTimeout(this._hideTimer);
    this._hideTimer = setTimeout(() => toast.classList.remove('show'), 4200);
  },
};


/* ================================================================
   NAVBAR CONTROLLER
================================================================ */
const NavbarController = {
  init() {
    const nav = document.getElementById('navbar');
    if (!nav) return;

    let lastY   = 0;
    let ticking = false;

    window.addEventListener('scroll', () => {
      if (ticking) return;
      window.requestAnimationFrame(() => {
        const y = window.scrollY;
        nav.classList.toggle('scrolled', y > 50);
        nav.style.transform  = (y > lastY && y > 200) ? 'translateY(-100%)' : 'translateY(0)';
        nav.style.transition = 'transform 0.4s cubic-bezier(0.4,0,0.2,1), background 0.4s ease, padding 0.4s ease';
        lastY   = y;
        ticking = false;
      });
      ticking = true;
    }, { passive: true });
  },
};


/* ================================================================
   MOBILE MENU CONTROLLER
================================================================ */
const MobileMenuController = {
  isOpen: false,

  init() {
    const btn  = document.getElementById('mobileMenuBtn');
    const menu = document.getElementById('mobileMenu');
    if (!btn || !menu) return;

    btn.addEventListener('click', () => this._toggle(btn, menu));

    document.querySelectorAll('.mobile-nav-link').forEach(link => {
      link.addEventListener('click', () => {
        if (this.isOpen) this._toggle(btn, menu);
      });
    });
  },

  _toggle(btn, menu) {
    this.isOpen = !this.isOpen;

    if (this.isOpen) {
      menu.classList.remove('hidden');
      menu.style.cssText = 'opacity:0;transform:translateY(-8px);transition:opacity 0.3s ease,transform 0.3s ease;';
      requestAnimationFrame(() => {
        menu.style.opacity   = '1';
        menu.style.transform = 'translateY(0)';
      });
      btn.innerHTML = '<i data-lucide="x" class="w-5 h-5"></i>';
    } else {
      menu.style.opacity   = '0';
      menu.style.transform = 'translateY(-8px)';
      setTimeout(() => menu.classList.add('hidden'), 300);
      btn.innerHTML = '<i data-lucide="menu" class="w-5 h-5"></i>';
    }

    setTimeout(() => {
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }, 60);
  },
};


/* ================================================================
   REVEAL CONTROLLER (scroll-triggered)
================================================================ */
const RevealController = {
  init() {
    const els = document.querySelectorAll('.reveal-element');
    if (!els.length) return;

    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('revealed');
        io.unobserve(e.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -55px 0px' });

    els.forEach(el => io.observe(el));
  },
};


/* ================================================================
   LETTER REVEAL CONTROLLER
================================================================ */
const LetterRevealController = {
  init() {
    const paras = document.querySelectorAll('.reveal-letter');
    if (!paras.length) return;

    const io = new IntersectionObserver(entries => {
      let delay = 0;
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        setTimeout(() => e.target.classList.add('revealed'), delay);
        delay += 110;
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    paras.forEach(el => io.observe(el));
  },
};


/* ================================================================
   SMOOTH SCROLL CONTROLLER
================================================================ */
const SmoothScrollController = {
  init() {
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => {
        const target = document.querySelector(a.getAttribute('href'));
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  },
};


/* ================================================================
   STARS CONTROLLER
================================================================ */
const StarsController = {
  init() {
    const container = document.getElementById('starsContainer');
    if (!container) return;

    const frag = document.createDocumentFragment();
    for (let i = 0; i < 55; i++) {
      const star = document.createElement('div');
      star.className = 'star';
      star.style.cssText = [
        `left:${(Math.random() * 100).toFixed(1)}%`,
        `top:${(Math.random() * 100).toFixed(1)}%`,
        `--dur:${(Math.random() * 4 + 2).toFixed(1)}s`,
        `--del:${(Math.random() * 5).toFixed(1)}s`,
        `width:${Math.random() > 0.8 ? '3px' : '2px'}`,
        `height:${Math.random() > 0.8 ? '3px' : '2px'}`,
      ].join(';');
      frag.appendChild(star);
    }
    container.appendChild(frag);
  },
};


/* ================================================================
   SECTION HIGHLIGHT CONTROLLER
================================================================ */
const SectionHighlightController = {
  init() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    if (!sections.length || !navLinks.length) return;

    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const id = e.target.id;
        navLinks.forEach(link => {
          link.style.color = link.getAttribute('href') === `#${id}`
            ? 'rgba(255,255,255,0.92)'
            : '';
        });
      });
    }, { threshold: 0.35, rootMargin: '-80px 0px -40% 0px' });

    sections.forEach(s => io.observe(s));
  },
};


/* ================================================================
   PARALLAX CONTROLLER
================================================================ */
const ParallaxController = {
  init() {
    if (window.innerWidth < 768) return;
    const orbs = document.querySelectorAll('.orb');
    if (!orbs.length) return;

    let ticking = false;

    window.addEventListener('mousemove', e => {
      if (ticking) return;
      requestAnimationFrame(() => {
        const x = (e.clientX / window.innerWidth  - 0.5) * 18;
        const y = (e.clientY / window.innerHeight - 0.5) * 18;
        orbs.forEach((orb, i) => {
          const f = (i + 1) * 0.45;
          orb.style.transform  = `translate(${x * f}px, ${y * f}px)`;
          orb.style.transition = 'transform 0.6s cubic-bezier(0.4,0,0.2,1)';
        });
        ticking = false;
      });
      ticking = true;
    }, { passive: true });
  },
};


/* ================================================================
   APP CONTROLLER — titik masuk utama
================================================================ */
const AppController = {
  init() {
    if (typeof lucide !== 'undefined') lucide.createIcons();

    NavbarController.init();
    MobileMenuController.init();
    RevealController.init();
    LetterRevealController.init();
    StarsController.init();
    SmoothScrollController.init();
    EasterEggController.init();
    SectionHighlightController.init();
    ParallaxController.init();

    this._logConsoleArt();
  },

  _logConsoleArt() {
    const s = {
      h: 'color:#818cf8;font-size:15px;font-weight:bold;font-family:monospace;',
      b: 'color:#60a5fa;font-size:11px;font-family:monospace;',
      c: 'color:#34d399;font-size:11px;font-family:monospace;',
      w: 'color:#fbbf24;font-size:11px;font-family:monospace;',
      p: 'color:#a78bfa;font-size:13px;font-weight:bold;font-family:monospace;',
    };
    console.log('%c╔══════════════════════════════════════╗', s.h);
    console.log('%c║   PWL APPRECIATION WEBSITE          ║', s.h);
    console.log('%c║   KOM C \'25  ·  2025/2026           ║', s.b);
    console.log('%c╚══════════════════════════════════════╝', s.h);
    console.log('');
    console.log('%c🎵 Easter Egg aktif:', s.w);
    console.log('%c   → Klik tombol "Scroll Down" untuk musik', s.c);
    console.log('%c   → Ketik  kom  di keyboard', s.c);
    console.log('%c   → Konami Code: ↑↑↓↓←→←→BA', s.c);
    console.log('');
    console.log('%c   Terima kasih, Kak. 💙', s.p);
  },
};


/* ================================================================
   VISIBILITY CHANGE — pause animasi saat tab tidak aktif
================================================================ */
document.addEventListener('visibilitychange', () => {
  document.body.style.animationPlayState =
    document.hidden ? 'paused' : 'running';
});


/* ================================================================
   BOOT
================================================================ */
document.addEventListener('DOMContentLoaded', () => AppController.init());