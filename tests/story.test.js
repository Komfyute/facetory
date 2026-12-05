import test from 'node:test';
import assert from 'node:assert/strict';
import { ERAS, timelineDate } from '../public/js/eras.js';
import { faceInspiration } from '../public/js/face-inspiration.js';
import { handleStoryRequest } from '../src/story-api.js';
import { storyPrompt, storyRequest } from '../src/story-generation.js';

const mockKey = 'test-api-key';
const cues = faceInspiration({ eyeRatio: 0.32, mouthRatio: 0.38, jawRatio: 0.73 }).cues;
const input = { mode: 'life', eraId: 'empire', cues };
const sharedInput = {
  ...input,
  friendCues: faceInspiration({ eyeRatio: 0.20, mouthRatio: 0.47, jawRatio: 0.83 }).cues,
};

const passage = '그는 새벽에 가게 문을 밀었다. 어젯밤에 놓고 간 책의 모서리에 물이 들었다. 마른 종이를 두 장 대고는 옆집 아이를 불렀다. 그는 내일 들를 손님의 이름부터 작은 공책에 적어 두었다. ';
const paragraph = passage.repeat(3).trim();
const events = [
  { age: 0, title: '태어나다', description: '한성의 집에서 태어났다.' },
  { age: 7, title: '젖은 책', description: '이웃에게 책 말리는 요령을 배웠다.' },
  { age: 20, title: '새 일터', description: '나간 사람의 밑일을 맡았다.' },
  { age: 46, title: '새 소식', description: '광복 소식을 들었다.' },
  { age: 70, title: '오래된 기록', description: '마지막으로 공책을 이웃에게 건넸다.' },
];
const hero = {
  name: '이연호', occupation: '인쇄소 일꾼', birthPlace: '한성', lastAge: 70,
  family: '이모와 함께 자랐다.', health: '말년에 일을 줄였다.',
  income: '인쇄소에서 품삯을 받았다.', assets: '장부와 작업 도구를 남겼다.',
  romanceCount: 1, communityRole: '새 일을 맡은 동료를 도왔다.', fictionalIq: 104,
};

function request(body, headers = {}) {
  return new Request('https://facetory.example/api/story', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

function lifeFixture(sourceId) {
  return {
    title: '다시 펼친 공책',
    character: { ...hero },
    chapters: [
      { title: '젖은 책', startAge: 0, endAge: 12, paragraphs: [paragraph, paragraph, paragraph] },
      { title: '인쇄소에서', startAge: 13, endAge: 45, paragraphs: [paragraph, paragraph, paragraph] },
      { title: '다음 사람에게', startAge: 46, endAge: 70, paragraphs: [paragraph, paragraph, paragraph] },
    ],
    timeline: events.map(event => ({ ...event })),
    sourceIds: [sourceId],
  };
}

function sharedFixture(sourceId) {
  const life = lifeFixture(sourceId);
  life.companion = { ...hero, name: '최은솔', occupation: '서점 일꾼', lastAge: 74 };
  life.chapters[0].paragraphs[0] += ' 이연호가 건넨 책을 최은솔은 진열대 가장 잘 보이는 곳에 놓았다.';
  life.chapters[1].paragraphs[0] += ' 최은솔은 폐업을 고민하던 이연호에게 책을 맡겼다. 두 사람은 책을 팔아 일꾼들에게 줄 품삯을 마련했다.';
  life.chapters[2].paragraphs[0] += ' 최은솔은 이연호를 떠나보낸 뒤에도 그날의 장부를 열어 새 일꾼에게 보여줬다.';
  life.chapters[2].endAge = 74;
  life.timeline = life.timeline.map(event => ({
    ...event,
    participants: event.age === 0 || event.age === 20 ? ['character', 'companion'] : ['character'],
  }));
  life.timeline.push({
    age: 74, title: '장부를 넘기다', description: '최은솔이 생을 마치기 전 오래된 장부를 새 일꾼에게 넘겼다.',
    participants: ['companion'],
  });
  return life;
}

function completedStory(result) {
  return Response.json({
    status: 'completed',
    output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(result) }] }],
  });
}

test('얼굴에서 같은 이야기 단서를 고르고 서버에 보내는 값에 측정 비율을 포함하지 않는다', () => {
  const ratios = { eyeRatio: 0.32, mouthRatio: 0.38, jawRatio: 0.73 };
  const inspiration = faceInspiration(ratios);
  assert.deepEqual(inspiration, faceInspiration(ratios));
  assert.equal(inspiration.measurement.percent, 32);
  assert.equal(inspiration.measurement.label, '눈 사이 간격');
  assert.deepEqual(Object.keys(inspiration.cues).sort(), ['primary', 'secondary', 'variation']);
  assert.notEqual(faceInspiration({ ...ratios, eyeRatio: 0.17 }).cues.primary, inspiration.cues.primary);
  assert.throws(() => faceInspiration({ ...ratios, eyeRatio: NaN }));
});

test('다섯 시대의 요청에 서로 다른 사료와 같은 핵심 기질을 넣는다', () => {
  const contexts = ERAS.map(era => {
    const valid = storyRequest({ ...input, eraId: era.id });
    const prompt = storyPrompt(valid, 2026);
    assert.equal(prompt.references.length, 7);
    assert.ok(prompt.references.every(card => card.evidence && card.source.url.startsWith('https://')));
    return JSON.parse(prompt.input);
  });
  assert.equal(new Set(contexts.map(context => context.references[0].id)).size, 5);
  assert.equal(new Set(contexts.map(context => context.motifs.primary.temperament)).size, 1);
  assert.deepEqual(contexts.map(context => context.birthYear), [null, 1780, 1899, 1920, 2003]);
  assert.match(timelineDate(ERAS[0], 20, 2026).label, /^20세$/);
  assert.match(timelineDate(ERAS[3], 25, 2026).label, /1945년 · 광복/);
  assert.match(timelineDate(ERAS[4], 24, 2026).label, /가상 미래/);
});

test('Worker가 소설을 한 번 요청하고 실제 사료·세 장·검증된 연표를 돌려준다', async () => {
  let calls = 0;
  const send = async (url, init) => {
    calls++;
    assert.equal(url, 'https://api.openai.com/v1/responses');
    assert.equal(init.method, 'POST');
    assert.equal(init.headers.Authorization, 'Bearer ' + mockKey);
    const parameters = JSON.parse(init.body);
    assert.equal(parameters.model, 'gpt-4.1-mini');
    assert.equal(parameters.store, false);
    assert.equal(parameters.text.format.type, 'json_schema');
    assert.equal(parameters.text.format.strict, true);
    const context = JSON.parse(parameters.input);
    assert.ok(context.references.some(card => card.evidence.includes('15전') || card.id === 'magazine-launch'));
    assert.deepEqual(Object.keys(context).sort(), ['birthYear', 'era', 'motifs', 'referenceYear', 'references']);
    return completedStory(lifeFixture(context.references[0].id));
  };
  const response = await handleStoryRequest(request(input), { OPENAI_API_KEY: mockKey }, send, 2026);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  const output = await response.json();
  assert.equal(output.chapters.length, 3);
  assert.ok(output.storyLength >= 2500 && output.storyLength <= 3200, String(output.storyLength));
  assert.match(output.timeline.find(event => event.age === 20).label, /1919년 · 일제강점기/);
  assert.match(output.timeline.find(event => event.age === 46).label, /1945년 · 광복/);
  assert.equal(output.character.name, hero.name);
  assert.match(output.sources[0].url, /contents\.history\.go\.kr/);
  assert.equal(calls, 1);
});

test('두 얼굴을 한 번 보내면 두 인물의 선택이 얽힌 세 장과 공통 연표를 받는다', async () => {
  let calls = 0;
  const send = async (_url, init) => {
    calls++;
    const parameters = JSON.parse(init.body);
    const context = JSON.parse(parameters.input);
    assert.ok(context.motifs.primary && context.friendMotifs.primary);
    assert.equal(Object.hasOwn(context, 'previousLife'), false);
    assert.equal(parameters.text.format.name, 'facetory_shared_life_story');
    assert.equal(parameters.max_output_tokens, 5200);
    return completedStory(sharedFixture(context.references[0].id));
  };
  const env = { OPENAI_API_KEY: mockKey };
  const response = await handleStoryRequest(request(sharedInput), env, send, 2026);
  assert.equal(response.status, 200);
  const story = await response.json();
  assert.equal(calls, 1);
  assert.equal(story.chapters.length, 3);
  assert.equal(story.chapters[2].endAge, 74);
  assert.equal(story.character.name, '이연호');
  assert.equal(story.companion.name, '최은솔');
  assert.ok(story.companionTemperament);
  assert.match(story.chapters[1].paragraphs[0], /최은솔은 폐업을 고민하던 이연호/);
  const sharedEvent = story.timeline.find(event => event.age === 20);
  assert.deepEqual(sharedEvent.participants, ['이연호', '최은솔']);
  assert.match(sharedEvent.label, /1919년 · 일제강점기/);
  assert.deepEqual(story.timeline.at(-1).participants, ['최은솔']);
});

test('친구가 본문에 등장하지 않거나 두 사람의 생애가 연표에 어긋나면 오류로 처리한다', async () => {
  const env = { OPENAI_API_KEY: mockKey };
  for (const change of [
    value => { delete value.companion; },
    value => { value.companion.name = value.character.name; },
    value => {
      for (const chapter of value.chapters) {
        chapter.paragraphs = chapter.paragraphs.map(text => text.replaceAll('최은솔', '그 사람'));
      }
    },
    value => { value.timeline.at(-1).participants.push('character'); },
    value => { value.timeline.find(event => event.age === 20).participants = ['character']; },
  ]) {
    const send = async (_url, init) => {
      const context = JSON.parse(JSON.parse(init.body).input);
      const fixture = sharedFixture(context.references[0].id);
      change(fixture);
      return completedStory(fixture);
    };
    const response = await handleStoryRequest(request(sharedInput), env, send, 2026);
    assert.equal(response.status, 502);
    assert.equal((await response.json()).error.code, 'INCOMPLETE_STORY');
  }
});

test('지원하지 않는 입력과 준비되지 않은 서버는 OpenAI 호출 전에 처리한다', async () => {
  const fail = () => assert.fail('OpenAI를 호출하면 안 됩니다.');
  const env = { OPENAI_API_KEY: mockKey };
  assert.equal((await handleStoryRequest(request({ ...input, image: 'test' }), env, fail)).status, 400);
  assert.equal((await handleStoryRequest(request({ ...sharedInput, mode: 'friend' }), env, fail)).status, 400);
  assert.equal((await handleStoryRequest(request({ ...sharedInput, friendCues: null }), env, fail)).status, 400);
  assert.equal((await handleStoryRequest(request({ ...input, eraId: 'unknown' }), env, fail)).status, 400);
  assert.equal((await handleStoryRequest(request({ ...input, overflow: '한'.repeat(1400) }), env, fail)).status, 413);
  assert.equal((await handleStoryRequest(request(input, { Origin: 'https://other.example' }), env, fail)).status, 403);
  assert.equal((await handleStoryRequest(request(input), {}, fail)).status, 503);
  const limited = { ...env, STORY_RATE_LIMIT: { limit: async () => ({ success: false }) } };
  assert.equal((await handleStoryRequest(request(input), limited, fail)).status, 429);
});

test('짧은 소설, 뒤집힌 연표, 존재하지 않는 사료 및 모델 오류를 완성본으로 표시하지 않는다', async () => {
  const env = { OPENAI_API_KEY: mockKey };
  const story = change => async (_url, init) => {
    const context = JSON.parse(JSON.parse(init.body).input);
    const fixture = lifeFixture(context.references[0].id);
    change(fixture);
    return completedStory(fixture);
  };
  for (const change of [
    value => { value.chapters[1].paragraphs = ['짧은 문단']; },
    value => { value.timeline[2].age = 6; },
    value => { value.sourceIds = ['picked-by-model']; },
  ]) {
    const response = await handleStoryRequest(request(input), env, story(change), 2026);
    assert.equal(response.status, 502);
    assert.equal((await response.json()).error.code, 'INCOMPLETE_STORY');
  }
  const upstreamError = await handleStoryRequest(request(input), env, async () => new Response('private upstream details', { status: 429 }));
  assert.equal(upstreamError.status, 503);
  assert.doesNotMatch(await upstreamError.text(), /private upstream details/);
});
