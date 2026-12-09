// 운영체제의 모션 감소 설정을 읽고, 페이지를 보는 중에 바뀌는 설정도 감지한다.
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
// 타이핑으로 화면의 글자를 지우기 전에 HTML에 적힌 원문을 저장한다.
const terminalLines = [...document.querySelectorAll('[data-log]')].map(node => ({
  node,
  text: node.textContent,
}));
const timeline = document.querySelector('.timeline');
const cases = [...document.querySelectorAll('[data-case]')].map(node => ({
  node,
  badge: node.querySelector('[data-status]'),
  steps: [...node.querySelectorAll('[data-stage]')],
  active: null,
  shook: false,
  fixed: false,
}));

// Text Split + Stagger Fade-up. 보조 기술에는 쪼개지 않은 제목을 한 번만 전달한다.
function splitTitle() {
  const title = document.querySelector('[data-stagger]');
  const text = title.textContent;
  const accessible = document.createElement('span');
  accessible.className = 'sr-only';
  accessible.textContent = text;
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  let index = 0;
  for (const word of text.split(' ')) {
    if (index) visual.append(' ');
    // 단어 단위로 감싸고 글자 순번은 다음 단어까지 이어서 센다.
    const group = document.createElement('span');
    group.className = 'title-word';
    for (const character of word) {
      const letter = document.createElement('span');
      letter.className = 'title-letter';
      letter.style.setProperty('--letter-index', index++);
      letter.textContent = character;
      group.append(letter);
    }
    visual.append(group);
  }
  title.replaceChildren(accessible, visual);
}

// Typewriter + Cursor Blink. 글자 간격은 22ms, 줄 사이 간격은 120ms다.
const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
async function typeTerminal() {
  for (const { node } of terminalLines) node.textContent = '';
  for (const { node, text } of terminalLines) {
    node.classList.add('log-cursor');
    for (const character of text) {
      // 대기 중 모션 설정이 바뀌면 다음 글자부터 중단해 복원한 원문을 덮어쓰지 않는다.
      if (motionPreference.matches || terminalFinished) return;
      node.textContent += character;
      await delay(22);
    }
    node.classList.remove('log-cursor');
    await delay(120);
    if (terminalFinished) return;
  }
}
let terminalFinished = false;

const observedCounts = document.querySelectorAll('[data-count]');
const countsInProgress = new Set();

// Count-up. 화면 숫자가 바뀌는 동안 보조 기술에는 최종 숫자를 제공한다.
function finishCount(counter) {
  counter.textContent = counter.dataset.count;
  counter.removeAttribute('aria-hidden');
  const label = counter.nextElementSibling;
  if (label?.matches('[data-count-label]')) label.remove();
  countsInProgress.delete(counter);
}

function countUp(counter) {
  const finalValue = Number(counter.dataset.count);
  const accessible = document.createElement('span');
  accessible.className = 'sr-only';
  accessible.dataset.countLabel = '';
  accessible.textContent = counter.dataset.count;
  counter.after(accessible);
  counter.setAttribute('aria-hidden', 'true');
  countsInProgress.add(counter);

  const started = performance.now();
  const frame = now => {
    if (!countsInProgress.has(counter)) return;
    // 프레임 수 대신 경과 시간으로 계산한다. 세제곱 이징은 끝에 가까울수록 느려진다.
    const progress = Math.min((now - started) / 1200, 1);
    counter.textContent = Math.floor(finalValue * (1 - (1 - progress) ** 3));
    if (progress < 1) requestAnimationFrame(frame);
    else finishCount(counter);
  };
  requestAnimationFrame(frame);
}

// IntersectionObserver Fade-up + Mask Reveal. 첫 교차를 처리한 요소는 관찰에서 해제한다.
if ('IntersectionObserver' in window) {
  const entranceObserver = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      entranceObserver.unobserve(target);
      if (!motionPreference.matches) target.classList.add('is-revealing');
    }
  }, { threshold: 0.06 });
  const countObserver = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      countObserver.unobserve(target);
      if (!motionPreference.matches) countUp(target);
    }
  });
  document.querySelectorAll('[data-reveal]').forEach(node => entranceObserver.observe(node));
  observedCounts.forEach(node => countObserver.observe(node));
}

const clampProgress = value => Math.min(1, Math.max(0, value));
let framePending = false;

// Scroll Progress Bar + Timeline Scroll-linked Progress + sequential case stages.
function updateScroll() {
  framePending = false;
  if (motionPreference.matches) return;

  const viewport = window.innerHeight;
  // 페이지 전체 진행률과 타임라인 내부 진행률은 서로 다른 거리를 기준으로 계산한다.
  root.style.setProperty('--page-progress', clampProgress(window.scrollY / Math.max(root.scrollHeight - viewport, 1)));
  const timelineBounds = timeline.getBoundingClientRect();
  timeline.style.setProperty('--timeline-progress', clampProgress((viewport * 0.72 - timelineBounds.top) / timelineBounds.height));

  // 읽기 기준선을 통과한 카드 중 마지막 카드를 현재 단계로 표시한다.
  const readingLine = viewport * 0.68;
  for (const item of cases) {
    const bounds = item.node.getBoundingClientRect();
    const active = bounds.top > readingLine ? -1 : item.steps.reduce(
      (current, step, index) => step.getBoundingClientRect().top <= readingLine ? index : current,
      -1,
    );
    if (item.active === active) continue;
    item.active = active;
    item.steps.forEach((step, index) => {
      step.classList.toggle('is-active', index === active);
      step.classList.toggle('is-past', index < active);
    });

    // 문제 카드는 처음 활성화될 때만 흔든다. 해결에 도달한 배지는 되돌려 스크롤해도 FIXED를 유지한다.
    if (active === 0 && !item.shook) {
      item.steps[0].classList.add('is-shaking');
      item.shook = true;
    }
    if (!item.badge) continue;
    const solution = item.steps.findIndex(step => step.dataset.stage === 'solution');
    if (solution >= 0 && active >= solution && !item.fixed) {
      item.fixed = true;
      item.badge.classList.add('is-morphing');
    }
    item.badge.textContent = item.fixed ? 'FIXED' : 'ERROR';
    item.badge.classList.toggle('is-error', !item.fixed);
  }
}

function scheduleScroll() {
  // 스크롤 이벤트가 연속으로 와도 다음 화면 갱신에 예약하는 작업은 하나로 제한한다.
  if (framePending || motionPreference.matches) return;
  framePending = true;
  requestAnimationFrame(updateScroll);
}

function showFinalState() {
  // 진행 중인 모션을 멈추고 원문·최종 숫자·최종 배지를 즉시 표시한다.
  terminalFinished = true;
  terminalLines.forEach(({ node, text }) => {
    node.textContent = text;
    node.classList.remove('log-cursor');
  });
  countsInProgress.forEach(finishCount);
  cases.forEach(item => {
    item.active = null;
    if (item.badge) {
      item.badge.textContent = 'FIXED';
      item.badge.classList.remove('is-error', 'is-morphing');
    }
    item.steps.forEach(step => step.classList.remove('is-active', 'is-past', 'is-shaking'));
  });
}

// Magnetic Button. 링크 중앙에서 벗어난 거리의 16%만큼만 이동한다.
for (const link of document.querySelectorAll('.magnetic')) {
  link.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || motionPreference.matches) return;
    const { offsetX, offsetY } = event;
    if (event.target !== link) return;
    link.style.setProperty('--magnet-x', `${(offsetX - link.clientWidth / 2) * 0.16}px`);
    link.style.setProperty('--magnet-y', `${(offsetY - link.clientHeight / 2) * 0.16}px`);
  });
  link.addEventListener('pointerleave', () => {
    link.style.removeProperty('--magnet-x');
    link.style.removeProperty('--magnet-y');
  });
}

if (!motionPreference.matches) {
  splitTitle();
  void typeTerminal();
  scheduleScroll();
}
window.addEventListener('scroll', scheduleScroll, { passive: true });
window.addEventListener('resize', scheduleScroll);
motionPreference.addEventListener('change', event => {
  if (event.matches) showFinalState();
  else scheduleScroll();
});
