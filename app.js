(() => {
  "use strict";

  const CFG = window.CONFIG || {};
  const NS = "http://www.w3.org/2000/svg";
  const $ = (sel) => document.querySelector(sel);

  const modoDemo = !CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY || !window.supabase;
  const sb = modoDemo ? null : window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);

  const LS_CONFIRMADO = "convite-natal:confirmado";
  const LS_DEMO = "convite-natal:demo";

  /* =====================================================================
     Utilidades
  ===================================================================== */
  function el(tag, attrs, pai) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
    if (pai) pai.appendChild(e);
    return e;
  }

  // Gerador pseudoaleatório com semente: as posições das bolas ficam estáveis
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function lsGet(chave) {
    try { return localStorage.getItem(chave); } catch (e) { return null; }
  }
  function lsSet(chave, valor) {
    try { localStorage.setItem(chave, valor); } catch (e) { /* ignora */ }
  }

  function erroAmigavel(msg) {
    const e = new Error(msg);
    e.amigavel = true;
    return e;
  }

  function urlSegura(u) {
    return typeof u === "string" && /^(https:\/\/|data:image\/)/.test(u);
  }

  function primeiroNome(nome) {
    const p = (nome || "").trim().split(/\s+/)[0] || "";
    return p.length > 11 ? p.slice(0, 10) + "…" : p;
  }

  // Deixa o telefone legível na tabela do admin: (11) 91234-5678
  function formatarTelefone(tel) {
    const d = (tel || "").replace(/\D/g, "");
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return tel || "";
  }

  // Iniciais (primeira e última palavra) para bolas sem foto
  function iniciais(nome) {
    const p = (nome || "").trim().split(/\s+/).filter(Boolean);
    if (!p.length) return "?";
    return ((p[0][0] || "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
  }

  const CORES_BOLA = ["#c0392b", "#2874a6", "#1e8449", "#8e44ad", "#d68910", "#148f77", "#b03a66"];
  function corDoNome(nome) {
    let h = 0;
    for (const ch of nome || "") h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return CORES_BOLA[h % CORES_BOLA.length];
  }

  /* =====================================================================
     Neve
  ===================================================================== */
  function iniciarNeve() {
    const cv = $("#neve");
    const ctx = cv.getContext("2d");
    const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, flocos = [];

    const criar = () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 1 + Math.random() * 3, v: 0.5 + Math.random() * 1.2, f: Math.random() * 6.28
    });

    function ajustar() {
      const d = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      cv.width = w * d; cv.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.floor(Math.min(170, w / 7) * (reduz ? 0.25 : 1));
      flocos = Array.from({ length: n }, criar);
    }

    function quadro(t) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#fff";
      for (const f of flocos) {
        f.y += f.v * (f.r / 2.2 + 0.4);
        f.x += Math.sin(t / 1200 + f.f) * 0.5;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
        if (f.x > w + 5) f.x = -5;
        if (f.x < -5) f.x = w + 5;
        ctx.globalAlpha = 0.35 + f.r / 6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, 6.283);
        ctx.fill();
      }
      requestAnimationFrame(quadro);
    }

    window.addEventListener("resize", ajustar);
    ajustar();
    requestAnimationFrame(quadro);
  }

  /* =====================================================================
     Galhos de pinheiro nos cantos
  ===================================================================== */
  function ramoSvg(seed) {
    const rand = mulberry32(seed);
    const verdes = ["#14683f", "#1c8a53", "#0f5132", "#2aa163"];
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 80" aria-hidden="true">';
    s += '<path d="M0 40 H300" stroke="#4a2f17" stroke-width="3" stroke-linecap="round"/>';
    for (let x = 8; x < 296; x += 6) {
      const L = (30 * (1 - x / 360) + 8) * (0.85 + rand() * 0.3);
      const dx = L * 0.78, dy = L * 0.62;
      const cor = verdes[Math.floor(rand() * verdes.length)];
      s += `<path d="M${x} 40 L${(x + dx).toFixed(1)} ${(40 - dy).toFixed(1)} M${x} 40 L${(x + dx).toFixed(1)} ${(40 + dy).toFixed(1)}" stroke="${cor}" stroke-width="2.6" stroke-linecap="round"/>`;
    }
    [70, 140, 215, 270].forEach((x, i) => {
      const y = 40 + (i % 2 ? 9 : -9);
      s += `<circle cx="${x}" cy="${y}" r="3.6" fill="#d62d2d"/><circle cx="${x - 1}" cy="${y - 1}" r="1.1" fill="#fff" fill-opacity=".7"/>`;
    });
    s += '<g transform="translate(105 52)"><ellipse rx="9" ry="13" fill="#6b4423" transform="rotate(-20)"/>' +
         '<path d="M-6 -6l8 6m-9 2l9 6m-7 -10l6 12" stroke="#3e2713" stroke-width="1.2" fill="none"/></g>';
    return s + "</svg>";
  }

  function montarGalhos() {
    const cantos = [
      ["tl", "clamp(160px,34vw,360px)", "32deg", 11],
      ["tl", "clamp(120px,26vw,270px)", "4deg", 12],
      ["tr", "clamp(160px,34vw,360px)", "148deg", 13],
      ["tr", "clamp(120px,26vw,270px)", "176deg", 14],
      ["bl", "clamp(150px,32vw,340px)", "-30deg", 15],
      ["bl", "clamp(110px,24vw,250px)", "-6deg", 16],
      ["br", "clamp(150px,32vw,340px)", "210deg", 17],
      ["br", "clamp(110px,24vw,250px)", "186deg", 18]
    ];
    $("#galhos").innerHTML = cantos.map(([pos, w, a, seed]) =>
      `<div class="ancora ${pos}" style="--w:${w};--a:${a}">${ramoSvg(seed)}</div>`
    ).join("");
  }

  /* =====================================================================
     Árvore (geometria, camadas, luzes, estrela)
  ===================================================================== */
  const CX = 200;
  const CAMADAS = [
    { apex: 305, base: 505, hw: 190 },
    { apex: 215, base: 410, hw: 155 },
    { apex: 130, base: 305, hw: 120 },
    { apex: 60,  base: 200, hw: 85 }
  ];

  function larguraEm(c, y) { return c.hw * (y - c.apex) / (c.base - c.apex); }

  function dentro(x, y, margem) {
    return CAMADAS.some((c) =>
      y > c.apex + 14 && y < c.base - 14 && Math.abs(x - CX) <= larguraEm(c, y) - margem
    );
  }

  function caminhoCamada(c) {
    const n = 6, esq = [], dir = [];
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const y = c.apex + (c.base - c.apex) * t;
      const w = c.hw * t;
      const sai = i % 2 ? 9 : 0; // dentes alternados nas bordas
      esq.push([CX - w - sai, y]);
      dir.push([CX + w + sai, y]);
    }
    let d = `M${CX} ${c.apex}`;
    esq.forEach(([x, y]) => { d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; });
    const k = 5, x0 = CX - c.hw, passo = (2 * c.hw) / k;
    for (let j = 0; j < k; j++) {
      const xa = x0 + passo * j, xb = xa + passo;
      d += ` Q${((xa + xb) / 2).toFixed(1)} ${c.base + 16} ${xb.toFixed(1)} ${c.base}`;
    }
    for (let i = n - 2; i >= 0; i--) d += ` L${dir[i][0].toFixed(1)} ${dir[i][1].toFixed(1)}`;
    return d + " Z";
  }

  function montarArvore() {
    const g = $("#camadas");
    g.replaceChildren();
    CAMADAS.forEach((c) => {
      const d = caminhoCamada(c);
      el("path", { d, fill: "url(#gVerde)", stroke: "#0a3a23", "stroke-width": 1.5, "stroke-linejoin": "round" }, g);
      el("path", { d, fill: "url(#agulhas)" }, g);
    });

    // Estrela no topo
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 ? 8.5 : 21;
      pts.push(`${(CX + r * Math.cos(a)).toFixed(1)},${(52 + r * Math.sin(a)).toFixed(1)}`);
    }
    $("#estrela").setAttribute("points", pts.join(" "));

    // Luzinhas piscando
    const lg = $("#luzes");
    lg.replaceChildren();
    const rand = mulberry32(77);
    const cores = ["#ffd54a", "#ff6b6b", "#7fd6ff", "#fff2b3"];
    let n = 0, tent = 0;
    while (n < 34 && tent < 3000) {
      tent++;
      const x = 40 + rand() * 320, y = 75 + rand() * 430;
      if (!dentro(x, y, 6)) continue;
      const c = el("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 2.2, fill: cores[n % 4], class: "luz" }, lg);
      c.style.animationDelay = (rand() * 2.2).toFixed(2) + "s";
      n++;
    }
  }

  /* =====================================================================
     Bolas de natal (com foto, ou com as iniciais quando não há foto)
  ===================================================================== */
  function posicoes(n) {
    const r = n <= 12 ? 28 : n <= 24 ? 22 : n <= 40 ? 18 : 14;
    const rand = mulberry32(20261224);
    const out = [];
    for (let i = 0; i < n; i++) {
      let achou = null;
      for (let t = 0; t < 500 && !achou; t++) {
        const folga = t < 300 ? 6 : t < 420 ? 2 : -r * 0.6; // afrouxa se a árvore estiver cheia
        const x = 30 + rand() * 340, y = 80 + rand() * 430;
        if (!dentro(x, y, r + 3)) continue;
        // distância "achatada" no eixo Y para sobrar espaço para o nome abaixo da bola
        if (out.every((p) => Math.hypot(p.x - x, (p.y - y) * 0.75) >= 2 * r + folga)) achou = { x, y, r };
      }
      if (!achou) achou = { x: CX + (rand() - 0.5) * 100, y: 200 + rand() * 250, r };
      out.push(achou);
    }
    return out;
  }

  let legendaTimer = null;
  function mostrarLegenda(texto) {
    const l = $("#legenda");
    l.textContent = "🎄 " + texto;
    clearTimeout(legendaTimer);
    legendaTimer = setTimeout(() => { l.textContent = ""; }, 3500);
  }

  function renderBolas(lista) {
    const g = $("#bolas");
    g.replaceChildren();
    if (!lista.length) return; // sem cadastros: nenhuma bola na árvore
    const pos = posicoes(lista.length);

    lista.forEach((c, i) => {
      const { x, y, r } = pos[i];
      const pivo = el("g", {
        transform: `translate(${x.toFixed(1)} ${(y - r - 9).toFixed(1)})`,
        class: "bola", tabindex: "0", role: "button", "aria-label": c.nome_completo
      }, g);
      const bal = el("g", { class: "balanco" }, pivo);
      bal.style.animationDelay = `-${((i * 0.7) % 4).toFixed(1)}s`;

      const cy = 9 + r;
      el("line", { x1: 0, y1: -2, x2: 0, y2: 5, stroke: "#d9b13b", "stroke-width": 1.4 }, bal);
      el("rect", { x: -4, y: 3, width: 8, height: 6, rx: 1.5, fill: "#e8c24a" }, bal);
      el("circle", { cx: 0, cy, r: r + 2.5, fill: "#e8c24a" }, bal);

      if (urlSegura(c.foto_url)) {
        el("image", {
          href: c.foto_url, x: -r, y: cy - r, width: 2 * r, height: 2 * r,
          preserveAspectRatio: "xMidYMid slice", "clip-path": "url(#clipFoto)"
        }, bal);
      } else {
        // sem foto: bola colorida com as iniciais
        el("circle", { cx: 0, cy, r, fill: corDoNome(c.nome_completo) }, bal);
        const ini = el("text", { x: 0, y: cy, class: "ini", "dominant-baseline": "central" }, bal);
        ini.style.fontSize = (r * 0.85).toFixed(1) + "px";
        ini.textContent = iniciais(c.nome_completo);
      }

      el("circle", { cx: 0, cy, r, fill: "none", stroke: "rgba(255,255,255,.55)", "stroke-width": 1 }, bal);
      el("ellipse", {
        cx: -r * 0.35, cy: cy - r * 0.4, rx: r * 0.28, ry: r * 0.16,
        fill: "#fff", "fill-opacity": 0.45, transform: `rotate(-30 ${-r * 0.35} ${cy - r * 0.4})`
      }, bal);

      const txt = el("text", { x: 0, y: cy + r + 11 }, bal);
      txt.textContent = primeiroNome(c.nome_completo);
      const tt = el("title", {}, bal);
      tt.textContent = c.nome_completo;

      pivo.addEventListener("click", () => mostrarLegenda(c.nome_completo));
      pivo.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); mostrarLegenda(c.nome_completo); }
      });
    });
  }

  /* =====================================================================
     Dados: Supabase (ou modo demonstração, que começa vazio)
  ===================================================================== */
  function lerDemo() {
    try {
      const v = JSON.parse(lsGet(LS_DEMO) || "[]");
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }

  async function buscarConvidados() {
    if (modoDemo) return lerDemo();
    const { data, error } = await sb
      .from("convidados_publicos")
      .select("id,nome_completo,foto_url,criado_em")
      .order("criado_em", { ascending: true })
      .limit(120);
    if (error) throw error;
    return data || [];
  }

  function blobParaDataUrl(blob) {
    return new Promise((ok, err) => {
      const fr = new FileReader();
      fr.onload = () => ok(fr.result);
      fr.onerror = () => err(new Error("Falha ao ler a imagem."));
      fr.readAsDataURL(blob);
    });
  }

  async function confirmarPresenca({ nome, telefone, fotoBlob }) {
    if (modoDemo) {
      const foto = fotoBlob ? await blobParaDataUrl(fotoBlob) : null;
      const extra = lerDemo();
      extra.push({
        id: "demo-" + Date.now(), nome_completo: nome, telefone, foto_url: foto, criado_em: new Date().toISOString()
      });
      lsSet(LS_DEMO, JSON.stringify(extra));
      return;
    }

    // A foto é opcional: só envia para o Storage se a pessoa escolheu uma
    let fotoUrl = null;
    if (fotoBlob) {
      const arquivo = `${crypto.randomUUID()}.jpg`;
      const up = await sb.storage.from("fotos").upload(arquivo, fotoBlob, { contentType: "image/jpeg", upsert: false });
      if (up.error) {
        console.error(up.error);
        throw erroAmigavel("Não foi possível enviar a foto agora. Tente novamente.");
      }
      fotoUrl = sb.storage.from("fotos").getPublicUrl(arquivo).data.publicUrl;
    }

    // Convidado não informa e-mail: a coluna email fica null no banco
    // (só a linha do administrador tem e-mail, usada pelo login)
    const { error } = await sb.from("convidados").insert({
      nome_completo: nome,
      telefone,
      foto_url: fotoUrl,
      confirmado: true
    });
    if (error) {
      console.error(error);
      throw erroAmigavel("Não foi possível confirmar agora. Tente novamente em instantes.");
    }
  }

  /* =====================================================================
     Foto: recorta quadrado e reduz para 256x256 (JPEG leve)
  ===================================================================== */
  async function reduzirFoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, err) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = () => err(new Error("Não foi possível ler essa imagem. Tente outra foto."));
        i.src = url;
      });
      const lado = 256;
      const cv = document.createElement("canvas");
      cv.width = cv.height = lado;
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - s) / 2, sy = (img.naturalHeight - s) / 2;
      cv.getContext("2d").drawImage(img, sx, sy, s, s, 0, 0, lado, lado);
      return await new Promise((ok, err) =>
        cv.toBlob((b) => (b ? ok(b) : err(new Error("Falha ao processar a imagem."))), "image/jpeg", 0.82)
      );
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /* =====================================================================
     Tela da árvore: carregamento e estado
  ===================================================================== */
  let assinatura = null;
  let pollHandle = null;

  function atualizarContador(n) {
    $("#contador").textContent =
      n === 0 ? "Seja o primeiro a confirmar presença!"
      : n === 1 ? "1 pessoa já confirmou presença"
      : `${n} pessoas já confirmaram presença`;
  }

  async function carregar() {
    try {
      const lista = await buscarConvidados();
      const sig = lista.map((c) => c.id).join(",");
      if (sig !== assinatura) { assinatura = sig; renderBolas(lista); }
      atualizarContador(lista.length);
    } catch (e) {
      console.error(e);
      $("#contador").textContent = "Não foi possível carregar os convidados agora.";
    }
  }

  function atualizarEstadoConfirmacao() {
    const ok = !!lsGet(LS_CONFIRMADO);
    $("#btn-confirmar").classList.toggle("oculto", ok);
    $("#ja-confirmou").classList.toggle("oculto", !ok);
  }

  /* =====================================================================
     Música
  ===================================================================== */
  let audio = null;
  let semMusica = !CFG.MUSICA;

  function tocarMusica() {
    if (semMusica) return;
    audio = new Audio(CFG.MUSICA);
    audio.loop = true;
    audio.volume = 0.45;
    audio.addEventListener("error", () => { semMusica = true; $("#btn-som").classList.add("oculto"); });
    const p = audio.play();
    if (p && p.catch) p.catch(() => {});
  }

  function ligarBotaoSom() {
    const btn = $("#btn-som");
    btn.addEventListener("click", () => {
      if (!audio) return;
      if (audio.paused) {
        const p = audio.play();
        if (p && p.catch) p.catch(() => {});
        btn.textContent = "🔊"; btn.title = "Desligar a música"; btn.setAttribute("aria-label", "Desligar a música");
      } else {
        audio.pause();
        btn.textContent = "🔇"; btn.title = "Ligar a música"; btn.setAttribute("aria-label", "Ligar a música");
      }
    });
  }

  /* =====================================================================
     Presente → carta → cadastro (sobre a árvore)
  ===================================================================== */
  let abrirFormulario = () => {}; // definido em ligarFormulario()

  function mostrarArvore() {
    const t = $("#tela-arvore");
    t.classList.remove("oculto");
    t.classList.add("entrada");
    window.scrollTo(0, 0);
    if (!semMusica && audio) $("#btn-som").classList.remove("oculto");
    carregar();
    if (!pollHandle) pollHandle = setInterval(carregar, 30000);
  }

  function mostrarCarta() {
    $("#tela-carta").classList.remove("oculto", "saindo");
    // quem já confirmou neste aparelho só vê a árvore
    $("#btn-carta").textContent = lsGet(LS_CONFIRMADO) ? "🎄 Ver a árvore" : "🎁 Confirmar presença";
    window.scrollTo(0, 0);
    if (!semMusica && audio) $("#btn-som").classList.remove("oculto");
  }

  function voltarParaCarta() {
    $("#tela-arvore").classList.add("oculto");
    mostrarCarta();
  }

  function ligarCarta() {
    $("#btn-voltar-carta").addEventListener("click", voltarParaCarta);
    const btn = $("#btn-carta");
    btn.addEventListener("click", () => {
      btn.disabled = true;
      const tela = $("#tela-carta");
      tela.classList.add("saindo");
      setTimeout(() => {
        tela.classList.add("oculto");
        btn.disabled = false;
        mostrarArvore();
        if (!lsGet(LS_CONFIRMADO)) abrirFormulario(); // já começa o cadastro
      }, 600);
    });
  }

  function ligarPresente() {
    ligarCarta();
    const btn = $("#btn-presente");
    btn.addEventListener("click", () => {
      if (btn.classList.contains("aberto")) return;
      btn.classList.add("aberto");
      $("#dica-presente").classList.add("oculto");
      tocarMusica();
      setTimeout(() => {
        const tela = $("#tela-presente");
        tela.classList.add("saindo");
        setTimeout(() => { tela.classList.add("oculto"); mostrarCarta(); }, 700);
      }, 1500);
    });
  }

  /* =====================================================================
     Formulário e tela "presença confirmada"
  ===================================================================== */
  let voltarTimer = null;

  function voltarParaArvore() {
    clearTimeout(voltarTimer);
    $("#tela-confirmada").classList.add("oculto");
    atualizarEstadoConfirmacao();
    window.scrollTo(0, 0);
    carregar();
  }

  function mostrarConfirmada(nome) {
    $("#nome-confirmado").textContent = primeiroNome(nome);
    $("#tela-confirmada").classList.remove("oculto");
    $("#btn-voltar").focus();
    clearTimeout(voltarTimer);
    voltarTimer = setTimeout(voltarParaArvore, 7000);
  }

  function ligarFormulario() {
    const modal = $("#modal"), form = $("#form"), inFoto = $("#foto");
    const previa = $("#previa"), erro = $("#erro"), enviar = $("#enviar");
    let fotoBlob = null;
    let previaUrl = null;

    function resetarPrevia() {
      if (previaUrl) URL.revokeObjectURL(previaUrl);
      previaUrl = null;
      previa.style.backgroundImage = "";
      previa.textContent = "📷";
    }

    const abrir = () => { modal.classList.remove("oculto"); $("#nome").focus(); };
    const fechar = () => modal.classList.add("oculto");
    abrirFormulario = abrir;

    $("#btn-confirmar").addEventListener("click", abrir);
    $("#cancelar").addEventListener("click", fechar);
    modal.addEventListener("click", (e) => { if (e.target === modal) fechar(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
    $("#btn-voltar").addEventListener("click", voltarParaArvore);

    inFoto.addEventListener("change", async () => {
      erro.textContent = "";
      fotoBlob = null;
      resetarPrevia();
      const f = inFoto.files[0];
      if (!f) return;
      if (!f.type.startsWith("image/")) { erro.textContent = "Escolha um arquivo de imagem."; return; }
      if (f.size > 15 * 1024 * 1024) { erro.textContent = "A foto é muito grande (máximo 15 MB)."; return; }
      try {
        fotoBlob = await reduzirFoto(f);
        previaUrl = URL.createObjectURL(fotoBlob);
        previa.style.backgroundImage = `url(${previaUrl})`;
        previa.textContent = "";
      } catch (e) {
        erro.textContent = e.message;
      }
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      erro.textContent = "";

      const nome = $("#nome").value.trim().replace(/\s+/g, " ");
      const telefone = $("#telefone").value.trim();
      const digitos = telefone.replace(/\D/g, "");

      if (nome.length < 3 || !nome.includes(" ")) { erro.textContent = "Digite seu nome completo."; return; }
      if (digitos.length < 10 || digitos.length > 13) { erro.textContent = "Digite um telefone válido com DDD."; return; }
      // a foto de perfil é opcional

      enviar.disabled = true;
      enviar.textContent = "Enviando…";
      try {
        await confirmarPresenca({ nome, telefone, fotoBlob });
        lsSet(LS_CONFIRMADO, JSON.stringify({ nome }));
        fechar();
        form.reset();
        fotoBlob = null;
        resetarPrevia();
        assinatura = null; // força redesenhar a árvore com a nova bola
        mostrarConfirmada(nome);
      } catch (err) {
        erro.textContent = err.amigavel ? err.message : "Algo deu errado. Tente novamente.";
        if (!err.amigavel) console.error(err);
      } finally {
        enviar.disabled = false;
        enviar.textContent = "Confirmar presença";
      }
    });
  }

  /* =====================================================================
     Área do administrador (tecla R em qualquer tela, ou 4 toques na carta)
     O login do admin continua sendo por E-MAIL + senha no Supabase Auth.
  ===================================================================== */
  async function souAdmin() {
    const { data, error } = await sb.rpc("sou_admin");
    return !error && data === true;
  }

  async function entrarAdmin(usuario, senha) {
    if (modoDemo) {
      // Só no modo demonstração (config.js vazio). Em produção o login é pelo Supabase.
      if (usuario.toLowerCase() === "admin" && senha === "admin") return;
      throw erroAmigavel("Usuário ou senha inválidos.");
    }
    const { error } = await sb.auth.signInWithPassword({ email: usuario, password: senha });
    if (error) throw erroAmigavel("Usuário ou senha inválidos.");
    if (!(await souAdmin())) {
      await sb.auth.signOut();
      throw erroAmigavel("Este usuário não tem permissão de administrador.");
    }
  }

  async function sairAdmin() {
    if (modoDemo) return;
    try { await sb.auth.signOut(); } catch (e) { console.error(e); }
  }

  async function buscarConfirmadosAdmin() {
    if (modoDemo) return lerDemo();
    const { data, error } = await sb
      .from("convidados")
      .select("id,nome_completo,telefone,foto_url,criado_em")
      .eq("confirmado", true)
      .eq("adm", false)
      .order("criado_em", { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async function carregarPainel() {
    const corpo = $("#adm-corpo"), resumo = $("#adm-resumo"), rolagem = $("#adm-rolagem");
    resumo.textContent = "Carregando…";
    try {
      const lista = await buscarConfirmadosAdmin();
      corpo.replaceChildren();
      lista.forEach((c) => {
        const tr = document.createElement("tr");

        const tdFoto = document.createElement("td");
        if (urlSegura(c.foto_url)) {
          const img = document.createElement("img");
          img.className = "adm-foto";
          img.alt = "";
          img.loading = "lazy";
          img.src = c.foto_url;
          tdFoto.appendChild(img);
        } else {
          const sp = document.createElement("span");
          sp.className = "adm-sem-foto";
          sp.textContent = "Sem foto";
          tdFoto.appendChild(sp);
        }

        const tdNome = document.createElement("td");
        tdNome.textContent = c.nome_completo;

        const tdFone = document.createElement("td");
        tdFone.className = "adm-fone";
        tdFone.textContent = c.telefone ? formatarTelefone(c.telefone) : "—";

        const tdAcoes = document.createElement("td");
        const btnExcluir = document.createElement("button");
        btnExcluir.type = "button";
        btnExcluir.className = "btn-excluir";
        btnExcluir.textContent = "Excluir";
        btnExcluir.setAttribute("aria-label", "Excluir a confirmação de " + c.nome_completo);
        btnExcluir.addEventListener("click", () => excluirConfirmacao(c.id, c.nome_completo));
        tdAcoes.appendChild(btnExcluir);

        tr.append(tdFoto, tdNome, tdFone, tdAcoes);
        corpo.appendChild(tr);
      });
      rolagem.classList.toggle("oculto", lista.length === 0);
      resumo.textContent =
        lista.length === 0 ? "Nenhuma confirmação ainda."
        : lista.length === 1 ? "1 pessoa confirmou presença"
        : `${lista.length} pessoas confirmaram presença`;
    } catch (e) {
      console.error(e);
      rolagem.classList.add("oculto");
      resumo.textContent = "Não foi possível carregar a lista. Saia e entre novamente.";
    }
  }

  async function excluirConfirmacao(id, nome) {
    if (!id) return;
    if (!window.confirm(`Excluir a confirmação de ${nome}? A bolinha sai da árvore e essa ação não pode ser desfeita.`)) return;

    if (modoDemo) {
      const restantes = lerDemo().filter((c) => c.id !== id);
      lsSet(LS_DEMO, JSON.stringify(restantes));
      await carregarPainel();
      return;
    }

    try {
      // busca a linha para remover a foto do Storage, se houver
      const { data: linha, error: eBusca } = await sb
        .from("convidados")
        .select("foto_url")
        .eq("id", id)
        .maybeSingle();
      if (eBusca) throw eBusca;

      if (linha && linha.foto_url) {
        const m = /\/object\/public\/fotos\/(.+)$/.exec(linha.foto_url);
        if (m) {
          const { error: eFoto } = await sb.storage.from("fotos").remove([m[1]]);
          if (eFoto) console.error(eFoto); // não impede a exclusão do cadastro
        }
      }

      const { error } = await sb.from("convidados").delete().eq("id", id);
      if (error) throw error;

      await carregarPainel();
      carregar(); // redesenha a árvore sem a bolinha
    } catch (e) {
      console.error(e);
      window.alert("Não foi possível excluir agora. Tente novamente.");
    }
  }

  async function mostrarPainel() {
    $("#tela-admin-login").classList.add("oculto");
    $("#tela-admin").classList.remove("oculto");
    window.scrollTo(0, 0);
    await carregarPainel();
  }

  function abrirLoginAdmin() {
    $("#tela-presente").classList.add("oculto");
    $("#tela-carta").classList.add("oculto");
    $("#tela-arvore").classList.add("oculto");
    $("#tela-admin").classList.add("oculto");
    $("#tela-admin-login").classList.remove("oculto");
    $("#adm-erro").textContent = "";
    $("#adm-senha").value = "";
    $("#adm-usuario").focus();
  }

  async function abrirAdmin() {
    // a tecla R (e os 4 toques na carta) funcionam em qualquer tela,
    // então todas as outras telas são escondidas ao abrir o admin
    $("#tela-presente").classList.add("oculto");
    $("#tela-carta").classList.add("oculto");
    $("#tela-arvore").classList.add("oculto");
    $("#tela-admin").classList.add("oculto");
    if (!modoDemo) {
      try {
        const { data } = await sb.auth.getSession();
        if (data && data.session && (await souAdmin())) { await mostrarPainel(); return; }
      } catch (e) { console.error(e); }
    }
    abrirLoginAdmin();
  }

     function voltarAoPresente() {
    $("#tela-admin-login").classList.add("oculto");
    $("#tela-admin").classList.add("oculto");
    $("#tela-carta").classList.add("oculto");
    $("#tela-arvore").classList.add("oculto");
    // remove também "saindo" (opacity 0 da animação) e rearmeniza o presente
    const tela = $("#tela-presente");
    tela.classList.remove("oculto", "saindo");
    $("#btn-presente").classList.remove("aberto");
    $("#dica-presente").classList.remove("oculto");
    window.scrollTo(0, 0);
  }

  function verInscritosNaArvore() {
    // botão da tela de login: mostra a árvore sem precisar entrar no painel
    $("#tela-admin-login").classList.add("oculto");
    $("#tela-admin").classList.add("oculto");
    $("#tela-presente").classList.add("oculto");
    $("#tela-carta").classList.add("oculto");
    $("#tela-arvore").classList.remove("oculto");
    window.scrollTo(0, 0);
    carregar();
  }

  function ligarAdmin() {
    // Tecla R abre o painel do administrador em QUALQUER tela do site
    document.addEventListener("keydown", (e) => {
      if (e.key !== "r" && e.key !== "R") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return; // não atrapalha Ctrl+R (recarregar)
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (!$("#modal").classList.contains("oculto")) return; // não atrapalha o formulário aberto
      e.preventDefault(); // evita que o "r" apareça digitado em algum campo
      abrirAdmin();
    });

    // 4 toques na carta também abrem o painel (para celular)
    const carta = $(".carta");
    if (carta) {
      let toquesCarta = 0, toqueTimer = null;
      carta.addEventListener("click", () => {
        toquesCarta++;
        clearTimeout(toqueTimer);
        toqueTimer = setTimeout(() => { toquesCarta = 0; }, 1600);
        if (toquesCarta >= 4) {
          toquesCarta = 0;
          clearTimeout(toqueTimer);
          abrirAdmin();
        }
      });
    }

    // botão "Visualizar inscritos na árvore" abaixo do login
    $("#btn-ver-inscritos").addEventListener("click", verInscritosNaArvore);

    $("#adm-voltar").addEventListener("click", voltarAoPresente);

    $("#adm-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const erro = $("#adm-erro"), btn = $("#adm-entrar");
      const usuario = $("#adm-usuario").value.trim();
      const senha = $("#adm-senha").value;
      erro.textContent = "";
      if (!usuario || !senha) { erro.textContent = "Informe usuário e senha."; return; }

      btn.disabled = true;
      btn.textContent = "Entrando…";
      try {
        await entrarAdmin(usuario, senha);
        $("#adm-senha").value = "";
        await mostrarPainel();
      } catch (err) {
        erro.textContent = err.amigavel ? err.message : "Não foi possível entrar agora. Tente novamente.";
        if (!err.amigavel) console.error(err);
      } finally {
        btn.disabled = false;
        btn.textContent = "Entrar";
      }
    });

    $("#adm-atualizar").addEventListener("click", carregarPainel);
    $("#adm-sair").addEventListener("click", async () => {
      await sairAdmin();
      $("#adm-usuario").value = "";
      voltarAoPresente();
    });
  }

  /* =====================================================================
     Início
  ===================================================================== */
  function iniciar() {
    // Preenche as informações do evento (do config.js) na tela do presente.
    // Cada elemento é opcional: se faltar no HTML, o site continua funcionando.
    const ev = CFG.EVENTO || {};
    const tTitulo = $("#titulo-evento"), tInfo = $("#info-evento"), tMsg = $("#msg-evento");
    if (tTitulo) tTitulo.textContent = ev.titulo || "Convite de Natal";
    if (tInfo) tInfo.textContent = [ev.data, ev.local].filter(Boolean).join(" • ");
    if (tMsg) tMsg.textContent = ev.mensagem || "";

    iniciarNeve();
    montarGalhos();
    montarArvore();
    ligarPresente();
    ligarFormulario();
    ligarAdmin();
    ligarBotaoSom();
    atualizarEstadoConfirmacao();
    if (modoDemo) $("#aviso-demo").classList.remove("oculto");
    carregar(); // deixa a árvore pronta antes do presente ser aberto
  }

  iniciar();
})();