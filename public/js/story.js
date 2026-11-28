import { ERA_DATA } from './story-data.js';

// 고정 기준 연도는 결과의 재현성을 보장한다. 모든 수치와 사건은 허구다.
const REFERENCE_YEAR = 2026;
const TEMPERAMENTS = [
  { name: '꼼꼼함', action: '무엇이 필요한지 하나씩 살폈다' },
  { name: '호기심', action: '무슨 일이 있었는지 사람들에게 물었다' },
  { name: '끈기', action: '쉽게 물러서지 않고 할 수 있는 일을 찾았다' },
  { name: '배려심', action: '곤란을 겪는 사람들의 말을 먼저 들었다' },
];

export const ERAS = Object.freeze(ERA_DATA.map(({ id, label, description }) =>
  Object.freeze({ id, label, description })));

function hash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  }
  // FNV의 낮은 비트는 비슷한 접두사의 선택에 상관관계를 만들기 쉬우므로 섞는다.
  value ^= value >>> 16;
  value = Math.imul(value, 0x7feb352d);
  value ^= value >>> 15;
  value = Math.imul(value, 0x846ca68b);
  value ^= value >>> 16;
  return value >>> 0;
}

function choose(items, key) {
  return items[hash(key) % items.length];
}

function getEra(id) {
  const era = ERA_DATA.find((item) => item.id === id);
  if (!era) throw new RangeError(`알 수 없는 시대: ${String(id)}`);
  return era;
}

function yearLabel(era, age) {
  if (era.birthYear === null) return `${age}세 · 선사시대 (상대 연령)`;
  const year = era.birthYear + age;
  if (era.id === 'present' && year > REFERENCE_YEAR) return `${year}년 · 가상 미래`;
  if (year >= 1910 && year < 1945) return `${year}년 · 일제강점기`;
  if (year >= 1945 && year < 1948) return `${year}년 · 광복 후`;
  if (year >= 1948 && era.birthYear < 1948) return `${year}년 · 대한민국`;
  return `${year}년`;
}

function makeName(era, key) {
  const given = choose(era.names, `given|${key}`);
  return era.surnames ? choose(era.surnames, `surname|${key}`) + given : given;
}

/** 같은 소수점 둘째 자리의 세 비율과 시대는 항상 같은 가상 인물을 만든다. */
export function createPerson(features, eraId) {
  if (!features || typeof features !== 'object' ||
      !['eyeRatio', 'mouthRatio', 'jawRatio'].every((key) =>
        typeof features[key] === 'number' && Number.isFinite(features[key]))) {
    throw new TypeError('eyeRatio, mouthRatio, jawRatio는 유한한 숫자여야 합니다.');
  }
  const era = getEra(eraId);
  const key = [features.eyeRatio, features.mouthRatio, features.jawRatio]
    .map((value) => value.toFixed(2)).join('|');
  const trait = choose(TEMPERAMENTS, `trait|${key}`);
  const seed = `${era.id}|${key}`;
  const route = era.paths[hash(`path|${seed}`) % era.paths.length];
  const name = makeName(era, seed);
  // 조력자는 같은 시대의 이름을 쓰되 주인공과 구별한다.
  const companionNames = era.names.filter((given) => !name.endsWith(given));
  const companion = choose(companionNames, `companion|${seed}`);
  const lifespan = 64 + hash(`life|${seed}`) % 19;
  const iq = 85 + hash(`iq|${seed}`) % 31;
  const romances = hash(`romance|${seed}`) % 3;
  const supported = hash(`parents|${seed}`) % 2 === 0;
  const frail = hash(`health|${seed}`) % 2 === 0;
  const parents = supported
    ? '부모가 생업을 가르치고 초년의 배움을 도왔다'
    : '부모의 생계도 빠듯해 일찍부터 집안일을 거들며 배웠다';
  const health = frail
    ? '중년에 몸이 약해져 일의 양을 줄였으며 말년까지 쉬는 시간을 지켰다'
    : '중년까지 큰 병 없이 지냈고 이후에도 쉬는 시간을 지키며 일했다';
  const healthEvent = frail
    ? `몸이 약해져 동료 ${companion}에게 일의 일부를 맡기고 쉬는 시간을 지켰다.`
    : `큰 병은 없었지만 동료인 ${companion}에게 일의 일부를 맡기고 쉬는 시간을 지켰다.`;
  const relationship = romances === 0
    ? `연애 관계는 맺지 않았지만 동료인 ${companion}에게 자주 안부를 전했다.`
    : `중년까지 연인 ${romances}명을 만났고, 그중 한 사람은 힘든 시기에 곁에서 일을 도왔다.`;
  const changeAge = era.id === 'colonial' ? 25 : 30;
  const transition = era.id === 'colonial'
    ? '광복을 맞았지만 식량과 일자리는 곧바로 넉넉해지지 않았다. '
    : era.id === 'empire' ? '식민지 통치가 이어지는 가운데 ' : '';
  const events = [
    {
      age: 0, title: '초년 · 태어남',
      description: `${route.region}에서 태어났다. ${parents}. 자라면서 ${route.environment}의 모습을 보았다.`,
      prose: `이 이야기는 얼굴 특징으로 만든 가상 인물의 일대기다. ${route.region}에서 한 아이가 태어났다. 이름은 ${name}이다. 그곳에서 ${route.environment}의 모습을 보며 자랐다. ${parents}.`,
    },
    {
      age: 12, title: '초년 · 배움',
      description: `${route.learning}.`,
      prose: `어릴 때부터 ${route.learning}. 이때 익힌 일은 훗날 낯선 문제 앞에서 사람들과 손을 보탤 밑천이 되었다.`,
    },
    {
      age: 20, title: '청년 · 첫 선택',
      description: `${route.problem}. 기질인 ${trait.name}에 따라 ${trait.action}. ${route.response}. ${route.result}.`,
      prose: `${route.problem}. ${route.scene} ${topic(name)} 그 자리에서 기질인 ${trait.name}에 따라 ${trait.action}. ${route.response}. ${route.result}.`,
    },
    {
      age: changeAge, title: '청년 · 삶의 변화',
      description: `${transition}${route.change}.`,
      prose: `${transition}${route.change}. 스무 살에 겪은 일은 그렇게 이후의 생업으로 이어졌다.`,
    },
    {
      age: 45, title: '중년 · 이어지는 삶',
      description: `${route.middle}. ${healthEvent} ${relationship}`,
      prose: `${route.middle}. ${healthEvent} ${relationship}`,
    },
  ];
  if (era.id === 'empire') {
    events.push({
      age: 46, title: '중년 · 광복',
      description: '광복을 맞았다. 오랜 식민 통치는 끝났지만 생계가 곧바로 안정되지는 않아 이웃과 하던 일을 이어 갔다.',
      prose: '광복을 맞았다. 오랜 식민 통치는 끝났지만 먹고사는 걱정까지 곧바로 사라지지는 않았다. 이웃과 하던 일을 이어 가며 달라진 세상을 맞았다.',
    });
  }
  events.push({
    age: lifespan, title: '말년 · 마지막',
    description: `${route.ending}. ${lifespan}세에 생을 마쳤다.`,
    prose: `${route.ending}. 함께 일하고 어려움을 나눈 사람들은 그 삶의 일부로 남았다. ${lifespan}세에 생을 마쳤다.`,
  });
  const timeline = events.map(({ age, title, description }) => ({
    age, title, yearLabel: yearLabel(era, age), description,
  }));
  const story = events.map(({ age, prose }) => `${yearLabel(era, age)}. ${prose}`);
  return {
    name, eraId: era.id, eraLabel: era.label, temperament: trait.name,
    occupation: route.occupation, lifespan, health, income: route.income, wealth: route.wealth,
    romances, iq, power: route.power, parents, environment: `${route.region} · ${route.environment}`,
    timeline, story,
  };
}

function topic(name) {
  const last = name.charCodeAt(name.length - 1);
  const hasFinalConsonant = last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
  return name + (hasFinalConsonant ? '은' : '는');
}

/** 공통 생애의 18~19세에 개인 일대기의 결정적 사건보다 앞선 공동 경험을 둔다. */
export function createFriendStory(person, friend) {
  for (const participant of [person, friend]) {
    if (!participant || typeof participant !== 'object' ||
        !['name', 'eraId', 'temperament', 'occupation'].every((key) =>
          typeof participant[key] === 'string' && participant[key].trim()) ||
        !Number.isInteger(participant.lifespan) || participant.lifespan < 19) {
      throw new TypeError('각 인물에 이름, 시대, 기질, 직업과 19 이상의 정수 수명이 필요합니다.');
    }
  }
  const era = getEra(person.eraId);
  if (friend.eraId !== era.id) throw new RangeError('친구 이야기는 같은 출생 시대의 인물만 만들 수 있습니다.');
  if ([person, friend].some((participant) =>
    !TEMPERAMENTS.some((trait) => trait.name === participant.temperament))) {
    throw new RangeError('알 수 없는 기질로 친구 이야기를 만들 수 없습니다.');
  }
  const routes = [person, friend].map((participant) => {
    const route = era.paths.find((item) => item.occupation === participant.occupation);
    if (!route) throw new RangeError('선택한 시대에 없는 직업으로 친구 이야기를 만들 수 없습니다.');
    return route;
  });
  // 공개 필드만 사용하므로 직렬화 후에도 동일하며 숨겨진 상태가 필요 없다.
  const key = JSON.stringify([era.id, person.name, person.temperament, person.occupation,
    friend.name, friend.temperament, friend.occupation]);
  // 개인의 20세 사건과 거의 같은 공동 사건이 19세에 반복되는 것을 피한다.
  const eligible = era.friends.filter((scene) => !scene.avoidPaths.some((index) =>
    [person.occupation, friend.occupation].includes(era.paths[index].occupation)));
  const scene = choose(eligible, `friend|${key}`);
  const first = person.name === friend.name ? `첫 번째 인물 ${person.name}` : person.name;
  const second = person.name === friend.name ? `두 번째 인물 ${friend.name}` : friend.name;
  const title = `${era.label} · 가상 인물 ${first} 그리고 ${second}의 이야기`;
  const meeting = `${yearLabel(era, 18)}, 두 사람이 18세일 때 각자 볼일로 찾아온 ${scene.place}에서 처음 만났다.`;
  const event = `${yearLabel(era, 19)}, 두 사람이 19세일 때 다시 만난 그곳에서 ${scene.problem}. ${topic(first)} ${scene.first}. ${topic(second)} ${scene.second}. ${scene.result}.`;
  const participants = [
    { person, name: first, route: routes[0] },
    { person: friend, name: second, route: routes[1] },
  ];
  const continuation = participants.filter(({ person: item }) => item.lifespan === 19)
    .map(({ name }) => `${topic(name)} 19세에 생을 마쳤다.`);
  const atTwenty = participants.filter(({ person: item }) => item.lifespan >= 20);
  if (atTwenty.length) {
    continuation.push(`${yearLabel(era, 20)}.`);
    if (atTwenty.length === 2 && routes[0] === routes[1]) {
      continuation.push(`${first}, ${second} 두 사람은 각자의 일대기에서 같은 문제를 만났다. ${routes[0].problem}. 각자의 이야기에서 ${routes[0].response}. ${routes[0].result}.`);
    } else {
      for (const { name, route } of atTwenty) {
        continuation.push(`스무 살이 된 ${name}의 삶에서는 ${route.problem}. ${topic(name)} ${route.response}. ${route.result}.`);
      }
    }
  }
  const age = era.id === 'colonial' ? 25 : 30;
  const atWork = participants.filter(({ person: item }) => item.lifespan >= age);
  if (atWork.length) {
    continuation.push(`${yearLabel(era, age)}.`);
    if (atWork.length === 2 && routes[0] === routes[1]) {
      continuation.push(`${first}, ${second} 두 사람의 일대기에서는 ${routes[0].change}.`);
    } else {
      for (const { name, route } of atWork) continuation.push(`${topic(name)} ${route.change}.`);
    }
  }
  const aftermath = `그날의 일로 ${topic(first)} ${scene.firstAfter}. ${topic(second)} ${scene.secondAfter}. 두 사람의 일대기는 그 뒤에도 이어졌다. ${continuation.join(' ')}`;
  return { title, meeting, event, aftermath, paragraphs: [meeting, event, aftermath] };
}
