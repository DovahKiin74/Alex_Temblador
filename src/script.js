/* ===== SETTINGS ===== */
const SETTINGS = {
  portrait: "",
  cover: {},
  ENDPOINT: ""
};

const BS = "https://bookshop.org/a/100793/";
const AA = "https://www.alextemblador.com/";

const ROUTES = [
  ["about", "About", "02"],
  ["books", "Books", "03"],
  ["articles", "Articles", "04"],
  ["speaker", "Speaker", "05"],
  ["classes", "Classes", "06"],
  ["videos", "Videos", "07"],
  ["shop", "Shop", "08"],
  ["contact", "Contact", "09"]
];

/* ===== RECOGNITION DATA (for tab filtering) ===== */
const REC = [
  { y: "2025", a: "Silver Medal, Best Arts Book Category", b: "International Latino Book Awards", bk: "Writing An Identity Not Your Own", tab: 2 },
  { y: "", a: "Starred Review", b: "Shelf Awareness", bk: "Writing An Identity Not Your Own", tab: 2 },
  { y: "2024", a: "Fiction Finalist", b: "Barbara Deming Memorial Fund", bk: "", tab: 3 },
  { y: "2023", a: "Bronze Medal, Rudolfo Anaya Best Latino Focused Fiction Book Award", b: "International Latino Book Awards", bk: "Half Outlaw", tab: 1 },
  { y: "2021", a: "Bessie Award, Most Impactful Piece of Writing", b: 'For her Condé Nast Traveler article "Questions Every Anti-Racist Traveler Should Ask on a Trip."', bk: "Journalism", tab: 3 },
  { y: "2020", a: "Texas Library Association TAYSHAS Reading List", b: "", bk: "", tab: 3 },
  { y: "2019", a: "NACCS Tejas Foco Young Adult Fiction Award", b: "", bk: "", tab: 3 },
  { y: "2018", a: "MG/YA Discover Prize Winner", b: "Writer's League of Texas Book Awards", bk: "", tab: 3 },
  { y: "2018", a: "Kirkus Reviews' Best of YA Books", b: "", bk: "", tab: 3 },
  { y: "", a: "Starred Kirkus Review", b: "Kirkus Reviews", bk: "Secrets of the Casa Rosada", tab: 0 }
];

/* ===== HELPERS ===== */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const cl = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const mob = () => innerWidth <= 800;
const app = $("#app");
const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eoc = (t) => 1 - Math.pow(1 - t, 3);
const idx = (r) => ROUTES.findIndex((x) => x[0] === r);

/* ===== BUTTERFLY SVG (still used in home cells, about log, advice card) ===== */
const WL = "M0 0C-4-10-14-12-18-6C-20-2-12 2 0 1ZM0 1C-10 3-16 6-12 11C-8 13-2 9 0 5Z";
const mir = (d) =>
  d.replace(/([MLCZ])([^MLCZ]*)/g, (m, c, a) =>
    c +
    a
      .trim()
      .split(/(?=-)|[\s,]+/)
      .filter(Boolean)
      .map((v, i) => (i % 2 === 0 ? String(-parseFloat(v)) : v))
      .join(" ")
  );

const bfSvg = () =>
  `<svg viewBox="-20 -14 40 28" aria-hidden="true"><g class="wg"><path class="wing" d="${WL}"/></g><g class="wg"><path class="wing" d="${mir(WL)}"/></g></svg>`;

$$(".bfs").forEach((el) => (el.innerHTML = bfSvg()));
if ($("#fbf")) $("#fbf").innerHTML = bfSvg();
if ($(".big")) $(".big").innerHTML = bfSvg();

/* ===== WING MASK GENERATION (for hero + transition) ===== */
function makeMask() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const x = c.getContext("2d");
  x.fillStyle = "#fff";
  x.shadowColor = "#fff";
  x.shadowBlur = 14;

  const wing = (s) => {
    x.save();
    x.translate(512, 256);
    x.scale(s, 1);
    x.beginPath();
    x.moveTo(0, -8);
    x.bezierCurveTo(-60, -250, -330, -260, -470, -190);
    x.bezierCurveTo(-495, -120, -400, 20, 0, 22);
    x.closePath();
    x.fill();
    x.beginPath();
    x.moveTo(0, -2);
    x.bezierCurveTo(-200, 10, -380, 60, -330, 200);
    x.bezierCurveTo(-270, 262, -80, 220, 0, 90);
    x.closePath();
    x.fill();
    x.restore();
  };

  wing(1);
  wing(-1);

  const sil = document.createElement("canvas");
  sil.width = 1024;
  sil.height = 512;
  sil.getContext("2d").drawImage(c, 0, 0);

  return { c, silUrl: sil.toDataURL() };
}

const MASK = makeMask();
document.documentElement.style.setProperty("--sil", `url(${MASK.silUrl})`);

/* ===== WEBGL HELPERS ===== */
function gl(canvas, opts) {
  let g = null;
  try {
    g = canvas.getContext("webgl", opts);
  } catch {}
  return g;
}

function prog(g, vs, fs) {
  const mk = (t, s) => {
    const o = g.createShader(t);
    g.shaderSource(o, s);
    g.compileShader(o);
    if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(o));
    return o;
  };
  const p = g.createProgram();
  g.attachShader(p, mk(g.VERTEX_SHADER, vs));
  g.attachShader(p, mk(g.FRAGMENT_SHADER, fs));
  g.linkProgram(p);
  g.useProgram(p);
  const b = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, b);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
  const l = g.getAttribLocation(p, "p");
  g.enableVertexAttribArray(l);
  g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  return p;
}

function tex(g, src, unit) {
  const t = g.createTexture();
  g.activeTexture(g.TEXTURE0 + unit);
  g.bindTexture(g.TEXTURE_2D, t);
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  return t;
}

const VS = "attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}";

/* ===== LENIS SMOOTH SCROLL ===== */
let lenis = null;
const lt = setInterval(() => {
  if (window.Lenis && !rm) {
    clearInterval(lt);
    lenis = new Lenis({ lerp: 0.1 });
    (function r(x) {
      lenis.raf(x);
      requestAnimationFrame(r);
    })(0);
  }
}, 300);
setTimeout(() => clearInterval(lt), 6000);

const toTop = () => (lenis ? lenis.scrollTo(0, { immediate: true }) : scrollTo(0, 0));

/* ===== TOP BAR + FULLSCREEN BURGER MENU ===== */
let menuOpen = false;
const sheet = $("#sheet");
const rbtn = $("#rbtn");
const rl = $("#rl");

function setMenu(open) {
  if (open === menuOpen) return;
  menuOpen = open;
  document.body.classList.toggle("menu-open", open);
  document.body.classList.toggle("lock", open);
  rbtn.setAttribute("aria-expanded", open);
  rl.textContent = open ? "Close" : "Menu";
  app.inert = open;

  if (lenis) open ? lenis.stop() : lenis.start();

  if (open) {
    setTimeout(() => {
      const active = $("#sl a.act") || $("#sl a");
      active && active.focus({ preventScroll: true });
    }, 80);
  }
}

rbtn.onclick = () => setMenu(!menuOpen);

/* Close menu when any nav link is clicked */
$$("#sl a").forEach((a) => {
  a.addEventListener("click", () => setMenu(false));
});

/* Escape + focus trap */
addEventListener("keydown", (e) => {
  if (!menuOpen) return;
  if (e.key === "Escape") setMenu(false);
  if (e.key === "Tab") {
    const focusables = [rbtn, ...$$("#sl a"), ...$$(".sheet-foot a")];
    const i = focusables.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) {
      e.preventDefault();
      focusables[focusables.length - 1].focus();
    } else if (!e.shiftKey && i === focusables.length - 1) {
      e.preventDefault();
      focusables[0].focus();
    }
  }
});

/* Active link highlight in the overlay menu */
function markActive(route) {
  $$("#sl a").forEach((a) => {
    const r = a.getAttribute("href").slice(2);
    const on = r === route;
    a.classList.toggle("act", on);
    on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  });
}

/* ===== PAGE TRANSITION (WEBGL BUTTERFLY WIPE) ===== */
const TC = $("#tc");
let TG = null;
let TP = null;
let tfail = rm;

function tInit() {
  if (TG || tfail) return;
  TG = gl(TC, { alpha: true, premultipliedAlpha: false, antialias: false });
  if (!TG) {
    tfail = true;
    return;
  }
  TP = prog(
    TG,
    VS,
    `precision mediump float;varying vec2 vUv;uniform sampler2D uMask;uniform vec2 uRes;uniform float uProgress;
float ez(float t){return t<.5?4.*t*t*t:1.-pow(-2.*t+2.,3.)/2.;}
void main(){float s=max(mix(0.,3.4,ez(uProgress)),.0001);float ox=max(.05,.35+.65*smoothstep(0.,.6,uProgress));float asp=uRes.x/uRes.y;vec2 p=(vUv-.5)*vec2(asp,1.);
vec2 m=vec2(p.x/(2.*s*ox)+.5,p.y/s+.5);float mk=0.;if(m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.)mk=texture2D(uMask,m).r;
float a=1.-smoothstep(.46,.54,mk);float rim=smoothstep(.30,.48,mk)*(1.-smoothstep(.5,.62,mk));vec3 rc=mix(vec3(.82,.21,.12),vec3(1.,.85,.69),smoothstep(.38,.5,mk));,vec3(1.,.85,.69),smoothstep(.38,.5,mk));vec3 bg=vec3(.0902,.0549,.0471);
gl_FragColor=vec4(mix(bg,rc,rim),max(a,rim));}`
  );
  tex(TG, MASK.c, 0);
  TG.uniform1i(TG.getUniformLocation(TP, "uMask"), 0);
  TG.enable(TG.BLEND);
  TG.blendFunc(TG.SRC_ALPHA, TG.ONE_MINUS_SRC_ALPHA);
  TC.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    tfail = true;
  });
}

function tDraw(p) {
  const d = Math.min(devicePixelRatio || 1, mob() ? 1 : 1.5);
  const w = Math.round(innerWidth * d);
  const h = Math.round(innerHeight * d);
  if (TC.width !== w || TC.height !== h) {
    TC.width = w;
    TC.height = h;
  }
  TG.viewport(0, 0, w, h);
  TG.clearColor(0, 0, 0, 0);
  TG.clear(TG.COLOR_BUFFER_BIT);
  TG.uniform2f(TG.getUniformLocation(TP, "uRes"), w, h);
  TG.uniform1f(TG.getUniformLocation(TP, "uProgress"), p);
  TG.drawArrays(TG.TRIANGLE_STRIP, 0, 4);
}

const tween = (ms, fn) =>
  new Promise((r) => {
    const t0 = performance.now();
    (function f(t) {
      const k = cl((t - t0) / ms);
      fn(k);
      k < 1 ? requestAnimationFrame(f) : r();
    })(t0);
  });

const frames = (n) =>
  new Promise((r) => {
    const f = () => (--n <= 0 ? r() : requestAnimationFrame(f));
    requestAnimationFrame(f);
  });

/* ===== PAGE RENDERING ===== */
const PAGE_TITLES = {
  "": "Alex Temblador | Author + Journalist",
  about: "About | Alex Temblador",
  books: "Books | Alex Temblador",
  articles: "Articles | Alex Temblador",
  speaker: "Speaker | Alex Temblador",
  classes: "Classes | Alex Temblador",
  videos: "Videos | Alex Temblador",
  shop: "Shop | Alex Temblador",
  contact: "Contact | Alex Temblador"
};

const PAGE_IDS = {
  "": "page-home",
  about: "page-about",
  books: "page-books",
  articles: "page-articles",
  speaker: "page-speaker",
  classes: "page-classes",
  videos: "page-videos",
  shop: "page-shop",
  contact: "page-contact"
};

let busy = false;
let io = null;
let cur = null;
let H = null;

function recRow(r, i) {
  return `<div class="row rv in p-12" style="--i:${i}"><div class="yr">${
    r.y || "—"
  }</div><div><div class="t">${r.a}</div><div class="s">${[
    r.b,
    r.bk ? "<em>" + r.bk + "</em>" : "Book TODO"
  ]
    .filter(Boolean)
    .join(" · ")}</div></div></div>`;
}

function render(r) {
  if (H && H.stop) {
    H.stop();
    H = null;
  }
  cur = r;

  const f = PAGE_IDS[r] ? r : "";
  cur = f;

  $$(".page-view").forEach((el) => (el.hidden = true));
  const target = document.getElementById(PAGE_IDS[f]);
  if (target) target.hidden = false;

  document.title = PAGE_TITLES[f] || PAGE_TITLES[""];
  const desc = $('meta[name="description"]');
  if (desc) {
    desc.content =
      f === ""
        ? "Alex Temblador is an award-winning author and journalist based in the Dallas, Texas, area."
        : `${ROUTES[idx(f)][1]}: Alex Temblador, award-winning author and journalist.`;
  }

  toTop();
  markActive(f);

  io && io.disconnect();
  io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      }),
    { threshold: 0.15, rootMargin: "0px 0px -6% 0px" }
  );

  $$(".rv,.row,.head").forEach((e) => io.observe(e));

  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      $("#hero")?.classList.add("go");
      $$(".head").forEach((h) => h.classList.add("in"));
    })
  );

  if (f === "") {
    heroStart();
  }

  if (f === "about") {
    const rl = () => {
      const t = +($(".tab.act")?.dataset.t ?? 2);
      $("#recl").innerHTML =
        REC.filter((x) => x.tab === t)
          .map((x, k) => recRow(x, k))
          .join("") || "<p>Nothing listed.</p>";
    };
    rl();
    $$(".tab").forEach(
      (b) =>
        (b.onclick = () => {
          $$(".tab").forEach((x) => x.classList.toggle("act", x === b));
          const l = $("#recl");
          l.style.opacity = 0;
          setTimeout(() => {
            rl();
            l.style.opacity = 1;
          }, 200);
        })
    );
    $("#recl").style.transition = "opacity .2s";
  }

  if (f === "contact") {
    wireForm("#cf", new URLSearchParams((location.hash.split("?")[1] || "")).get("subject"));
  }
}

/* ===== FORM WIRING ===== */
function wireForm(sel, subject) {
  const f = $(sel);
  if (!f) return;
  if (subject && f.subject) f.subject.value = subject;

  f.querySelectorAll("input:not(.hp),textarea").forEach((el) => {
    el.addEventListener("blur", () => {
      const e = el.closest(".f")?.querySelector(".err");
      if (!e) return;
      e.textContent = el.checkValidity()
        ? ""
        : el.type === "email"
        ? "Please enter a valid email address."
        : "This field is required.";
    });
  });

  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const n = f.querySelector(".note");
    if (f.url.value) return;

    let ok = true;
    f.querySelectorAll("input:not(.hp),textarea").forEach((el) => {
      el.dispatchEvent(new Event("blur"));
      if (!el.checkValidity()) ok = false;
    });
    if (!ok) {
      n.textContent = "Please fix the highlighted fields.";
      return;
    }

    if (!SETTINGS.ENDPOINT) {
      n.textContent = "This form isn't connected yet, so nothing was sent.";
      return;
    }

    const b = f.querySelector("button");
    b.disabled = true;
    n.textContent = "Sending…";

    try {
      const r = await fetch(SETTINGS.ENDPOINT, {
        method: "POST",
        body: new FormData(f),
        headers: { Accept: "application/json" }
      });
      if (!r.ok) throw new Error("Server said " + r.status);
      f.innerHTML =
        '<p style="color:var(--cr);font-size:20px">Thank you. Your message has been sent.</p>';
    } catch (err) {
      b.disabled = false;
      n.textContent = "That didn't send (" + err.message + "). Please try again.";
    }
  });
}

/* ===== HERO WEBGL SHADER ===== */
function heroStart() {
  const cv = $("#hc");
  const fb = $("#fb");
  if (!cv) return;

  const fallback = () => {
    cv.style.display = "none";
    fb.classList.add("on");
  };

  if (rm) {
    fallback();
    return;
  }

  const g = gl(cv, { antialias: false, alpha: false });
  if (!g) {
    fallback();
    return;
  }

  let dpr = Math.min(devicePixelRatio || 1, mob() ? 1 : 1.5);
  const p = prog(
    g,
    VS,
    `precision mediump float;varying vec2 vUv;uniform sampler2D uImage,uMask;uniform vec2 uRes,uPointer,uImgSize;uniform float uTime,uOpen;
vec2 cover(vec2 uv,vec2 r,vec2 i){float ra=r.x/r.y,ia=i.x/i.y;vec2 s=ra>ia?vec2(1.,ia/ra):vec2(ra/ia,1.);return (uv-.5)*s+.5;}
float mk(vec2 m){if(m.x<0.||m.x>1.||m.y<0.||m.y>1.)return 0.;return texture2D(uMask,m).r;}
void main(){vec2 uv=vUv;vec3 img=texture2D(uImage,cover(uv,uRes,uImgSize)).rgb;vec3 base=img*vec3(.62,.50,.46)*.72;
float asp=uRes.x/uRes.y;vec2 c=vec2(.5,.64)+uPointer*vec2(.03,.03);vec2 q=(uv-c)*vec2(asp,1.);float tl=uPointer.x*.07;q=mat2(cos(tl),sin(tl),-sin(tl),cos(tl))*q;
float w=.62*asp;float ox=max(.05,uOpen);vec2 m=vec2(q.x/(w*ox)+.5,q.y/(w*.5)+.5);float k=mk(m);vec2 vm=texture2D(uMask,clamp(m,0.,1.)).rg;float vein=(1.-vm.g)*step(.5,k);
float d=8.*${dpr.toFixed(2)}/uRes.y;vec2 o=vec2(d/(w*ox),d/(w*.5));float bl=(mk(m+vec2(o.x,0.))+mk(m-vec2(o.x,0.))+mk(m+vec2(0.,o.y))+mk(m-vec2(0.,o.y)))*.25;
float inner=smoothstep(.35,.65,k);vec3 lit=clamp(img*vec3(1.9,1.55,1.25),0.,1.)*(1.-.22*vein);vec3 col=mix(base,lit,inner);
float rim=clamp((bl-k)*1.6,0.,1.)*(1.-inner);col+=vec3(.824,.212,.118)*rim;col*=1.-.25*smoothstep(.45,1.,length((uv-.5)*vec2(1.2,1.)));gl_FragColor=vec4(col,1.);}`
  );

  const pc = document.createElement("canvas");
  pc.width = pc.height = 1024;
  const px = pc.getContext("2d");
  const gr = px.createRadialGradient(512, 420, 40, 512, 500, 760);
  gr.addColorStop(0, "#5a3f31");
  gr.addColorStop(0.4, "#2E1F19");
  gr.addColorStop(1, "#170E0C");
  px.fillStyle = gr;
  px.fillRect(0, 0, 1024, 1024);

  tex(g, pc, 0);
  g.uniform2f(g.getUniformLocation(p, "uImgSize"), 1024, 1024);
  tex(g, MASK.c, 1);
  g.uniform1i(g.getUniformLocation(p, "uImage"), 0);
  g.uniform1i(g.getUniformLocation(p, "uMask"), 1);

  const U = (n) => g.getUniformLocation(p, n);
  let ptr = [0, 0];
  let tp = [0, 0];
  let t0 = performance.now();
  let vis = true;
  let raf = 0;
  let fr = 0;
  let lastF = performance.now();

  const resize = () => {
    const w = Math.round(cv.clientWidth * dpr);
    const h = Math.round(cv.clientHeight * dpr);
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
  };

  function draw(now) {
    const t = (now - t0) / 1000;
    let open = eoc(cl((now - t0 - 600) / 1600));
    if (now - t0 > 2200) open = 0.9 + 0.1 * Math.sin(t * 1.1);

    ptr[0] += (tp[0] - ptr[0]) * 0.06;
    ptr[1] += (tp[1] - ptr[1]) * 0.06;

    resize();
    g.viewport(0, 0, cv.width, cv.height);
    g.uniform2f(U("uRes"), cv.width, cv.height);
    g.uniform2f(U("uPointer"), ptr[0], ptr[1]);
    g.uniform1f(U("uTime"), t);
    g.uniform1f(U("uOpen"), open);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);

    fr++;
    if (now - lastF > 1000) {
      const fps = (fr * 1000) / (now - lastF);
      if (fps < 40 && dpr > 1) dpr = 1;
      fr = 0;
      lastF = now;
    }
  }

  const loop = (now) => {
    raf = 0;
    if (!vis || document.hidden) return;
    draw(now);
    raf = requestAnimationFrame(loop);
  };

  const kick = () => {
    if (!raf && vis && !document.hidden) {
      lastF = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };

  const io2 = new IntersectionObserver((e) => {
    vis = e[0].isIntersecting;
    vis ? kick() : (cancelAnimationFrame(raf), (raf = 0));
  });
  io2.observe($("#hero"));

  const vc = () =>
    document.hidden ? (cancelAnimationFrame(raf), (raf = 0)) : kick();
  document.addEventListener("visibilitychange", vc);

  const mm = (e) => {
    if (mob()) return;
    const r = cv.getBoundingClientRect();
    tp = [
      ((e.clientX - r.left) / r.width - 0.5) * 2,
      -((e.clientY - r.top) / r.height - 0.5) * 2
    ];
  };
  $("#hero").addEventListener("mousemove", mm);

  cv.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    raf && cancelAnimationFrame(raf);
    fallback();
  });

  cv.classList.add("on");
  kick();

  H = {
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      vis = false;
      io2.disconnect();
      document.removeEventListener("visibilitychange", vc);
      try {
        g.getExtension("WEBGL_lose_context")?.loseContext();
      } catch {}
    }
  };
}

/* ===== NAVIGATION / TRANSITIONS ===== */
async function go(r, push) {
  if (busy || r === cur) return;
  busy = true;
  const sh = $("#shield");
  sh.style.display = "block";

  const i = idx(r);
  const title = i < 0 ? "Home" : `${ROUTES[i][2]} / ${ROUTES[i][1]}`;

  if (menuOpen) setMenu(false);

  const swap = () => {
    if (push) history.pushState(null, "", r ? `#/${r}` : "#/");
    render(r);
  };

  tInit();

  if (tfail || !TG) {
    app.classList.add("out");
    await new Promise((z) => setTimeout(z, 160));
    swap();
    await frames(2);
    app.classList.remove("out");
  } else {
    TC.style.display = "block";
    $("#tt").style.display = "flex";
    $("#tt").textContent = title;
    let shown = false;

    await tween(650, (k) => {
      tDraw(1 - eio(k));
      if (k > 0.69 && !shown) {
        shown = true;
        $("#tt").classList.add("on");
      }
    });

    swap();
    await frames(3);

    await tween(850, (k) => {
      tDraw(eio(k));
      if (k > 0.15) $("#tt").classList.remove("on");
    });

    TC.style.display = "none";
    $("#tt").style.display = "none";
    $("#tt").classList.remove("on");
  }

  sh.style.display = "none";
  busy = false;
}

document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#/"]');
  if (!a) return;
  e.preventDefault();
  const href = a.getAttribute("href");
  const r = href.slice(2).split("?")[0];
  const q = href.split("?")[1];
  if (q) history.replaceState(null, "", "#/" + r + "?" + q);
  go(PAGE_IDS[r] ? r : "", true);
});

const routeOf = () => {
  const r = location.hash.replace(/^#\/?/, "").split("?")[0];
  return PAGE_IDS[r] ? r : "";
};

addEventListener("popstate", () => go(routeOf(), false));
addEventListener("hashchange", () => {
  if (!busy && routeOf() !== cur) go(routeOf(), false);
});

/* ===== NEWSLETTER FORM ===== */
$("#nf").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const n = f.querySelector(".note");
  if (f.url.value) return;
  if (!f.email.checkValidity()) {
    n.textContent = "Please enter a valid email address.";
    return;
  }
  if (!SETTINGS.ENDPOINT) {
    n.textContent = "Signup isn't connected yet, so your email was not saved.";
    return;
  }
  try {
    const r = await fetch(SETTINGS.ENDPOINT, {
      method: "POST",
      body: new FormData(f),
      headers: { Accept: "application/json" }
    });
    if (!r.ok) throw 0;
    f.reset();
    n.textContent = "Thank you. You are signed up.";
  } catch {
    n.textContent = "That didn't go through. Please try again.";
  }
});

/* ===== ABOUT FLIGHT LOG SCROLL ANIMATION ===== */
let fp = 0;
let fv = 0;
let lastT = performance.now();

(function logLoop(now) {
  const fl = $("#flog");
  if (fl) {
    const r = fl.getBoundingClientRect();
    const H2 = innerHeight;
    const target = cl((H2 * 0.6 - r.top) / r.height);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    fv += (-90 * (fp - target) - 28 * fv) * dt;
    fp += fv * dt;

    const y = fp * (r.height - 28);
    const b = $("#fbf");
    if (b) {
      if (!rm) {
        const vel = Math.abs(fv) * r.height;
        b.classList.toggle("flap", vel > 140);
        b.style.transform = `translate(${Math.sin(fp * 6 * Math.PI) * 14}px,${y}px) rotate(${Math.max(
          -12,
          Math.min(12, fv * 60)
        )}deg)`;
      } else b.style.transform = `translateY(${y}px)`;
    }

    $$(".fl").forEach((x) => x.classList.toggle("hit", x.offsetTop + 62 < y + 14));
  }

  lastT = now;
  requestAnimationFrame(logLoop);
})(performance.now());

/* ===== SCROLL HEADER ===== */
addEventListener(
  "scroll",
  () => {
    $("#hd").classList.toggle("solid", scrollY > 80);
  },
  { passive: true }
);

/* ===== BOOT ===== */
cur = null;
const initial = routeOf();
render(initial);
markActive(initial);

/* ===== APERTURE SCROLL =====
   Default (p = 0): shutters CLOSED, covering the grid.
   Visible: "Stories that" + horizontal pill + "open up".
   On scroll: shutters split open, pill grows into top-left cell,
              full lined grid fades in.
*/
(function apertureScroll() {
  const section = document.getElementById("aperture");
  if (!section || rm) return;

  const strips = {
    top: section.querySelector(".ap-strip.top"),
    bottom: section.querySelector(".ap-strip.bottom"),
    left: section.querySelector(".ap-strip.left"),
    right: section.querySelector(".ap-strip.right")
  };
  const closed = section.querySelector(".ap-closed");
  const box = section.querySelector(".ap-hero-box");
  const stage = section.querySelector(".ap-stage");
  const targetImg = section.querySelector(".ap-cell-img");
  const sticky = section.querySelector(".ap-sticky");

  function update() {
    const r = section.getBoundingClientRect();
    const vh = innerHeight;
    const total = r.height - vh;
    if (total <= 0) return;

    const p = cl(-r.top / total);

    /* 1. Shutters: closed at p = 0, slide OUT as p increases */
    const open = eoc(cl(p / 0.55));
    strips.top.style.transform    = `translateY(${-open * 100}%)`;
    strips.bottom.style.transform = `translateY(${open * 100}%)`;
    strips.left.style.transform   = `translateX(${-open * 100}%)`;
    strips.right.style.transform  = `translateX(${open * 100}%)`;

    /* 2. Closed title: visible at p = 0, fades after small scroll */
    const titleOut = cl((p - 0.05) / 0.30);
    closed.style.opacity = 1 - titleOut;
    closed.style.transform = `translateY(${-titleOut * 30}px)`;

    /* 3. Pill grows / moves into top-left image cell */
    const grow = eio(cl((p - 0.20) / 0.65));

    if (targetImg && sticky) {
      const tr = targetImg.getBoundingClientRect();
      const sr = sticky.getBoundingClientRect();
      const tx = tr.left - sr.left;
      const ty = tr.top - sr.top;
      const tw = tr.width;
      const th = tr.height;

      const startW = Math.min(innerWidth * 0.52, 560);
      const startH = 64;
      const startX = (innerWidth - startW) / 2;
      const startY = vh / 2 - startH / 2;

      box.style.left   = `${lerp(startX, tx, grow)}px`;
      box.style.top    = `${lerp(startY, ty, grow)}px`;
      box.style.width  = `${lerp(startW, tw, grow)}px`;
      box.style.height = `${lerp(startH, th, grow)}px`;
      box.style.borderRadius = `${lerp(14, 0, grow)}px`;
    }

    /* 4. Swap pill → real image once landed */
    if (grow > 0.985) {
      box.style.opacity = 0;
      stage.classList.add("landed");
    } else {
      box.style.opacity = 1;
      stage.classList.remove("landed");
    }

    /* 5. Full lined grid fades in around the pill */
    const stageIn = cl((p - 0.55) / 0.35);
    stage.style.opacity = stageIn;
  }

  /* Render the closed state immediately on load */
  requestAnimationFrame(update);

  let raf = 0;
  const loop = () => {
    update();
    raf = requestAnimationFrame(loop);
  };
  loop();
})();