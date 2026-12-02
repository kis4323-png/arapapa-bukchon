(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ① 인트로: 커피가 차오르면 바다가 열린다 (방문당 한 번) */
  const intro = document.getElementById('intro');
  let seen = false;
  try { seen = sessionStorage.getItem('arapapa-intro') === '1'; } catch (e) {}
  const endIntro = () => {
    intro.classList.add('fade');
    setTimeout(() => { intro.classList.add('done'); document.body.classList.remove('locked'); }, 600);
    try { sessionStorage.setItem('arapapa-intro', '1'); } catch (e) {}
  };
  if (seen || reduce || new URLSearchParams(location.search).has('nointro')) {
    intro.classList.add('done');
  } else {
    document.body.classList.add('locked');
    requestAnimationFrame(() => intro.classList.add('play'));
    const t1 = setTimeout(() => intro.classList.add('open'), 3000);
    const t2 = setTimeout(endIntro, 4700);
    document.getElementById('introSkip').addEventListener('click', () => { clearTimeout(t1); clearTimeout(t2); endIntro(); });
  }

  /* 헤더 */
  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('solid', window.scrollY > window.innerHeight * 0.6);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const toggle = document.getElementById('menuToggle'), nav = document.getElementById('nav');
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', open); nav.classList.toggle('open', open);
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { toggle.setAttribute('aria-expanded', false); nav.classList.remove('open'); }));

  /* 지금 영업 중 (제주 시간 기준) */
  const status = document.getElementById('openStatus');
  const renderStatus = () => {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Seoul' }));
    const m = now.getHours() * 60 + now.getMinutes();
    const open = 10 * 60, last = 18 * 60 + 30, close = 19 * 60;
    let text, closed = false;
    if (m < open) { text = `오늘 10:00 오픈`; closed = true; }
    else if (m < last) { const left = last - m; text = left <= 60 ? `영업 중 · 라스트 오더까지 ${left}분` : '지금 영업 중 · ~19:00'; }
    else if (m < close) { text = '라스트 오더 마감 · 19:00 종료'; closed = true; }
    else { text = '영업 종료 · 내일 10:00 오픈'; closed = true; }
    status.innerHTML = `<i></i>${text}`;
    status.classList.toggle('closed', closed);

    /* 시간 따라 바뀌는 바다 색 */
    const h = now.getHours();
    const tod = h < 9 ? 'rgba(255,230,200,.25)' : h < 16 ? 'rgba(80,220,200,.25)' : h < 19 ? 'rgba(255,190,140,.22)' : 'rgba(80,210,200,.28)';
    document.getElementById('heroTint').style.setProperty('--tod', tod);
  };
  renderStatus(); setInterval(renderStatus, 60000);

  /* 스크롤 등장 */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* 메뉴 탭 */
  const tabs = document.querySelectorAll('.tabs button');
  tabs.forEach(b => b.addEventListener('click', () => {
    tabs.forEach(t => t.setAttribute('aria-selected', t === b));
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.dataset.panel === b.dataset.tab));
  }));

  /* ⑥ 창문 너머로 나가는 스크롤 */
  const win = document.getElementById('view'), frame = document.getElementById('windowFrame'), copy = document.getElementById('windowCopy');
  const onWin = () => {
    const r = win.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
    const e = 1 - Math.pow(1 - p, 2);
    const mobile = window.innerWidth < 700;
    frame.style.setProperty('--win', `${(mobile ? 26 : 22) * (1 - e)}%`);
    frame.style.setProperty('--winx', `${(mobile ? 10 : 30) * (1 - e)}%`);
    copy.style.setProperty('--wcopy', Math.max(0, (p - 0.45) / 0.4).toFixed(3));
  };
  window.addEventListener('scroll', onWin, { passive: true }); window.addEventListener('resize', onWin); onWin();

  /* 물멍: 잔잔한 파도 소리 (파일 없이 브라우저에서 생성) */
  const waveBtn = document.getElementById('waveBtn');
  let ctx, gain;
  const startWaves = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const swell = ctx.createGain(); swell.gain.value = 0.5;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
    const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 0.45; lfo.connect(lfoAmt).connect(swell.gain);
    gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(lp).connect(swell).connect(gain).connect(ctx.destination);
    src.start(); lfo.start();
  };
  waveBtn.addEventListener('click', () => {
    const on = waveBtn.getAttribute('aria-pressed') !== 'true';
    waveBtn.setAttribute('aria-pressed', on);
    waveBtn.title = on ? '파도 소리 끄기' : '파도 소리 켜기';
    if (!ctx) startWaves();
    ctx.resume();
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.linearRampToValueAtTime(on ? 0.35 : 0, ctx.currentTime + 1.2);
  });

  /* 공유 */
  document.getElementById('shareBtn').addEventListener('click', async () => {
    const data = { title: '북촌 아라파파', text: '북촌포구 오션뷰 베이커리 카페, 북촌 아라파파', url: location.href };
    if (navigator.share) { try { await navigator.share(data); } catch (e) {} }
    else { try { await navigator.clipboard.writeText(location.href); document.getElementById('shareBtn').textContent = '링크를 복사했어요'; } catch (e) {} }
  });
})();
