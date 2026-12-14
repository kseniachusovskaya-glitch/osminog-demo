/* Демо интернет-витрины магазина «Осьминог».
   Всё хранится в localStorage браузера: это прототип для показа, без сервера. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const app = $("#app");
  const LS = { p: "osm_products_v1", c: "osm_cart_v1", o: "osm_orders_v1" };

  // ---------- state ----------
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast("Не хватает места в браузере для фото"); } };
  let products = load(LS.p, null) || JSON.parse(JSON.stringify(PRODUCTS_DEFAULT));
  let cart = load(LS.c, []);       // {key, pid, grams?, qty, cert?}
  let orders = load(LS.o, []);
  const saveP = () => save(LS.p, products), saveC = () => { save(LS.c, cart); updateBadges(); }, saveO = () => save(LS.o, orders);
  const prod = id => products.find(p => p.id === id);
  const sel = {}; // выбранный вес на карточке

  // ---------- utils ----------
  const rub = n => Math.round(n).toLocaleString("ru-RU") + " ₽";
  const grams = g => g >= 1000 ? (g / 1000).toLocaleString("ru-RU") + " кг" : g + " г";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = n => String(n).padStart(2, "0");
  const hhmm = d => pad(d.getHours()) + ":" + pad(d.getMinutes());
  function toast(t, ms = 2600) {
    const el = document.createElement("div"); el.className = "toast"; el.textContent = t;
    document.body.appendChild(el); setTimeout(() => el.remove(), ms);
  }
  const stockLbl = { in: "В наличии", low: "Осталось мало", out: "Нет в наличии" };

  // ---------- line-art ----------
  const ICONS = {
    fish: '<path d="M8 50c14-20 40-26 62-14 8 4 14 9 18 14-4 5-10 10-18 14C48 76 22 70 8 50z"/><path d="M88 50l22-16-6 16 6 16z"/><circle cx="26" cy="46" r="3"/><path d="M38 38c4 8 4 16 0 24M52 34c5 10 5 22 0 32M66 36c4 9 4 19 0 28" stroke-dasharray="2 3"/>',
    shrimp: '<path d="M30 78c-18-6-24-30-10-46 14-16 44-18 62-6 10 7 14 16 12 22"/><path d="M30 78c10 4 22 0 28-8M40 36c4 8 4 18-2 26M54 30c5 9 5 22-2 32M68 30c4 9 3 19-3 28M80 36c2 6 1 12-3 18"/><path d="M30 78l-6 14 14-8M94 48c8-8 16-10 22-8M92 52c8-4 18-2 22 2"/><circle cx="88" cy="42" r="2"/>',
    crab: '<ellipse cx="60" cy="58" rx="26" ry="18"/><path d="M40 48c-8-6-12-14-10-22M80 48c8-6 12-14 10-22"/><path d="M30 26c-8-2-12-10-8-16 6 2 10 8 8 16zM30 26c-2-8 2-14 8-14-0 6-4 12-8 14M90 26c8-2 12-10 8-16-6 2-10 8-8 16zM90 26c2-8-2-14-8-14 0 6 4 12 8 14"/><path d="M36 62l-16 8-6 12M36 68l-12 12-2 12M84 62l16 8 6 12M84 68l12 12 2 12M40 74l-6 16M80 74l6 16"/><circle cx="52" cy="44" r="2"/><circle cx="68" cy="44" r="2"/>',
    shell: '<path d="M60 92L18 44c8-18 26-28 42-28s34 10 42 28z"/><path d="M60 92L30 30M60 92L44 20M60 92V16M60 92L76 20M60 92L90 30"/><path d="M50 92h20"/>',
    caviar: '<path d="M22 48h76v8c0 20-16 34-38 34S22 76 22 56z"/><ellipse cx="60" cy="48" rx="38" ry="8"/>' +
      [[40, 46], [50, 44], [60, 47], [70, 44], [80, 46], [45, 50], [56, 51], [66, 50], [76, 50], [62, 43]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2"/>`).join("") +
      '<path d="M26 34c6-10 18-16 34-16s28 6 34 16"/>',
    octo: '<path d="M60 14c-16 0-26 12-26 26 0 10 4 16 8 20-8 6-18 8-22 18 6 4 14-2 20-8-2 10-8 18-6 26 8-2 12-12 14-22 2 10 2 22 10 26 6-6 2-18 2-26 2 8 6 20 14 22 2-8-4-16-6-26 6 6 14 12 20 8-4-10-14-12-22-18 4-4 8-10 8-20 0-14-10-26-26-26z"/><circle cx="52" cy="38" r="3"/><circle cx="68" cy="38" r="3"/>'
  };
  const icon = (name, cls = "ic") => `<svg class="${cls}" viewBox="0 0 120 100" fill="none" stroke="#eee" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.octo}</svg>`;
  const catIcon = cid => (CATEGORIES.find(c => c.id === cid) || {}).icon || "octo";
  const thumb = p => p.photo ? `<img src="${p.photo}" alt="">` : icon(catIcon(p.cat), "");

  // Щупальце-завиток для углов (рисуется процедурно, в духе сертификата)
  const TENT = (function () {
    const R = 34, th = Math.PI * 2.6, b = Math.log(1 / 0.12) / th, N = 120, L = 170, W0 = 10;
    let pts = [];
    for (let i = 0; i <= 40; i++) { const s = i / 40, d = L * (1 - s); pts.push([R + b * d * 0.0, -d]); }
    for (let i = 1; i <= N; i++) { const t = th * i / N, r = R * Math.exp(-b * t); pts.push([r * Math.cos(t), r * Math.sin(t)]); }
    // повернуть так, чтобы «рука» шла горизонтально вправо, а завиток был слева
    const ang = Math.PI / 2, ca = Math.cos(ang), sa = Math.sin(ang);
    pts = pts.map(([x, y]) => [x * ca - y * sa, x * sa + y * ca]).map(([x, y]) => [-x, y]);
    pts = pts.map(([x, y], i) => { const k = Math.max(0, 1 - i / 40); return [x, y - Math.sin(k * Math.PI) * 6]; });
    const n = pts.length, left = [], right = [], suck = [];
    let len = 0; const cum = [0];
    for (let i = 1; i < n; i++) { len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); cum.push(len); }
    let nextS = 6;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)];
      let dx = c[0] - a[0], dy = c[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const u = cum[i] / len, w = W0 * (1 - 0.9 * u) + 0.6;
      const nx = -dy, ny = dx; // нормаль, смотрит внутрь завитка
      left.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); right.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
      if (cum[i] >= nextS && u < 0.93) { const sr = w * 0.42; suck.push([pts[i][0] + nx * (w + sr * 0.9), pts[i][1] + ny * (w + sr * 0.9), sr]); nextS += sr * 2.4 + 1.2; }
    }
    const P = a => a.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L");
    const body = `M${P(left)} L${P(right.reverse())} Z`;
    const xs = [...left, ...right].map(p => p[0]), ys = [...left, ...right].map(p => p[1]);
    const minx = Math.min(...xs) - 14, miny = Math.min(...ys) - 4, w = Math.max(...xs) - minx + 4, h = Math.max(...ys) - miny + 14;
    const sv = suck.map(([x, y, r]) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${r.toFixed(1)}" ry="${(r * .8).toFixed(1)}"/>`).join("");
    return cls => `<svg class="tent ${cls}" viewBox="${minx.toFixed(0)} ${miny.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}" fill="#1d1d1d" stroke="#f2f2f2" stroke-width="1.6"><g transform="rotate(0)"><path d="${body}"/><g stroke-width="1.1">${sv}</g></g></svg>`;
  })();

  // ---------- pricing ----------
  function lineInfo(l) {
    if (l.cert) return { est: l.cert.value * l.qty, approx: false, qtyText: l.qty + " шт" };
    const p = prod(l.pid); if (!p) return { est: 0, approx: false, qtyText: "" };
    if (p.type === "kg") return { est: p.price * l.grams / 1000 * l.qty, approx: true, qtyText: grams(l.grams * l.qty) };
    if (p.type === "pcw") return { est: p.price * p.approx / 1000 * l.qty, approx: true, qtyText: l.qty + " шт (~" + grams(p.approx * l.qty) + ")" };
    return { est: p.price * l.qty, approx: false, qtyText: l.qty + " шт" };
  }
  const cartCount = () => cart.reduce((s, l) => s + 1, 0);
  const cartTotal = () => cart.reduce((s, l) => s + lineInfo(l).est, 0);
  const cartApprox = () => cart.some(l => lineInfo(l).approx);

  function addToCart(pid, gramsSel) {
    const p = prod(pid); if (!p || p.stock === "out") return;
    const key = p.type === "kg" ? pid + ":" + gramsSel : String(pid);
    const ex = cart.find(l => l.key === key);
    if (ex) ex.qty++; else cart.push({ key, pid, grams: p.type === "kg" ? gramsSel : undefined, qty: 1 });
    saveC(); toast("Добавлено: " + p.name + (p.type === "kg" ? ", " + grams(gramsSel) : ""));
  }

  // ---------- layout ----------
  function updateBadges() {
    const n = cartCount();
    document.querySelectorAll("[data-cart-count]").forEach(el => { el.textContent = n; el.style.display = n ? "" : "none"; });
  }
  function setNav(route) {
    document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === route));
  }

  // ---------- views ----------
  let activeCat = "all", query = "", onlyStock = false;

  function viewCatalog() {
    const fresh = products.filter(p => p.fresh && p.stock !== "out").map(p => p.name).slice(0, 6);
    app.innerHTML = `
    <div class="wrap">
      <section class="hero">
        <div class="frame">
          ${TENT("tl")}${TENT("br")}
          <div class="caps muted" style="font-size:12px">Фирменный магазин · Москва</div>
          <h1>Свежие морепродукты<br>каждый день</h1>
          <p>Икра на развес, рыба, крабы, креветки и устрицы. Соберите заказ на сайте, мы взвесим и подготовим его к вашему приходу. Без очереди и переписки в личке.</p>
          <div class="facts"><span>Самовывоз за 1 час</span><span>Наличие обновляется с кассы</span><span>Оплата при получении</span></div>
          ${fresh.length ? `<div class="fresh-strip"><b>Сегодня привезли:</b> ${fresh.map(esc).join(", ")}</div>` : ""}
        </div>
        <img class="logo-big" src="assets/logo.png" alt="Осьминог">
      </section>
      <div class="search">
        <input id="q" type="search" placeholder="Поиск: икра кеты, устрицы…" value="${esc(query)}">
        <label><input id="instock" type="checkbox" ${onlyStock ? "checked" : ""}> в наличии</label>
      </div>
      <div class="chips" id="chips">
        <button class="chip ${activeCat === "all" ? "on" : ""}" data-cat="all">Все</button>
        ${CATEGORIES.map(c => `<button class="chip ${activeCat === c.id ? "on" : ""}" data-cat="${c.id}">${c.name}</button>`).join("")}
        <a class="chip" href="#/certs" style="text-decoration:none">Сертификаты</a>
      </div>
      <div id="list"></div>
    </div>`;
    renderList();
    $("#q").addEventListener("input", e => { query = e.target.value; renderList(); });
    $("#instock").addEventListener("change", e => { onlyStock = e.target.checked; renderList(); });
    $("#chips").addEventListener("click", e => {
      const b = e.target.closest("[data-cat]"); if (!b) return;
      activeCat = b.dataset.cat;
      document.querySelectorAll("#chips .chip").forEach(x => x.classList.toggle("on", x === b));
      renderList();
      const top = $("#list").getBoundingClientRect().top + scrollY - 120; if (scrollY > top) scrollTo({ top, behavior: "smooth" });
    });
  }

  function cardHTML(p) {
    const g = sel[p.id] || p.def || (p.weights ? p.weights[0] : 0);
    let priceBlock = "", ctl = "";
    if (p.type === "kg") {
      priceBlock = `<div class="price">${rub(p.price)} <small>/ кг</small></div>
        <div class="wsel">${p.weights.map(w => `<button data-w="${w}" data-pid="${p.id}" class="${w === g ? "on" : ""}">${grams(w)}</button>`).join("")}</div>
        <div class="est">≈ ${rub(p.price * g / 1000)} за ${grams(g)}, точная сумма после взвешивания</div>`;
    } else if (p.type === "pcw") {
      priceBlock = `<div class="price">${rub(p.price)} <small>/ кг</small></div>
        <div class="est">≈ ${rub(p.price * p.approx / 1000)} за шт (~${grams(p.approx)}), точная сумма при выдаче</div>`;
    } else {
      priceBlock = `<div class="price">${rub(p.price)} <small>/ шт</small></div>`;
    }
    ctl = p.stock === "out" ? `<button class="btn ghost wide" disabled>Нет в наличии</button>`
      : `<button class="btn wide" data-add="${p.id}">В корзину</button>`;
    return `<article class="card ${p.stock === "out" ? "out" : ""}">
      <div class="ph">${p.photo ? `<img src="${p.photo}" alt="${esc(p.name)}">` : icon(catIcon(p.cat))}
        <div class="tags">${p.fresh ? `<span class="tag fresh">Поставка сегодня</span>` : ""}${p.type !== "pc" ? `<span class="tag">${p.type === "kg" ? "На развес" : "Цена по весу"}</span>` : ""}</div></div>
      <div class="body">
        <div class="nm">${esc(p.name)}</div><div class="nt">${esc(p.note || "")}</div>
        <div class="st ${p.stock}"><i></i>${stockLbl[p.stock]}</div>
        ${priceBlock}<div class="sp"></div>${ctl}
      </div></article>`;
  }

  function renderList() {
    const q = query.trim().toLowerCase();
    const cats = activeCat === "all" ? CATEGORIES : CATEGORIES.filter(c => c.id === activeCat);
    let html = "";
    for (const c of cats) {
      const items = products.filter(p => p.cat === c.id && (!onlyStock || p.stock !== "out") && (!q || (p.name + " " + (p.note || "")).toLowerCase().includes(q)));
      if (!items.length) continue;
      html += `<div class="cat-title"><h2>${c.name}</h2></div><div class="grid">${items.map(cardHTML).join("")}</div>`;
    }
    $("#list").innerHTML = html || `<div class="empty">Ничего не найдено</div>`;
  }

  app.addEventListener("click", e => {
    const w = e.target.closest("[data-w]");
    if (w) { sel[+w.dataset.pid] = +w.dataset.w; const card = w.closest(".card"); const p = prod(+w.dataset.pid); card.outerHTML = cardHTML(p); return; }
    const a = e.target.closest("[data-add]");
    if (a) { const id = +a.dataset.add, p = prod(id); addToCart(id, sel[id] || p.def || (p.weights || [0])[0]); }
  });

  // ----- cart -----
  function viewCart() {
    if (!cart.length) {
      app.innerHTML = `<div class="wrap page"><h1>Корзина</h1><div class="empty">Корзина пуста<br><br><a class="btn" href="#/">В каталог</a></div></div>`; return;
    }
    const lines = cart.map((l, i) => {
      const inf = lineInfo(l);
      if (l.cert) return `<div class="line"><div class="th">${icon("octo", "")}</div><div><div class="nm">Подарочный сертификат ${rub(l.cert.value)}</div>
        <div class="muted" style="font-size:12px">${l.cert.format === "e" ? "Электронный" : "Печатный, в конверте"}${l.cert.to ? " · для: " + esc(l.cert.to) : ""}</div>
        <div class="ctl"><div class="qty"><button data-dec="${i}">−</button><span>${l.qty} шт</span><button data-inc="${i}">+</button></div><button class="rm" data-rm="${i}">удалить</button></div></div><div class="price">${rub(inf.est)}</div></div>`;
      const p = prod(l.pid);
      const unit = p.type === "kg" ? `${grams(l.grams)} × ${l.qty}` : `${l.qty} шт`;
      return `<div class="line"><div class="th">${thumb(p)}</div><div><div class="nm">${esc(p.name)}</div>
        <div class="muted" style="font-size:12px">${p.type === "pc" ? rub(p.price) + " / шт" : rub(p.price) + " / кг · " + (p.type === "kg" ? "взвесим " + grams(l.grams * l.qty) : "~" + grams(p.approx) + " / шт")}</div>
        <div class="ctl"><div class="qty"><button data-dec="${i}">−</button><span>${unit}</span><button data-inc="${i}">+</button></div><button class="rm" data-rm="${i}">удалить</button></div></div>
        <div class="price">${inf.approx ? "≈ " : ""}${rub(inf.est)}</div></div>`;
    }).join("");
    app.innerHTML = `<div class="wrap page"><h1>Корзина</h1><div class="cols"><div>${lines}</div>
      <div class="frame sum-box">
        <div class="sum-row"><span>Позиций</span><span>${cart.length}</span></div>
        <div class="sum-row big"><span>Итого</span><span>${cartApprox() ? "≈ " : ""}${rub(cartTotal())}</span></div>
        ${cartApprox() ? `<div class="note">В заказе есть весовые товары. Продавец взвесит их при сборке, точная сумма придёт в сообщении, когда заказ будет готов. Обычно разница в пределах ±10%.</div>` : ""}
        <a class="btn wide" href="#/checkout">Оформить самовывоз</a>
        <div class="note">Оплата на кассе при получении: картой, наличными или по СБП.</div>
      </div></div></div>`;
  }
  function cartAct(e) {
    const t = e.target.closest("[data-inc],[data-dec],[data-rm]"); if (!t) return;
    const i = +(t.dataset.inc ?? t.dataset.dec ?? t.dataset.rm);
    if (t.dataset.inc !== undefined) cart[i].qty++;
    else if (t.dataset.dec !== undefined) { cart[i].qty--; if (cart[i].qty < 1) cart.splice(i, 1); }
    else cart.splice(i, 1);
    saveC(); viewCart();
  }

  // ----- checkout -----
  let co = { day: 0, slot: null, name: "", phone: "", comment: "", miss: "call" };
  function slotsFor(day) {
    const now = new Date(), res = [];
    for (let h = SHOP.open; h < SHOP.close; h++) for (const m of [0, 30]) {
      const d = new Date(); d.setDate(d.getDate() + day); d.setHours(h, m, 0, 0);
      if (d - now >= SHOP.prepMinutes * 60000 && !(h === SHOP.close - 1 && m === 30)) res.push(hhmm(d));
    }
    return res;
  }
  function dayLabel(day) {
    const d = new Date(); d.setDate(d.getDate() + day);
    const s = d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
    return (day === 0 ? "Сегодня, " : day === 1 ? "Завтра, " : d.toLocaleDateString("ru-RU", { weekday: "short" }) + ", ") + s;
  }
  function viewCheckout() {
    if (!cart.length) { location.hash = "#/cart"; return; }
    if (!slotsFor(co.day).length && co.day === 0) co.day = 1;
    const sl = slotsFor(co.day); if (!sl.includes(co.slot)) co.slot = sl[0] || null;
    app.innerHTML = `<div class="wrap page"><h1>Самовывоз</h1><div class="cols"><form id="co" autocomplete="on">
      <div class="field"><label>Магазин</label><div>${esc(SHOP.address)}<br><span class="muted">${esc(SHOP.hours)}</span></div></div>
      <div class="field"><label>День</label><div class="slots" id="days">${[0, 1, 2].map(d => `<button type="button" data-day="${d}" class="${co.day === d ? "on" : ""}" ${d === 0 && !slotsFor(0).length ? "disabled" : ""}>${dayLabel(d)}</button>`).join("")}</div></div>
      <div class="field"><label>Время, когда придёте (сборка занимает ~1 час)</label><div class="slots" id="slots">${sl.map(s => `<button type="button" data-slot="${s}" class="${co.slot === s ? "on" : ""}">${s}</button>`).join("") || "<span class='muted'>Нет свободного времени</span>"}</div></div>
      <div class="field"><label>Имя</label><input name="name" required value="${esc(co.name)}" placeholder="Как к вам обращаться"></div>
      <div class="field"><label>Телефон</label><input name="phone" required type="tel" value="${esc(co.phone)}" placeholder="+7 900 000-00-00"></div>
      <div class="field"><label>Если какого-то товара не окажется</label><div class="radio">
        ${[["call", "Позвонить мне"], ["replace", "Заменить похожим на усмотрение продавца"], ["skip", "Убрать из заказа"]].map(([v, t]) => `<label><input type="radio" name="miss" value="${v}" ${co.miss === v ? "checked" : ""}> ${t}</label>`).join("")}
      </div></div>
      <div class="field"><label>Комментарий</label><textarea name="comment" rows="2" placeholder="Например: икру разложить по 2 банки">${esc(co.comment)}</textarea></div>
      <button class="btn wide" type="submit">Отправить заказ</button>
      <div class="note">Заказ сразу уходит продавцу в Telegram. Когда его соберут и взвесят, вы получите сообщение с точной суммой.</div>
    </form>
    <div class="frame sum-box"><h3 style="font-size:20px;margin-bottom:8px">Ваш заказ</h3>
      ${cart.map(l => { const inf = lineInfo(l); return `<div class="sum-row" style="font-size:14px"><span>${esc(l.cert ? "Сертификат " + rub(l.cert.value) : prod(l.pid).name)}<br><span class="muted" style="font-size:12px">${inf.qtyText}</span></span><span>${inf.approx ? "≈" : ""}${rub(inf.est)}</span></div>`; }).join("")}
      <div class="sum-row big"><span>Итого</span><span>${cartApprox() ? "≈ " : ""}${rub(cartTotal())}</span></div>
    </div></div></div>`;
    const f = $("#co");
    f.addEventListener("input", () => { co.name = f.name.value; co.phone = f.phone.value; co.comment = f.comment.value; co.miss = f.miss.value; });
    $("#days").addEventListener("click", e => { const b = e.target.closest("[data-day]"); if (b && !b.disabled) { co.day = +b.dataset.day; viewCheckout(); } });
    $("#slots").addEventListener("click", e => { const b = e.target.closest("[data-slot]"); if (b) { co.slot = b.dataset.slot; document.querySelectorAll("#slots button").forEach(x => x.classList.toggle("on", x === b)); } });
    f.addEventListener("submit", e => {
      e.preventDefault();
      if (!co.slot) return toast("Выберите время");
      if (co.phone.replace(/\D/g, "").length < 10) return toast("Проверьте телефон");
      const id = 1040 + orders.length + 1;
      const d = new Date(); d.setDate(d.getDate() + co.day);
      const order = {
        id, created: Date.now(), status: "new", name: co.name.trim(), phone: co.phone.trim(), comment: co.comment.trim(), miss: co.miss,
        day: dayLabel(co.day), slot: co.slot,
        items: cart.map(l => {
          const inf = lineInfo(l);
          if (l.cert) return { name: "Подарочный сертификат " + rub(l.cert.value) + (l.cert.format === "e" ? " (электронный)" : " (печатный)"), qtyText: l.qty + " шт", est: inf.est, approx: false };
          const p = prod(l.pid);
          return { pid: p.id, name: p.name, type: p.type, price: p.price, grams: p.type === "kg" ? l.grams * l.qty : p.type === "pcw" ? p.approx * l.qty : null, qty: l.qty, qtyText: inf.qtyText, est: inf.est, approx: inf.approx };
        }),
        est: cartTotal(), approx: cartApprox()
      };
      orders.unshift(order); saveO(); cart = []; saveC();
      location.hash = "#/order/" + id;
    });
  }

  // ----- order status (глазами покупателя) -----
  const STEPS = [["new", "Заказ принят", "Продавец получил его в Telegram"], ["ready", "Собран и взвешен", "Можно приходить, сумма уточнена"], ["done", "Выдан", "Спасибо за покупку!"]];
  function viewOrder(id) {
    const o = orders.find(x => x.id === +id);
    if (!o) { app.innerHTML = `<div class="wrap page"><div class="empty">Заказ не найден</div></div>`; return; }
    const idx = STEPS.findIndex(s => s[0] === o.status);
    const total = o.final ?? o.est;
    app.innerHTML = `<div class="wrap page"><h1>Заказ №${o.id}</h1><div class="cols"><div>
      <p>Самовывоз: <b>${esc(o.day)}, ${o.slot}</b><br><span class="muted">${esc(SHOP.address)}</span></p>
      <ul class="steps">${STEPS.map((s, i) => `<li class="${i < idx ? "done" : i === idx ? "cur" : ""}">${s[1]}<small>${s[2]}${i === 1 && o.readyAt ? " · " + o.readyAt : ""}</small></li>`).join("")}</ul>
      ${o.status === "new" ? `<div class="note">Сейчас заказ у продавца. Откройте экран продавца и нажмите «Собран», чтобы посмотреть, что увидит покупатель.</div><a class="btn" href="#/tg">Открыть экран продавца (Telegram)</a>` : ""}
      ${o.status === "ready" ? `<div class="frame" style="margin-top:8px">Ваш заказ собран. К оплате на кассе: <b style="font-size:20px">${rub(total)}</b><br><span class="muted" style="font-size:13px">Назовите номер заказа №${o.id}</span></div>` : ""}
    </div>
    <div class="frame sum-box"><h3 style="font-size:20px;margin-bottom:8px">Состав</h3>
      ${o.items.map(it => `<div class="sum-row" style="font-size:14px"><span>${esc(it.name)}<br><span class="muted" style="font-size:12px">${it.factText || it.qtyText}</span></span><span>${it.fact != null ? rub(it.fact) : (it.approx ? "≈" : "") + rub(it.est)}</span></div>`).join("")}
      <div class="sum-row big"><span>${o.final != null ? "К оплате" : "Итого"}</span><span>${o.final == null && o.approx ? "≈ " : ""}${rub(total)}</span></div>
    </div></div></div>`;
  }

  // ----- Telegram продавца (имитация) -----
  function tgOrderText(o) {
    const miss = { call: "позвонить", replace: "заменить похожим", skip: "убрать" }[o.miss];
    return `<b>🆕 Заказ №${o.id}</b> · самовывоз
🕒 <b>${esc(o.day)}, ${o.slot}</b>
👤 ${esc(o.name)}, ${esc(o.phone)}

${o.items.map((it, i) => `${i + 1}. ${esc(it.name)} — ${it.factText || it.qtyText}${it.fact != null ? " = " + rub(it.fact) : ""}`).join("\n")}

💰 ${o.final != null ? "Итог: <b>" + rub(o.final) + "</b>" : (o.approx ? "≈ " : "") + rub(o.est) + (o.approx ? " (до взвешивания)" : "")}
Если нет товара: ${miss}${o.comment ? "\n💬 " + esc(o.comment) : ""}`;
  }
  function viewTG() {
    const list = orders.slice().reverse();
    const msgs = list.length ? list.map(o => {
      const t = new Date(o.created);
      let kb = "";
      if (o.status === "new") kb = `<div class="kb"><button data-ready="${o.id}">✅ Собран</button><button data-call="${o.id}">📞 Позвонить</button><button class="full" data-none="${o.id}">❌ Чего-то нет</button></div>`;
      else if (o.status === "ready") kb = `<div class="kb"><button class="full" data-done="${o.id}">🤝 Выдан покупателю</button></div>`;
      const extra = o.status !== "new" ? `<div class="msg sys">${o.status === "ready" ? "Собран в " + o.readyAt + " · покупателю отправлено уведомление" : "Заказ выдан"}</div>` : "";
      return `<div class="msg">${tgOrderText(o)}<div class="tm">${hhmm(t)}</div></div>${kb}${extra}`;
    }).join("") : `<div class="msg sys">Заказов пока нет. Оформите заказ на витрине, и он появится здесь.</div>`;
    app.innerHTML = `<div class="wrap page"><div class="tg-wrap">
      <div class="phone"><div class="tg-head"><div class="av"></div><div><b>Осьминог · Заказы</b><small>бот · продавцы магазина</small></div></div>
        <div class="tg-body" id="tgb"><div class="msg sys">Сегодня</div>${msgs}</div>
        <div class="tg-foot">Это имитация. В рабочей версии сообщения приходят в общий чат продавцов.</div></div>
      <div class="explain"><h2>Как это работает у продавца</h2><ol>
        <li>Покупатель оформляет заказ на сайте, выбирает время самовывоза.</li>
        <li>Заказ мгновенно приходит в Telegram-чат продавцов: состав, вес, время, телефон.</li>
        <li>Продавец собирает и взвешивает, вводит фактический вес и нажимает <b>«Собран»</b>.</li>
        <li>Покупатель получает сообщение «Заказ готов» с точной суммой. Оплата на кассе как обычно.</li>
        <li>После выдачи нажимают <b>«Выдан»</b>, заказ уходит в архив и статистику.</li></ol>
        <p class="muted">Не нужно отвечать в личке «есть ли икра кеты»: наличие видно на сайте, а остатки берутся из кассы.</p>
        <a class="btn ghost" href="#/">← На витрину</a> ${orders[0] ? `<a class="btn ghost" href="#/order/${orders[0].id}">Экран покупателя</a>` : ""}</div>
    </div></div>`;
    const b = $("#tgb"); b.scrollTop = b.scrollHeight;
    b.addEventListener("click", e => {
      const r = e.target.closest("[data-ready]"), d = e.target.closest("[data-done]"), c = e.target.closest("[data-call]"), n = e.target.closest("[data-none]");
      if (r) weighModal(orders.find(o => o.id === +r.dataset.ready));
      if (d) { const o = orders.find(x => x.id === +d.dataset.done); o.status = "done"; saveO(); viewTG(); toast("Заказ №" + o.id + " выдан"); }
      if (c) { const o = orders.find(x => x.id === +c.dataset.call); toast("Звонок: " + o.phone); }
      if (n) toast("Продавец отмечает, чего нет, и покупателю уходит вопрос о замене");
    });
  }
  function weighModal(o) {
    const bg = document.createElement("div"); bg.className = "modal-bg";
    const rows = o.items.map((it, i) => it.grams ? `<div class="wrow"><span>${esc(it.name)}<br><span class="muted" style="font-size:12px">заказано ${it.qtyText}</span></span><input type="number" inputmode="numeric" data-i="${i}" value="${Math.round(it.grams * (0.95 + Math.random() * 0.1))}"> </div>` : "").join("");
    bg.innerHTML = `<div class="modal"><h3>Заказ №${o.id}: фактический вес</h3>
      ${rows ? `<p class="muted" style="font-size:13px;margin-top:0">Вес в граммах с весов. В рабочей версии можно взять из чека кассы.</p>${rows}` : `<p>В заказе только штучные товары.</p>`}
      <div style="display:flex;gap:8px;margin-top:14px"><button class="btn ghost" data-x>Отмена</button><button class="btn" style="flex:1" data-ok>✅ Собран, отправить клиенту</button></div></div>`;
    document.body.appendChild(bg);
    bg.addEventListener("click", e => {
      if (e.target === bg || e.target.closest("[data-x]")) bg.remove();
      if (e.target.closest("[data-ok]")) {
        bg.querySelectorAll("input[data-i]").forEach(inp => {
          const it = o.items[+inp.dataset.i], g = Math.max(0, +inp.value || 0);
          it.fact = it.price * g / 1000; it.factText = grams(g) + " (взвешено)";
        });
        o.items.forEach(it => { if (it.fact == null) it.fact = it.est; });
        o.final = o.items.reduce((s, it) => s + it.fact, 0);
        o.status = "ready"; o.readyAt = hhmm(new Date()); saveO(); bg.remove(); viewTG();
        toast("Покупателю: «Заказ №" + o.id + " готов, к оплате " + rub(o.final) + "»", 3800);
      }
    });
  }

  // ----- сертификаты -----
  let cert = { value: 5000, to: "", format: "p" };
  function certCard(c) {
    return `<div class="cert"><div class="l1"></div><div class="l2"></div><div class="l3"></div><div class="l4"></div>${TENT("tl")}${TENT("br")}
      <div class="ttl">Подарочный<br>сертификат</div><img class="lg" src="assets/logo.png" alt=""><div class="val">${rub(c.value)}</div>${c.to ? `<div class="to">для ${esc(c.to)}</div>` : ""}</div>`;
  }
  function viewCerts() {
    app.innerHTML = `<div class="wrap page"><h1>Подарочные сертификаты</h1><div class="cert-wrap"><div id="cv">${certCard(cert)}</div><div>
      <p>Лучший подарок для тех, кто любит морепродукты: получатель сам выберет икру, краба или устриц.</p>
      <div class="field"><label>Номинал</label><div class="nominals" id="nom">${[3000, 5000, 10000, 15000, 25000].map(v => `<button class="chip ${cert.value === v ? "on" : ""}" data-v="${v}">${rub(v)}</button>`).join("")}</div></div>
      <div class="field"><label>Своя сумма</label><input id="cval" type="number" min="1000" step="500" placeholder="от 1 000 ₽"></div>
      <div class="field"><label>Кому (необязательно)</label><input id="cto" maxlength="30" placeholder="Например: Анне" value="${esc(cert.to)}"></div>
      <div class="field"><label>Формат</label><div class="radio">
        <label><input type="radio" name="cf" value="p" ${cert.format === "p" ? "checked" : ""}> Печатный, в фирменном конверте (забрать в магазине)</label>
        <label><input type="radio" name="cf" value="e" ${cert.format === "e" ? "checked" : ""}> Электронный: PDF в Telegram или на почту</label></div></div>
      <button class="btn" id="cadd">Добавить в корзину</button>
      <div class="note">Действует 6 месяцев, на любые товары магазина (условия демонстрационные).</div>
    </div></div></div>`;
    const re = () => { $("#cv").innerHTML = certCard(cert); };
    $("#nom").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; cert.value = +b.dataset.v; $("#cval").value = ""; document.querySelectorAll("#nom .chip").forEach(x => x.classList.toggle("on", x === b)); re(); });
    $("#cval").addEventListener("input", e => { const v = +e.target.value; if (v >= 1000) { cert.value = v; document.querySelectorAll("#nom .chip").forEach(x => x.classList.remove("on")); re(); } });
    $("#cto").addEventListener("input", e => { cert.to = e.target.value; re(); });
    document.querySelectorAll("input[name=cf]").forEach(r => r.addEventListener("change", e => cert.format = e.target.value));
    $("#cadd").addEventListener("click", () => {
      cart.push({ key: "cert:" + Date.now(), cert: { ...cert }, qty: 1 }); saveC(); toast("Сертификат на " + rub(cert.value) + " в корзине");
    });
  }

  // ----- админка -----
  let admTab = "goods";
  function viewAdmin() {
    const tabs = `<div class="adm-tabs"><button class="chip ${admTab === "goods" ? "on" : ""}" data-tab="goods">Товары и наличие</button><button class="chip ${admTab === "orders" ? "on" : ""}" data-tab="orders">Заказы (${orders.length})</button></div>`;
    let body = "";
    if (admTab === "goods") {
      body = CATEGORIES.map(c => `<div class="cat-title"><h2 style="font-size:20px">${c.name}</h2></div>` + products.filter(p => p.cat === c.id).map(p => `
        <div class="adm-row" data-id="${p.id}">
          <div class="th" data-photo="${p.id}" title="Загрузить фото">${thumb(p)}</div>
          <div class="c-nm"><div class="nm">${esc(p.name)}</div><div class="muted" style="font-size:12px">${p.type === "kg" ? "на развес" : p.type === "pcw" ? "штучный, цена по весу" : "штучный"} · ${esc(p.note || "")}</div></div>
          <div class="c-pr"><input type="number" data-f="price" value="${p.price}" title="Цена"><div class="muted" style="font-size:11px">₽ / ${p.type === "pc" ? "шт" : "кг"}</div></div>
          <div class="c-st"><select data-f="stock">${Object.entries(stockLbl).map(([k, v]) => `<option value="${k}" ${p.stock === k ? "selected" : ""}>${v}</option>`).join("")}</select></div>
          <div class="c-fr"><label class="f"><input type="checkbox" data-f="fresh" ${p.fresh ? "checked" : ""}> поставка сегодня</label></div>
        </div>`).join("")).join("");
    } else {
      body = orders.length ? `<table class="orders"><tr><th>№</th><th>Когда</th><th>Клиент</th><th>Сумма</th><th>Статус</th></tr>${orders.map(o => `<tr><td><a href="#/order/${o.id}">${o.id}</a></td><td>${esc(o.day)}<br>${o.slot}</td><td>${esc(o.name)}<br><span class="muted">${esc(o.phone)}</span></td><td>${o.final != null ? rub(o.final) : "≈ " + rub(o.est)}</td><td><span class="pill ${o.status}">${{ new: "Новый", ready: "Собран", done: "Выдан" }[o.status]}</span></td></tr>`).join("")}</table>` : `<div class="empty">Заказов пока нет</div>`;
    }
    app.innerHTML = `<div class="wrap page"><h1>Админка</h1>
      <div class="adm-note"><b>Демо.</b> Здесь продавец меняет фото, цену и наличие вручную. В рабочей версии цены и остатки синхронизируются с кассой АТОЛ автоматически (через её облачный кабинет или товароучётную программу): продали на кассе последний кг, и на сайте товар сразу «нет в наличии». Вручную остаётся только фото, описание и отметка «поставка сегодня».</div>
      ${tabs}${body}<input type="file" id="file" accept="image/*" hidden></div>`;
    document.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { admTab = b.dataset.tab; viewAdmin(); }));
    app.querySelectorAll(".adm-row [data-f]").forEach(inp => inp.addEventListener("change", e => {
      const p = prod(+e.target.closest(".adm-row").dataset.id), f = e.target.dataset.f;
      p[f] = f === "price" ? Math.max(0, +e.target.value) : f === "fresh" ? e.target.checked : e.target.value;
      saveP(); toast("Сохранено: " + p.name);
    }));
    let photoFor = null;
    const file = $("#file");
    app.querySelectorAll("[data-photo]").forEach(t => t.addEventListener("click", () => { photoFor = +t.dataset.photo; file.value = ""; file.click(); }));
    file && file.addEventListener("change", () => {
      const f = file.files[0]; if (!f || photoFor == null) return;
      const img = new Image(), url = URL.createObjectURL(f);
      img.onload = () => {
        const s = Math.min(1, 640 / Math.max(img.width, img.height)), cv = document.createElement("canvas");
        cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        prod(photoFor).photo = cv.toDataURL("image/jpeg", 0.8); URL.revokeObjectURL(url); saveP(); viewAdmin(); toast("Фото обновлено");
      };
      img.src = url;
    });
  }

  // ---------- router ----------
  function route() {
    const h = location.hash.replace(/^#\/?/, "");
    const [r, arg] = h.split("/");
    setNav(r || "catalog"); closeFab();
    if (!r || r === "catalog") viewCatalog();
    else if (r === "cart") viewCart();
    else if (r === "checkout") viewCheckout();
    else if (r === "order") viewOrder(arg);
    else if (r === "tg") viewTG();
    else if (r === "certs") viewCerts();
    else if (r === "admin") viewAdmin();
    else viewCatalog();
    if (r !== "catalog" && r) scrollTo(0, 0);
    updateBadges();
  }
  app.addEventListener("click", e => { if (location.hash.startsWith("#/cart")) cartAct(e); });
  addEventListener("hashchange", route);

  // demo menu
  const fab = $("#fab"), menu = $("#fabmenu");
  function closeFab() { menu.hidden = true; }
  fab.addEventListener("click", () => { menu.hidden = !menu.hidden; });
  $("#reset").addEventListener("click", () => {
    if (!confirm("Сбросить демо: товары, корзину и заказы?")) return;
    Object.values(LS).forEach(k => localStorage.removeItem(k));
    products = JSON.parse(JSON.stringify(PRODUCTS_DEFAULT)); cart = []; orders = []; location.hash = "#/"; route(); toast("Демо сброшено");
  });
  document.querySelectorAll("[data-tent]").forEach(el => el.outerHTML = TENT(el.dataset.tent));
  route();
})();
