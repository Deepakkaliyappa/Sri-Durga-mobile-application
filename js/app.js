const LOGO_SRC = "logo.jpeg";
const SIGN_SRC = "assets/signature.png";

let rowCtr = 0;
let currentFormat = "plain";

function onHeadingChange() {
  const sel = document.getElementById("headingSelect");
  const custom = document.getElementById("headingCustom");
  const hidden = document.getElementById("heading");

  if (sel.value === "__custom__") {
    custom.style.display = "block";
    custom.focus();
    hidden.value = custom.value.trim();
  } else {
    custom.style.display = "none";
    custom.value = "";
    hidden.value = sel.value;
  }
}

function capitalizeFirst(input) {
  const start = input.selectionStart;
  const end = input.selectionEnd;
  const val = input.value;
  if (val.length > 0) {
    input.value = val.charAt(0).toUpperCase() + val.slice(1);
  }
  input.setSelectionRange(start, end);
}

// Mobile number boxes: keep digits only, maximum 10.
function validateMobile(input) {
  input.value = input.value.replace(/\D/g, "").slice(0, 10);
}

function capitalizeName(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

const DEFAULT_ITEMS = [
  "DJ Sound System (2 Bass * 2 Top)",
  "DJ Light",
  "Generator",
  "Head Moving Light",
  "Smoke",
  "LED Par Light",
  "LED Beam Light",
  "Blinder Light",
  "LED Bar Light",
  "Strobe Light",
  "LED Miniature Light",
  "LED Focus Light",
  "LED Chop Light",
  "Tube Set",
  "LED Bulb",
  "LED Rope Light",
  "Running Miniature",
  "Design Board",
  "LED Multi Board",
  "Transportation",
  "Smoke Bubble Machine",
  "Cold Fire",
  "Paper Blast",
  "Digital Name Board",
  "Stage Decoration",
  "Cooler",
  "Carpet",
  "Entrance Decoration",
  "Carpet Pathway",
  "Decoration Lights",
  "Fresh Flowers",
  "Car Decoration",
  "Bouquet",
  "Sofa",
  "Round Table",
  "Teapoy",
  "Round Plate Big",
  "Chair Cloth",
  "Chairs",
  "Diesel",
  "Steel Table",
  "LED Counter",
  "Fan",
  "Big Cable",
];

let itemsArray = [];

function loadSuggestions() {
  let savedItems = localStorage.getItem("sd_billing_items");
  if (!savedItems) {
    savedItems = JSON.stringify(DEFAULT_ITEMS);
    localStorage.setItem("sd_billing_items", savedItems);
  }
  itemsArray = JSON.parse(savedItems);
  itemsArray.sort();
}

// Returns a score (lower = better) or -1 if the item does not match
function matchScore(item, query) {
  const it = item.toLowerCase();
  const q = query.toLowerCase().trim();
  if (!q) return -1;

  // Whole text match
  if (it.startsWith(q)) return 0;
  if (it.includes(q)) return 1;

  // Word match: any typed word found anywhere in the item name
  const qWords = q.split(/\s+/).filter(Boolean);
  const hit = qWords.filter((w) => it.includes(w)).length;
  if (hit === qWords.length) return 2;                 // all words match
  if (hit > 0) return 3 + (qWords.length - hit);       // some words match

  // Ignore spaces: "ledpar" -> "LED Par Light"
  if (it.replace(/\s+/g, "").includes(q.replace(/\s+/g, ""))) return 8;

  // Typo tolerance: "ligt" -> "Light"
  const iWords = it.split(/\s+/);
  const typoOk = qWords.every(
    (w) => w.length >= 3 && iWords.some((x) => isClose(w, x.slice(0, w.length + 1)))
  );
  if (typoOk) return 9;

  return -1;
}

// true if edit distance <= 1
function isClose(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function filterSuggestions(val) {
  const box = document.getElementById("suggestBox");
  box.innerHTML = "";
  if (!val || !val.trim()) {
    box.style.display = "none";
    return;
  }

  const matches = itemsArray
    .map((item) => ({ item, s: matchScore(item, val) }))
    .filter((m) => m.s >= 0)
    .sort((a, b) => a.s - b.s || a.item.localeCompare(b.item))
    .map((m) => m.item);                 // all related items, no limit

  if (matches.length === 0) {
    box.style.display = "none";
    return;
  }

  matches.forEach((match) => {
    const div = document.createElement("div");
    div.className = "suggest-item";

    const textSpan = document.createElement("span");
    textSpan.className = "suggest-text";
    textSpan.textContent = match;
    textSpan.onpointerdown = function (e) {
      e.preventDefault();
      e.stopPropagation();
      document.getElementById("p_name").value = match;
      box.style.display = "none";
    };

    const removeBtn = document.createElement("button");
    removeBtn.className = "suggest-remove";
    removeBtn.type = "button";
    removeBtn.innerHTML = "&times;";
    removeBtn.onpointerdown = function (e) {
      e.preventDefault();
      e.stopPropagation();
      removeSuggestion(match);
    };

    div.appendChild(textSpan);
    div.appendChild(removeBtn);
    box.appendChild(div);
  });

  box.style.display = "block";

  // Show only the first 3 items; the rest scroll inside the box
  const rows = box.querySelectorAll(".suggest-item");
  if (rows.length > 3) {
    const h = rows[0].offsetHeight * 3;
    box.style.maxHeight = h + "px";
    box.style.overflowY = "auto";
  } else {
    box.style.maxHeight = "none";
    box.style.overflowY = "visible";
  }
  box.scrollTop = 0;
}
function removeSuggestion(itemName) {
  let savedItems = localStorage.getItem("sd_billing_items");
  let arr = savedItems ? JSON.parse(savedItems) : [...DEFAULT_ITEMS];
  arr = arr.filter((i) => i.toLowerCase() !== itemName.toLowerCase());
  localStorage.setItem("sd_billing_items", JSON.stringify(arr));
  loadSuggestions();
  filterSuggestions(document.getElementById("p_name").value);
}

function rememberNewItem(itemName) {
  if (!itemName) return;
  let savedItems = localStorage.getItem("sd_billing_items");
  let arr = savedItems ? JSON.parse(savedItems) : [...DEFAULT_ITEMS];
  if (!arr.some((i) => i.toLowerCase() === itemName.toLowerCase())) {
    arr.push(itemName);
    localStorage.setItem("sd_billing_items", JSON.stringify(arr));
    loadSuggestions();
  }
}

function setFormat(fmt) {
  currentFormat = fmt;
  document
    .getElementById("fmt-preprinted")
    .classList.toggle("active", fmt === "preprinted");
  document
    .getElementById("fmt-plain")
    .classList.toggle("active", fmt === "plain");
  updatePageSizeStyle(fmt);
  if (window._B) renderBill(window._B, fmt);
}

// Each format prints on its own sheet size (see PAPER above).
function updatePageSizeStyle(fmt) {
  const pp = PAPER[fmt] || PAPER.plain;
  const pageSize = pp.w + "mm " + pp.h + "mm";
  let styleTag = document.getElementById("dynamicPageSize");
  if (!styleTag) {
    styleTag = document.createElement("style");
    styleTag.id = "dynamicPageSize";
    document.head.appendChild(styleTag);
  }
  styleTag.textContent =
    "@media print{ @page{ size:" + pageSize + " portrait; margin:0; } }";
}

function openModal(rowId) {
  loadSuggestions();
  const isEdit = !!rowId;
  document.getElementById("modalTitle").textContent = isEdit
    ? "Edit Item"
    : "Add New Item";
  document.getElementById("modalSaveBtn").textContent = isEdit
    ? "Update Item"
    : "Add to Bill";
  document.getElementById("edit_id").value = rowId || "";
  document.getElementById("suggestBox").style.display = "none";

  if (isEdit) {
    const row = document.getElementById(rowId);
    document.getElementById("p_name").value = row.children[0].value;
    document.getElementById("p_qty").value = row.children[1].value;
    document.getElementById("p_days").value = row.children[2].value;
    document.getElementById("p_price").value = row.children[3].value;
  } else {
    document.getElementById("p_name").value = "";
    document.getElementById("p_qty").value = "";
    document.getElementById("p_days").value = "";
    document.getElementById("p_price").value = "";
  }
  document.getElementById("itemModal").style.display = "flex";
  document.body.style.overflow = "hidden"; // lock page scroll behind popup
  setTimeout(() => document.getElementById("p_name").focus(), 50);
    // 👇 ADD THIS LINE
  history.pushState({ modal: "open" }, "", "#add-item");
}

function closeModal() {
  document.getElementById("itemModal").style.display = "none";
  document.body.style.overflow = "";
  document.getElementById("suggestBox").style.display = "none";

  // 👇 ADD THIS BLOCK
  // If the user closed the modal manually (not via back button), 
  // remove the history state we added.
  if (history.state && history.state.modal === "open") {
    history.back(); // This triggers popstate, which closes the modal safely
  }
}

function saveModal() {
  const name = document.getElementById("p_name").value.trim();
  const qty = document.getElementById("p_qty").value.trim();
  const days = document.getElementById("p_days").value.trim();
  const priceRaw = document.getElementById("p_price").value.trim();
  const price = priceRaw === "" ? "" : Math.round(parseFloat(priceRaw) || 0);

  const editId = document.getElementById("edit_id").value;
  if (!name) {
    alert("Please enter an item name.");
    return;
  }

 // Rate / Total Price is mandatory
  if (priceRaw === "" || isNaN(parseFloat(priceRaw))) {
    alert("Enter amount");
    document.getElementById("p_price").focus();
    return;
  }
  rememberNewItem(name);

  if (editId) {
    const row = document.getElementById(editId);
    row.children[0].value = name;
    row.children[1].value = qty;
    row.children[2].value = days;
    row.children[3].value = price;
    calcTot();
  } else {
    rowCtr++;
    addItemRow("ir_" + rowCtr, name, qty, days, price);
  }
  closeModal();
}

function addItemRow(id, n, q, dy, p) {
  const w = document.getElementById("itemsWrap");
  const r = document.createElement("div");
  r.className = "ir";
  r.id = id;
  r.innerHTML =
    '<input value="' +
    esc(n) +
    '" readonly>' +
    '<input value="' +
    esc(q) +
    '" readonly>' +
    '<input value="' +
    esc(dy) +
    '" readonly>' +
    '<input type="number" value="' +
    p +
    '" readonly>' +
    '<span class="ir-l">Qty</span><span class="ir-l">Days</span><span class="ir-l">Rate ₹</span>' +
    '<div class="actions-cell">' +
    '<button class="xbtn x-edit" onclick="openModal(\'' +
    id +
    "')\">✏️</button>" +
    '<button class="xbtn x-del" onclick="document.getElementById(\'' +
    id +
    "').remove();calcTot()\">×</button>" +
    "</div>";
  w.appendChild(r);
  calcTot();
}

function calcTot() {
  let s = 0;
  document.querySelectorAll(".ir").forEach((r) => {
    const v = r.children[3].value;
    if (v === "") return;
    s += parseFloat(v) || 0;
  });
  const di = parseFloat(document.getElementById("disc").value) || 0;
  const ad = parseFloat(document.getElementById("adv").value) || 0;
  const bl = Math.max(0, s - di - ad);
  document.getElementById("s_sub").textContent = "₹" + Math.round(s);
  document.getElementById("s_disc").textContent = "₹" + Math.round(di);
  document.getElementById("s_adv").textContent = "₹" + Math.round(ad);
  document.getElementById("s_bal").textContent = "₹" + Math.round(bl);
  const bt = document.getElementById("barTotal");
  if (bt) bt.textContent = "₹" + Math.round(bl);
}

function fd(v) {
  if (!v) return "—";
  const [y, m, d] = v.split("-");
  return d + "/" + m + "/" + y;
}

async function generate() {
  calcTot();
  const items = [];
  document.querySelectorAll(".ir").forEach((r) => {
    const nm = r.children[0].value.trim();
    if (!nm) return;
    const priceVal = r.children[3].value;
    items.push({
      name: nm,
      qty: r.children[1].value,
      days: r.children[2].value,
      price: priceVal === "" ? "" : Math.round(parseFloat(priceVal) || 0),
    });
  });
  window._B = {
    heading: document.getElementById("heading").value.trim() || "BILL",
    place: document.getElementById("place").value.trim(),
    customer: capitalizeName(document.getElementById("cust").value.trim()),
    phone: document.getElementById("phon").value.trim(),
    phone2: document.getElementById("phon2").value.trim(),
    address: capitalizeName(document.getElementById("addr").value.trim()),
    date: document.getElementById("bdate").value,
    sub: document.getElementById("s_sub").textContent,
    disc: document.getElementById("s_disc").textContent,
    adv: document.getElementById("s_adv").textContent,
    bal: document.getElementById("s_bal").textContent,
    numDisc: parseFloat(document.getElementById("disc").value) || 0,
    numAdv: parseFloat(document.getElementById("adv").value) || 0,
    items,
  };
  await renderBill(window._B, currentFormat);
  document.getElementById("appUi").style.display = "none";
  document.getElementById("printPage").style.display = "flex";
  fitPreview();
  window.scrollTo(0, 0);
  
  // Push a history state ONLY if we are not already in one
  if (!history.state || history.state.page !== "preview") {
    history.pushState({ page: "preview" }, "", "#preview");
  }
}

/* ═══════════════════════════════════════════════════════════════════
   PAGINATION ENGINE  (measure-based, line-by-line)
   -------------------------------------------------------------------
   Instead of guessing "12 or 13 items per page", every page is built at
   its REAL paper size in an invisible sandbox. Rows are added one at a
   time and the real rendered height is checked after each one:
     - a row that wraps to 2-3 lines simply uses more space
     - when the next row would overflow, it starts a new page
     - the totals block (Subtotal / Discount / Advance / Balance Due +
       signature) is kept together; if it does not fit under the last
       row, it moves to the next page as one block
   The SAME page elements are used for preview, print and PDF, so all
   three always match.
   ═══════════════════════════════════════════════════════════════════ */

// Paper sizes in mm.
//  plain      = Non Pre-Printed (your pre-printed letterhead sheet)
//  preprinted = With Header (app draws the header): 145mm wide (14.5cm).
//               The header block on it is 145mm x 43mm (14.5cm x 4.3cm).
const PAPER = {
  plain: { w: 142, h: 203 },
  preprinted: { w: 145, h: 203 },
};

// Pages are made 1mm shorter than the sheet. This stops browsers/PDF
// engines from adding a blank page because of rounding.
const PAGE_TRIM_MM = 0.5;

// If the totals block does not fit under the last row, also move the last
// N item rows to the next page so the totals are never alone on a page.
// Set to 0 if you want totals alone on the next page.
const CARRY_ROWS_WITH_TOTALS = 0;

// Row limits per page (the measured height can still lower these, never raise them).
const MAX_ROWS_FIRST_PAGE = 15;   // Page 1, when more pages follow (no totals on it)
const MAX_ROWS_PER_PAGE   = 20;   // Page 2, 3, ... when more pages follow

// Items allowed on a page that also carries the totals block
const FIRST_PAGE_WITH_TOTALS = { both: 14, one: 15, none: 15 };  // Page 1
const NEXT_PAGE_WITH_TOTALS  = { both: 17, one: 19, none: 20 };  // Page 2, 3, ...

// both = Discount AND Advance entered, one = only one of them, none = neither
function rowsWithTotals(d, pageIndex) {
  const n = (d.numDisc > 0 ? 1 : 0) + (d.numAdv > 0 ? 1 : 0);
  const t = pageIndex === 0 ? FIRST_PAGE_WITH_TOTALS : NEXT_PAGE_WITH_TOTALS;
  return n === 2 ? t.both : n === 1 ? t.one : t.none;
}

let renderSeq = 0;

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function buildRowEl(it, i) {
  const tr = document.createElement("tr");
  tr.innerHTML =
    '<td style="padding:4px 4px;font-size:12px">' + (i + 1) + "</td>" +
    '<td style="padding:4px 4px;font-size:12px">' + esc(it.name) + "</td>" +
    '<td style="padding:4px 4px;text-align:right;white-space:nowrap">' + esc(it.qty) + "</td>" +
    '<td style="padding:4px 4px;text-align:right;white-space:nowrap">' + esc(it.days) + "</td>" +
    '<td style="padding:4px 18px 4px 4px;text-align:right;white-space:nowrap">' +
    (it.price === "" ? "" : it.price) + "</td>";
  return tr;
}

// "With Header" format: the SAME header as the app's main page.
// Logo, heading, tagline, address and mobile numbers are read live from the
// main-page header (#appUi .ph2-app in index.html), so whatever you change
// there shows on the printed bill too.
function buildHeaderHTML(showHeader) {
  if (!showHeader) return '<div class="no-header-spacer"></div>';

  const hdr = document.querySelector("#appUi .ph2-app");
  const q = function (sel) { return hdr ? hdr.querySelector(sel) : null; };

  const logoEl = document.getElementById("appLogo");
  const logo = logoEl ? logoEl.getAttribute("src") : "assets/sri-durga-logo-line.png";
  const titleEl = q(".ph2-title");
  const titleHtml = titleEl
    ? titleEl.innerHTML
    : '<span class="r">Sri</span> <span class="b">Durga</span>';
  const subEl = q(".ph2-sub");
  const subHtml = subEl
    ? subEl.innerHTML
    : '<span class="r">Sounds,</span> <span class="b">Lights,</span> <span class="r">Decorations,</span> ' +
      '<span class="b">Electricals</span> <span class="p">&amp;</span> <span class="r">Plumbing</span>';

  // address / mobile lines
  let lines = [];
  if (hdr) {
    hdr.querySelectorAll(".ph2-addr").forEach(function (el) {
      const t = el.textContent.trim();
      if (t) lines.push(t);
    });
  }
  if (!lines.length) {
    lines = [
      "Near Sathyashri Kalyana Mantapa",
      "Panemangalore, Bantwal Taluk, D.K. – 574 231",
      "Mob : 9964668846, 9742619525, 9449663267",
    ];
  }
  const addr = lines
    .map(function (t, i) {
      return '<div class="ph2-addr' + (i === 0 ? " ph2-addr-bold" : "") + '">' + esc(t) + "</div>";
    })
    .join("");

  return (
    '<div class="ph2">' +
    '<div class="ph2-row">' +
    '<div class="ph2-logo"><img src="' + esc(logo) + '" alt=""></div>' +
    '<div class="ph2-text">' +
    '<div class="ph2-title">' + titleHtml + "</div>" +
    "</div></div>" +
    '<div class="ph2-sub">' + subHtml + "</div>" +
    addr +
    "</div>"
  );
}

// Scales the main-page header (drawn at real sheet width) to the screen width.
function fitAppHeader() {
  const fit = document.getElementById("hdrFit");
  if (!fit) return;
  const h = fit.firstElementChild;
  if (!h || !fit.clientWidth || !h.offsetWidth) return;
  const k = fit.clientWidth / h.offsetWidth;
  h.style.transform = "scale(" + k + ")";
  fit.style.height = h.offsetHeight * k + "px";
}
window.addEventListener("resize", fitAppHeader);
window.addEventListener("orientationchange", fitAppHeader);
window.addEventListener("load", fitAppHeader);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAppHeader);

function buildTopHTML(d) {
  const heading = (d.heading || "BILL").toUpperCase();
  return (
    '<div class="doc-top-row">' +
    '<span class="doc-heading-center">' + esc(heading) + "</span>" +
    '<span class="doc-date">' + fd(d.date) + "</span>" +
    "</div>" +
    '<div class="cust-block">' +
    '<p class="meta-name">' + esc(d.customer || "—") + "</p>" +
    "<p>" + esc(d.phone || "—") + (d.phone2 ? ", " + esc(d.phone2) : "") + "</p>" +
    "<p>" + esc(d.address || "—") + "</p>" +
    (d.place ? '<p class="place-left">📍 ' + esc(d.place) + "</p>" : "") +
    "</div>" +
    '<hr class="dv">'
  );
}

function buildTotalsHTML(d) {
  let rows =
    '<div class="trow"><span class="tl">Subtotal</span><span class="tv">' + d.sub + "</span></div>";
  if (d.numDisc > 0)
    rows += '<div class="trow"><span class="tl">Discount</span><span class="tv">' + d.disc + "</span></div>";
  if (d.numAdv > 0)
    rows += '<div class="trow"><span class="tl">Advance Paid</span><span class="tv">' + d.adv + "</span></div>";

  // how many of the 3 total rows are missing (0 = all three shown)
  const shown = 1 + (d.numDisc > 0 ? 1 : 0) + (d.numAdv > 0 ? 1 : 0);
  const miss = 3 - shown;

  return (
    '<div class="totals-wrap" style="--miss:' + miss + '">' +
    '<div class="tblk">' + rows + "</div>" +
    '<div class="bal-row">' +
    '<div class="sig-left">' +
    '<img class="sig-img" src="' + SIGN_SRC + '" alt="">' +
    "Authorized Signature</div>" +
    '<div class="brow"><span>Balance Due</span><span>' + d.bal + "</span></div>" +
    "</div>" +
    "</div>"
  );
}
const CONTINUE_HTML = '<div class="continue-note">Continued on next page →</div>';

function createPage(d, fmt, pageIndex) {
  const paper = PAPER[fmt] || PAPER.plain;
  const page = document.createElement("div");
  page.className = "bill-page";
  page.style.width = paper.w + "mm";
  page.style.height = paper.h - PAGE_TRIM_MM + "mm";
  page.innerHTML =
    buildHeaderHTML(fmt !== "plain") +
    '<div class="pb">' +
    (pageIndex === 0 ? buildTopHTML(d) : "") +
    '<table class="itbl">' +
    '<colgroup><col class="c-no"><col class="c-name"><col class="c-qty"><col class="c-days"><col class="c-amt"></colgroup>' +
    '<thead><tr><th>#</th><th>Item Description</th><th class="r">Qty</th><th class="r">Days</th><th class="r">Amount</th></tr></thead>' +
    "<tbody></tbody></table>" +
    '<div class="pg-foot">' + CONTINUE_HTML + "</div>" +
    "</div>" +
    '<div class="pg-credit">Original Copy-System Generated Document</div>' +
    '<div class="pg-num"></div>';
  return page;
}

// True when everything inside the page body (down to the bottom block)
// stays inside the page's usable area.
function pageFits(page) {
  const pb = page.querySelector(".pb");
  const foot = page.querySelector(".pg-foot");
  const limit =
    pb.getBoundingClientRect().bottom - parseFloat(getComputedStyle(pb).paddingBottom || 0);
  return foot.getBoundingClientRect().bottom <= limit + 0.5;
}

function paginate(d, fmt, sandbox) {
  const items = d.items;
  const pages = [];
  let i = 0;

  while (true) {
    const page = createPage(d, fmt, pages.length);
    sandbox.appendChild(page);
    const tbody = page.querySelector("tbody");
    const foot = page.querySelector(".pg-foot");
    let count = 0;

    // 1) Fill rows one by one (a "Continued" note is reserved at the bottom)
      // 1) Fill rows one by one (Page 1 gets 11 max, later pages get MAX_ROWS_PER_PAGE)
    const currentLimit = pages.length === 0 ? MAX_ROWS_FIRST_PAGE : MAX_ROWS_PER_PAGE;
    while (i < items.length && count < currentLimit) {
      const tr = buildRowEl(items[i], i);
      tbody.appendChild(tr);
      if (count > 0 && !pageFits(page)) {
        tbody.removeChild(tr);
        break;
      }
      i++;
      count++;
    }

    let isLast = false;

    // 2) All items placed -> try to put the totals block on this page
    if (i >= items.length) {
      foot.innerHTML = buildTotalsHTML(d);
      if ((pageFits(page) && count <= rowsWithTotals(d, pages.length)) || count === 0) {
        isLast = true;
      } else {
        // Totals don't fit here. Move them (and optionally the last row(s)) to the next page.
        const carry = Math.min(CARRY_ROWS_WITH_TOTALS, count - 1);
        for (let k = 0; k < carry; k++) {
          tbody.removeChild(tbody.lastElementChild);
          i--;
          count--;
        }
        foot.innerHTML = CONTINUE_HTML;
      }
    }

    // 3) Empty table (page with no rows) -> remove it
    if (!tbody.children.length) page.querySelector(".itbl").remove();

    pages.push(page);
    if (isLast) break;
  }

  // Page numbers
  if (pages.length > 1) {
    pages.forEach(function (p, idx) {
      p.querySelector(".pg-num").textContent = "Page " + (idx + 1) + " / " + pages.length;
    });
  }
  pages.forEach(function (p) { p.remove(); });
  return pages;
}

// Builds fresh page elements for the given bill (waits for fonts first so
// measured heights are the real ones).
async function buildPages(d, fmt) {
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch (e) { /* ignore */ }
  }
  const sandbox = document.createElement("div");
  sandbox.style.cssText =
    "position:absolute;left:-99999px;top:0;visibility:hidden;pointer-events:none;";
  document.body.appendChild(sandbox);
  try {
    return paginate(d, fmt, sandbox);
  } finally {
    sandbox.remove();
  }

  // make sure the signature is loaded before measuring / rendering
  await new Promise(function (res) {
    const im = new Image();
    im.onload = im.onerror = res;
    im.src = SIGN_SRC;
  });
  // ...rest of the function stays the same
}

// Shows the pages in the preview, each scaled to fit the phone screen.
async function renderBill(d, fmt) {
  const seq = ++renderSeq;
  const pages = await buildPages(d, fmt);
  if (seq !== renderSeq) return; // a newer render started; drop this one
  const holder = document.getElementById("billPage");
  holder.innerHTML = "";
  pages.forEach(function (p) {
    const scaler = document.createElement("div");
    scaler.className = "page-scaler";
    scaler.appendChild(p);
    holder.appendChild(scaler);
  });
  fitPreview();
}

// Scales real-size pages down to the screen width (preview only).
// Print and PDF always use the real, unscaled size.
function fitPreview() {
  document.querySelectorAll("#billPage .page-scaler").forEach(function (sc) {
    const page = sc.firstElementChild;
    if (!page || !sc.clientWidth) return;
    const s = sc.clientWidth / page.offsetWidth;
    page.style.transform = "scale(" + s + ")";
    sc.style.height = page.offsetHeight * s + "px";
  });
}
window.addEventListener("resize", fitPreview);
window.addEventListener("orientationchange", fitPreview);

function goBack() {
  // If we are in the preview state, go back in history (fires popstate)
  if (history.state && history.state.page === "preview") {
    history.back();
  } else {
    // Fallback just in case history is lost
    showAppForm();
  }
}

// Helper function to switch UI back to the form
function showAppForm() {
  const printPage = document.getElementById("printPage");
  const appUi = document.getElementById("appUi");
  if (printPage) printPage.style.display = "none";
  if (appUi) appUi.style.display = "block";
  fitAppHeader();
  window.scrollTo(0, 0);
}

async function doPrint() {
  if (!window._B) {
    alert("Generate the bill first.");
    return;
  }
  if (isNativeApp()) {                 // Android WebView cannot print → make the PDF and open the share/print sheet
    window._pdfMode = "print";
    await doPDF();
    return;
  }
  updatePageSizeStyle(currentFormat);
  await renderBill(window._B, currentFormat);
  setTimeout(() => window.print(), 250);
}

// PDF file name = customer name typed on the form (e.g. "Ravi Kumar.pdf").
// Characters that are not allowed in file names are removed.
function pdfFileName(d) {
  let n = ((d && d.customer) || "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim();
  n = n.slice(0, 60).trim();
  return (n || "SriDurga-Bill") + ".pdf";
}

/* ══ DYNAMIC VISUAL PDF DOWNLOAD ENGINE ══ */
async function doPDF() {
  if (!window._B) {
    alert("Generate the bill first.");
    return;
  }
  if (pdfBusy) return;
  const _mode = window._pdfMode || "download";
  window._pdfMode = "download";
  window._pdfModeNow = _mode;
  setPdfBusy(true);
  try {
    await ensureHtml2pdf();
  } catch (e) {
    setPdfBusy(false);
    alert(
      "PDF library is missing.\n\nPut the file html2pdf.bundle.min.js in the same folder as index.html " +
        "(or connect to the internet) and refresh the page."
    );
    return;
  }

  // Non Pre-Printed (letterhead sheet) -> custom small size. Pre-Printed -> A4.
  const paper = PAPER[currentFormat] || PAPER.plain;
  const fileName = pdfFileName(window._B);

  const opt = {
    margin: 0,
    filename: fileName,
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, letterRendering: true, scrollX: 0, scrollY: 0 },
    jsPDF: { unit: "mm", format: [paper.w, paper.h], orientation: "portrait" },
  };

  try {
    // Fresh, unscaled, real-size pages -> exactly one PDF page each.
    const pages = await buildPages(window._B, currentFormat);

    let worker = html2pdf().set(opt).from(pages[0]).toPdf();
    for (let k = 1; k < pages.length; k++) {
      (function (el) {
        worker = worker
          .get("pdf")
          .then(function (pdf) { pdf.addPage(); })
          .from(el)
          .toContainer()
          .toCanvas()
          .toPdf();
      })(pages[k]);
    }
    const blob = await worker.output("blob");
    finishPdf(blob, fileName);
  } catch (err) {
    alert(
      "Could not generate the PDF. Please try again.\n" +
        (err && err.message ? err.message : "")
    );
  } finally {
    setPdfBusy(false);
  }
}

// Makes sure the html2pdf library is loaded. If the local file is missing
// (html2pdf.bundle.min.js next to index.html) it tries the internet copy.
function ensureHtml2pdf() {
  if (typeof html2pdf !== "undefined") return Promise.resolve();
  return new Promise(function (resolve, reject) {
    const srcs = [
      "html2pdf.bundle.min.js",
      "js/html2pdf.bundle.min.js",
      "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.2/html2pdf.bundle.min.js",
      "https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.2/dist/html2pdf.bundle.min.js",
    ];
    (function next(i) {
      if (typeof html2pdf !== "undefined") return resolve();
      if (i >= srcs.length) return reject(new Error("html2pdf not available"));
      const sc = document.createElement("script");
      sc.src = srcs[i];
      sc.onload = function () { typeof html2pdf !== "undefined" ? resolve() : next(i + 1); };
      sc.onerror = function () { next(i + 1); };
      document.head.appendChild(sc);
    })(0);
  });
}

// Download button feedback + double-tap guard while the PDF is being made.
let pdfBusy = false;
function setPdfBusy(on) {
  pdfBusy = on;
  const btn = document.querySelector(".act-btn.tbd");
  if (!btn) return;
  if (on) {
    btn.dataset.label = btn.innerHTML;
    btn.innerHTML = "⏳ Preparing PDF…";
    btn.disabled = true;
  } else {
    if (btn.dataset.label) btn.innerHTML = btn.dataset.label;
    btn.disabled = false;
  }
}

// PDF is ready -> save it straight to the device (no popup, no share sheet).
function isNativeApp() {
  const c = window.Capacitor;
  return !!(c && c.isNativePlatform && c.isNativePlatform());
}
function blobToBase64(blob) {
  return new Promise(function (resolve, reject) {
    const r = new FileReader();
    r.onloadend = function () { resolve(String(r.result).split(",")[1]); };
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}
function nativeToast(msg) {
  const d = document.createElement("div");
  d.textContent = msg;
  d.style.cssText = "position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:100000;" +
    "background:#1d2433;color:#fff;font:700 14px/1.3 'DM Sans',sans-serif;padding:12px 20px;" +
    "border-radius:30px;box-shadow:0 6px 18px rgba(0,0,0,.3);text-align:center;max-width:90%";
  document.body.appendChild(d);
  setTimeout(function () { d.remove(); }, 3500);
}
// Android app: save the PDF, then open the share sheet (Save / WhatsApp / Drive / Print-capable viewers)
async function nativeSaveAndShare(blob, fileName, mode) {
  const P = window.Capacitor.Plugins;
  if (!P.Filesystem || !P.Share) {
    alert("PDF plugins are missing in the app. Run: npm install, npx cap sync, then rebuild the APK.");
    return;
  }
  const data = await blobToBase64(blob);
  if (mode !== "print") {                       // Download: also keep a copy in Documents
    try {
      await P.Filesystem.writeFile({ path: "SriDurgaBills/" + fileName, data: data, directory: "DOCUMENTS", recursive: true });
      nativeToast("Saved in Documents/SriDurgaBills");
    } catch (e) {}
  }
  const f = await P.Filesystem.writeFile({ path: fileName, data: data, directory: "CACHE" });
  await P.Share.share({ title: fileName, url: f.uri, dialogTitle: mode === "print" ? "Open to print" : "Save / Share PDF" });
}
function finishPdf(blob, fileName) {
  if (isNativeApp()) {
    nativeSaveAndShare(blob, fileName, window._pdfModeNow).catch(function (e) {
      alert("Could not open the PDF.\n" + (e && e.message ? e.message : ""));
    });
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
}

// Robust save/share for Android WebView / APK environments, where a plain
// <a download> click can silently fail. Tries the native share sheet first,
// falls back to a normal download, then to opening the PDF in a new tab.
function savePdfBlob(blob, fileName) {
  const blobUrl = URL.createObjectURL(blob);

  if (navigator.canShare && window.File) {
    try {
      const file = new File([blob], fileName, { type: "application/pdf" });
      if (navigator.canShare({ files: [file] })) {
        navigator
          .share({ files: [file], title: fileName })
          .then(() => URL.revokeObjectURL(blobUrl))
          .catch(() => triggerBlobDownload(blobUrl, fileName));
        return;
      }
    } catch (e) {
      /* fall through to download */
    }
  }

  triggerBlobDownload(blobUrl, fileName);
}

function triggerBlobDownload(blobUrl, fileName) {
  try {
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch (e) {
    /* ignore, fallback below still runs */
  }

  // Extra fallback: many WebView-to-APK wrappers intercept window.open /
  // target=_blank navigation and hand it to the system download manager
  // or browser, even when the <a download> click above does nothing.
  setTimeout(function () {
    window.open(blobUrl, "_blank");
  }, 400);
  setTimeout(function () {
    URL.revokeObjectURL(blobUrl);
  }, 60000);
}

document.addEventListener("pointerdown", function (e) {
  const box = document.getElementById("suggestBox");
  if (!box) return;
  if (
    e.target.id !== "p_name" &&
    !e.target.closest(".custom-suggest-panel") &&
    !e.target.closest(".suggest-item")
  ) {
    box.style.display = "none";
  }
});

document.getElementById("headingCustom").addEventListener("input", function () {
  document.getElementById("heading").value = this.value.trim();
});

document.getElementById("bdate").valueAsDate = new Date();
fitAppHeader();
loadSuggestions();


/* ── Light / Dark theme toggle (saved on the device) ── */
function applyThemeUi() {
  const t = document.documentElement.dataset.theme;
  const b = document.getElementById("themeBtn");
  if (b) b.textContent = t === "dark" ? "🌙" : "☀️";
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t === "dark" ? "#232838" : "#e6ebf4";
}
function toggleTheme() {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem("theme", t); } catch (e) { /* ignore */ }
  applyThemeUi();
}
applyThemeUi();
//download file name.
self.addEventListener("fetch", (event) => {
  if (event.request.url.endsWith(".js") || event.request.url.endsWith(".html")) {
    event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
  }
});
function pdfFileName(d) {
  let n = ((d && d.customer) || "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "") // remove illegal chars
    .replace(/\s+/g, " ")
    .trim();
  n = n.slice(0, 60).trim();
  if (!n) n = "SriDurga-Bill";  // fallback only when name is truly empty
  return n + ".pdf";
}
/* ── Splash screen: hide after app is ready ── */
(function hideSplash() {
  const splash = document.getElementById("splashScreen");
  if (!splash) return;

  const MIN_SHOW = 800;  // minimum time splash stays (ms)
  const start = performance.now();

  function dismiss() {
    const elapsed = performance.now() - start;
    const wait = Math.max(0, MIN_SHOW - elapsed);
    setTimeout(() => {
      splash.classList.add("hide");
      // remove from DOM after fade-out so it never blocks anything
      setTimeout(() => splash.remove(), 600);
    }, wait);
  }

  // Dismiss once fonts + header are ready
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      fitAppHeader();
      dismiss();
    });
  } else {
    window.addEventListener("load", dismiss);
  }

  // Safety net: never show splash longer than 3 seconds
  setTimeout(dismiss, 3000);
})();
// Listen for the physical mobile back button
// Listen for the physical mobile back button
window.addEventListener("popstate", function (e) {
  const printPage = document.getElementById("printPage");
  const itemModal = document.getElementById("itemModal");
  
  // 1. If "Add Item" popup is open, close it
  if (itemModal && itemModal.style.display === "flex") {
    itemModal.style.display = "none";
    document.body.style.overflow = "";
    document.getElementById("suggestBox").style.display = "none";
  }
  // 2. If the preview page is open, go back to the form
  else if (printPage && printPage.style.display === "flex") {
    printPage.style.display = "none";
    document.getElementById("appUi").style.display = "block";
    fitAppHeader();
    window.scrollTo(0, 0);
  }
});

/* ═══════════════════════════════════════════════════════════════════
   EXIT CONFIRMATION  (Back button on the main page)
   History stack:  [ base ] → [ g1 ] → [ g2 ] → (modal / preview on top)
   Back from g2 lands on g1 → we show the popup and go FORWARD to g2
   again (no new history entry is created, so the browser can't skip it).
   g2 is created on the first tap, because browsers ignore entries made
   before the user has touched the page.
   ═══════════════════════════════════════════════════════════════════ */
let _exiting = false;

(function initExitGuard() {
  if (history.state && history.state.page === "g") return;   // reload: already set up
  history.replaceState({ page: "base" }, "", location.href);
  history.pushState({ page: "g", n: 1 }, "", location.href);
})();

function armExitGuard() {
  const st = history.state;
  if (st && st.page === "g" && st.n === 1) {
    history.pushState({ page: "g", n: 2 }, "", location.href);
  }
}
["pointerup", "touchend", "click", "keydown"].forEach(function (t) {
  document.addEventListener(t, armExitGuard, true);
});

function isExitOpen() {
  const m = document.getElementById("exitModal");
  return m && m.style.display === "flex";
}
function showExitDialog() {
  document.getElementById("exitModal").style.display = "flex";
  document.body.style.overflow = "hidden";
}
function exitCancel() {
  document.getElementById("exitModal").style.display = "none";
  document.body.style.overflow = "";
}
function showExitToast() {
  if (document.getElementById("exitToast")) return;
  const d = document.createElement("div");
  d.id = "exitToast";
  d.textContent = "Press Back once more to exit";
  d.style.cssText = "position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:100000;" +
    "background:#1d2433;color:#fff;font:700 14px/1.3 'DM Sans',sans-serif;padding:12px 20px;" +
    "border-radius:30px;box-shadow:0 6px 18px rgba(0,0,0,.3);text-align:center;max-width:90%";
  document.body.appendChild(d);
  setTimeout(function () { d.remove(); }, 4000);
}

function exitConfirm() {
  _exiting = true;
  exitCancel();

  // 0) Inside the Capacitor APK: close the app natively and NEVER touch history
  const _cap = window.Capacitor;
  if (_cap && _cap.isNativePlatform && _cap.isNativePlatform()) {
    try {
      if (_cap.Plugins && _cap.Plugins.App && _cap.Plugins.App.exitApp) { _cap.Plugins.App.exitApp(); return; }
    } catch (e) {}
    try { _cap.nativePromise("App", "exitApp", {}); } catch (e) {}
    return;
  }

  // 1) Wrapped apps (Capacitor / Cordova) can close themselves directly
  try {
    if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App && Capacitor.Plugins.App.exitApp) {
      Capacitor.Plugins.App.exitApp(); return;
    }
    if (navigator.app && navigator.app.exitApp) { navigator.app.exitApp(); return; }
  } catch (e) {}

  // 2) Browser / installed web app: close if allowed, then walk back out of
  //    our history entries. NO blank page is ever opened.
  try { window.close(); } catch (e) {}
  let tries = 0;
  const t = setInterval(function () {
    if (++tries > 4) {
      clearInterval(t);
      if (document.visibilityState === "visible") showExitToast();   // still open → tell the user
      return;
    }
    history.back();
  }, 120);
}

window.addEventListener("popstate", function (e) {
  if (_exiting) return;
  const st = e.state || {};
  if (st.page === "g" && st.n === 1) {
    // Back pressed on the main page → ask, and go forward to g2 again
    showExitDialog();
    history.go(1);
  } else if (st.page === "base" || !e.state) {
    // Landed on the entry before our guard → rebuild the guard and ask
    history.pushState({ page: "g", n: 1 }, "", location.href);
    history.pushState({ page: "g", n: 2 }, "", location.href);
    showExitDialog();
  }
});

/* ═══════════════════════════════════════════════════════════════════
   KEYBOARD-AWARE POPUPS
   When the on-screen keyboard opens, fit the popup into the part of the
   screen that is still visible, and keep the focused field in view.
   ═══════════════════════════════════════════════════════════════════ */
function fitPopupsToKeyboard() {
  const vv = window.visualViewport;
  const overlays = document.querySelectorAll("#itemModal, #exitModal");
  overlays.forEach(function (ov) {
    const box = ov.querySelector(".modal-box");
    if (!vv) return;
    ov.style.top = vv.offsetTop + "px";
    ov.style.bottom = "auto";
    ov.style.height = vv.height + "px";
    if (box) box.style.maxHeight = Math.max(200, vv.height - 24) + "px";
  });
}
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", function () {
    fitPopupsToKeyboard();
    const a = document.activeElement;
    if (a && a.closest && a.closest(".modal-body")) {
      setTimeout(function () { a.scrollIntoView({ block: "center", behavior: "smooth" }); }, 50);
    }
  });
  window.visualViewport.addEventListener("scroll", fitPopupsToKeyboard);
}
document.addEventListener("focusin", function (e) {
  if (e.target.closest && e.target.closest(".modal-body")) {
    fitPopupsToKeyboard();
    setTimeout(function () {
      fitPopupsToKeyboard();
      e.target.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 300);   // wait for the keyboard animation
  }
});

/* ═══════════════════════════════════════════════════════════════════
   CAPACITOR (Android APK): native Back button + native exit.
   Runs only inside the Capacitor app. In Chrome / Windows nothing here
   does anything, so the browser version keeps working as before.
   ═══════════════════════════════════════════════════════════════════ */
(function initCapacitorBackButton() {
  const cap = window.Capacitor;
  if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;
  const AppPlugin = cap.Plugins && cap.Plugins.App;
  if (!AppPlugin || !AppPlugin.addListener) return;

  AppPlugin.addListener("backButton", function () {
    const itemModal = document.getElementById("itemModal");
    const printPage = document.getElementById("printPage");

    if (isExitOpen()) { exitCancel(); return; }                                   // popup open → Cancel
    if (itemModal && itemModal.style.display === "flex") { closeModal(); return; } // Add Item open → close it
    if (printPage && printPage.style.display === "flex") { goBack(); return; }     // preview → back to form
    showExitDialog();                                                              // main page → ask to exit
  });
})();
