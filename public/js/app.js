import { startCamera, stopCamera, analyzeFace } from './face.js';
import { ERAS, createPerson, createFriendStory } from './story.js';

const $ = (selector) => document.querySelector(selector);
const state = { era: 'joseon', self: null, friend: null, busy: false };
const captures = [];

function scrollToElement(target) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderEras() {
  const options = $('#era-options');
  for (const era of ERAS) {
    const label = element('label', undefined, 'era-card');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'era';
    radio.value = era.id;
    radio.checked = era.id === state.era;
    radio.addEventListener('change', () => {
      state.era = era.id;
      renderResults();
    });
    const title = element('strong', era.label);
    const description = element('p', era.description);
    label.append(radio, title, description);
    options.append(label);
  }
}

function renderResults() {
  const result = $('#result');
  const friendSection = $('#friend-section');
  const friendResult = $('#friend-result');
  result.hidden = !state.self;
  friendSection.hidden = !state.self;
  if (!state.self) {
    friendResult.hidden = true;
    return;
  }

  const person = createPerson(state.self, state.era);
  $('#person-name').textContent = person.name;
  $('#person-occupation').textContent = person.occupation;
  $('#person-era').textContent = person.eraLabel;
  const facts = [
    ['이어지는 기질', person.temperament],
    ['직업', person.occupation],
    ['극 중 마지막 나이', `${person.lifespan}세`],
    ['건강 상태', person.health],
    ['수입', person.income],
    ['재산', person.wealth],
    ['연애 경험', `${person.romances}명`],
    ['극 중 IQ', String(person.iq)],
    ['권력과 영향력', person.power],
    ['부모와의 관계', person.parents],
    ['출생 환경', person.environment],
  ];
  $('#facts').replaceChildren(...facts.map(([name, value]) => {
    const item = element('div', undefined, 'fact');
    item.append(element('dt', name), element('dd', value));
    return item;
  }));
  $('#timeline').replaceChildren(...person.timeline.map((event) => {
    const item = element('li', undefined, 'timeline-item');
    const date = event.yearLabel.startsWith(`${event.age}세`) ? event.yearLabel : `${event.age}세 · ${event.yearLabel}`;
    item.append(element('div', date, 'timeline-age'), element('h3', event.title), element('p', event.description));
    return item;
  }));
  $('#story').replaceChildren(...person.story.map((paragraph) => element('p', paragraph)));

  friendResult.hidden = !state.friend;
  if (state.friend) {
    const friend = createPerson(state.friend, state.era);
    const story = createFriendStory(person, friend);
    friendResult.replaceChildren(
      element('p', '이 얼굴들로 만든 가상 인물의 이야기', 'eyebrow'),
      element('h3', story.title),
      element('p', `${friend.name}의 기질: ${friend.temperament} · 직업: ${friend.occupation}`),
      ...story.paragraphs.map((paragraph) => element('p', paragraph)),
    );
  } else {
    friendResult.replaceChildren();
  }
}

function setBusy(busy) {
  state.busy = busy;
  for (const capture of captures) capture.update();
  $('#reset').disabled = busy;
}

function makeCapture(container, kind) {
  const consentLabel = document.createElement('label');
  const consent = document.createElement('input');
  consent.type = 'checkbox';
  consentLabel.append(consent, document.createTextNode(kind === 'self'
    ? ' 내 얼굴을 이 브라우저에서 이야기 생성에 사용하는 데 동의합니다.'
    : ' 친구가 직접 참여하거나 사진 사용에 동의했음을 확인합니다.'));
  container.append(consentLabel, $('#capture-template').content.cloneNode(true));

  const video = container.querySelector('video');
  const placeholder = container.querySelector('.camera-placeholder');
  const start = container.querySelector('[data-action="start"]');
  const take = container.querySelector('[data-action="capture"]');
  const stop = container.querySelector('[data-action="stop"]');
  const file = container.querySelector('[data-action="file"]');
  const status = container.querySelector('.status');
  let stream = null;

  function message(text, error = false) {
    status.textContent = text;
    status.classList.toggle('error', error);
  }
  function closeCamera() {
    stopCamera(stream);
    stream = null;
    video.hidden = true;
    placeholder.hidden = false;
    update();
  }
  function update() {
    consent.disabled = state.busy;
    start.disabled = state.busy || !consent.checked || !!stream;
    take.disabled = state.busy || !consent.checked || !stream;
    stop.disabled = state.busy || !stream;
    file.disabled = state.busy || !consent.checked;
  }
  const controller = { update, closeCamera, consent, message };
  captures.push(controller);
  update();

  consent.addEventListener('change', () => {
    if (!consent.checked) closeCamera();
    update();
  });
  start.addEventListener('click', async () => {
    if (state.busy || !consent.checked) return;
    setBusy(true);
    try {
      for (const capture of captures) capture.closeCamera();
      message('카메라를 시작하고 있습니다. 브라우저 권한 요청을 확인해 주세요.');
      stream = await startCamera(video);
      video.hidden = false;
      placeholder.hidden = true;
      message('얼굴을 화면에 맞춘 뒤 촬영해 주세요.');
    } catch (error) {
      message(error.message || '카메라를 시작하지 못했습니다.', true);
    } finally {
      setBusy(false);
    }
  });
  stop.addEventListener('click', () => {
    closeCamera();
    message('카메라를 껐습니다.');
  });

  async function analyze(source) {
    message('얼굴을 확인하고 이야기를 만들고 있습니다. 처음에는 모델을 불러오는 데 시간이 걸릴 수 있어요.');
    const features = await analyzeFace(source);
    if (kind === 'self') {
      state.self = features;
      state.friend = null;
      captures[1]?.closeCamera();
      captures[1].consent.checked = false;
      captures[1].message('동의한 뒤 카메라를 켜거나 사진을 선택해 주세요.');
    } else {
      state.friend = features;
    }
    renderResults();
    message('이야기를 만들었습니다. 같은 사진의 얼굴 비율은 현재 페이지에서 다시 사용할 수 있어요.');
    scrollToElement(kind === 'self' ? $('#result') : $('#friend-result'));
  }

  take.addEventListener('click', async () => {
    if (state.busy || !stream) return;
    setBusy(true);
    try {
      if (!video.videoWidth || !video.videoHeight) throw new Error('카메라 화면이 준비되지 않았습니다. 잠시 뒤 다시 시도해 주세요.');
      const frame = document.createElement('canvas');
      frame.width = video.videoWidth;
      frame.height = video.videoHeight;
      const context = frame.getContext('2d');
      if (!context) throw new Error('카메라 화면을 읽지 못했습니다. 사진을 선택해 다시 시도해 주세요.');
      context.drawImage(video, 0, 0);
      closeCamera();
      await analyze(frame);
    } catch (error) {
      message(error.message || '얼굴을 분석하지 못했습니다. 다시 시도해 주세요.', true);
    } finally {
      setBusy(false);
    }
  });

  file.addEventListener('change', async () => {
    const selected = file.files?.[0];
    if (!selected || state.busy || !consent.checked) return;
    setBusy(true);
    closeCamera();
    const url = URL.createObjectURL(selected);
    try {
      const image = new Image();
      image.src = url;
      try {
        await image.decode();
      } catch {
        throw new Error('사진을 읽지 못했습니다. 다른 이미지로 다시 시도해 주세요.');
      }
      await analyze(image);
    } catch (error) {
      message(error.message || '사진을 읽지 못했습니다. 다른 이미지로 다시 시도해 주세요.', true);
    } finally {
      URL.revokeObjectURL(url);
      file.value = '';
      setBusy(false);
    }
  });
  return controller;
}

renderEras();
makeCapture($('#self-capture'), 'self');
makeCapture($('#friend-capture'), 'friend');
$('#reset').addEventListener('click', () => {
  if (state.busy) return;
  state.self = null;
  state.friend = null;
  for (const capture of captures) {
    capture.closeCamera();
    capture.consent.checked = false;
    capture.message('동의한 뒤 카메라를 켜거나 사진을 선택해 주세요.');
    capture.update();
  }
  renderResults();
  scrollToElement($('#capture-heading'));
});
window.addEventListener('pagehide', () => captures.forEach((capture) => capture.closeCamera()));
