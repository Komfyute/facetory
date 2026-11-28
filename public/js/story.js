// 모든 수치와 사건은 실제 얼굴이나 사람의 능력을 판단하지 않는 허구다.
// 결과가 시간이 지나도 변하지 않도록 미래 판별의 기준 연도를 고정한다.
const REFERENCE_YEAR = 2026;

const TEMPERAMENTS = [
  { name: '꼼꼼함', action: '빠진 것을 하나씩 다시 확인했다' },
  { name: '호기심', action: '낯선 방법을 직접 묻고 시험했다' },
  { name: '끈기', action: '어려운 일이 끝날 때까지 차근차근 이어 갔다' },
  { name: '배려심', action: '도움이 필요한 사람의 말을 먼저 들었다' },
];

const ERA_DATA = [
  {
    id: 'prehistoric', label: '선사시대', description: '한반도 신석기 해안 마을에서 살아가는 이야기',
    birthYear: null, names: ['가람', '여울', '노을', '바다', '이슬', '해솔'],
    region: '한반도 해안의 신석기 마을',
    environment: '물가에서 먹을거리를 구하고 흙으로 토기를 빚는 작은 공동체',
    occupation: '토기를 빚고 먹을거리를 나누는 사람',
    childhood: '물가에서 먹을거리를 구하고 흙을 고르는 법을 배웠다',
    challenge: '먹을거리를 담아 둘 토기가 부족해지자',
    response: '마을 사람들은 그에게 흙을 고르고 그릇을 빚는 일을 함께 맡겼다',
    development: '그릇을 함께 만든 사람들과 먹을거리를 나누면서 토기 만드는 일을 계속했다',
    later: '물가의 먹을거리가 줄자 함께 일하던 사람들과 다른 물가로 옮겨, 그곳의 흙으로 다시 그릇을 빚었다',
    ending: '그릇을 빚던 자리를 다음 사람들에게 물려주었다',
    income: '한 해 생업의 몫: 먹을거리와 교환으로 얻은 돌도구',
    wealth: '생애 말의 재산: 쓰던 토기와 돌도구',
    power: '공식 직책은 없지만 토기를 만드는 일에 마을 사람들이 의지했다',
    friendPlace: '해안의 흙을 고르는 곳', friendProblem: '먹을거리를 담을 그릇이 부족해진 일',
    friendFirst: '흙을 고르고 그릇의 형태를 만들었고', friendSecond: '물을 나르고 함께 그릇을 말렸다',

  },
  {
    id: 'joseon', label: '조선시대', description: '조선 후기 장터와 나루를 배경으로 한 이야기',
    birthYear: 1780, names: ['김문재', '이서담', '박윤복', '정다온', '최해인', '한수복'],
    region: '조선 후기 강가 장터 마을',
    environment: '친족과 이웃이 나루의 짐과 장터 거래로 생계를 잇는 집',
    occupation: '나루 창고의 장부를 쓰는 사람',
    childhood: '부모를 따라 나루에 나가 짐을 나르고 품삯을 세는 법을 배웠다',
    challenge: '장날에 창고의 짐과 장부가 맞지 않자',
    response: '짐꾼들은 그에게 빠진 거래를 함께 살펴 달라고 부탁했다',
    development: '짐꾼들의 부탁을 계기로 글과 셈을 더 익혀 창고 장부를 맡았다',
    later: '수해로 거래 기록이 젖자 함께 일하던 짐꾼들과 장부를 다시 만들어 거래를 이어 갔다',
    ending: '오랫동안 쓰던 장부를 후임에게 넘겼다',
    income: '장부 일을 하던 한 해의 품삯: 쌀 5섬',
    wealth: '생애 말의 재산: 쌀 3섬과 장부를 쓰던 도구',
    power: '관직은 없지만 나루의 짐꾼들이 거래 기록을 의지했다',
    friendPlace: '나루 창고 앞', friendProblem: '비에 젖은 거래 기록을 복원하는 일',
    friendFirst: '남은 장부에서 날짜와 물건을 읽어 냈고', friendSecond: '짐꾼들에게 거래 내용을 물어 빈칸을 채웠다',

  },
  {
    id: 'empire', label: '대한제국시대', description: '대한제국에서 태어나 시대의 변화를 겪는 이야기',
    birthYear: 1899, names: ['김서진', '이도윤', '박정희', '정은수', '최명수', '한영주'],
    region: '인쇄소가 있는 도시의 골목',
    environment: '인쇄소와 시장이 가까워 글과 인쇄물을 접할 수 있는 집',
    occupation: '인쇄소의 조판공',
    childhood: '인쇄소에서 심부름을 하며 글자와 활자를 익혔다',
    challenge: '인쇄할 원고에 빠진 글자가 발견되자',
    response: '인쇄소 사람들은 그에게 원고와 활자를 함께 살펴 달라고 부탁했다',
    development: '그 일을 계기로 조판을 배워 인쇄소에서 일했고, 식민지의 검열 아래에서도 허용된 생활 인쇄물을 만들었다',
    later: '일감과 규제가 바뀌는 가운데 이웃의 가게에 필요한 인쇄물을 만들어 생계를 이어 갔다',
    ending: '활자를 정리하는 법을 후배에게 전하고 인쇄소 일을 마쳤다',
    income: '조판공으로 일하던 한 해의 품삯: 120원',
    wealth: '생애 말의 재산: 생활 저축과 개인 작업 도구',
    power: '관직은 없지만 인쇄소 동료들이 조판을 의논했다',
    friendPlace: '인쇄소 골목', friendProblem: '비에 젖어 읽기 어려워진 가게 안내문을 다시 만드는 일',
    friendFirst: '남은 글자를 살펴 원고를 정리했고', friendSecond: '가게 사람에게 내용을 확인하고 인쇄물을 날랐다',

  },
  {
    id: 'colonial', label: '일제강점기', description: '식민지에서 태어나 광복을 맞는 이야기',
    birthYear: 1920, names: ['김영희', '이준호', '박순자', '정명호', '최옥희', '한동수'],
    region: '철도역 가까운 마을',
    environment: '역 주변의 운송과 시장 일로 생계를 잇는 집',
    occupation: '역 주변에서 물건을 나르는 일꾼',
    childhood: '가족과 역을 오가며 물건을 나르고 시장을 익혔다',
    challenge: '역에 도착한 짐의 주인을 찾기 어려워지자',
    response: '시장 사람들은 그에게 짐과 주인을 함께 확인해 달라고 부탁했다',
    development: '그 일을 계기로 역과 시장 사이에서 물건을 나르는 생업을 얻었다',
    later: '광복 뒤에도 식량과 일자리가 부족했지만 시장 사람들과 운송을 이어 갔다',
    ending: '오가던 길과 거래처를 후배에게 알려 주고 운송 일을 마쳤다',
    income: '운송 일을 하던 한 해의 품삯: 120원',
    wealth: '생애 말의 재산: 생활 저축과 운송에 쓰던 손수레',
    power: '공식 직책은 없지만 시장 사람들이 물건을 맡기며 의지했다',
    friendPlace: '역 앞 시장', friendProblem: '주인을 찾지 못한 짐을 돌려주는 일',
    friendFirst: '짐의 표식을 살펴 목록을 만들었고', friendSecond: '시장 사람들에게 주인을 물어 함께 짐을 옮겼다',

  },
  {
    id: 'present', label: '대한민국 현재', description: '2000년대에 태어나 가상의 미래를 살아가는 이야기',
    birthYear: 2003, names: ['김지호', '이서윤', '박하늘', '정지우', '최민서', '한도윤'],
    region: '대한민국의 시장 가까운 주택가',
    environment: '학교와 오래된 시장이 가까우며 이사와 재개발을 겪는 동네',
    occupation: '동네 이야기를 기록하는 영상 편집자',
    childhood: '학교에 다니며 가족이 일하는 시장에서 이웃을 만났다',
    challenge: '재개발을 앞둔 시장의 영상 촬영 명단을 받자',
    response: '시장 사람들은 그에게 동네의 모습을 함께 기록해 달라고 부탁했다',
    development: '그 부탁을 계기로 영상 편집을 배우고 시장 사람들의 이야기를 기록하는 일을 얻었다',
    later: '이사한 상인들과 다시 연락해 기록을 이어 가며 디지털 매체에 이야기를 보관했다',
    ending: '모아 둔 기록을 참여자와 가족에게 돌려주고 후배에게 작업을 넘겼다',
    income: '영상 기록 일을 하던 한 해의 수입: 3,000만 원',
    wealth: '생애 말의 재산: 저축 5,000만 원과 기록 장비',
    power: '공식 직책은 없지만 동네 사람들이 기록을 맡기며 의지했다',
    friendPlace: '시장 근처의 공동 작업 공간', friendProblem: '이사를 앞둔 이웃들의 이야기를 기록하는 일',
    friendFirst: '이웃을 만나 이야기를 듣고', friendSecond: '허락을 받아 기록을 정리하고 함께 전달했다',

  },
];

// 연표의 사건을 그대로 붙이는 대신, 각 시대에서 그 사건이 벌어진 자리를 보여 준다.
const NARRATIVE = {
  prehistoric: {
    childhood: '열두 살 무렵에는 물가를 오가며 먹을거리를 찾고, 그릇을 빚기 좋은 흙을 구별하는 법을 익혔다.',
    scene: '먹을거리를 담을 토기가 모자라자 마을에는 새 그릇이 필요해졌다.',
    response: '이를 지켜본 마을 사람들은 함께 흙을 고르고 그릇을 빚자고 청했다.',
    work: '함께 만든 그릇에 먹을거리를 나누어 담는 일이 이어졌다. 그 뒤로도 그들과 토기를 빚으며 공동체의 한 몫을 맡았다.',
    middle: '마흔다섯 무렵 물가에서 구할 먹을거리가 줄었다. 함께 일하던 사람들과 다른 물가로 옮겨 간 뒤에는 그곳에서 흙을 찾아 다시 그릇을 빚었다.',
    ending: '오래 쓰던 토기와 돌도구를 곁에 두고, 다음 사람들에게 그릇을 빚던 자리를 물려주었다.',
    friendFirst: '자신이 고른 흙으로 그릇을 만들 수 있음을 확인했고',
    friendSecond: '공동체에 필요한 그릇을 말리는 방법을 익혔다',
  },
  joseon: {
    childhood: '열두 살 무렵 부모를 따라 나루에 나가 짐을 날랐다. 품삯을 세는 법도 그곳에서 배웠다.',
    scene: '장날이 끝나 갈 무렵 창고에 남은 짐과 장부의 기록이 맞지 않았다.',
    response: '짐꾼들은 그 모습을 보고 빠진 거래를 함께 살펴 달라고 부탁했다.',
    work: '그 부탁을 받고 글과 셈을 더 익혔다. 나중에는 창고 장부를 맡아 짐꾼들이 거래를 확인할 수 있도록 기록을 남겼다.',
    middle: '마흔다섯 무렵 수해로 거래 기록이 젖었다. 함께 일하던 짐꾼들에게 지난 거래를 물어 장부를 다시 만들었고, 덕분에 나루의 거래도 이어졌다.',
    ending: '쌀과 장부를 쓰던 도구를 남긴 채, 오래 써 온 장부를 후임에게 넘겼다.',
    friendFirst: '남은 기록을 읽어 짐꾼들의 신뢰를 얻었고',
    friendSecond: '짐꾼들과 거래를 확인하며 나루 사람들을 알게 되었다',
  },
  empire: {
    childhood: '열두 살 무렵 인쇄소에서 심부름을 하며 글자와 활자가 어떻게 쓰이는지 배웠다.',
    scene: '일제강점기에 접어든 뒤 인쇄할 원고에서 빠진 글자가 발견됐다.',
    response: '인쇄소 사람들은 그에게 원고와 활자를 함께 살펴 달라고 부탁했다.',
    work: '이 일을 계기로 조판을 배워 인쇄소에서 일했다. 식민지의 검열 아래 만들 수 있는 생활 인쇄물을 골라 작업해야 했다.',
    middle: '마흔다섯 무렵에는 일감과 규제가 바뀌어도 이웃 가게에 필요한 인쇄물을 만들며 생계를 이어 갔다.',
    ending: '생활 저축과 개인 작업 도구를 남기고, 후배에게 활자를 정리하는 법을 전한 뒤 인쇄소 일을 마쳤다.',
    friendFirst: '젖은 안내문에서 원고를 되살리는 방법을 익혔고',
    friendSecond: '가게 사람에게 인쇄물을 건네며 시장 사람들과 안면을 익혔다',
  },
  colonial: {
    childhood: '열두 살 무렵 가족과 역을 오가며 물건을 날랐고, 시장 사람들이 일하는 모습도 익혔다.',
    scene: '역에 도착한 짐 가운데 주인을 찾기 어려운 것이 생겼다.',
    response: '이를 본 시장 사람들은 짐과 주인을 함께 확인해 달라고 부탁했다.',
    work: '그 일을 계기로 역과 시장 사이에서 물건을 나르는 생업을 얻었다. 스물다섯 살인 1945년 광복을 맞았지만, 식민 통치가 끝난 뒤에도 곧바로 생계가 나아지지는 않았다.',
    middle: '마흔다섯 무렵에도 식량과 일자리는 넉넉하지 않았다. 시장 사람들과 함께 물건을 나르며 생계를 이어 갔다.',
    ending: '생활 저축과 운송에 쓰던 손수레를 남기고, 다니던 길과 거래처를 후배에게 알려 준 뒤 일을 마쳤다.',
    friendFirst: '짐의 표식으로 주인을 찾는 실마리를 얻었고',
    friendSecond: '짐을 돌려주면서 주인과 직접 만났다',
  },
  present: {
    childhood: '열두 살 무렵 학교에 다니면서 가족이 일하는 시장에도 들렀다. 그곳에서 동네 이웃들의 얼굴을 익혔다.',
    scene: '스무 살에 재개발을 앞둔 시장의 영상 촬영 명단을 받았다.',
    response: '시장 사람들은 그에게 동네의 모습을 함께 기록해 달라고 부탁했다.',
    work: '그 부탁을 계기로 영상 편집을 배웠다. 시장 사람들의 이야기를 기록하는 일을 얻은 것은 그 뒤였다.',
    middle: '마흔다섯 무렵에는 이사한 상인들에게 다시 연락했다. 멀어진 사람들의 이야기도 이어서 듣고 디지털 매체에 보관했다.',
    ending: '저축과 기록 장비를 남기고, 모아 둔 기록을 참여자와 가족에게 돌려주었다. 작업은 후배에게 넘겼다.',
    friendFirst: '이웃이 기억하는 동네의 모습을 알게 되었고',
    friendSecond: '허락받은 기록을 정리해 이웃에게 돌려줄 수 있었다',
  },
};

export const ERAS = ERA_DATA.map(({ id, label, description }) => Object.freeze({ id, label, description }));
Object.freeze(ERAS);

function hash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  }
  return value >>> 0;
}

function getEra(eraId) {
  const era = ERA_DATA.find((item) => item.id === eraId);
  if (!era) throw new RangeError(`알 수 없는 시대: ${String(eraId)}`);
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

/** 같은 세 비율과 시대는 항상 같은 가상 인물을 만든다. */
export function createPerson(features, eraId) {
  if (!features || typeof features !== 'object' ||
      !['eyeRatio', 'mouthRatio', 'jawRatio'].every((key) =>
        typeof features[key] === 'number' && Number.isFinite(features[key]))) {
    throw new TypeError('eyeRatio, mouthRatio, jawRatio는 유한한 숫자여야 합니다.');
  }
  const era = getEra(eraId);
  // Round measurements before hashing so tiny detector fluctuations do not always change the story.
  const key = [features.eyeRatio, features.mouthRatio, features.jawRatio]
    .map((value) => value.toFixed(2)).join('|');
  const trait = TEMPERAMENTS[hash(`trait|${key}`) % TEMPERAMENTS.length];
  const seed = hash(`${era.id}|${key}`);
  const name = era.names[seed % era.names.length];
  const lifespan = 64 + (hash(`life|${seed}`) % 19);
  const iq = 85 + (hash(`iq|${seed}`) % 31);
  const romances = hash(`romance|${seed}`) % 3;
  const supported = hash(`parents|${seed}`) % 2 === 0;
  const frail = hash(`health|${seed}`) % 2 === 0;
  const parents = supported
    ? '부모가 생업을 가르치고 초년의 배움을 도왔다'
    : '부모도 생계가 빠듯해 일찍부터 집안일을 거들며 배웠다';
  const health = frail
    ? '중년에 몸이 약해져 일의 양을 줄였으며 말년까지 쉬는 시간을 지켰다'
    : '큰 병 없이 지냈고 중년 이후에도 쉬는 시간을 지키며 일했다';
  const relationship = romances === 0
    ? '연애 관계는 맺지 않았지만 함께 일한 이웃들과 교류를 이어 갔다.'
    : `살면서 연인 ${romances}명을 만났고, 그중 한 사람은 힘든 시기에 곁에서 일을 도왔다.`;
  const transitionAge = era.id === 'colonial' ? 25 : 30;
  const transition = era.id === 'colonial'
    ? '25세에 광복을 맞았다. 오랫동안 이어진 식민 통치는 끝났지만, 당장 생계가 나아지는 것은 아니었다.'
    : era.development + '.';
  const entries = [
    [0, '초년 · 태어남', `${era.region}에서 태어났다. ${parents}. ${era.environment}에서 자랐다.`],
    [12, '초년 · 배움', `${parents}. 그 과정에서 일찍 주변 일을 접했고, ${era.childhood}.`],
    [20, '청년 · 첫 선택', `${era.challenge} ${trait.name}이라는 기질대로 ${trait.action}. ${era.response}.`],
    [transitionAge, '청년 · 삶의 변화', era.id === 'colonial' ? `${era.development}. ${transition}` : transition],
    [45, '중년 · 이어지는 생업', `${era.later}. ${frail ? '몸이 약해져 일의 양을 줄이고 동료에게 일부를 맡겼다' : '쉬는 시간을 지키면서 동료들과 일을 나누었다'}. ${relationship}`],
    [lifespan, '말년 · 마지막', `${era.ending}. ${lifespan}세에 생을 마쳤다.`],
  ];
  const timeline = entries.map(([age, title, description]) => ({
    age, yearLabel: yearLabel(era, age), title, description,
  }));
  const narrative = NARRATIVE[era.id];
  const family = supported
    ? '부모는 생업을 가르치며 배움을 도왔다.'
    : '집안의 생계가 빠듯해 부모를 거들며 일찍부터 집안일을 배웠다.';
  const healthStory = frail
    ? '그 무렵 몸이 약해져 일의 일부를 동료에게 맡겼다. 말년까지 쉬는 시간을 지키며 남은 일을 이어 갔다.'
    : '큰 병 없이 지냈지만, 중년 이후에는 동료들과 일을 나누고 쉬는 시간도 지켰다.';
  const relationshipStory = romances === 0
    ? '연애 관계는 맺지 않았지만, 함께 일하던 이웃들과는 꾸준히 교류했다.'
    : `살면서 연인 ${romances}명을 만났다. 그중 한 사람은 힘든 시기에 곁에서 일을 도왔다.`;
  const story = [
    `이 이야기는 얼굴 특징으로 만든 가상 인물의 일대기다. ${yearLabel(era, 0)}, ${era.region}에서 한 아이가 태어났다. 그 아이의 이름은 ${name}이다. ${family} ${narrative.childhood}`,
    `${yearLabel(era, 20)}, 스무 살 무렵의 일이다. ${narrative.scene} 평소의 ${trait.name} 덕분에 ${trait.action}. ${narrative.response}`,
    `${yearLabel(era, transitionAge)}. ${narrative.work}`,
    `${yearLabel(era, 45)}. ${narrative.middle} ${healthStory}`,
    `${era.id === 'present' ? '가상 미래에서 돌아보면, ' : ''}${relationshipStory}`,
    `${yearLabel(era, lifespan)}. ${narrative.ending} ${lifespan}세에 생을 마쳤다.`,
  ];
  return {
    name, eraId: era.id, eraLabel: era.label, temperament: trait.name,
    occupation: era.occupation, lifespan, health, income: era.income, wealth: era.wealth,
    romances, iq, power: era.power, parents,
    environment: `${era.region} · ${era.environment}`,
    timeline,
    story,
  };
}

function topic(name) {
  const last = name.charCodeAt(name.length - 1);
  const hasFinalConsonant = last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
  return name + (hasFinalConsonant ? '은' : '는');
}

/** 같은 시대에 태어난 두 가상 인물의 공통 생애 안에 사건을 배치한다. */
export function createFriendStory(person, friend) {
  for (const participant of [person, friend]) {
    if (!participant || typeof participant !== 'object' ||
        typeof participant.name !== 'string' || !participant.name.trim() ||
        !Number.isInteger(participant.lifespan) || participant.lifespan < 19) {
      throw new TypeError('각 인물에 이름과 19 이상의 정수 수명이 필요합니다.');
    }
  }
  const era = getEra(person.eraId);
  if (friend.eraId !== era.id) throw new RangeError('친구 이야기는 같은 출생 시대의 인물만 만들 수 있습니다.');
  const meetingAge = Math.min(18, person.lifespan - 1, friend.lifespan - 1);
  const eventAge = meetingAge + 1;
  const first = person.name === friend.name ? `첫 번째 인물 ${person.name}` : person.name;
  const second = person.name === friend.name ? `두 번째 인물 ${friend.name}` : friend.name;
  const title = `${era.label} · 가상 인물 ${first} 그리고 ${second}의 이야기`;
  const meeting = `${yearLabel(era, meetingAge)}, 두 사람이 ${meetingAge}세일 때 ${era.friendPlace}에서 처음 만났다.`;
  const event = `${yearLabel(era, eventAge)}, 두 사람이 ${eventAge}세일 때 ${era.friendProblem}을 함께 겪었다. ${topic(first)} ${era.friendFirst} ${topic(second)} ${era.friendSecond}.`;
  const aftermath = `그날의 일을 통해 ${topic(first)} ${NARRATIVE[era.id].friendFirst} ${topic(second)} ${NARRATIVE[era.id].friendSecond}.`;
  return { title, meeting, event, aftermath, paragraphs: [meeting, event, aftermath] };
}
