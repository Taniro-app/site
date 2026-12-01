
const TANIRO = { START: 100000, fee: 0 };
const $ = id => document.getElementById(id);

let pair = $("symbol").value;
let interval = "5m";
let side = "buy";
let px = 0;
let chart, candleSeries;

const API = "https://apiv2.nobitex.ir";

const prices = {
  BTCUSDT: 0, ETHUSDT: 0, SOLUSDT: 0,
  BNBUSDT: 0, XRPUSDT: 0, DOGEUSDT: 0,
  ADAUSDT: 0
};

const state = JSON.parse(
  localStorage.getItem("taniro_state_v2") || "null"
) || {
  cash: TANIRO.START,
  positions: [],
  history: [],
  realized: 0
};

const money = n => Number(n || 0).toLocaleString("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2
});

const num = (n, d = 6) =>
  Number(n || 0).toLocaleString("en-US", {
    maximumFractionDigits: d
  });

const resolutionMap = {
  "1m": "1",
  "3m": "3",
  "5m": "5",
  "15m": "15",
  "30m": "30",
  "1h": "60",
  "2h": "120",
  "4h": "240",
  "1d": "1D",
  "1w": "1W"
};

function save() {
  localStorage.setItem("taniro_state_v2", JSON.stringify(state));
  render();
}

function toast(s) {
  let el = $("toast");
  if (!el) return;

  el.textContent = s;
  el.style.display = "block";

  clearTimeout(window.toastTimer);

  window.toastTimer = setTimeout(() => {
    el.style.display = "none";
  }, 2600);
}

function setConnection(s, good = false) {
  const el = $("connection");
  if (!el) return;

  el.textContent = s;
  el.classList.toggle("positive", good);
  el.classList.toggle("negative", !good);
}

async function apiJSON(url) {
  const r = await fetch(url, { cache: "no-store" });

  if (!r.ok) throw new Error("HTTP " + r.status);

  const d = await r.json();

  if (d.status === "failed" || d.s === "error") {
    throw new Error(d.message || "API error");
  }

  return d;
}

function initChart() {
  chart = LightweightCharts.createChart($("chart"), {
    width: $("chart").clientWidth,
    height: $("chart").clientHeight,

    layout: {
      background: { color: "#101621" },
      textColor: "#9aa9bd"
    },

    grid: {
      vertLines: { color: "#1c2734" },
      horzLines: { color: "#1c2734" }
    },

    rightPriceScale: {
      borderColor: "#263342"
    },

    timeScale: {
      borderColor: "#263342",
      timeVisible: true
    },

    crosshair: { mode: 1 }
  });

  candleSeries = chart.addCandlestickSeries({
    upColor: "#16d39a",
    downColor: "#ff6077",
    borderUpColor: "#16d39a",
    borderDownColor: "#ff6077",
    wickUpColor: "#16d39a",
    wickDownColor: "#ff6077"
  });

  window.addEventListener("resize", () => {
    chart.applyOptions({
      width: $("chart").clientWidth,
      height: $("chart").clientHeight
    });
  });
}

function candleSeconds() {
  const r = resolutionMap[interval] || "5";

  if (r === "1D") return 86400;
  if (r === "1W") return 604800;

  return Math.max(60, Number(r) * 60);
}

// دریافت کندل‌ها از نوبیتکس
async function candles() {
  try {
    const resolution = resolutionMap[interval] || "5";

    const to = Math.floor(Date.now() / 1000);
    const from = to - candleSeconds() * 300;

    const url =
      `${API}/market/udf/history?symbol=${encodeURIComponent(pair)}` +
      `&resolution=${resolution}&from=${from}&to=${to}`;

    const d = await apiJSON(url);

    if (d.s !== "ok" || !Array.isArray(d.t) || !d.t.length) {
      throw new Error("No candle data");
    }

    const rows = d.t.map((t, i) => ({
      time: Number(t),
      open: Number(d.o[i]),
      high: Number(d.h[i]),
      low: Number(d.l[i]),
      close: Number(d.c[i])
    })).filter(x =>
      Number.isFinite(x.time) &&
      Number.isFinite(x.open) &&
      Number.isFinite(x.high) &&
      Number.isFinite(x.low) &&
      Number.isFinite(x.close)
    );

    if (!rows.length) throw new Error("Invalid candles");

    candleSeries.setData(rows);
    chart.timeScale().fitContent();

    setConnection("اتصال بازار نوبیتکس برقرار", true);

  } catch (e) {
    console.warn("Nobitex candles:", e);
    setConnection("داده نمودار فعلاً در دسترس نیست");
  }
}

// دریافت قیمت لحظه‌ای
async function ticker() {
  try {
    const coin = pair.replace("USDT", "").toLowerCase();

    const d = await apiJSON(
      `${API}/market/stats?srcCurrency=${coin}&dstCurrency=usdt`
    );

    const s = d.stats && d.stats[`${coin}-usdt`];

    if (!s || !s.latest) {
      throw new Error("Pair not available");
    }

    px = Number(s.latest);
    prices[pair] = px;

    const change = Number(s.dayChange || 0);

    $("change").textContent =
      (change >= 0 ? "+" : "") + num(change, 2) + "%";

    $("change").className =
      "price-change " + (change >= 0 ? "positive" : "negative");

    updatePrice();
    render();

    setConnection("بازار نوبیتکس فعال", true);

  } catch (e) {
    console.warn("Nobitex ticker:", e);
    setConnection("اتصال قیمت نوبیتکس ناموفق");
  }
}

// دریافت قیمت ارزهای فهرست پیگیری
async function refreshWatchPrices() {
  const syms = [
    "BTCUSDT", "ETHUSDT", "SOLUSDT",
    "BNBUSDT", "XRPUSDT", "DOGEUSDT", "ADAUSDT"
  ];

  await Promise.all(
    syms.filter(s => s !== pair).map(async s => {
      try {
        const coin = s.replace("USDT", "").toLowerCase();

        const d = await apiJSON(
          `${API}/market/stats?srcCurrency=${coin}&dstCurrency=usdt`
        );

        const v = d.stats && d.stats[`${coin}-usdt`]?.latest;

        if (v) prices[s] = Number(v);

      } catch (e) {
        console.warn("Watch price unavailable:", s, e);
      }
    })
  );

  renderWatch();
  renderAssets();
  render();
}

function updatePrice() {
  let coin = pair.replace("USDT", "");

  $("pair").textContent = coin + " / USDT";
  $("coinSub").textContent = coin + " · بازار اسپات";
  $("price").textContent = money(px);

  $("coinIcon").textContent = ({
    BTCUSDT: "₿",
    ETHUSDT: "Ξ",
    SOLUSDT: "◎",
    BNBUSDT: "◆",
    XRPUSDT: "✕",
    DOGEUSDT: "Ð",
    ADAUSDT: "₳"
  })[pair] || "●";

  updateEstimates();
}

function valuePositions() {
  return state.positions.reduce(
    (sum, p) =>
      sum + p.qty * (prices[p.symbol] || p.last || p.entry),
    0
  );
}

function unrealized() {
  return state.positions.reduce(
    (s, p) =>
      s + p.qty * (
        (prices[p.symbol] || p.last || p.entry) - p.entry
      ),
    0
  );
}

function render() {
  let total = state.cash + valuePositions();
  let u = unrealized();

  $("accountValue").textContent = money(total);
  $("cashBalance").textContent = money(state.cash);

  $("realized").textContent =
    (state.realized >= 0 ? "+" : "") + money(state.realized);

  $("realized").className =
    state.realized >= 0 ? "positive" : "negative";

  $("unrealized").textContent =
    (u >= 0 ? "+" : "") + money(u);

  $("unrealized").className =
    u >= 0 ? "positive" : "negative";

  $("accountPnl").textContent =
    (total - TANIRO.START >= 0 ? "+" : "") +
    num((total / TANIRO.START - 1) * 100, 2) + "% از شروع";

  $("positionCount").textContent = state.positions.length;

  renderPositions();
  renderAssets();
  renderHistory();
  renderWatch();
}

function renderPositions() {
  let body = $("positionRows");

  if (!state.positions.length) {
    body.innerHTML =
      '<tr><td colspan="9" class="empty">معامله بازی ندارید. از پنل معامله شروع کنید.</td></tr>';
    return;
  }

  body.innerHTML = state.positions.map(p => {
    let cur = prices[p.symbol] || p.last || p.entry;
    let pnl = (cur - p.entry) * p.qty;

    return `
      <tr>
        <td><b>${p.symbol.replace("USDT", "")}/USDT</b></td>
        <td class="side-buy">LONG</td>
        <td>${money(p.entry)}</td>
        <td>${money(cur)}</td>
        <td>${num(p.qty, 6)}</td>
        <td>${money(cur * p.qty)}</td>
        <td class="${pnl >= 0 ? "positive" : "negative"}">
          ${pnl >= 0 ? "+" : ""}${money(pnl)}
        </td>
        <td><small>${p.sl ? money(p.sl) : "—"} / ${p.tp ? money(p.tp) : "—"}</small></td>
        <td>
          <button class="small-btn" onclick="closePosition('${p.id}')">
            بستن
          </button>
        </td>
      </tr>
    `;
  }).join("");
}

function renderAssets() {
  let grouped = {};

  state.positions.forEach(p => {
    grouped[p.symbol] = (grouped[p.symbol] || 0) + p.qty;
  });

  let html =
    `<div class="asset-row"><span>USDT</span><b>${money(state.cash)}</b></div>`;

  Object.entries(grouped).forEach(([s, q]) => {
    html += `
      <div class="asset-row">
        <span>${s.replace("USDT", "")}</span>
        <b>${money(q * (prices[s] || 0))}</b>
      </div>
    `;
  });

  $("assetList").innerHTML = html;
}

function renderHistory() {
  let h = state.history.slice(-12).reverse();

  $("historyRows").innerHTML = h.length
    ? h.map(t => `
      <div class="history-item">
        <div>
          <b class="${t.type === "BUY" ? "positive" : "negative"}">
            ${t.type === "BUY" ? "خرید" : "بستن"} ${t.symbol.replace("USDT", "")}
          </b>
          <span>
            ${t.type === "CLOSE"
              ? (t.pnl >= 0 ? "+" : "") + money(t.pnl)
              : money(t.value)}
          </span>
        </div>
        <small>
          ${new Date(t.time).toLocaleString("fa-IR")}
          · قیمت ${money(t.price)}
          · مقدار ${num(t.qty, 6)}
        </small>
      </div>
    `).join("")
    : '<div class="empty">تاریخچه خالی است</div>';
}

function renderWatch() {
  let syms = [
    "BTCUSDT", "ETHUSDT", "SOLUSDT",
    "BNBUSDT", "XRPUSDT", "DOGEUSDT"
  ];

  $("watchlist").innerHTML = syms.map(s => `
    <div class="watch-row" onclick="selectPair('${s}')">
      <span>
        <b>${s.replace("USDT", "")}</b>
        <small> / USDT</small>
      </span>
      <b>${prices[s] ? money(prices[s]) : "…"}</b>
    </div>
  `).join("");
}

function updateEstimates() {
  let a = +$("tradeAmount").value || 0;

  $("estimatePrice").textContent = px ? money(px) : "—";

  $("estimateQty").textContent = px
    ? num(a / px, 6) + " " + pair.replace("USDT", "")
    : "—";
}

function selectPair(s) {
  $("symbol").value = s;
  changePair();
}

function changePair() {
  pair = $("symbol").value;
  prices[pair] = 0;
  px = 0;

  $("price").textContent = "—";
  $("change").textContent = "—";

  candles();
  ticker();
  refreshWatchPrices();

  render();
  updatePrice();
}

$("symbol").onchange = changePair;

$("timeframes").onclick = e => {
  let b = e.target.closest("[data-tf]");
  if (!b) return;

  interval = b.dataset.tf;

  document.querySelectorAll("[data-tf]").forEach(x => {
    x.classList.toggle("selected", x === b);
  });

  candles();
};

document.querySelectorAll(".trade-tabs button").forEach(b => {
  b.onclick = () => {
    side = b.dataset.side;

    document.querySelectorAll(".trade-tabs button").forEach(x => {
      x.classList.toggle("active", x === b);
    });

    $("execute").className = "execute " + side;

    $("execute").textContent =
      (side === "buy" ? "خرید " : "فروش ") +
      pair.replace("USDT", "");

    updateEstimates();
  };
});

$("tradeAmount").oninput = updateEstimates;

document.querySelectorAll("[data-amount]").forEach(b => {
  b.onclick = () => {
    $("tradeAmount").value =
      state.cash * (+b.dataset.amount / 100);

    updateEstimates();
  };
});

// خرید و فروش مجازی
$("execute").onclick = () => {
  let value = +$("tradeAmount").value;

  if (!px || value < 1) {
    return toast("قیمت بازار یا مبلغ معتبر نیست");
  }

  if (side === "buy") {
    if (value > state.cash) {
      return toast("موجودی کافی نیست");
    }

    let qty = value / px;

    state.cash -= value;

    state.positions.push({
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now()) + Math.random(),

      symbol: pair,
      qty,
      entry: px,
      last: px,
      sl: +$("stopLoss").value || 0,
      tp: +$("takeProfit").value || 0,
      opened: Date.now()
    });

    state.history.push({
      type: "BUY",
      symbol: pair,
      qty,
      value,
      price: px,
      time: Date.now()
    });

    toast("معامله مجازی باز شد");

  } else {
    let qty = value / px;

    let owned = state.positions
      .filter(p => p.symbol === pair)
      .reduce((s, p) => s + p.qty, 0);

    if (qty > owned) {
      return toast("مقدار فروش از دارایی باز بیشتر است");
    }

    closeByQty(pair, qty);
    toast("فروش مجازی ثبت شد");
  }

  save();

  $("stopLoss").value = "";
  $("takeProfit").value = "";
};

function closeByQty(sym, qty) {
  let remaining = qty;

  for (
    let i = 0;
    i < state.positions.length && remaining > 0;
    i++
  ) {
    let p = state.positions[i];

    if (p.symbol !== sym) continue;

    let closeQty = Math.min(p.qty, remaining);
    let cur = prices[sym] || px || p.entry;
    let pnl = (cur - p.entry) * closeQty;

    state.cash += cur * closeQty;
    state.realized += pnl;

    state.history.push({
      type: "CLOSE",
      symbol: sym,
      qty: closeQty,
      value: cur * closeQty,
      price: cur,
      pnl,
      time: Date.now()
    });

    p.qty -= closeQty;
    remaining -= closeQty;

    if (p.qty < 1e-10) {
      state.positions.splice(i, 1);
      i--;
    }
  }

  save();
}

window.closePosition = id => {
  let p = state.positions.find(x => x.id === id);

  if (p) closeByQty(p.symbol, p.qty);
};

$("closeAll").onclick = () => {
  if (!state.positions.length) {
    return toast("معامله بازی ندارید");
  }

  if (confirm("همه معاملات با قیمت فعلی بسته شوند؟")) {
    let list = [...state.positions];

    list.forEach(p => closeByQty(p.symbol, p.qty));
  }
};

$("clearHistory").onclick = () => {
  if (confirm("تاریخچه پاک شود؟")) {
    state.history = [];
    save();
  }
};

$("reset").onclick = () => {
  if (confirm("کل حساب تمرینی، معاملات و تاریخچه ریست شود؟")) {
    state.cash = TANIRO.START;
    state.positions = [];
    state.history = [];
    state.realized = 0;

    save();
    toast("حساب ریست شد");
  }
};

// بررسی حد سود و حد ضرر
function checkStops() {
  for (let i = state.positions.length - 1; i >= 0; i--) {
    let p = state.positions[i];
    let cur = prices[p.symbol] || 0;

    if (!cur) continue;

    if (
      (p.sl && cur <= p.sl) ||
      (p.tp && cur >= p.tp)
    ) {
      closeByQty(p.symbol, p.qty);

      toast(
        `${p.symbol.replace("USDT", "")}: حد ${
          p.sl && cur <= p.sl ? "ضرر" : "سود"
        } فعال شد`
      );
    }
  }
}

// شروع برنامه
initChart();

candles();
ticker();
refreshWatchPrices();

render();
updatePrice();

// به‌روزرسانی قیمت‌ها هر ۱۲ ثانیه
setInterval(() => {
  ticker();
  refreshWatchPrices();
}, 12000);

// به‌روزرسانی نمودار هر ۶۰ ثانیه
setInterval(candles, 60000);

// بررسی حد سود و ضرر
setInterval(checkStops, 1500);
