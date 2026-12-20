(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');

  /* ---------- Data ---------- */
  const ROOMS = [
    { id: 'std-a', name: 'Studio Room',     type: 'standard', price: 3200,  size: 24, guests: 2 },
    { id: 'std-b', name: 'Twin Room',       type: 'standard', price: 3600,  size: 26, guests: 2 },
    { id: 'dlx-a', name: 'Deluxe King',     type: 'deluxe',   price: 5400,  size: 34, guests: 3 },
    { id: 'dlx-b', name: 'Deluxe Terrace',  type: 'deluxe',   price: 6200,  size: 38, guests: 3 },
    { id: 'ste-a', name: 'Junior Suite',    type: 'suite',    price: 9800,  size: 52, guests: 4 },
    { id: 'ste-b', name: 'Aditya Suite',    type: 'suite',    price: 15500, size: 80, guests: 6 },
  ];

  /* ---------- Mobile nav ---------- */
  const nav = $('#nav'), menuBtn = $('#menuBtn');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.textContent = open ? 'Close' : 'Menu';
  };
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* ---------- Rooms ---------- */
  const roomList = $('#roomList'), roomSelect = $('select[name=room]');
  function renderRooms(filter = 'all') {
    const list = ROOMS.filter(r => filter === 'all' || r.type === filter);
    roomList.innerHTML = list.map((r, i) => `
      <article class="room" style="animation-delay:${i * 60}ms">
        <div class="room-art" data-n="${String(ROOMS.indexOf(r) + 1).padStart(2, '0')}"></div>
        <h3>${r.name}</h3>
        <p class="meta">${r.type[0].toUpperCase() + r.type.slice(1)} · ${r.size} m² · up to ${r.guests} guests</p>
        <div class="row">
          <span class="price">${inr(r.price)} <small>/ night</small></span>
          <button class="link-btn" data-book="${r.id}">Book →</button>
        </div>
      </article>`).join('');
  }
  roomSelect.innerHTML = ROOMS.map(r => `<option value="${r.id}">${r.name} — ${inr(r.price)}</option>`).join('');
  renderRooms();

  $$('.chip').forEach(c => c.addEventListener('click', () => {
    $$('.chip').forEach(x => x.classList.remove('active'));
    c.classList.add('active');
    renderRooms(c.dataset.filter);
  }));
  roomList.addEventListener('click', e => {
    const b = e.target.closest('[data-book]');
    if (!b) return;
    roomSelect.value = b.dataset.book;
    updateTotal();
    $('#book').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => $('input[name=name]').focus({ preventScroll: true }), 600);
  });

  /* ---------- Booking form ---------- */
  const form = $('#bookForm'), msg = $('#formMsg');
  const today = new Date().toISOString().slice(0, 10);
  form.in.min = today; form.out.min = today;

  const nightsBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
  function updateTotal() {
    const room = ROOMS.find(r => r.id === form.room.value);
    const n = form.in.value && form.out.value ? nightsBetween(form.in.value, form.out.value) : 0;
    const total = n > 0 ? n * room.price * 1.12 : 0; // incl. 12% tax
    $('#total').textContent = inr(total);
    $('#nights').textContent = n > 0 ? `${n} night${n > 1 ? 's' : ''} · incl. 12% tax` : 'Select dates';
    return { room, n, total };
  }
  ['in', 'out', 'room', 'guests'].forEach(n => form[n].addEventListener('input', () => {
    if (n === 'in' && form.in.value) form.out.min = form.in.value;
    updateTotal();
  }));
  updateTotal();

  const setErr = (el, text) => { el.parentElement.querySelector('.err').textContent = text; };
  function validate() {
    let ok = true;
    const room = ROOMS.find(r => r.id === form.room.value);
    $$('.err', form).forEach(e => e.textContent = '');
    if (form.name.value.trim().length < 2) { setErr(form.name, 'Please enter your name.'); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.value)) { setErr(form.email, 'Enter a valid email.'); ok = false; }
    if (!form.in.value) { setErr(form.in, 'Choose a date.'); ok = false; }
    else if (form.in.value < today) { setErr(form.in, 'Date is in the past.'); ok = false; }
    if (!form.out.value) { setErr(form.out, 'Choose a date.'); ok = false; }
    else if (form.in.value && nightsBetween(form.in.value, form.out.value) < 1) { setErr(form.out, 'Must be after check-in.'); ok = false; }
    const g = +form.guests.value;
    if (!(g >= 1) || g > room.guests) { setErr(form.guests, `Max ${room.guests} guests for this room.`); ok = false; }
    return ok;
  }

  /* ---------- Bookings (localStorage) ---------- */
  const KEY = 'aditya.bookings';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} };
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function renderBookings() {
    const list = load(), ul = $('#bookings');
    ul.innerHTML = list.length ? list.map(b => `
      <li><b>${esc(b.room)}</b>
        <span>${esc(b.name)} · ${b.in} → ${b.out}</span>
        <span>${inr(b.total)} · Ref ${b.ref}</span>
        <button data-cancel="${b.ref}">Cancel</button>
      </li>`).join('') : '<li class="empty">No bookings yet.</li>';
  }
  $('#bookings').addEventListener('click', e => {
    const ref = e.target.dataset.cancel;
    if (!ref) return;
    save(load().filter(b => b.ref !== ref));
    renderBookings();
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    msg.className = 'form-msg';
    if (!validate()) { msg.textContent = 'Please fix the highlighted fields.'; return; }
    const { room, total } = updateTotal();
    const booking = {
      ref: 'AD' + Math.random().toString(36).slice(2, 7).toUpperCase(),
      name: form.name.value.trim(), email: form.email.value.trim(),
      in: form.in.value, out: form.out.value, room: room.name, total
    };
    save([booking, ...load()]);
    renderBookings();
    msg.className = 'form-msg ok';
    msg.textContent = `Confirmed! Reference ${booking.ref}. A confirmation will be sent to ${booking.email}.`;
    form.reset(); form.guests.value = 2; updateTotal();
  });
  renderBookings();

  /* ---------- Dashboard (demo data) ---------- */
  const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  function refreshDash() {
    const occ = rnd(55, 95);
    $('#occVal').textContent = occ + '%';
    $('#occBar').style.width = occ + '%';
    $('#kArr').textContent = rnd(8, 30);
    $('#kDep').textContent = rnd(6, 28);
    $('#kClean').textContent = rnd(80, 140);
    $('#kRev').textContent = rnd(250000, 620000).toLocaleString('en-IN');
  }
  $('#refreshBtn').addEventListener('click', refreshDash);

  /* ---------- Count-up stats + reveal on scroll ---------- */
  const countUp = el => {
    const end = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now(), dur = 1200;
    const tick = t => {
      const p = Math.min((t - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * eased) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  $$('.section, .stat, .hero-block').forEach(el => el.classList.add('reveal'));
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      $$('[data-count]', en.target).forEach(countUp);
      if (en.target.dataset.count) countUp(en.target);
      io.unobserve(en.target);
    });
  }, { threshold: .15 }) : null;
  $$('.reveal').forEach(el => io ? io.observe(el) : (el.classList.add('in'), $$('[data-count]', el).forEach(countUp)));

  $('#year').textContent = new Date().getFullYear() + ' Aditya Hospitality';
})();
