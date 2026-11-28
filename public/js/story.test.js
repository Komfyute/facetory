import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { ERAS, createPerson, createFriendStory } from './story.js';

const features = { eyeRatio: 0.31, mouthRatio: 0.44, jawRatio: 0.72 };
const otherFeatures = { eyeRatio: 0.47, mouthRatio: 0.52, jawRatio: 0.61 };
const birthYears = { prehistoric: null, joseon: 1780, empire: 1899, colonial: 1920, present: 2003 };

function atAge(person, age) {
  return person.timeline.find((event) => event.age === age);
}

test('고정된 다섯 시대와 공개 API의 결과 형태', () => {
  assert.deepEqual(ERAS.map((era) => era.id), Object.keys(birthYears));
  assert.ok(Object.isFrozen(ERAS));
  for (const era of ERAS) {
    assert.deepEqual(Object.keys(era).sort(), ['description', 'id', 'label']);
    assert.ok(era.label && era.description);
    const person = createPerson(features, era.id);
    assert.deepEqual(Object.keys(person).sort(), [
      'name', 'eraId', 'eraLabel', 'temperament', 'occupation', 'lifespan',
      'health', 'income', 'wealth', 'romances', 'iq', 'power', 'parents',
      'environment', 'timeline', 'story',
    ].sort());
    assert.equal(person.eraId, era.id);
    assert.equal(person.eraLabel, era.label);
    for (const key of ['name', 'temperament', 'occupation', 'health', 'income', 'wealth', 'power', 'parents', 'environment']) {
      assert.equal(typeof person[key], 'string');
      assert.ok(person[key].length > 0, key);
    }
    assert.ok(Number.isInteger(person.lifespan));
    assert.ok(Number.isInteger(person.romances) && person.romances >= 0);
    assert.ok(Number.isInteger(person.iq) && person.iq > 0);
    assert.equal(person.story.length, person.timeline.length);
    assert.match(person.story[0], /가상 인물/);
    for (const event of person.timeline) {
      assert.deepEqual(Object.keys(event).sort(), ['age', 'description', 'title', 'yearLabel']);
      assert.ok(event.title && event.description && event.yearLabel);
    }
  }
});

test('같은 비율과 시대는 결정적이며 같은 비율의 기질은 모든 시대에 이어진다', () => {
  const original = { ...features };
  for (let i = 0; i < 50; i += 1) {
    const sample = { eyeRatio: i / 100, mouthRatio: (i + 1) / 100, jawRatio: (i + 2) / 100 };
    const people = ERAS.map((era) => createPerson(sample, era.id));
    assert.equal(new Set(people.map((person) => person.temperament)).size, 1);
    for (const [index, era] of ERAS.entries()) {
      assert.deepEqual(createPerson({ ...sample }, era.id), people[index]);
      assert.ok(atAge(people[index], 20).description.includes(people[index].temperament));
    }
  }
  assert.deepEqual(features, original);
  assert.notDeepEqual(createPerson(features, 'joseon'), createPerson(features, 'present'));
  assert.notDeepEqual(createPerson(features, 'joseon'), createPerson(otherFeatures, 'joseon'));
});

test('같은 소수점 둘째 자리로 반올림되는 측정값은 같은 결과를 만든다', () => {
  const nearby = { eyeRatio: 0.311, mouthRatio: 0.439, jawRatio: 0.721 };
  for (const era of ERAS) {
    assert.deepEqual(createPerson(features, era.id), createPerson(nearby, era.id));
  }
});

test('연표는 출생부터 마지막까지 순서대로 이어지고 연도와 수명에 맞는다', () => {
  for (const era of ERAS) {
    for (const sample of [features, otherFeatures]) {
      const person = createPerson(sample, era.id);
      const ages = person.timeline.map((event) => event.age);
      assert.equal(ages[0], 0);
      assert.equal(ages.at(-1), person.lifespan);
      assert.ok(ages.every((age, index) => index === 0 || age > ages[index - 1]));
      assert.match(person.timeline.at(-1).description, new RegExp(`${person.lifespan}세`));
      for (const event of person.timeline) {
        if (birthYears[era.id] === null) {
          assert.match(event.yearLabel, /상대 연령/);
        } else {
          assert.ok(event.yearLabel.startsWith(`${birthYears[era.id] + event.age}년`));
        }
      }
      const middle = atAge(person, 45).description;
      assert.match(middle, person.romances === 0 ? /연애 관계는 맺지 않았/ : new RegExp(`연인 ${person.romances}명`));
      assert.ok(middle.includes(person.health.startsWith('중년에 몸이 약해져') ? '몸이 약해져' : '쉬는 시간'));
    }
  }
});

test('본문 개선 전의 연표 내용과 시점이 그대로 유지된다', () => {
  const expected = {
    prehistoric: 'c29fe885cee288fe28d48a1bfd8cd318e85ef07fc7c37d43b48bd66bda984552',
    joseon: '7250f1f349d93b7767ec0f61e98f1e8356759be35f0fc73496ed963dcbbfd345',
    empire: 'cea29c9cf1ca6411c79f8d11c807dcef328442092da4f286c50d5a6240904e69',
    colonial: '18f12ac51ebfebb986538828ba3792696b41f706c8a1be2914509ac54bb46247',
    present: 'a95b48d31687ce34a44d6054c339e6b4ba7d0fd84e5b4e011e323f58ebbc24e9',
  };
  for (const era of ERAS) {
    const timelines = [features, otherFeatures].map((sample) => createPerson(sample, era.id).timeline);
    const digest = createHash('sha256').update(JSON.stringify(timelines)).digest('hex');
    assert.equal(digest, expected[era.id], era.id);
  }
});

test('별도 본문은 시대별 장면과 행동, 반응, 생업 및 마지막을 이어 준다', () => {
  const markers = {
    prehistoric: [/물가/, /토기/, /마을 사람들/, /먹을거리/, /다른 물가/, /그릇을 빚던 자리/],
    joseon: [/나루/, /장부/, /짐꾼들/, /창고 장부/, /수해/, /후임/],
    empire: [/인쇄소/, /원고/, /인쇄소 사람들/, /검열/, /이웃 가게/, /후배/],
    colonial: [/시장/, /짐/, /시장 사람들/, /광복/, /식량과 일자리/, /거래처/],
    present: [/시장/, /촬영 명단/, /시장 사람들/, /영상 편집/, /이사한 상인들/, /참여자와 가족/],
  };
  const actions = {
    꼼꼼함: '빠진 것을 하나씩 다시 확인했다',
    호기심: '낯선 방법을 직접 묻고 시험했다',
    끈기: '어려운 일이 끝날 때까지 차근차근 이어 갔다',
    배려심: '도움이 필요한 사람의 말을 먼저 들었다',
  };
  for (const era of ERAS) {
    const seen = { traits: new Set(), parents: new Set(), health: new Set(), romances: new Set() };
    for (let i = 0; i < 100; i += 1) {
      const person = createPerson({ eyeRatio: i / 100, mouthRatio: (i + 1) / 100, jawRatio: (i + 2) / 100 }, era.id);
      seen.traits.add(person.temperament);
      seen.parents.add(person.parents);
      seen.health.add(person.health);
      seen.romances.add(person.romances);
      const [birth, choice, work, middle, relationship, ending] = person.story;
      assert.ok(person.story.every((paragraph) => typeof paragraph === 'string' && paragraph.length > 0));
      for (const event of person.timeline) {
        assert.ok(person.story.every((paragraph) => !paragraph.includes(event.description)), `${era.id}: 연표 문장 복사`);
      }
      assert.ok(birth.includes(person.name));
      assert.ok(birth.includes(person.environment.split(' · ')[0]));
      assert.match(birth, person.parents.startsWith('부모가') ? /부모는 생업을 가르치며/ : /생계가 빠듯해/);
      assert.match(birth, markers[era.id][0]);
      assert.match(choice, markers[era.id][1]);
      assert.match(choice, markers[era.id][2]);
      assert.ok(choice.includes(actions[person.temperament]));
      assert.ok(atAge(person, 20).description.includes(actions[person.temperament]));
      assert.match(work, markers[era.id][3]);
      assert.match(middle, markers[era.id][4]);
      assert.match(middle, person.health.startsWith('중년에 몸이 약해져') ? /몸이 약해져 일의 일부를 동료에게 맡겼다/ : /큰 병 없이/);
      assert.match(relationship, person.romances === 0 ? /연애 관계는 맺지 않았/ : new RegExp(`연인 ${person.romances}명`));
      if (person.romances > 0) assert.match(relationship, /힘든 시기에 곁에서 일을 도왔다/);
      assert.match(ending, markers[era.id][5]);
      assert.ok(ending.includes(`${person.lifespan}세에 생을 마쳤다`));
      assert.ok(ending.includes(person.timeline.at(-1).yearLabel));
    }
    assert.deepEqual(Object.values(seen).map((values) => values.size), [4, 2, 2, 3], era.id);
  }
});

test('본문에서 역사적 전환과 가상 미래를 표시한다', () => {
  const empire = createPerson(features, 'empire');
  assert.match(empire.story[1], /1919년 · 일제강점기/);
  assert.match(empire.story[2], /검열/);
  const colonial = createPerson(features, 'colonial');
  assert.match(colonial.story[2], /1945년 · 광복 후/);
  assert.match(colonial.story[2], /광복/);
  const present = createPerson(features, 'present');
  assert.doesNotMatch(present.story[1], /가상 미래/);
  for (const paragraph of present.story.slice(2)) assert.match(paragraph, /가상 미래/);
});

test('대한제국 출생은 일제강점기를, 일제강점기 출생은 광복을 겪는다', () => {
  const empire = createPerson(features, 'empire');
  assert.match(atAge(empire, 20).yearLabel, /^1919년 · 일제강점기$/);
  assert.match(atAge(empire, 30).yearLabel, /^1929년 · 일제강점기$/);
  assert.match(atAge(empire, 30).description, /검열/);
  const colonial = createPerson(features, 'colonial');
  assert.match(atAge(colonial, 25).yearLabel, /^1945년 · 광복 후$/);
  assert.match(atAge(colonial, 25).description, /광복/);
  assert.match(atAge(colonial, 45).yearLabel, /^1965년 · 대한민국$/);
});

test('현대의 2026년 이후 사건은 가상 미래이며 선사는 상대 연령이다', () => {
  const present = createPerson(features, 'present');
  for (const event of present.timeline) {
    const year = 2003 + event.age;
    assert.equal(event.yearLabel.includes('가상 미래'), year > 2026);
  }
  const prehistoric = createPerson(features, 'prehistoric');
  assert.ok(prehistoric.timeline.every((event) => !/\d{4}년/.test(event.yearLabel)));
  assert.doesNotMatch(prehistoric.story.join(' '), /인쇄소|철도|영상|장부/);
});

test('친구 이야기의 만남과 공동 사건은 두 인물의 같은 시대와 공통 생애에 속한다', () => {
  const outcomes = {
    prehistoric: [/고른 흙/, /말리는 방법/],
    joseon: [/짐꾼들의 신뢰/, /나루 사람들/],
    empire: [/원고를 되살리는 방법/, /시장 사람들과 안면/],
    colonial: [/주인을 찾는 실마리/, /주인과 직접 만났다/],
    present: [/이웃이 기억하는 동네/, /기록을 정리해 이웃에게/],
  };
  for (const era of ERAS) {
    const person = createPerson(features, era.id);
    const friend = createPerson(otherFeatures, era.id);
    const result = createFriendStory(person, friend);
    assert.deepEqual(createFriendStory(person, friend), result);
    assert.deepEqual(Object.keys(result).sort(), ['aftermath', 'event', 'meeting', 'paragraphs', 'title']);
    assert.deepEqual(result.paragraphs, [result.meeting, result.event, result.aftermath]);
    assert.match(result.title, /가상 인물/);
    assert.ok(result.title.includes(person.name) && result.title.includes(friend.name));
    assert.match(result.meeting, /18세/);
    assert.match(result.event, /19세/);
    assert.ok(result.event.includes(person.name) && result.event.includes(friend.name));
    assert.ok(result.aftermath.includes(person.name) && result.aftermath.includes(friend.name));
    assert.match(result.aftermath, /그날의 일/);
    assert.match(result.aftermath, outcomes[era.id][0]);
    assert.match(result.aftermath, outcomes[era.id][1]);
    assert.ok(person.lifespan >= 19 && friend.lifespan >= 19);
    if (birthYears[era.id] !== null) {
      assert.ok(result.meeting.includes(`${birthYears[era.id] + 18}년`));
      assert.ok(result.event.includes(`${birthYears[era.id] + 19}년`));
    }
  }
});

test('동명이인도 공동 사건에서 구분하며 짧은 생애의 경계도 검증한다', () => {
  const person = createPerson(features, 'joseon');
  const friend = { ...person, lifespan: 19 };
  const result = createFriendStory(person, friend);
  assert.match(result.event, /첫 번째 인물/);
  assert.match(result.event, /두 번째 인물/);
  assert.match(result.aftermath, /첫 번째 인물/);
  assert.match(result.aftermath, /두 번째 인물/);
  assert.match(result.event, /19세/);
  assert.throws(() => createFriendStory(person, { ...friend, lifespan: 18 }), TypeError);
});

test('잘못된 특징, 시대, 친구 입력을 명시적으로 거부한다', () => {
  for (const invalid of [null, {}, { ...features, eyeRatio: NaN }, { ...features, jawRatio: Infinity }, { ...features, mouthRatio: '0.4' }]) {
    assert.throws(() => createPerson(invalid, 'joseon'), TypeError);
  }
  assert.throws(() => createPerson(features, 'unknown'), RangeError);
  const person = createPerson(features, 'joseon');
  assert.throws(() => createFriendStory(person, createPerson(features, 'present')), RangeError);
  assert.throws(() => createFriendStory(person, null), TypeError);
  assert.throws(() => createFriendStory(person, { ...person, lifespan: 20.5 }), TypeError);
  assert.throws(() => createFriendStory(person, { ...person, name: ' ' }), TypeError);
});
