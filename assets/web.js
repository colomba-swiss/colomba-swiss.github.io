// Colomba: guľa Heidi, film a prehrávka zaznamenaného rozhovoru. Bez knižníc, von ide len formulár, a to na náš vlastný príjem.
const pokoj = matchMedia('(prefers-reduced-motion: reduce)').matches, D = document
D.documentElement.classList.add('js')
const vid = (el, f, o) => { const io = new IntersectionObserver(z => z.forEach(x => f(x.isIntersecting, io)), o); io.observe(el) }

// guľa
const orby = [...D.querySelectorAll('[data-orb]')], G = new Map()
const spusti = async () => {
  const { createOrb } = await import('./orb.js')
  for (const el of orby) vid(el, (v, io) => {
    if (!v) return
    io.disconnect(); const o = createOrb(el, { size: el.clientWidth, state: 'ruhe', mix: 0 }); G.set(el, o)
    new ResizeObserver(() => o.set({ size: el.clientWidth })).observe(el)
    // kde grafika živú guľu nenakreslí, ostáva jej ostrý stojaci obraz (web.css), nie náhrada z prechodov
    const stav = () => el.toggleAttribute('data-ziva', o.renderer === 'shader'); stav(); setInterval(stav, 1500)
  })
}
if (orby.length && !pokoj) (window.requestIdleCallback || setTimeout)(spusti)
const orb = (el, state) => G.get(el?.closest('section')?.querySelector('[data-orb]'))?.set({ state })

// film: hrá, len keď ho vidno, a dá sa zastaviť
const film = D.querySelector('.film')
if (film) {
  const v = [...film.querySelectorAll('video')].find(x => x.offsetParent), b = film.querySelector('.stop'); let chce = !pokoj
  v.loop = true
  const tma = matchMedia('(prefers-color-scheme: dark)'), subor = () => tma.matches ? v.dataset.tma : v.dataset.src
  const nacitaj = () => { if (!v.src) v.src = subor() }
  v.addEventListener('playing', () => v.classList.add('ide'))
  tma.addEventListener('change', () => { if (!v.src) return; const isiel = !v.paused; v.classList.remove('ide'); v.src = subor(); if (isiel) v.play().catch(() => {}) })
  const text = () => { b.textContent = v.paused ? b.dataset.play : b.dataset.pause }
  v.onplay = v.onpause = text; text()
  b.onclick = () => { chce = v.paused; nacitaj(); chce ? v.play() : v.pause() }
  vid(film, ide => { if (ide && chce) { nacitaj(); v.play().catch(() => {}) } else if (v.src) v.pause() }, { threshold: .25 })
}

// prehrávka: text je v stránke celý, len sa postupne odkrýva
const beh = new WeakMap()
const prehraj = async roz => {
  const ja = {}; beh.set(roz, ja)
  const cakaj = ms => new Promise(r => setTimeout(r, ms)), plati = () => beh.get(roz) === ja && !roz.hidden
  roz.classList.add('hraje'); roz.querySelectorAll('.on').forEach(x => x.classList.remove('on')); await cakaj(200)
  for (const t of roz.children) {
    if (!plati()) break
    if (t.matches('.q')) { t.classList.add('on'); await cakaj(800) }
    else if (t.matches('.a')) {
      orb(roz, 'denkt'); await cakaj(650); if (!plati()) break
      t.classList.add('on'); orb(roz, 'spricht')
      for (const i of t.querySelectorAll('i')) { if (!plati()) break; i.classList.add('on'); await cakaj(34) }
      orb(roz, 'ruhe'); await cakaj(420)
    } else { t.classList.add('on'); await cakaj(1100) }
  }
  if (beh.get(roz) === ja) roz.classList.remove('hraje')
}
for (const sek of D.querySelectorAll('.hovor')) {
  const rozy = [...sek.querySelectorAll('.roz')], tabs = [...sek.querySelectorAll('[role=tab]')]
  const hraj = r => pokoj ? r.classList.remove('hraje') : prehraj(r)
  const vyber = i => { tabs.forEach((t, j) => { t.setAttribute('aria-selected', j === i); t.tabIndex = j === i ? 0 : -1 }); rozy.forEach((r, j) => { r.hidden = j !== i }); hraj(rozy[i]) }
  tabs.forEach((t, i) => {
    t.onclick = () => vyber(i)
    t.onkeydown = ev => { const k = { ArrowRight: 1, ArrowLeft: -1 }[ev.code]; if (k) { const n = (i + k + tabs.length) % tabs.length; tabs[n].focus(); vyber(n) } }
  })
  sek.querySelector('.znova').onclick = () => hraj(rozy.find(r => !r.hidden))
  if (!pokoj) vid(sek.querySelector('.hovor-r'), (v, io) => { if (v) { io.disconnect(); prehraj(rozy.find(r => !r.hidden)) } }, { threshold: .15 })
}

// odvetvia: náhľad ide za myšou aj za klávesnicou
const nah = D.querySelector('.nahlad')
if (nah) for (const a of D.querySelectorAll('.odbory [href][data-n]')) a.onmouseenter = a.onfocus = () => nah.querySelectorAll('.okno').forEach(o => o.toggleAttribute('data-on', o.dataset.n === a.dataset.n))

// menu sa po výbere zavrie
const menu = D.querySelector('.menu')
if (menu) {
  menu.addEventListener('click', ev => { if (ev.target.closest('a')) menu.open = false })
  D.addEventListener('keydown', ev => { if (ev.code === 'Escape' && menu.open) { menu.open = false; menu.firstElementChild.focus() } })
}

// na mobile sa tlačidlo v hlavičke ukáže, až keď veľké tlačidlo odíde z obrazovky
const hlavne = D.querySelector('.akcie .tl-p')
if (hlavne) vid(hlavne, v => D.body.classList.toggle('nad', v))

// ceny: výber plánu sa prenesie do formulára
for (const a of D.querySelectorAll('[data-plan]')) a.addEventListener('click', () => { const s = D.querySelector('#f-plan'); if (s) s.value = a.dataset.plan })

// formulár: ide na náš vlastný príjem. Keď sa čokoľvek pokazí, text ostane a ukáže sa adresa.
const form = D.querySelector('.form')
if (form) {
  const kam = /(^|\.)colomba-swiss\.ch$/.test(location.hostname) ? 'https://api.colomba-swiss.ch/web-anfrage' : '/web-anfrage'
  const el = n => form.elements[n], stav = form.querySelector('.stavf'), tl = form.querySelector('button'), napis = tl.textContent
  let kluc = ''
  const over = p => {
    const ok = p.value.trim() && (p.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@\d]{2,}$/.test(p.value.trim())), z = D.getElementById('z-' + p.name)
    z.hidden = ok; z.textContent = ok ? '' : p.dataset.z; p.setAttribute('aria-invalid', !ok); ok ? p.removeAttribute('aria-describedby') : p.setAttribute('aria-describedby', z.id); return ok
  }
  const povinne = ['betrieb', 'email', 'text'].map(el)
  povinne.forEach(p => { p.oninput = () => { if (p.getAttribute('aria-invalid') === 'true') over(p) } })
  form.onsubmit = async ev => {
    ev.preventDefault(); stav.textContent = ''
    const zle = povinne.filter(p => !over(p)); if (zle.length) return zle[0].focus()
    kluc ||= [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('')
    tl.disabled = true; tl.textContent = form.dataset.lauft
    const l = form.dataset.l, v = n => el(n).value.trim()
    try {
      const r = await fetch(kam, { method: 'POST', credentials: 'omit', signal: AbortSignal.timeout(10000), headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ art: 'offen', sprache: l, email: v('email'), telefon: v('telefon'), betreff: 'Colomba: ' + v('betrieb'), text: `Colomba (Website, ${l})\nBetrieb: ${v('betrieb')}\nPlan: ${v('plan') || '-'}\nBranche: ${form.dataset.b || '-'}\n\n${v('text')}`, schluessel: kluc, bemerkung2: v('bemerkung2') }) })
      if (r.status !== 201) throw r.status
      const h = D.querySelector('.hotovo'); h.querySelector('b').textContent = (await r.json()).nummer; form.hidden = true; h.hidden = false; h.focus()
    } catch (x) {
      const a = D.createElement('a'); a.href = 'mailto:' + form.dataset.mail; a.textContent = form.dataset.mail
      stav.replaceChildren(x === 429 ? form.dataset.viel : form.dataset.chyba, a, '.'); tl.disabled = false; tl.textContent = napis }
  }
}
