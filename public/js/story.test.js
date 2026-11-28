import test from 'node:test';
import assert from 'node:assert/strict';
import { ERAS, createPerson, createFriendStory } from './story.js';
import { ERA_DATA } from './story-data.js';

const features = { eyeRatio: 0.31, mouthRatio: 0.44, jawRatio: 0.72 };
const otherFeatures = { eyeRatio: 0.47, mouthRatio: 0.52, jawRatio: 0.61 };
const ids = ['prehistoric', 'joseon', 'empire', 'colonial', 'present'];
const birthYears = { prehistoric: null, joseon: 1780, empire: 1899, colonial: 1920, present: 2003 };
const personKeys = ['name', 'eraId', 'eraLabel', 'temperament', 'occupation', 'lifespan', 'health',
  'income', 'wealth', 'romances', 'iq', 'power', 'parents', 'environment', 'timeline', 'story'].sort();
const atAge = (person, age) => person.timeline.find((event) => event.age === age);
const sample = (i) => ({
  eyeRatio: (i % 100) / 100,
  mouthRatio: (Math.floor(i / 100) % 40) / 100,
  jawRatio: ((i * 37) % 101) / 100,
});
const friendSample = (i) => ({
  eyeRatio: ((i * 19) % 103) / 100,
  mouthRatio: ((i * 7) % 97) / 100,
  jawRatio: ((i * 13) % 89) / 100,
});

function checkLabels(person) {
  for (const event of person.timeline) {
    const year = birthYears[person.eraId] === null ? null : birthYears[person.eraId] + event.age;
    if (year === null) {
      assert.equal(event.yearLabel, `${event.age}세 · 선사시대 (상대 연령)`);
    } else {
      assert.ok(event.yearLabel.startsWith(`${year}년`));
      if (person.eraId === 'present') {
        assert.equal(event.yearLabel.includes('가상 미래'), year > 2026);
      }
      if (person.eraId === 'empire' || person.eraId === 'colonial') {
        if (year >= 1910 && year < 1945) assert.match(event.yearLabel, /일제강점기/);
        if (year >= 1945 && year < 1948) assert.match(event.yearLabel, /광복 후/);
        if (year >= 1948) assert.match(event.yearLabel, /대한민국/);
      }
    }
  }
}

test('다섯 시대의 공개 API와 UI가 사용하는 결과 형태', () => {
  assert.deepEqual(ERAS.map((era) => era.id), ids);
  assert.ok(Object.isFrozen(ERAS));
  for (const era of ERAS) {
    assert.ok(Object.isFrozen(era));
    assert.deepEqual(Object.keys(era).sort(), ['description', 'id', 'label']);
    const person = createPerson(features, era.id);
    assert.deepEqual(Object.keys(person).sort(), personKeys);
    assert.equal(person.eraId, era.id);
    assert.equal(person.eraLabel, era.label);
    for (const key of ['name', 'temperament', 'occupation', 'health', 'income', 'wealth', 'power', 'parents', 'environment']) {
      assert.equal(typeof person[key], 'string');
      assert.ok(person[key].length > 0, key);
    }
    assert.ok(Number.isInteger(person.lifespan));
    assert.ok(Number.isInteger(person.iq) && person.iq > 0);
    assert.ok(Number.isInteger(person.romances) && person.romances >= 0);
    assert.equal(person.story.length, person.timeline.length);
    assert.match(person.story[0], /가상 인물/);
    for (const event of person.timeline) {
      assert.deepEqual(Object.keys(event).sort(), ['age', 'description', 'title', 'yearLabel']);
      assert.ok(event.title && event.description && event.yearLabel);
    }
  }
});

test('측정값의 반올림, 결정성, 원본 불변성 및 시대를 넘는 기질', () => {
  const original = { ...features };
  const nearby = { eyeRatio: 0.311, mouthRatio: 0.439, jawRatio: 0.721 };
  for (let i = 0; i < 300; i += 1) {
    const input = sample(i);
    const people = ERAS.map((era) => createPerson(input, era.id));
    assert.equal(new Set(people.map((person) => person.temperament)).size, 1);
    for (const [index, era] of ERAS.entries()) {
      assert.deepEqual(createPerson({ ...input }, era.id), people[index]);
      assert.ok(atAge(people[index], 20).description.includes(people[index].temperament));
    }
  }
  for (const era of ERAS) assert.deepEqual(createPerson(features, era.id), createPerson(nearby, era.id));
  assert.deepEqual(features, original);
  assert.notDeepEqual(createPerson(features, 'joseon'), createPerson(otherFeatures, 'joseon'));
});

test('모든 생성 경로의 사건과 본문은 같은 인과 사슬, 설정, 연령을 따른다', () => {
  for (const era of ERA_DATA) {
    const seen = new Set();
    for (let i = 0; i < 1000; i += 1) {
      const person = createPerson(sample(i), era.id);
      const index = era.paths.findIndex((path) => path.occupation === person.occupation);
      assert.notEqual(index, -1);
      seen.add(index);
      const route = era.paths[index];
      assert.equal(person.environment, `${route.region} · ${route.environment}`);
      assert.equal(person.income, route.income);
      assert.equal(person.wealth, route.wealth);
      assert.equal(person.power, route.power);
      const ages = person.timeline.map((event) => event.age);
      assert.equal(ages[0], 0);
      assert.equal(ages.at(-1), person.lifespan);
      assert.ok(ages.every((age, n) => n === 0 || age > ages[n - 1]));
      assert.ok(ages.every((age) => age >= 0 && age <= person.lifespan));
      checkLabels(person);
      for (const [n, event] of person.timeline.entries()) {
        assert.ok(person.story[n].startsWith(`${event.yearLabel}.`));
      }
      assert.ok(atAge(person, 0).description.includes(person.parents));
      assert.ok(atAge(person, 0).description.includes(`${route.environment}의 모습`));
      assert.ok(person.story[0].includes(`${route.environment}의 모습`));
      assert.doesNotMatch(atAge(person, 0).description, /(?:사람들|가족들)에서 자랐다/);
      assert.ok(atAge(person, 12).description.includes(route.learning));
      assert.ok(person.story[1].includes(route.learning));
      assert.ok(atAge(person, 20).description.includes(route.problem));
      assert.ok(atAge(person, 20).description.includes(route.response));
      assert.ok(atAge(person, 20).description.includes(route.result));
      assert.ok(!atAge(person, 20).description.includes(route.change));
      assert.ok(person.story[2].includes(route.scene));
      assert.ok(person.story[2].includes(route.response));
      assert.ok(person.story[2].includes(route.result));
      const changeAge = era.id === 'colonial' ? 25 : 30;
      assert.ok(atAge(person, changeAge).description.includes(route.change));
      assert.ok(!atAge(person, changeAge).description.includes(route.result));
      assert.ok(person.story[3].includes(route.change));
      assert.ok(atAge(person, 45).description.includes(route.middle));
      assert.ok(person.story[4].includes(route.middle));
      assert.ok(person.timeline.at(-1).description.includes(route.ending));
      assert.ok(person.story.at(-1).includes(route.ending));
      assert.ok(person.story.at(-1).includes(`${person.lifespan}세에 생을 마쳤다`));
      const middle = atAge(person, 45).description;
      assert.match(middle, person.romances === 0 ? /연애 관계는 맺지 않았/ : new RegExp(`연인 ${person.romances}명`));
      assert.match(middle, person.health.startsWith('중년에 몸이 약해져') ? /몸이 약해져/ : /큰 병은 없었지만/);
    }
    assert.equal(seen.size, era.paths.length, era.id);
  }
});

test('시대 전환, 광복, 현대의 가상 미래와 선사의 기술을 구분한다', () => {
  for (let i = 0; i < 200; i += 1) {
    const empire = createPerson(sample(i), 'empire');
    assert.match(atAge(empire, 12).yearLabel, /^1911년 · 일제강점기$/);
    assert.match(atAge(empire, 20).yearLabel, /^1919년 · 일제강점기$/);
    assert.match(atAge(empire, 30).yearLabel, /^1929년 · 일제강점기$/);
    assert.match(atAge(empire, 46).yearLabel, /^1945년 · 광복 후$/);
    assert.match(atAge(empire, 46).description, /광복/);
    const colonial = createPerson(sample(i), 'colonial');
    assert.match(atAge(colonial, 25).yearLabel, /^1945년 · 광복 후$/);
    assert.match(atAge(colonial, 25).description, /광복/);
    assert.match(atAge(colonial, 45).yearLabel, /^1965년 · 대한민국$/);
    const present = createPerson(sample(i), 'present');
    assert.doesNotMatch(atAge(present, 20).yearLabel, /가상 미래/);
    assert.match(atAge(present, 30).yearLabel, /가상 미래/);
    const prehistoric = createPerson(sample(i), 'prehistoric');
    assert.doesNotMatch(prehistoric.story.join(' '), /인쇄소|철도|영상|장부|철제|신문|전기|\d{4}년/);
    for (const person of [empire, colonial]) {
      for (const age of [0, 12, 20]) assert.doesNotMatch(atAge(person, age).description, /광복/);
    }
    for (const paragraph of present.story.slice(0, 3)) assert.doesNotMatch(paragraph, /가상 미래/);
  }
});

test('표본에서 경로와 기질의 모든 조합, 이름과 실제 본문의 다양성에 도달한다', () => {
  for (const era of ERA_DATA) {
    const names = new Set();
    const combinations = new Set();
    const stories = new Set();
    const health = new Set();
    const parents = new Set();
    const romances = new Set();
    for (let i = 0; i < 4000; i += 1) {
      const person = createPerson(sample(i), era.id);
      names.add(person.name);
      combinations.add(`${person.occupation}/${person.temperament}`);
      stories.add(JSON.stringify(person.story));
      health.add(person.health);
      parents.add(person.parents);
      romances.add(person.romances);
    }
    assert.equal(era.paths.length, 10, `${era.id}: 경로 수`);
    assert.equal(combinations.size, era.paths.length * 4, `${era.id}: 경로와 기질의 상관관계`);
    assert.equal(names.size, era.surnames ? 120 : 16, era.id);
    assert.ok(stories.size >= 3900, `${era.id}: ${stories.size}개 본문`);
    assert.equal(health.size, 2);
    assert.equal(parents.size, 2);
    assert.equal(romances.size, 3);
  }
});

test('친구의 만남, 사건, 역할, 결과가 같은 공동 사건과 공통 생애에 속한다', () => {
  for (const era of ERA_DATA) {
    const seen = new Set();
    for (let i = 0; i < 600; i += 1) {
      const person = createPerson(sample(i), era.id);
      const friend = createPerson(friendSample(i), era.id);
      const before = JSON.stringify([person, friend]);
      const result = createFriendStory(person, friend);
      assert.deepEqual(result, createFriendStory(JSON.parse(JSON.stringify(person)), JSON.parse(JSON.stringify(friend))));
      assert.equal(JSON.stringify([person, friend]), before);
      assert.deepEqual(Object.keys(result).sort(), ['aftermath', 'event', 'meeting', 'paragraphs', 'title']);
      assert.deepEqual(result.paragraphs, [result.meeting, result.event, result.aftermath]);
      assert.match(result.title, /가상 인물/);
      assert.ok(result.title.includes(person.name) && result.title.includes(friend.name));
      assert.match(result.meeting, /18세/);
      assert.match(result.event, /19세/);
      assert.ok(person.lifespan >= 19 && friend.lifespan >= 19);
      const scene = era.friends.find((item) => result.event.includes(item.problem));
      assert.ok(scene);
      seen.add(scene.problem);
      assert.ok(result.meeting.includes(scene.place));
      for (const part of [scene.first, scene.second, scene.result]) assert.ok(result.event.includes(part));
      for (const part of [scene.firstAfter, scene.secondAfter]) assert.ok(result.aftermath.includes(part));
      for (const participant of [person, friend]) {
        const route = era.paths.find((item) => item.occupation === participant.occupation);
        assert.ok(result.aftermath.includes(participant.name));
        assert.ok(result.aftermath.includes(route.problem));
        assert.ok(result.aftermath.includes(route.result));
        assert.ok(result.aftermath.includes(route.change));
      }
      assert.doesNotMatch(result.aftermath, /서로 다른 (?:지역|마을|고향)|각자 다른 (?:지역|마을|고향)/);
      assert.ok(!scene.avoidPaths.some((n) => [person.occupation, friend.occupation].includes(era.paths[n].occupation)));
      if (era.birthYear === null) {
        assert.match(result.event, /상대 연령/);
      } else {
        assert.ok(result.meeting.includes(`${era.birthYear + 18}년`));
        assert.ok(result.event.includes(`${era.birthYear + 19}년`));
      }
    }
    assert.equal(era.friends.length, 6, `${era.id}: 공동 사건 수`);
    assert.equal(seen.size, era.friends.length, era.id);
  }
});

test('각 시대의 모든 개인 경로 쌍에서 허용된 공동 사건에 실제로 도달한다', () => {
  for (const era of ERA_DATA) {
    const groups = era.paths.map(() => []);
    for (let i = 0; i < 4000 && groups.some((group) => group.length < 12); i += 1) {
      const person = createPerson(sample(i), era.id);
      const index = era.paths.findIndex((route) => route.occupation === person.occupation);
      if (groups[index].length < 12) groups[index].push(person);
    }
    assert.ok(groups.every((group) => group.length === 12), era.id);
    for (const [firstIndex, firstGroup] of groups.entries()) {
      for (const [secondIndex, secondGroup] of groups.entries()) {
        const allowed = era.friends.filter((scene) =>
          !scene.avoidPaths.includes(firstIndex) && !scene.avoidPaths.includes(secondIndex));
        const seen = new Set();
        for (const person of firstGroup) for (const friend of secondGroup) {
          const result = createFriendStory(person, friend);
          const scene = era.friends.find((item) => result.event.includes(item.problem));
          assert.ok(allowed.includes(scene), `${era.id}: ${firstIndex}/${secondIndex}`);
          seen.add(scene);
        }
        assert.equal(seen.size, allowed.length, `${era.id}: ${firstIndex}/${secondIndex}`);
      }
    }
  }
});

test('친구 편은 각 생애를 연결하되 수명 밖의 사건과 지역 차이를 만들어 내지 않는다', () => {
  for (const era of ERA_DATA) {
    const first = { ...createPerson(features, era.id), name: '가람' };
    const second = { ...createPerson(otherFeatures, era.id), name: '누리' };
    const firstRoute = era.paths.find((route) => route.occupation === first.occupation);
    const secondRoute = era.paths.find((route) => route.occupation === second.occupation);
    const changeAge = era.id === 'colonial' ? 25 : 30;
    const complete = createFriendStory(first, second).aftermath;
    for (const [participant, route] of [[first, firstRoute], [second, secondRoute]]) {
      assert.ok(complete.includes(participant.name));
      assert.ok(complete.includes(route.problem));
      assert.ok(complete.includes(route.response));
      assert.ok(complete.includes(route.result));
      assert.ok(complete.includes(route.change));
    }
    const short = createFriendStory({ ...first, lifespan: 19 }, { ...second, lifespan: changeAge - 1 }).aftermath;
    assert.match(short, /가람은 19세에 생을 마쳤다/);
    assert.ok(!short.includes(`가람의 삶에서는 ${firstRoute.problem}`));
    assert.ok(short.includes(`누리의 삶에서는 ${secondRoute.problem}`));
    assert.ok(!short.includes(secondRoute.change));
    const boundary = createFriendStory({ ...first, lifespan: 20 }, { ...second, lifespan: changeAge }).aftermath;
    assert.ok(boundary.includes(firstRoute.problem));
    assert.ok(!boundary.includes(`가람은 ${firstRoute.change}`));
    assert.ok(boundary.includes(secondRoute.change));
    const twentyLabel = atAge(first, 20).yearLabel;
    const workLabel = atAge(first, changeAge).yearLabel;
    assert.ok(complete.indexOf(twentyLabel) < complete.indexOf(workLabel));
    if (firstRoute === secondRoute) {
      assert.match(complete, /각자의 일대기에서 같은 문제/);
      assert.equal(complete.split(firstRoute.problem).length - 1, 1);
      assert.equal(complete.split(firstRoute.change).length - 1, 1);
    }
    if (era.id === 'present') {
      assert.match(complete, /2033년 · 가상 미래/);
      assert.doesNotMatch(short, /가상 미래/);
    }
  }
});

test('친구 API는 필터와 경로 연결에 필요한 양쪽 인물의 필드를 검증한다', () => {
  const person = createPerson(features, 'joseon');
  const friend = createPerson(otherFeatures, 'joseon');
  for (const key of ['name', 'eraId', 'temperament', 'occupation']) {
    for (const value of [undefined, null, '', '   ', 42, {}]) {
      assert.throws(() => createFriendStory({ ...person, [key]: value }, friend), TypeError, `첫 인물 ${key}`);
      assert.throws(() => createFriendStory(person, { ...friend, [key]: value }), TypeError, `둘째 인물 ${key}`);
    }
  }
  for (const key of ['occupation', 'temperament']) {
    assert.throws(() => createFriendStory({ ...person, [key]: '없는 설정' }, friend), RangeError, `첫 인물 ${key}`);
    assert.throws(() => createFriendStory(person, { ...friend, [key]: '없는 설정' }), RangeError, `둘째 인물 ${key}`);
  }
  assert.throws(() => createFriendStory({ ...person, eraId: 'unknown' }, friend), RangeError);
  assert.throws(() => createFriendStory(person, { ...friend, eraId: 'unknown' }), RangeError);
});

test('동명이인, 짧은 생애 및 잘못된 입력을 처리한다', () => {
  const person = createPerson(features, 'joseon');
  const friend = { ...person, lifespan: 19 };
  const result = createFriendStory(person, friend);
  for (const text of [result.title, result.event, result.aftermath]) {
    assert.match(text, /첫 번째 인물/);
    assert.match(text, /두 번째 인물/);
  }
  assert.throws(() => createFriendStory(person, { ...friend, lifespan: 18 }), TypeError);
  assert.throws(() => createFriendStory(person, { ...friend, lifespan: 20.5 }), TypeError);
  assert.throws(() => createFriendStory(person, { ...friend, name: ' ' }), TypeError);
  assert.throws(() => createFriendStory(person, null), TypeError);
  assert.throws(() => createFriendStory(person, createPerson(features, 'present')), RangeError);
  assert.throws(() => createPerson(features, 'unknown'), RangeError);
  for (const invalid of [null, {}, { ...features, eyeRatio: NaN }, { ...features, jawRatio: Infinity }, { ...features, mouthRatio: '0.4' }]) {
    assert.throws(() => createPerson(invalid, 'joseon'), TypeError);
  }
});

test('공동 사건의 제외 인덱스가 의도한 생애 경로를 가리킨다', () => {
  // 경로를 재정렬하면 숫자가 유효해도 다른 직업을 가리킬 수 있다.
  const exclusions = {
    prehistoric: {
      '물가의 흙을 고르는 자리': ['토기를 빚는 사람'],
      '강어귀의 공동 채집터': ['조개를 채집하고 먹을거리를 나누는 사람'],
      '마을 사이의 물가': ['조개를 채집하고 먹을거리를 나누는 사람', '조개껍데기 장신구를 만드는 사람'],
      '숲 가장자리의 열매 채집터': [],
      '강가의 공동 불가': ['땔감을 모으고 불을 돌보는 사람'],
      '물가의 배를 묶는 곳': ['나무배를 손질하는 사람'],
    },
    joseon: {
      '장날의 나루': [], '고을 장터': [], '포구로 가는 길': ['나룻배를 모는 뱃사공'],
      '마을의 공동 우물': [], '서당 옆 골목': [], '장터의 천막 아래': [],
    },
    empire: {
      '인쇄소가 모인 골목': ['인쇄소 조판공'],
      '역 앞의 장터': ['항구의 물품 운반을 맡은 일꾼'],
      '도시의 수선집 앞': ['옷을 고치는 재단사'],
      '읍내의 우편 취급소 앞': ['편지를 대신 읽고 써 주는 사람'],
      '하천 옆 빨래터': [], '항구의 공동 창고 앞': ['항구에서 생선을 파는 상인'],
    },
    colonial: {
      '역 앞 시장': ['역과 시장 사이의 운반 일꾼'],
      '마을 우물가': ['씨앗을 나누며 밭을 일구는 농부'],
      '시장 옆 수선집': [], '공장 가까운 골목': [],
      '장터로 가는 산길 입구': ['숯과 땔감을 나르는 사람'], '동네 공동 빨래터': [],
    },
    present: {
      '시장 옆 공동 작업 공간': ['영상 편집자이자 구술 기록 제작자'],
      '하천 옆 자전거 거치대': ['동네 자전거 수리공'],
      '동네 도서관 앞': [], '버스 종점의 대합 공간': [],
      '주택가의 공동 텃밭': ['공동 텃밭을 돌보는 원예사'], '마을 회관 앞 쉼터': [],
    },
  };
  for (const era of ERA_DATA) {
    assert.deepEqual(new Set(era.friends.map((scene) => scene.place)), new Set(Object.keys(exclusions[era.id])));
    for (const scene of era.friends) {
      assert.deepEqual(scene.avoidPaths.map((index) => era.paths[index]?.occupation), exclusions[era.id][scene.place],
        `${era.id}: ${scene.place}`);
    }
  }
});

test('데이터의 경로와 공동 사건은 누락 없이 독립된 구조이며 선택 불가능한 조합이 없다', () => {
  for (const era of ERA_DATA) {
    assert.ok(!Object.hasOwn(era, 'scenes'));
    for (const key of ['occupation', 'learning', 'problem', 'response', 'result', 'change', 'middle', 'ending', 'scene']) {
      assert.equal(new Set(era.paths.map((route) => route[key])).size, era.paths.length, `${era.id}: ${key}`);
    }
    assert.equal(new Set(era.friends.map((scene) => scene.problem)).size, era.friends.length);
    const routeKeys = ['region', 'environment', 'occupation', 'learning', 'problem', 'response', 'result',
      'change', 'middle', 'ending', 'income', 'wealth', 'power', 'scene'].sort();
    for (const route of era.paths) {
      assert.deepEqual(Object.keys(route).sort(), routeKeys);
      for (const value of Object.values(route)) assert.ok(typeof value === 'string' && value.trim().length > 0);
    }
    for (const scene of era.friends) {
      for (const [key, value] of Object.entries(scene)) {
        if (key === 'avoidPaths') {
          assert.ok(Array.isArray(value));
          assert.equal(new Set(value).size, value.length);
          assert.ok(value.every((index) => Number.isInteger(index) && index >= 0 && index < era.paths.length));
        }
        else assert.ok(typeof value === 'string' && value.length > 0);
      }
    }
    for (const first of era.paths) for (const second of era.paths) {
      assert.ok(era.friends.some((scene) => !scene.avoidPaths.some((index) =>
        [first.occupation, second.occupation].includes(era.paths[index].occupation))));
    }
  }
});
