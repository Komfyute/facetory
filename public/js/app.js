import { startCamera, stopCamera, analyzeFace } from './face.js';
import { faceInspiration } from './face-inspiration.js';
import { ERAS } from './eras.js';

const $ = selector => document.querySelector(selector);
const READY = '동의한 뒤 카메라를 켜거나 사진을 선택해 주세요.';
const state = {
  era: 'joseon', self: null, friend: null, busy: false,
  stories: new Map(), friendStories: new Map(),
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
      if (state.self) {
        captures.self.message(state.stories.has(era.id)
          ? '이 시대의 이야기를 이미 만들었어요.'
          : '같은 얼굴로 이 시대의 이야기를 만들 수 있어요.');
      }
      captures.friend.message(state.friend ? '이 시대에 친구와의 이야기를 만들 수 있어요.' : READY);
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
    for (const id of ['story-title', 'person-era', 'person-credit', 'timeline', 'story', 'temperament', 'face-note', 'facts', 'sources']) {
      $(`#${id}`).replaceChildren();
    }
    return;
  }

  const { character } = story;
  $('#story-title').textContent = story.title;
  $('#person-era').textContent = story.eraLabel;
  $('#person-credit').textContent = `${character.name} · ${character.occupation}`;
  $('#timeline').replaceChildren(...story.timeline.map(event => {
    const item = element('li', undefined, 'timeline-item');
    item.append(element('div', event.label, 'timeline-age'), element('h4', event.title), element('p', event.description));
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

  const measurement = state.self.measurement;
  $('#temperament').textContent = story.temperament;
  $('#face-note').textContent = `광대 너비 대비 ${measurement.label} ${measurement.percent}%를 이야기에서는 ‘${story.motif}’로 표현했어요.`;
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
  $('#facts').replaceChildren(...facts.map(([name, value]) => {
    const item = element('div', undefined, 'fact');
    item.append(element('dt', name), element('dd', value));
    return item;
  }));
  $('#sources').replaceChildren(...sourceItems(story.sources));
}

function renderFriend(story) {
  const container = $('#friend-result');
  container.hidden = !story;
  container.replaceChildren();
  if (!story) return;
  const references = element('details', undefined, 'story-details');
  const list = element('ul', undefined, 'story-sources');
  list.append(...sourceItems(story.sources));
  references.append(element('summary', '참고 자료'), list);
  container.append(
    element('h3', story.title),
    element('p', `${story.friendName} · 처음 만난 때 ${story.meeting}`, 'under-note'),
    ...story.paragraphs.map(paragraph => element('p', paragraph)), references,
  );
}

function render() {
  const life = state.stories.get(state.era);
  const friendStory = state.friendStories.get(state.era);
  renderLife(life);
  $('#friend-section').hidden = !life;
  renderFriend(friendStory);
  updateControls();
}

function updateControls() {
  $('#self-actions').hidden = !state.self;
  $('#write-era').hidden = state.stories.has(state.era);
  $('#write-era').disabled = state.busy;
  $('#reset').disabled = state.busy;
  $('#write-friend').hidden = !state.friend || state.friendStories.has(state.era);
  $('#write-friend').disabled = state.busy;
  for (const radio of document.querySelectorAll('input[name="era"]')) radio.disabled = state.busy;
  for (const capture of Object.values(captures)) capture.update();
}

async function requestStory(payload) {
  let response;
  try {
    response = await fetch('/api/story', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('이야기 서버에 연결할 수 없어요. 접속 상태를 확인하고 다시 시도해 주세요.');
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) throw new Error(body?.error?.message ?? '이야기를 받지 못했어요. 다시 시도해 주세요.');
  return body;
}

async function writeLife() {
  if (!state.self || state.stories.has(state.era)) return;
  captures.self.message('선택한 시대의 자료로 세 장의 이야기를 쓰고 있어요. 잠시 기다려 주세요.');
  const story = await requestStory({ mode: 'life', eraId: state.era, cues: state.self.cues });
  state.stories.set(state.era, story);
  captures.self.message('이야기가 완성됐어요. 같은 얼굴로 다른 시대도 선택할 수 있어요.');
  render();
  scrollToElement($('#result'));
}

async function writeFriend() {
  const life = state.stories.get(state.era);
  if (!state.friend || !life || state.friendStories.has(state.era)) return;
  captures.friend.message('두 사람이 같은 시대에서 만나는 장면을 쓰고 있어요.');
  const { name, occupation, birthPlace, lastAge } = life.character;
  const story = await requestStory({
    mode: 'friend', eraId: state.era, cues: state.self.cues, friendCues: state.friend.cues,
    person: { name, occupation, birthPlace, lastAge, events: life.timeline.map(({ age, title }) => ({ age, title })) },
  });
  state.friendStories.set(state.era, story);
  captures.friend.message('두 사람의 이야기가 완성됐어요.');
  render();
  scrollToElement($('#friend-result'));
}

async function run(kind, task) {
  if (state.busy) return;
  state.busy = true;
  updateControls();
  try {
    await task();
  } catch (error) {
    captures[kind].message(error?.message || '이야기를 만들지 못했어요. 다시 시도해 주세요.', true);
  } finally {
    state.busy = false;
    updateControls();
  }
}

function clearFriend() {
  state.friend = null;
  state.friendStories.clear();
}

function clearLife() {
  state.self = null;
  state.stories.clear();
  clearFriend();
}

async function useFace(kind, ratios) {
  const inspiration = faceInspiration(ratios);
  if (kind === 'self') {
    clearLife();
    state.self = inspiration;
    captures.friend.reset();
    render();
    await writeLife();
  } else {
    clearFriend();
    state.friend = inspiration;
    render();
    await writeFriend();
  }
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

  function message(text, error = false) {
    status.textContent = text;
    status.classList.toggle('error', error);
  }

  function update() {
    consent.disabled = state.busy;
    start.disabled = state.busy || !consent.checked || !!stream;
    take.disabled = state.busy || !consent.checked || !stream;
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
    message('카메라를 시작하고 있어요. 브라우저의 권한 요청을 확인해 주세요.');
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
    message('정면 얼굴에서 이야기의 단서를 찾고 있어요.');
    let ratios;
    try {
      ratios = await analyzeFace(frame);
    } finally {
      frame.width = frame.height = 0;
    }
    await useFace(kind, ratios);
  }));

  file.addEventListener('change', () => run(kind, async () => {
    const selected = file.files?.[0];
    if (!selected || !consent.checked) return;
    closeCamera();
    message('정면 얼굴에서 이야기의 단서를 찾고 있어요.');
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
      ratios = await analyzeFace(image);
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
$('#write-era').addEventListener('click', () => run('self', writeLife));
$('#write-friend').addEventListener('click', () => run('friend', writeFriend));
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
