/* ─── SANDONIA GOLF CLUB — MAIN JS ─── */

/* ── NAVBAR SCROLL EFFECT ── */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
});

/* ── MOBILE NAV TOGGLE ── */
const navToggle = document.getElementById('navToggle');
const navLinks  = document.getElementById('navLinks');
navToggle.addEventListener('click', () => {
  navLinks.classList.toggle('open');
  const spans = navToggle.querySelectorAll('span');
  if (navLinks.classList.contains('open')) {
    spans[0].style.transform = 'rotate(45deg) translateY(7px)';
    spans[1].style.opacity   = '0';
    spans[2].style.transform = 'rotate(-45deg) translateY(-7px)';
  } else {
    spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
  }
});
document.querySelectorAll('.nav-links a').forEach(a => {
  a.addEventListener('click', () => {
    navLinks.classList.remove('open');
    navToggle.querySelectorAll('span').forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
  });
});

/* ── SCROLL REVEAL OBSERVER ── */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('revealed');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal-up, .reveal-left, .reveal-right').forEach(el => {
  revealObserver.observe(el);
});

/* ── ACTIVE NAV LINK HIGHLIGHTING ── */
const sections = document.querySelectorAll('section[id]');
const navAnchorLinks = document.querySelectorAll('.nav-links a[href^="#"]');
const activeObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navAnchorLinks.forEach(a => a.classList.remove('active'));
      const matching = document.querySelector(`.nav-links a[href="#${entry.target.id}"]`);
      if (matching) matching.classList.add('active');
    }
  });
}, { threshold: 0.4 });
sections.forEach(s => activeObserver.observe(s));

/* ── DATE PICKER MINIMUM DATE ── */
const dateInput = document.getElementById('date');
if (dateInput) {
  const today = new Date();
  const yyyy  = today.getFullYear();
  const mm    = String(today.getMonth() + 1).padStart(2, '0');
  const dd    = String(today.getDate()).padStart(2, '0');
  dateInput.min = `${yyyy}-${mm}-${dd}`;
  // Set max booking to 90 days ahead
  const max = new Date(today.getTime() + 90 * 24 * 60 * 60 * 1000);
  const mxY = max.getFullYear();
  const mxM = String(max.getMonth() + 1).padStart(2, '0');
  const mxD = String(max.getDate()).padStart(2, '0');
  dateInput.max = `${mxY}-${mxM}-${mxD}`;
}

/* ── PRICING LOGIC ── */
const WEEKDAY_SPECIALS = {
  1: 275,  // Monday
  2: 300,  // Tuesday
  3: 350,  // Wednesday
  4: 375,  // Thursday
  5: 400   // Friday
};
const WALKING_WEEKDAY = 100;
const WEEKEND_GREEN_FEE = 130;
const CART_HIRE = 350;
const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function calculateQuote(dateStr, numPlayers, transport) {
  const date = new Date(dateStr + 'T00:00:00');
  const dayOfWeek = date.getDay(); // 0=Sun, 6=Sat
  const dayName = DAY_NAMES[dayOfWeek];
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const wantsCart = transport === 'cart';
  const lines = [];
  let total = 0;

  if (isWeekend) {
    // Weekend: standard rates, no specials
    const greenTotal = WEEKEND_GREEN_FEE * numPlayers;
    lines.push({ label: `Green fees (${numPlayers} player${numPlayers > 1 ? 's' : ''} x R${WEEKEND_GREEN_FEE})`, value: greenTotal });
    total += greenTotal;
    if (wantsCart) {
      const numCarts = Math.ceil(numPlayers / 2);
      const cartTotal = CART_HIRE * numCarts;
      lines.push({ label: `Cart hire (${numCarts} cart${numCarts > 1 ? 's' : ''} x R${CART_HIRE})`, value: cartTotal });
      total += cartTotal;
    }
  } else {
    // Weekday
    const specialPrice = WEEKDAY_SPECIALS[dayOfWeek];
    if (wantsCart) {
      // Special: 2 players + cart per special
      const numSpecials = Math.floor(numPlayers / 2);
      const remainder = numPlayers % 2;
      if (numSpecials > 0) {
        const specialTotal = specialPrice * numSpecials;
        lines.push({ label: `${dayName} special (${numSpecials}x 2-player + cart @ R${specialPrice})`, value: specialTotal });
        total += specialTotal;
      }
      if (remainder > 0) {
        // Odd player out walks at weekday walking rate
        lines.push({ label: `1 additional walking player`, value: WALKING_WEEKDAY });
        total += WALKING_WEEKDAY;
      }
    } else {
      // Walking: R100 per player
      const walkTotal = WALKING_WEEKDAY * numPlayers;
      lines.push({ label: `Walking (${numPlayers} player${numPlayers > 1 ? 's' : ''} x R${WALKING_WEEKDAY})`, value: walkTotal });
      total += walkTotal;
    }
  }

  return { lines, total, dayName, isWeekend };
}

/* ── BOOKING FORM — STEP LOGIC ── */
const bookingForm    = document.getElementById('bookingForm');
const bookingSuccess = document.getElementById('bookingSuccess');
const step1          = document.getElementById('step1');
const step2          = document.getElementById('step2');
const getQuoteBtn    = document.getElementById('getQuoteBtn');
const backToStep1    = document.getElementById('backToStep1');
const confirmBtn     = document.getElementById('confirmBookingBtn');
const stepDots       = document.querySelectorAll('.step-dot');
const stepLine       = document.querySelector('.step-line');

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function showError(input, message) {
  clearError(input);
  input.style.borderColor = '#e53e3e';
  const err = document.createElement('p');
  err.className = 'form-error';
  err.textContent = message;
  err.style.cssText = 'color:#e53e3e;font-size:.78rem;margin-top:6px;';
  input.parentNode.appendChild(err);
}

function clearError(input) {
  input.style.borderColor = '';
  const existing = input.parentNode.querySelector('.form-error');
  if (existing) existing.remove();
}

function setStep(num) {
  stepDots.forEach(d => {
    const s = parseInt(d.dataset.step);
    d.classList.toggle('active', s === num);
    d.classList.toggle('completed', s < num);
  });
  if (stepLine) stepLine.classList.toggle('active', num >= 2);
  step1.style.display = num === 1 ? '' : 'none';
  step2.style.display = num === 2 ? '' : 'none';
}

let currentQuote = null;

if (getQuoteBtn) {
  getQuoteBtn.addEventListener('click', () => {
    let valid = true;
    const fname     = bookingForm.fname;
    const lname     = bookingForm.lname;
    const email     = bookingForm.email;
    const date      = bookingForm.date;
    const teeTime   = bookingForm['tee-time'];
    const players   = bookingForm.players;
    const holes     = bookingForm.holes;
    const transport = bookingForm.transport;

    [fname, lname, email, date, teeTime, players, holes, transport].forEach(clearError);

    if (!fname.value.trim()) { showError(fname, 'First name is required'); valid = false; }
    if (!lname.value.trim()) { showError(lname, 'Last name is required');  valid = false; }
    if (!email.value.trim() || !validateEmail(email.value)) {
      showError(email, 'Please enter a valid email address'); valid = false;
    }
    if (!date.value)      { showError(date, 'Please select a date');        valid = false; }
    if (!teeTime.value)   { showError(teeTime, 'Please select a tee time'); valid = false; }
    if (!players.value)   { showError(players, 'Please select player count'); valid = false; }
    if (!holes.value)     { showError(holes, 'Please select 9 or 18 holes'); valid = false; }
    if (!transport.value) { showError(transport, 'Please select cart or walking'); valid = false; }

    if (!valid) return;

    // Calculate quote
    const numPlayers = parseInt(players.value);
    const quote = calculateQuote(date.value, numPlayers, transport.value);
    currentQuote = {
      ...quote,
      fname: fname.value.trim(),
      lname: lname.value.trim(),
      email: email.value.trim(),
      phone: bookingForm.phone.value.trim(),
      date: date.value,
      teeTime: teeTime.value,
      players: numPlayers,
      holes: holes.value,
      transport: transport.value === 'cart' ? 'With Cart' : 'Walking',
      notes: bookingForm.notes.value.trim()
    };

    // Format date for display
    const dateObj = new Date(date.value + 'T00:00:00');
    const displayDate = dateObj.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    // Render quote details
    document.getElementById('quoteDetails').innerHTML = `
      <div class="quote-detail-item"><strong>${currentQuote.fname} ${currentQuote.lname}</strong></div>
      <div class="quote-detail-item">${displayDate}</div>
      <div class="quote-detail-item">Tee time: ${currentQuote.teeTime}</div>
      <div class="quote-detail-item">${currentQuote.players} player${currentQuote.players > 1 ? 's' : ''} &middot; ${currentQuote.holes}</div>
      <div class="quote-detail-item">${currentQuote.transport}</div>
    `;

    // Render breakdown
    const breakdownHtml = quote.lines.map(l =>
      `<div class="quote-line">
        <span class="quote-line-label">${l.label}</span>
        <span class="quote-line-value">R${l.value}</span>
      </div>`
    ).join('');
    document.getElementById('quoteBreakdown').innerHTML = breakdownHtml;
    document.getElementById('quoteTotalPrice').textContent = `R${quote.total}`;

    setStep(2);
    // Scroll to top of form
    document.querySelector('.booking-form-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

if (backToStep1) {
  backToStep1.addEventListener('click', () => setStep(1));
}

if (confirmBtn) {
  confirmBtn.addEventListener('click', () => {
    if (!currentQuote) return;

    const q = currentQuote;
    const dateObj = new Date(q.date + 'T00:00:00');
    const displayDate = dateObj.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    // Build email body
    const breakdownText = q.lines.map(l => `  ${l.label}: R${l.value}`).join('\n');
    const subject = `Tee Time Booking — ${q.fname} ${q.lname} — ${displayDate}`;
    const body = [
      `NEW BOOKING REQUEST`,
      ``,
      `Name: ${q.fname} ${q.lname}`,
      `Email: ${q.email}`,
      q.phone ? `Phone: ${q.phone}` : '',
      ``,
      `Date: ${displayDate}`,
      `Tee Time: ${q.teeTime}`,
      `Players: ${q.players}`,
      `Holes: ${q.holes}`,
      `Transport: ${q.transport}`,
      q.notes ? `Special Requests: ${q.notes}` : '',
      ``,
      `--- PRICE ESTIMATE ---`,
      breakdownText,
      ``,
      `ESTIMATED TOTAL: R${q.total}`,
      `(Payment on the day at the clubhouse)`,
      ``,
      `---`,
      `Sent via Sandonia Golf Club website`
    ].filter(Boolean).join('\n');

    // Open mailto to the club
    const mailtoLink = `mailto:sandoniagolfcourse@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoLink, '_blank');

    // Show success
    bookingForm.style.display = 'none';
    document.getElementById('confirmEmail').textContent = q.email;
    bookingSuccess.style.display = 'block';
    bookingSuccess.style.animation = 'fadeInUp .6s ease both';
  });
}

function resetBooking() {
  if (bookingForm) {
    bookingForm.reset();
    bookingForm.style.display = '';
    setStep(1);
    currentQuote = null;
  }
  if (bookingSuccess) bookingSuccess.style.display = 'none';
}

/* ── SMOOTH SCROLL WITH OFFSET FOR FIXED NAV ── */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const navHeight = navbar.offsetHeight;
    const top = target.getBoundingClientRect().top + window.scrollY - navHeight - 12;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});

/* ── GALLERY LIGHTBOX (simple) ── */
const galleryItems = document.querySelectorAll('.gallery-item');
let lightbox = null;

function createLightbox(src, alt) {
  if (lightbox) lightbox.remove();
  lightbox = document.createElement('div');
  lightbox.style.cssText = `
    position:fixed; inset:0; z-index:9999;
    background:rgba(0,0,0,.92); display:flex;
    align-items:center; justify-content:center; cursor:zoom-out;
    animation: fadeIn .3s ease;
  `;
  const img = document.createElement('img');
  img.src = src.replace(/w=\d+/, 'w=1400');
  img.alt = alt;
  img.style.cssText = 'max-width:90vw; max-height:88vh; border-radius:8px; object-fit:contain; box-shadow:0 20px 60px rgba(0,0,0,.5);';
  const close = document.createElement('button');
  close.innerHTML = '×';
  close.style.cssText = `
    position:absolute; top:24px; right:32px;
    background:none; border:none; color:white; font-size:3rem;
    cursor:pointer; line-height:1; opacity:.8; transition:.2s;
  `;
  close.onmouseenter = () => close.style.opacity = '1';
  close.onmouseleave = () => close.style.opacity = '.8';
  lightbox.appendChild(img);
  lightbox.appendChild(close);
  document.body.appendChild(lightbox);
  document.body.style.overflow = 'hidden';

  const closeLightbox = () => {
    lightbox.remove();
    document.body.style.overflow = '';
  };
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox || e.target === close) closeLightbox(); });
  document.addEventListener('keydown', function esc(e) {
    if (e.key === 'Escape') { closeLightbox(); document.removeEventListener('keydown', esc); }
  });
}

galleryItems.forEach(item => {
  item.addEventListener('click', () => {
    const img = item.querySelector('img');
    createLightbox(img.src, img.alt);
  });
});

/* ── COUNTER ANIMATION ── */
function animateCounter(el, target, duration = 1600) {
  const suffix = el.dataset.suffix || '';
  const start  = performance.now();
  const update = (time) => {
    const elapsed  = time - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased    = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(eased * target) + suffix;
    if (progress < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

const statsObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const nums = entry.target.querySelectorAll('.stat-num');
      nums.forEach(num => {
        const raw = parseFloat(num.textContent.replace(/[^\d.]/g, ''));
        if (!isNaN(raw) && raw > 0) {
          const small = num.querySelector('small');
          const suffix = small ? small.outerHTML : '';
          animateCounter({
            get textContent() { return num.textContent; },
            set textContent(v) { num.innerHTML = v + suffix; },
            dataset: { suffix: '' }
          }, raw);
        }
      });
      statsObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

const heroStats = document.querySelector('.hero-stats');
if (heroStats) statsObserver.observe(heroStats);
