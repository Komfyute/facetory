import { startCamera, stopCamera, analyzeFace } from './face.js';
import { faceInspiration } from './face-inspiration.js';
import { ERAS } from './eras.js';

const $ = selector => document.querySelector(selector);
const READY = '동의한 뒤 카메라를 켜거나 사진을 선택해 주세요.';
// Let the worker return its own timeout error before giving up on the connection.
const STORY_REQUEST_TIMEOUT_MS = 100_000;
const state = {
  era: 'joseon', self: null, friend: null, includeFriend: false, busy: false,
  stories: new Map(), sharedStories: new Map(),
};
const captures = {};

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content !== undefined) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function scrollToElement(target) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}

function selectedStories() {
  return state.includeFriend ? state.sharedStories : state.stories;
}

function facesReady() {
  return Boolean(state.self && (!state.includeFriend || state.friend));
}

function renderEras() {
  for (const era of ERAS) {
    const label = element('label', undefined, 'era-card');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'era';
    radio.value = era.id;
    radio.checked = era.id === state.era;
    radio.addEventListener('change', () => {
      state.era = era.id;
      if (facesReady()) {
        const capture = state.includeFriend ? captures.friend : captures.self;
        capture.message(selectedStories().has(era.id)
          ? '이 시대의 이야기를 이미 만들었어요.'
          : '지금 얼굴 단서로 이 시대의 이야기를 만들 수 있어요.');
      }
      render();
    });
    label.append(radio, element('strong', era.label), element('p', era.description));
    $('#era-options').append(label);
  }
}

function sourceItems(sources) {
  return sources.map(source => {
    const item = element('li');
    const link = element('a', source.title);
    link.href = source.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    item.append(link);
    return item;
  });
}

function renderLife(story) {
  $('#result').hidden = !story;
  if (!story) {
    for (const id of ['story-title', 'person-era', 'person-credit', 'timeline', 'story', 'cast-temperaments', 'facts', 'sources']) {
      $(`#${id}`).replaceChildren();
    }
    return;
  }

  const cast = [{
    character: story.character, temperament: story.temperament, motif: story.motif,
    measurement: state.self.measurement,
  }];
  if (story.companion) {
    cast.push({
      character: story.companion, temperament: story.companionTemperament, motif: story.companionMotif,
      measurement: state.friend.measurement,
    });
  }
  const shared = cast.length > 1;
  $('#result-kind').textContent = shared ? '두 사람이 함께 살아간 일대기' : '이 얼굴로 만든 가상 인물의 일대기';
  $('#add-friend').hidden = shared;
  $('#story-title').textContent = story.title;
  $('#person-era').textContent = story.eraLabel;
  $('#person-credit').replaceChildren(...cast.map(({ character }) =>
    element('p', `${character.name} · ${character.occupation}`)));
  $('#timeline').replaceChildren(...story.timeline.map(event => {
    const item = element('li', undefined, 'timeline-item');
    const label = event.participants ? `${event.label} · ${event.participants.join(' · ')}` : event.label;
    item.append(element('div', label, 'timeline-age'), element('h4', event.title), element('p', event.description));
    return item;
  }));
  $('#story').replaceChildren(...story.chapters.map((chapter, i) => {
    const section = element('section', undefined, 'chapter');
    const heading = element('h3', `${i + 1}장. ${chapter.title}`);
    heading.id = `chapter-${i + 1}`;
    section.setAttribute('aria-labelledby', heading.id);
    section.append(heading, ...chapter.paragraphs.map(paragraph => element('p', paragraph)));
    return section;
  }));

  $('#temperament-heading').textContent = shared ? '두 인물의 기질' : '이 인물의 기질';
  $('#cast-temperaments').replaceChildren(...cast.map(({ character, measurement, temperament, motif }) => {
    const note = element('div', undefined, 'character-note');
    if (shared) note.append(element('h4', character.name));
    note.append(element('p', temperament), element('p',
      `광대 너비 대비 ${measurement.label} ${measurement.percent}%를 이야기에서는 ‘${motif}’로 표현했어요.`, 'under-note'));
    return note;
  }));
  $('#facts').replaceChildren(...cast.map(({ character }) => characterFacts(character, shared)));
  $('#sources').replaceChildren(...sourceItems(story.sources));
}

function characterFacts(character, showName) {
  const profile = element('div', undefined, 'character-profile');
  if (showName) profile.append(element('h4', character.name));
  const list = element('dl', undefined, 'fact-grid');
  const facts = [
    ['출생 환경', character.birthPlace],
    ['가족과의 관계', character.family],
    ['극 중 마지막 나이', `${character.lastAge}세`],
    ['극 중 건강', character.health],
    ['수입', character.income],
    ['재산', character.assets],
    ['연애 경험', `${character.romanceCount}명`],
    ['극 중 IQ', String(character.fictionalIq)],
    ['주변에 미친 영향', character.communityRole],
  ];
  list.append(...facts.map(([name, value]) => {
    const item = element('div', undefined, 'fact');
    item.append(element('dt', name), element('dd', value));
    return item;
  }));
  profile.append(list);
  return profile;
}

function render() {
  $('#include-friend').checked = state.includeFriend;
  $('#friend-section').hidden = !state.includeFriend;
  renderLife(selectedStories().get(state.era));
  updateControls();
}

function updateControls() {
  $('#story-actions').hidden = !state.self && !state.friend;
  $('#write-era').hidden = !facesReady() || selectedStories().has(state.era);
  $('#write-era').disabled = state.busy;
  $('#write-era').textContent = state.includeFriend ? '두 사람의 일대기 만들기' : '선택한 시대의 이야기 만들기';
  $('#include-friend').disabled = state.busy;
  $('#add-friend').disabled = state.busy;
  $('#reset').disabled = state.busy;
  for (const radio of document.querySelectorAll('input[name="era"]')) radio.disabled = state.busy;
  for (const capture of Object.values(captures)) capture.update();
}

async function requestStory(payload) {
  const signal = AbortSignal.timeout(STORY_REQUEST_TIMEOUT_MS);
  let response;
  let body;
  try {
    response = await fetch('/api/story', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
    body = await response.json();
  } catch {
    if (signal.aborted) throw new Error('이야기 생성 응답이 늦어지고 있어요. 다시 시도해 주세요.');
    if (!response) throw new Error('이야기 서버에 연결할 수 없어요. 접속 상태를 확인하고 다시 시도해 주세요.');
  }
  if (!response.ok || !body) throw new Error(body?.error?.message ?? '이야기를 받지 못했어요. 다시 시도해 주세요.');
  return body;
}

async function writeLife(kind) {
  const stories = selectedStories();
  if (!facesReady() || stories.has(state.era)) return;
  const capture = captures[kind];
  const shared = state.includeFriend;
  capture.message(shared
    ? '두 사람의 삶을 세 장의 소설 한 편으로 엮고 있어요.'
    : '선택한 시대의 자료로 세 장의 이야기를 쓰고 있어요. 잠시 기다려 주세요.', { pending: true });
  const story = await requestStory({
    mode: 'life', eraId: state.era, cues: state.self.cues,
    ...(shared ? { friendCues: state.friend.cues } : {}),
  });
  stories.set(state.era, story);
  capture.message('이야기가 완성됐어요. 같은 얼굴로 다른 시대도 선택할 수 있어요.');
  render();
  scrollToElement($('#result'));
}

function setFriendMode(enabled) {
  if (state.busy) return;
  state.includeFriend = enabled;
  if (!enabled) captures.friend.closeCamera();
  if (enabled && state.friend) captures.friend.message('이미 넣은 친구 얼굴로 일대기를 쓸 수 있어요.');
  render();
}

async function run(kind, task) {
  if (state.busy) return;
  state.busy = true;
  updateControls();
  try {
    await task();
  } catch (error) {
    captures[kind].message(error?.message || '이야기를 만들지 못했어요. 다시 시도해 주세요.', { error: true });
  } finally {
    state.busy = false;
    updateControls();
  }
}

function clearFriend() {
  state.friend = null;
  state.sharedStories.clear();
}

function clearLife() {
  state.self = null;
  state.includeFriend = false;
  state.stories.clear();
  clearFriend();
}

async function useFace(kind, ratios) {
  const inspiration = faceInspiration(ratios);
  if (kind === 'self') {
    state.stories.clear();
    state.sharedStories.clear();
    state.self = inspiration;
    if (!state.includeFriend) {
      clearFriend();
      captures.friend.reset();
    }
  } else {
    state.sharedStories.clear();
    state.friend = inspiration;
  }
  render();
  if (facesReady()) {
    await writeLife(kind);
    return;
  }
  captures[kind].message(kind === 'self'
    ? '친구 얼굴을 더하면 두 사람이 한 일대기에 등장해요.'
    : '내 얼굴을 더하면 두 사람이 한 일대기에 등장해요.');
}

function makeCapture(container, kind) {
  const consentLabel = element('label', undefined, 'consent-label');
  const consent = document.createElement('input');
  consent.type = 'checkbox';
  consentLabel.append(consent, document.createTextNode(kind === 'self'
    ? ' 내 얼굴을 이야기의 창작 소재로 쓰는 데 동의합니다.'
    : ' 친구가 촬영하거나 사진 사용에 동의했습니다.'));
  container.append(consentLabel, $('#capture-template').content.cloneNode(true));

  const video = container.querySelector('video');
  const placeholder = container.querySelector('.camera-placeholder');
  const guide = container.querySelector('.camera-guide');
  const start = container.querySelector('[data-action="start"]');
  const take = container.querySelector('[data-action="capture"]');
  const stop = container.querySelector('[data-action="stop"]');
  const file = container.querySelector('[data-action="file"]');
  const status = container.querySelector('.status');
  let stream = null;

  function message(text, { error = false, pending = false } = {}) {
    status.textContent = text;
    status.classList.toggle('error', error);
    status.classList.toggle('pending', pending);
  }

  function readFace(source) {
    message('얼굴 인식 모델을 불러오고 있어요. 처음에는 시간이 걸릴 수 있어요.', { pending: true });
    return analyzeFace(source, () => {
      message('정면 얼굴에서 이야기의 단서를 찾고 있어요.', { pending: true });
    });
  }

  function update() {
    consent.disabled = state.busy;
    start.disabled = state.busy || !consent.checked || !!stream;
    take.disabled = state.busy || !consent.checked || !stream;
    take.textContent = state.includeFriend ? '정면 촬영하기' : '촬영하고 이야기 만들기';
    stop.disabled = state.busy || !stream;
    file.disabled = state.busy || !consent.checked;
  }

  function closeCamera() {
    stopCamera(stream);
    stream = null;
    video.hidden = true;
    guide.hidden = true;
    placeholder.hidden = false;
    update();
  }

  function reset() {
    consent.checked = false;
    file.value = '';
    closeCamera();
    message(READY);
  }

  consent.addEventListener('change', () => {
    if (!consent.checked) {
      closeCamera();
      if (kind === 'self') {
        clearLife();
        captures.friend.reset();
      } else {
        clearFriend();
      }
      message(READY);
      render();
    } else {
      update();
    }
  });

  start.addEventListener('click', () => run(kind, async () => {
    if (!consent.checked) return;
    for (const capture of Object.values(captures)) capture.closeCamera();
    message('카메라를 시작하고 있어요. 브라우저의 권한 요청을 확인해 주세요.', { pending: true });
    stream = await startCamera(video);
    video.hidden = false;
    guide.hidden = false;
    placeholder.hidden = true;
    message('이마와 턱이 보이도록 얼굴을 가운데 맞추고 정면을 봐 주세요.');
  }));

  stop.addEventListener('click', () => {
    closeCamera();
    message('카메라를 껐어요.');
  });

  take.addEventListener('click', () => run(kind, async () => {
    if (!stream || !consent.checked) return;
    if (!video.videoWidth || !video.videoHeight) throw new Error('카메라 화면이 준비된 뒤 다시 시도해 주세요.');
    const frame = document.createElement('canvas');
    frame.width = video.videoWidth;
    frame.height = video.videoHeight;
    const context = frame.getContext('2d');
    if (!context) throw new Error('카메라 화면을 읽지 못했어요. 사진을 선택해 주세요.');
    context.drawImage(video, 0, 0);
    closeCamera();
    let ratios;
    try {
      ratios = await readFace(frame);
    } finally {
      frame.width = frame.height = 0;
    }
    await useFace(kind, ratios);
  }));

  file.addEventListener('change', () => run(kind, async () => {
    const selected = file.files?.[0];
    if (!selected || !consent.checked) return;
    closeCamera();
    message('선택한 사진을 읽고 있어요.', { pending: true });
    const url = URL.createObjectURL(selected);
    const image = new Image();
    let ratios;
    try {
      image.src = url;
      try {
        await image.decode();
      } catch {
        throw new Error('사진을 읽지 못했어요. 다른 이미지를 선택해 주세요.');
      }
      ratios = await readFace(image);
    } finally {
      URL.revokeObjectURL(url);
      image.removeAttribute('src');
      file.value = '';
    }
    await useFace(kind, ratios);
  }));

  update();
  return { update, closeCamera, message, reset };
}

renderEras();
captures.self = makeCapture($('#self-capture'), 'self');
captures.friend = makeCapture($('#friend-capture'), 'friend');
$('#include-friend').addEventListener('change', event => setFriendMode(event.target.checked));
$('#add-friend').addEventListener('click', () => {
  setFriendMode(true);
  scrollToElement(selectedStories().has(state.era) ? $('#result') : $('#friend-heading'));
});
$('#write-era').addEventListener('click', () => {
  const kind = state.includeFriend ? 'friend' : 'self';
  run(kind, () => writeLife(kind));
});
$('#reset').addEventListener('click', () => {
  clearLife();
  for (const capture of Object.values(captures)) capture.reset();
  render();
  scrollToElement($('#capture-heading'));
});
window.addEventListener('pagehide', () => {
  for (const capture of Object.values(captures)) capture.closeCamera();
});
render();
