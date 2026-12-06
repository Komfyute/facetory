import { ERAS, timelineDate } from '../public/js/eras.js';
import { MOTIFS } from '../public/js/face-inspiration.js';
import { selectReferences } from './era-references.js';

const string = { type: 'string' };
const integer = { type: 'integer' };
const array = items => ({ type: 'array', items });
const object = properties => ({
  type: 'object',
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});

const characterSchema = object({
  name: string, occupation: string, birthPlace: string, lastAge: integer,
  family: string, health: string, income: string, assets: string,
  romanceCount: integer, communityRole: string, fictionalIq: integer,
});

const chapterSchema = object({
  title: string, startAge: integer, endAge: integer, paragraphs: array(string),
});

const eventProperties = { age: integer, title: string, description: string };
const storyOpening = { title: string, character: characterSchema };
const lifeSchema = object({
  ...storyOpening,
  chapters: array(chapterSchema),
  timeline: array(object(eventProperties)),
  sourceIds: array(string),
});

const sharedLifeSchema = object({
  ...storyOpening,
  companion: characterSchema,
  chapters: array(chapterSchema),
  timeline: array(object({
    ...eventProperties,
    participants: array({ type: 'string', enum: ['character', 'companion'] }),
  })),
  sourceIds: array(string),
});

const COMMON_INSTRUCTIONS = `Facetory에 실을 한국어 역사 소설을 쓴다. 입력의 창작 단서는 카메라에서 얻은 형태에 붙인 문학적 비유이고, 주인공은 가상 인물이다.
누군가의 실제 성격, 지능, 건강, 수명, 도덕성을 얼굴로 판단하는 표현을 쓰지 않는다. 관상풍 단서는 서술자가 판정을 내리는 문장 대신 인물의 행동과 반복되는 이미지로 드러낸다.
입력의 사료 카드에서 evidence는 참고 사실이고 scene은 가능한 창작 소재다. 출처가 뒷받침하는 시기와 지역을 지킨다. 카드를 목록처럼 나열하거나 문구를 베끼지 말고, 배경이 행동에 영향을 주는 장면을 만든다. 사용한 사료의 id만 sourceIds에 작성한다.
출생연도가 있으면 사건 연도는 출생연도에 만 나이를 더한 값이다. 기준 연도 이후의 일은 가상 미래다. 선사시대는 상대 나이를 쓰고 당대에 없던 화폐, 관청, 기록 장부를 넣지 않는다.
담백한 한국어로 구체적인 행동과 사물, 서로 다른 이해관계, 끝까지 남은 결과를 보여준다. 영웅, 범죄자, 비극 등의 틀을 얼굴에 따른 필연으로 삼지 않는다. 대사와 등장인물은 새로 만든다.`;

const LIFE_RULES = `독립된 제목을 가진 3장짜리 소설을 완성한다. 본문만 공백 포함 2,500~3,200자를 목표로 하고, 각 장에 3~5개의 문단을 담는다. 장 제목에 장 번호를 넣지 않는다.
인물 설정의 건강, 재산, 수입, 영향력, 가족과 연애 수는 본문과 맞춘다. 재산과 수입에는 시대에 가능한 단위와 시점을 사용한다. fictionalIq는 소설 밖 인물 카드용 허구의 수치이며, 본문이나 연표에는 IQ를 언급하지 않는다.`;

const LIFE_INSTRUCTIONS = `입력의 motifs로 주인공 한 명의 삶을 쓴다.
1장은 초년의 장소, 배움과 중요한 관계를 장면으로 시작한다. 2장은 그 인물에게 선택지가 여럿인 갈등과 선택의 대가를 그린다. 3장은 앞의 선택이 수십 년 뒤 일과 관계에 남긴 결과를 따라간다. 끝에서 초반의 사물이나 행동이 새로운 의미로 돌아올 수 있다.
주된 창작 단서의 기질은 시대를 바꾸어도 이어진다. 보조 단서는 인물의 선택이 복잡해지게 사용한다. 인물의 이름, 직업, 환경, 관계, 결말은 선택한 시대 자료와 장면의 인과에 맞추어 구성한다.
연표는 4~7건이다. 0세 출생부터 마지막 나이까지 순서대로 적는다. 1장은 0세부터 시작하고 3장은 character.lastAge에 끝난다. 나이 범위가 거슬러 올라가지 않아야 한다. 연표는 본문에 나온 사건만 간결히 요약한다.`;

const SHARED_LIFE_INSTRUCTIONS = `입력의 motifs는 character, friendMotifs는 companion에 쓴다. 두 사람에게 서로 다른 이름을 붙이고, 두 이름을 이 한 편의 본문에서 각각 자연스럽게 사용한다. 주·보조 창작 단서는 각자의 선택과 습관으로 드러난다.
하나의 중심 사건을 정하고 두 삶을 세 장에 걸쳐 엮는다. 1장은 둘의 성장 배경이 첫 만남으로 이어지는 과정을 그린다. 2장은 한 사람의 선택이 다른 사람의 일과 관계를 바꾸고, 다른 사람이 내린 결정도 그에게 결과를 남기는 장면을 쓴다. 3장은 둘의 결정이 말년까지 어떤 영향을 남겼는지 같은 이야기 안에서 마무리한다. 먼저 생을 마친 사람은 그가 남긴 약속이나 기억을 통해 이야기에 이어질 수 있다.
두 인물은 같은 출생연도와 나이 기준을 공유한다. 1장은 0세부터 시작하고 3장은 둘 중 마지막으로 생을 마친 나이에 끝난다. 연표 4~7건에 출생, 두 사람이 살아서 함께 겪은 사건, 각 인물의 마지막 나이를 나이순으로 담는다. 나이가 같은 사건은 한 건으로 합칠 수 있다. participants에는 해당 사건에 살아서 직접 참여한 인물을 character 또는 companion으로 적는다.`;

function hasExactly(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function numberIn(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function textIn(value, max) {
  return typeof value === 'string' && value.trim().length > 0 &&
    value.length <= max && !/[\u0000-\u001f\u007f]/u.test(value);
}

function validCues(value) {
  return hasExactly(value, ['primary', 'secondary', 'variation']) &&
    typeof value.primary === 'string' && typeof value.secondary === 'string' &&
    Object.hasOwn(MOTIFS, value.primary) && Object.hasOwn(MOTIFS, value.secondary) &&
    value.primary !== value.secondary && numberIn(value.variation, 0, 31);
}

export function storyRequest(value) {
  const keys = ['mode', 'eraId', 'cues'];
  const hasFriend = value != null && Object.hasOwn(value, 'friendCues');
  if (hasFriend) keys.push('friendCues');
  if (!hasExactly(value, keys) || value.mode !== 'life' ||
      !validCues(value.cues) || (hasFriend && !validCues(value.friendCues))) return null;
  const era = ERAS.find(item => item.id === value.eraId);
  return era ? { ...value, era } : null;
}

function contextFor(cues) {
  return {
    primary: MOTIFS[cues.primary],
    secondary: MOTIFS[cues.secondary],
  };
}

export function storyPrompt(request, referenceYear) {
  const friendCues = request.friendCues;
  const variation = request.cues.variation + (friendCues?.variation ?? 0);
  const references = selectReferences(request.era.id, variation);
  const context = {
    era: request.era.label,
    birthYear: request.era.birthYear,
    referenceYear,
    motifs: contextFor(request.cues),
    references: references.map(({ id, period, place, evidence, scene }) => ({ id, period, place, evidence, scene })),
    ...(friendCues ? { friendMotifs: contextFor(friendCues) } : {}),
  };
  return {
    references,
    instructions: [COMMON_INSTRUCTIONS, LIFE_RULES, friendCues ? SHARED_LIFE_INSTRUCTIONS : LIFE_INSTRUCTIONS].join('\n\n'),
    input: JSON.stringify(context),
    format: {
      type: 'json_schema',
      name: friendCues ? 'facetory_shared_life_story' : 'facetory_life_story',
      strict: true,
      schema: friendCues ? sharedLifeSchema : lifeSchema,
    },
    maxOutputTokens: 5200,
  };
}

function validParagraphs(paragraphs) {
  return Array.isArray(paragraphs) && paragraphs.length >= 2 && paragraphs.length <= 7 &&
    paragraphs.every(paragraph => typeof paragraph === 'string' &&
      paragraph.trim().length >= 35 && paragraph.length <= 1600);
}

function validProfile(character) {
  const descriptions = ['family', 'health', 'income', 'assets', 'communityRole'];
  return character && textIn(character.name, 36) && textIn(character.occupation, 100) &&
    textIn(character.birthPlace, 100) && numberIn(character.lastAge, 1, 115) &&
    numberIn(character.romanceCount, 0, 50) && numberIn(character.fictionalIq, 40, 180) &&
    descriptions.every(key => textIn(character[key], 260));
}

function validChapters(chapters, lastAge) {
  return Array.isArray(chapters) && chapters.length === 3 &&
    chapters[0]?.startAge === 0 && chapters[2]?.endAge === lastAge &&
    chapters.every((chapter, i) => chapter && textIn(chapter.title, 100) &&
      numberIn(chapter.startAge, 0, lastAge) && numberIn(chapter.endAge, chapter.startAge, lastAge) &&
      (i === 0 || chapter.startAge >= chapters[i - 1].endAge) && validParagraphs(chapter.paragraphs));
}

function validTimeline(timeline, lastAge) {
  return Array.isArray(timeline) && timeline.length >= 4 && timeline.length <= 7 &&
    timeline[0]?.age === 0 && timeline.at(-1)?.age === lastAge &&
    timeline.every((event, i) => event && numberIn(event.age, 0, lastAge) &&
      (i === 0 || event.age > timeline[i - 1].age) &&
      textIn(event.title, 90) && textIn(event.description, 230));
}

function validSharedStory(timeline, prose, character, companion) {
  const roles = { character, companion };
  const participantsFit = timeline.every(({ age, participants }) =>
    Array.isArray(participants) && participants.length >= 1 && participants.length <= 2 &&
    new Set(participants).size === participants.length &&
    participants.every(role => typeof role === 'string' &&
      Object.hasOwn(roles, role) && age <= roles[role].lastAge));
  return participantsFit && timeline.some(event => event.age > 0 && event.participants.length === 2) &&
    Object.entries(roles).every(([role, person]) => prose.includes(person.name.trim()) &&
      timeline.some(event => event.age === person.lastAge && event.participants.includes(role)));
}

function sourcesFor(ids, references) {
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > references.length) return null;
  const sources = new Map();
  for (const id of ids) {
    const reference = references.find(item => item.id === id);
    if (!reference) return null;
    sources.set(reference.source.url, reference.source);
  }
  return [...sources.values()];
}

export function readStory(completion, request, referenceYear, references) {
  if (completion?.status !== 'completed' || !Array.isArray(completion.output)) return null;
  const messages = completion.output.filter(item => item.type === 'message');
  const outputText = messages.flatMap(item => Array.isArray(item.content) ? item.content : [])
    .filter(item => item.type === 'output_text' && typeof item.text === 'string')
    .map(item => item.text).join('');
  let result;
  try { result = JSON.parse(outputText); } catch { return null; }
  if (!result || !textIn(result.title, 100)) return null;
  const sources = sourcesFor(result.sourceIds, references);
  if (!sources) return null;
  const era = request.era;
  const character = result.character;
  const friendCues = request.friendCues;
  const companion = friendCues ? result.companion : null;
  if (!validProfile(character) || (friendCues &&
      (!validProfile(companion) || character.name.trim() === companion.name.trim()))) return null;
  const lastAge = Math.max(character.lastAge, companion?.lastAge ?? 0);
  if (!validChapters(result.chapters, lastAge) || !validTimeline(result.timeline, lastAge)) return null;
  const prose = result.chapters.flatMap(chapter => chapter.paragraphs).join('\n').trim();
  if (prose.length < 2200 || prose.length > 3700 ||
      (companion && !validSharedStory(result.timeline, prose, character, companion))) return null;

  return {
    title: result.title, character, eraId: era.id, eraLabel: era.label, storyLength: prose.length,
    chapters: result.chapters, sources,
    temperament: MOTIFS[request.cues.primary].temperament,
    motif: MOTIFS[request.cues.primary].image,
    ...(companion ? {
      companion,
      companionTemperament: MOTIFS[friendCues.primary].temperament,
      companionMotif: MOTIFS[friendCues.primary].image,
    } : {}),
    timeline: result.timeline.map(({ age, title, description, participants }) => ({
      age, title, description, ...timelineDate(era, age, referenceYear),
      ...(companion ? {
        participants: participants.map(role => role === 'character' ? character.name : companion.name),
      } : {}),
    })),
  };
}
