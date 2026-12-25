import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { animate, inView } from 'motion';
import QRCode from 'qrcode';

gsap.registerPlugin(ScrollTrigger);

const VENUE_FULL_ADDRESS =
  'Jalan Mangaan Pasar 2 Mabar, Gang Lapangan Bola, Syifa Wedding, Medan Deli, Sumatera Utara';
const QRIS_PAYLOAD =
  '00020101021126610014ID.CO.SEABANK.WWW01189360053500009011509900300303UMI51440014ID.CO.QRIS.WWW0215ID1026901150990030303UMI5204599953033605802ID5913SYIFA WEDDING6005MEDAN6105202426304A1B2';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1. Personalize guest name from ?to=
const params = new URLSearchParams(window.location.search);
const guestParam = params.get('to')?.trim();
const guestName = guestParam && guestParam.length > 0 ? guestParam : 'Tamu Undangan';

const gateGuestEl = document.getElementById('gate-guest-name');
const heroGuestEl = document.getElementById('hero-guest-name');
const rsvpNameInput = document.getElementById('rsvp-name');
if (gateGuestEl) gateGuestEl.textContent = guestName;
if (heroGuestEl) heroGuestEl.textContent = guestName;
if (rsvpNameInput && guestName !== 'Tamu Undangan') {
  rsvpNameInput.value = guestName;
}

// 2. Toast Helper
let toastTimer = null;
const toastEl = document.getElementById('toast');
const toastTextEl = document.getElementById('toast-text');
function showToast(msg) {
  if (!toastEl || !toastTextEl) return;
  toastTextEl.textContent = msg;
  toastEl.classList.remove('hidden');
  toastEl.classList.add('flex');
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.add('hidden');
    toastEl.classList.remove('flex');
  }, 2800);
}

// 3. Lagu Latar Muara — mulai dari reff & ulang dari detik 32
const bgMusic = document.getElementById('bg-music') || new Audio('/lagu/Muara.mp3');
bgMusic.loop = false; // HARUS false agar event 'ended' terpanggil
bgMusic.preload = 'auto';
bgMusic.volume = 0.7;

const REF_START_SECONDS = 32;
let hasSeekedToRef = false;
let isMuted = true;

function seekToRefOnce() {
  if (hasSeekedToRef) return;

  const apply = () => {
    if (REF_START_SECONDS > 0 && Number.isFinite(bgMusic.duration)) {
      const safeTime = Math.min(
        REF_START_SECONDS,
        Math.max(0, bgMusic.duration - 1)
      );
      try {
        bgMusic.currentTime = safeTime;
      } catch {}
      hasSeekedToRef = true;
    }
  };

  if (bgMusic.readyState >= 1) {
    apply();
  } else {
    bgMusic.addEventListener('loadedmetadata', apply, { once: true });
  }
}
seekToRefOnce();

// Saat lagu habis → ulang langsung dari detik 32
bgMusic.addEventListener('ended', () => {
  try {
    bgMusic.currentTime = Math.min(
      REF_START_SECONDS,
      Math.max(0, (bgMusic.duration || REF_START_SECONDS + 1) - 1)
    );
  } catch {
    bgMusic.currentTime = REF_START_SECONDS;
  }
  if (!isMuted) {
    bgMusic.play().catch(() => {});
  }
});

const audioBtn = document.getElementById('audio-toggle-btn');

function updateAudioUI() {
  if (!audioBtn) return;
  audioBtn.textContent = isMuted ? '🔇' : '🔊';
  audioBtn.classList.toggle('bg-pink-500', !isMuted);
  audioBtn.classList.toggle('text-white', !isMuted);
  audioBtn.classList.toggle('bg-pink-100', isMuted);
  audioBtn.classList.toggle('text-rose-700', isMuted);
}

function playMusic(showMsg = true) {
  seekToRefOnce();
  bgMusic
    .play()
    .then(() => {
      isMuted = false;
      updateAudioUI();
      if (showMsg) showToast('Lagu Muara diaktifkan');
    })
    .catch(() => {
      isMuted = true;
      updateAudioUI();
      if (showMsg) showToast('Gagal memutar lagu. Periksa file /lagu/Muara.mp3');
    });
}

function pauseMusic(showMsg = true) {
  bgMusic.pause();
  isMuted = true;
  updateAudioUI();
  if (showMsg) showToast('Lagu Muara dinonaktifkan');
}

audioBtn?.addEventListener('click', () => {
  if (isMuted || bgMusic.paused) {
    playMusic(true);
  } else {
    pauseMusic(true);
  }
});

// 4. Lenis Smooth Scroll + GSAP Ticker Sync
const lenis = new Lenis({
  lerp: 0.14,
  smoothWheel: true,
  syncTouch: false,
});
lenis.stop();
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

// Opening Gate
const gateEl = document.getElementById('invitation-gate');
const floatingNav = document.getElementById('floating-nav');
document.getElementById('open-invitation-btn')?.addEventListener('click', () => {
  if (gateEl) {
    animate(gateEl, { opacity: 0, y: -24 }, { duration: 0.35 }).finished.then(() => {
      gateEl.classList.add('hidden');
    });
  }
  floatingNav?.classList.remove('hidden');
  floatingNav?.classList.add('flex');
  lenis.start();
  playMusic(false);
  window.setTimeout(() => ScrollTrigger.refresh(), 100);
});

// 5. Smooth Navigation
const menuEl = document.getElementById('floating-menu');
document.getElementById('menu-toggle-btn')?.addEventListener('click', () => {
  if (!menuEl) return;
  const open = !menuEl.classList.contains('hidden');
  menuEl.classList.toggle('hidden', open);
  menuEl.classList.toggle('grid', !open);
});

document.querySelectorAll('[data-scroll-to]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.getAttribute('data-scroll-to');
    const target = id ? document.getElementById(id) : null;
    if (target) lenis.scrollTo(target, { offset: -12 });
    if (menuEl) {
      menuEl.classList.add('hidden');
      menuEl.classList.remove('grid');
    }
  });
});

// 6. Lightweight Motion inView Reveals & GSAP Floral Parallax
inView('[data-reveal]', (element) => {
  animate(element, { opacity: [0, 1], y: [18, 0] }, { duration: 0.45 });
});

gsap.utils.toArray('[data-parallax-y]').forEach((el) => {
  const yPercent = Number(el.dataset.parallaxY || 18);
  gsap.to(el, {
    yPercent,
    ease: 'none',
    force3D: true,
    scrollTrigger: {
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.35,
    },
  });
});

// 6B. GSAP Parallax khusus Galeri (Ringan, force3D, scrub halus)
if (!prefersReducedMotion) {
  gsap.utils.toArray('[data-gsap-parallax]').forEach((el) => {
    const mode = el.getAttribute('data-gsap-parallax');
    let yFrom = 0;
    let yTo = 0;

    if (mode === 'bg') {
      yFrom = -18;
      yTo = 18;
    } else if (mode === 'flower-left') {
      yFrom = 14;
      yTo = -14;
    } else if (mode === 'flower-right') {
      yFrom = -14;
      yTo = 14;
    } else if (mode === 'main') {
      yFrom = 10;
      yTo = -10;
    }

    gsap.fromTo(
      el,
      { y: yFrom },
      {
        y: yTo,
        ease: 'none',
        force3D: true,
        scrollTrigger: {
          trigger: el.closest('[data-gallery-card]') || el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      }
    );
  });

  // Animasi masuk kartu galeri (sekali jalan, ringan)
  gsap.utils.toArray('[data-gallery-card]').forEach((card, i) => {
    gsap.from(card, {
      opacity: 0,
      y: 24,
      duration: 0.6,
      ease: 'power2.out',
      delay: i * 0.06,
      scrollTrigger: {
        trigger: card,
        start: 'top 88%',
        once: true,
      },
    });
  });
}

// 7. Bottom Chibi Approach Animation (GSAP ScrollTrigger)
(function initBottomChibiStage() {
  const section = document.getElementById('perjalanan-chibi');
  const stage = document.getElementById('chibi-stage');
  const groom = document.getElementById('chibi-groom');
  const bride = document.getElementById('chibi-bride');
  const bgFar = document.getElementById('chibi-bg-far');
  const bgMid = document.getElementById('chibi-bg-mid');
  const burstEl = document.getElementById('chibi-heart-burst');
  const barEl = document.getElementById('chibi-progress-bar');
  const distEl = document.getElementById('chibi-distance');
  const capEl = document.getElementById('chibi-caption');
  const heartBox = document.getElementById('chibi-heart-box');
  if (!section || !stage || !groom || !bride) return;

  let cachedTravel = 0;
  let lastMeters = -1;
  let lastPhase = -1;

  const computeTravel = () => {
    const stageWidth = stage.clientWidth;
    const groomWidth = groom.offsetWidth;
    const brideWidth = bride.offsetWidth;
    const pad = stageWidth < 640 ? 10 : Math.round(stageWidth * 0.08);
    const brideLeft = stageWidth - pad - brideWidth;
    const overlap = stageWidth < 640 ? 14 : 20;
    cachedTravel = Math.max(0, brideLeft - groomWidth + overlap - pad);
  };
  computeTravel();

  const state = { p: 0 };
  gsap.to(state, {
    p: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: section,
      start: 'top top+=12',
      end: 'bottom bottom',
      scrub: 0.2,
      invalidateOnRefresh: true,
      onRefresh: computeTravel,
      onUpdate: (self) => {
        const p = self.progress;
        const bounce = Math.abs(Math.sin(p * Math.PI * 7)) * 9 * (1 - p * 0.92);
        const tilt = Math.sin(p * Math.PI * 7) * 2.5 * (1 - p * 0.85);

        gsap.set(groom, {
          x: cachedTravel * p,
          y: -bounce,
          rotation: tilt,
          scale: 0.94 + p * 0.07,
          force3D: true,
        });
        gsap.set(bride, {
          rotation: -2 * p,
          scale: 0.96 + p * 0.05,
          force3D: true,
        });
        if (bgFar) gsap.set(bgFar, { x: -28 * p, force3D: true });
        if (bgMid) gsap.set(bgMid, { x: 32 * p, force3D: true });
        if (barEl) barEl.style.transform = `scaleX(${Math.max(0.04, p)})`;

        if (burstEl) {
          const burst = p > 0.82 ? Math.min(1, (p - 0.82) / 0.14) : 0;
          burstEl.style.opacity = String(burst);
          burstEl.style.transform = `translate3d(0, ${-10 * burst}px, 0) scale(${0.75 + burst * 0.3})`;
        }

        const meters = Math.max(0, Math.round((1 - p) * 100));
        if (meters !== lastMeters && distEl) {
          lastMeters = meters;
          distEl.textContent = meters === 0 ? '0 m • Bersanding!' : `${meters} meter lagi`;
          if (heartBox) {
            heartBox.classList.toggle('bg-pink-500', meters <= 8);
            heartBox.classList.toggle('text-white', meters <= 8);
            heartBox.classList.toggle('bg-emerald-100', meters > 8);
            heartBox.classList.toggle('text-emerald-700', meters > 8);
          }
        }

        const phase = p < 0.3 ? 0 : p < 0.75 ? 1 : p < 0.92 ? 2 : 3;
        if (phase !== lastPhase && capEl) {
          lastPhase = phase;
          capEl.textContent = [
            'Langkah Awal — Amikhoirinazri mulai berjalan menuju pelaminan',
            'Semakin Dekat — Menjemput restu menuju Syifa Fahira',
            'Selangkah Lagi — Jantung berdebar penuh syukur',
            'Bersanding! — Syifa Fahira & Amikhoirinazri Siregar dipertemukan dalam akad',
          ][phase];
        }
      },
    },
  });
})();

// 8. Countdown Timer -> Minggu, 17 Januari 2027 09:00 WIB
const targetMs = new Date('2027-01-17T09:00:00+07:00').getTime();
function tickCountdown() {
  const diff = Math.max(0, targetMs - Date.now());
  const d = String(Math.floor(diff / 86400000)).padStart(2, '0');
  const h = String(Math.floor((diff / 3600000) % 24)).padStart(2, '0');
  const m = String(Math.floor((diff / 60000) % 60)).padStart(2, '0');
  const s = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');
  const dEl = document.getElementById('cd-days');
  const hEl = document.getElementById('cd-hours');
  const mEl = document.getElementById('cd-minutes');
  const sEl = document.getElementById('cd-seconds');
  if (dEl) dEl.textContent = d;
  if (hEl) hEl.textContent = h;
  if (mEl) mEl.textContent = m;
  if (sEl) sEl.textContent = s;
}
tickCountdown();
window.setInterval(tickCountdown, 1000);

// 9. Copy Buttons & .ICS Calendar
async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    showToast(text);
  }
}

document.getElementById('copy-address-btn')?.addEventListener('click', () => {
  void copyText(VENUE_FULL_ADDRESS, 'Alamat lokasi berhasil disalin!');
});

document.getElementById('copy-seabank-btn')?.addEventListener('click', () => {
  void copyText('901150990030', 'Nomor SeaBank 901150990030 berhasil disalin!');
});

document.querySelectorAll('[data-copy-phone]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const phone = btn.getAttribute('data-copy-phone') || '';
    void copyText(phone, `Nomor ${phone} berhasil disalin!`);
  });
});

document.getElementById('download-ics-btn')?.addEventListener('click', () => {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Syifa Wedding//Undangan Digital//ID',
    'BEGIN:VEVENT',
    'UID:syifa-wedding-2027-01-17@syifawedding.id',
    'DTSTAMP:20261215T000000Z',
    'DTSTART:20270117T013000Z',
    'DTEND:20270117T090000Z',
    'SUMMARY:Pernikahan Syifa Fahira & Amikhoirinazri Siregar (Syifa Wedding)',
    `LOCATION:${VENUE_FULL_ADDRESS}`,
    'DESCRIPTION:Akad Nikah & Resepsi Pernikahan Syifa Fahira & Amikhoirinazri Siregar di Jalan Mangaan Pasar 2 Mabar Gang Lapangan Bola.',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Syifa-Wedding-17-Januari-2027.ics';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Jadwal acara (.ics) berhasil diunduh!');
});

// 10. QRIS Generation & Modal
let qrisDataUrl = '';
const qrisImg = document.getElementById('qris-img');
const qrisModal = document.getElementById('qris-modal');
const qrisModalImg = document.getElementById('qris-modal-img');

QRCode.toDataURL(QRIS_PAYLOAD, {
  width: 340,
  margin: 2,
  color: { dark: '#1b3d2d', light: '#ffffff' },
  errorCorrectionLevel: 'M',
})
  .then((url) => {
    qrisDataUrl = url;
    if (qrisImg) qrisImg.src = url;
    if (qrisModalImg) qrisModalImg.src = url;
  })
  .catch(() => {});

const openQrisModal = () => {
  qrisModal?.classList.remove('hidden');
  qrisModal?.classList.add('flex');
};
const closeQrisModal = () => {
  qrisModal?.classList.add('hidden');
  qrisModal?.classList.remove('flex');
};
document.getElementById('qris-preview-btn')?.addEventListener('click', openQrisModal);
document.getElementById('qris-zoom-btn')?.addEventListener('click', openQrisModal);
document.getElementById('qris-modal-close')?.addEventListener('click', closeQrisModal);
qrisModal?.addEventListener('click', (e) => {
  if (e.target === qrisModal) closeQrisModal();
});

const downloadQris = () => {
  if (!qrisDataUrl) return;
  const a = document.createElement('a');
  a.href = qrisDataUrl;
  a.download = 'QRIS-Syifa-Wedding-SeaBank-901150990030.png';
  a.click();
  showToast('Gambar QRIS berhasil diunduh!');
};
document.getElementById('qris-download-btn')?.addEventListener('click', downloadQris);
document.getElementById('qris-modal-download')?.addEventListener('click', downloadQris);

// 11. Gallery Modal — DISESUAIKAN dengan gambar terbaru (chibipelaminan, jawa, mandailing)
const galleryModal = document.getElementById('gallery-modal');
const galleryVisual = document.getElementById('gallery-modal-visual');
const galleryBadge = document.getElementById('gallery-modal-badge');
const galleryTitle = document.getElementById('gallery-modal-title');
const gallerySub = document.getElementById('gallery-modal-subtitle');

function closeGalleryModal() {
  galleryModal?.classList.add('hidden');
  galleryModal?.classList.remove('flex');
}

document.querySelectorAll('[data-gallery-card]').forEach((card) => {
  card.addEventListener('click', () => {
    const mode = card.getAttribute('data-mode');
    if (galleryBadge) galleryBadge.textContent = card.getAttribute('data-badge') || '';
    if (galleryTitle) galleryTitle.textContent = card.getAttribute('data-title') || '';
    if (gallerySub) gallerySub.textContent = card.getAttribute('data-subtitle') || '';

    if (galleryVisual) {
      if (mode === 'couple') {
        galleryVisual.innerHTML =
          '<img src="/images/chibipelaminan.jpeg" alt="3D Chibi Syifa Fahira & Ami Khoirinazri Siregar" class="h-full w-auto max-w-full object-contain rounded-2xl" />';
      } else if (mode === 'bride') {
        galleryVisual.innerHTML =
          '<img src="/images/jawa.jpeg" alt="3D Chibi Syifa Fahira" class="h-[92%] w-auto object-contain rounded-2xl" />';
      } else {
        galleryVisual.innerHTML =
          '<img src="/images/mandailing.jpeg" alt="3D Chibi Ami Khoirinazri Siregar" class="h-[92%] w-auto object-contain rounded-2xl" />';
      }
    }

    galleryModal?.classList.remove('hidden');
    galleryModal?.classList.add('flex');
  });
});

document.getElementById('gallery-modal-close')?.addEventListener('click', closeGalleryModal);
galleryModal?.addEventListener('click', (e) => {
  if (e.target === galleryModal) closeGalleryModal();
});

// 12. RSVP Form & Guestbook (localStorage)
const STORAGE_KEY = 'syifa_fahira_ami_rsvp_v1';
const defaultWishes = [
  {
    name: 'Nadia Putri & Keluarga',
    attendance: 'Hadir',
    guests: 2,
    message:
      'MasyaAllah selamat menempuh hidup baru Syifa Fahira & Amikhoirinazri Siregar! InsyaAllah kami merapat ke Jl. Mangaan Pasar 2 Mabar.',
    createdAt: '2 jam lalu',
  },
  {
    name: 'Bang Fajar (Mabar)',
    attendance: 'Hadir',
    guests: 1,
    message:
      'Barakallahu lakuma wa baraka alaikuma! Semoga sakinah mawaddah warahmah.',
    createdAt: '5 jam lalu',
  },
  {
    name: 'Rina & Sahabat Kampus',
    attendance: 'InsyaAllah Hadir',
    guests: 3,
    message:
      'Suka banget latar bunga tulip & lili-nya lembut, lancar sampai 17 Januari 2027 ya Syifa Wedding!',
    createdAt: '1 hari lalu',
  },
];

let wishes = defaultWishes;
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed) && parsed.length > 0) wishes = parsed;
  }
} catch {}

let selectedAttendance = 'Hadir';
const guestsWrapper = document.getElementById('guests-wrapper');
const attendanceBtns = document.querySelectorAll('[data-attendance]');

attendanceBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedAttendance = btn.getAttribute('data-attendance') || 'Hadir';
    attendanceBtns.forEach((b) => {
      const active = b === btn;
      b.classList.toggle('border-emerald-500', active);
      b.classList.toggle('bg-emerald-600', active);
      b.classList.toggle('text-white', active);
      b.classList.toggle('border-emerald-200', !active);
      b.classList.toggle('bg-white', !active);
      b.classList.toggle('text-emerald-900', !active);
    });
    if (guestsWrapper) {
      guestsWrapper.classList.toggle('hidden', selectedAttendance === 'Belum Bisa Hadir');
    }
  });
});

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderWishes() {
  const listEl = document.getElementById('wishes-list');
  const hadirEl = document.getElementById('stat-hadir');
  const tamuEl = document.getElementById('stat-tamu');
  if (!listEl) return;

  const totalHadir = wishes.filter((w) => w.attendance !== 'Belum Bisa Hadir').length;
  const totalTamu = wishes.reduce((acc, w) => acc + (w.guests || 0), 0);
  if (hadirEl) hadirEl.textContent = `${totalHadir} Konfirmasi`;
  if (tamuEl) tamuEl.textContent = `${totalTamu} Tamu`;

  listEl.innerHTML = wishes
    .map((w) => {
      const badgeClass =
        w.attendance === 'Belum Bisa Hadir'
          ? 'bg-rose-100 text-rose-800'
          : 'bg-emerald-100 text-emerald-800';
      const guestSuffix = w.guests > 0 ? ` • ${w.guests} org` : '';
      return `
        <div class="rounded-2xl border border-pink-100 bg-white p-4 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-sm font-bold text-emerald-950">${escapeHtml(w.name)}</p>
            <span class="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badgeClass}">
              ${escapeHtml(w.attendance)}${guestSuffix}
            </span>
          </div>
          <p class="mt-1.5 text-xs leading-relaxed text-emerald-900/85 sm:text-sm">${escapeHtml(w.message)}</p>
          <p class="mt-2 text-[10px] font-medium text-emerald-800/55">${escapeHtml(w.createdAt)}</p>
        </div>
      `;
    })
    .join('');
}
renderWishes();

document.getElementById('rsvp-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const nameVal = document.getElementById('rsvp-name')?.value.trim() || '';
  const msgVal = document.getElementById('rsvp-message')?.value.trim() || '';
  const guestsVal = Number(document.getElementById('rsvp-guests')?.value || 1);
  if (!nameVal || !msgVal) {
    showToast('Mohon isi nama lengkap serta ucapan doa Anda.');
    return;
  }
  wishes = [
    {
      name: nameVal,
      attendance: selectedAttendance,
      guests: selectedAttendance === 'Belum Bisa Hadir' ? 0 : guestsVal,
      message: msgVal,
      createdAt: 'Baru saja',
    },
    ...wishes,
  ];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes));
  } catch {}
  const msgInput = document.getElementById('rsvp-message');
  if (msgInput) msgInput.value = '';
  renderWishes();
  showToast('Terima kasih! Konfirmasi RSVP & doa Anda telah tercatat.');
});

// 13. FAQ Accordion
const faqItems = document.querySelectorAll('[data-faq-item]');
faqItems.forEach((item) => {
  const btn = item.querySelector('[data-faq-btn]');
  const panel = item.querySelector('[data-faq-panel]');
  const icon = item.querySelector('[data-faq-icon]');
  btn?.addEventListener('click', () => {
    const isOpen = btn.getAttribute('aria-expanded') === 'true';
    faqItems.forEach((other) => {
      const oBtn = other.querySelector('[data-faq-btn]');
      const oPanel = other.querySelector('[data-faq-panel]');
      const oIcon = other.querySelector('[data-faq-icon]');
      oBtn?.setAttribute('aria-expanded', 'false');
      oPanel?.classList.add('hidden');
      oIcon?.classList.remove('rotate-180', 'bg-pink-500', 'text-white');
      oIcon?.classList.add('bg-emerald-100', 'text-emerald-800');
      other.classList.remove('border-emerald-300', 'bg-emerald-50/80');
      other.classList.add('border-emerald-200/70', 'bg-white/95');
    });
    if (!isOpen) {
      btn.setAttribute('aria-expanded', 'true');
      panel?.classList.remove('hidden');
      icon?.classList.add('rotate-180', 'bg-pink-500', 'text-white');
      icon?.classList.remove('bg-emerald-100', 'text-emerald-800');
      item.classList.add('border-emerald-300', 'bg-emerald-50/80');
      item.classList.remove('border-emerald-200/70', 'bg-white/95');
    }
  });
});