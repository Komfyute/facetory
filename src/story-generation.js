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

const lifeSchema = object({
  title: string,
  character: characterSchema,
  chapters: array(chapterSchema),
  timeline: array(object({ age: integer, title: string, description: string })),
  sourceIds: array(string),
});

const friendSchema = object({
  title: string, friendName: string, meetingAge: integer, paragraphs: array(string),
  sourceIds: array(string),
});

const COMMON_INSTRUCTIONS = `Facetory에 실을 한국어 역사 소설을 쓴다. 입력의 창작 단서는 카메라에서 얻은 형태에 붙인 문학적 비유이고, 주인공은 가상 인물이다.
누군가의 실제 성격, 지능, 건강, 수명, 도덕성을 얼굴로 판단하는 표현을 쓰지 않는다. 관상풍 단서는 서술자가 판정을 내리는 문장 대신 인물의 행동과 반복되는 이미지로 드러낸다.
입력의 사료 카드에서 evidence는 참고 사실이고 scene은 가능한 창작 소재다. 출처가 뒷받침하는 시기와 지역을 지킨다. 카드를 목록처럼 나열하거나 문구를 베끼지 말고, 배경이 행동에 영향을 주는 장면을 만든다. 사용한 사료의 id만 sourceIds에 작성한다.
출생연도가 있으면 사건 연도는 출생연도에 만 나이를 더한 값이다. 기준 연도 이후의 일은 가상 미래다. 선사시대는 상대 나이를 쓰고 당대에 없던 화폐, 관청, 기록 장부를 넣지 않는다.
담백한 한국어로 구체적인 행동과 사물, 서로 다른 이해관계, 끝까지 남은 결과를 보여준다. 영웅, 범죄자, 비극 등의 틀을 얼굴에 따른 필연으로 삼지 않는다. 대사와 등장인물은 새로 만든다.`;

const LIFE_INSTRUCTIONS = `독립된 제목을 가진 3장짜리 소설을 완성한다. 본문만 공백 포함 2,500~3,200자를 목표로 하고, 각 장에 3~5개의 문단을 담는다. 장 제목에 장 번호를 넣지 않는다.
1장은 초년의 장소, 배움과 중요한 관계를 장면으로 시작한다. 2장은 그 인물에게 선택지가 여럿인 갈등과 선택의 대가를 그린다. 3장은 앞의 선택이 수십 년 뒤 일과 관계에 남긴 결과를 따라간다. 끝에서 초반의 사물이나 행동이 새로운 의미로 돌아올 수 있다.
주된 창작 단서의 기질은 시대를 바꾸어도 이어진다. 보조 단서는 인물의 선택이 복잡해지게 사용한다. 인물의 이름, 직업, 환경, 관계, 결말은 선택한 시대 자료와 장면의 인과에 맞추어 구성한다.
연표는 4~7건이다. 0세 출생부터 마지막 나이까지 순서대로 적는다. 1장은 0세부터 시작하고 3장은 character.lastAge에 끝난다. 나이 범위가 거슬러 올라가지 않아야 한다. 연표는 본문에 나온 사건만 간결히 요약한다.
인물 설정의 건강, 재산, 수입, 영향력, 가족과 연애 수는 본문과 맞춘다. 재산과 수입에는 시대에 가능한 단위와 시점을 사용한다. fictionalIq는 소설 밖 인물 카드용 허구의 수치이며, 본문이나 연표에는 IQ를 언급하지 않는다.`;

const FRIEND_INSTRUCTIONS = `기존 일대기의 주인공과, 친구의 창작 단서를 지닌 새 가상 인물이 어디서 만나고 그 뒤에 무엇을 남겼는지 한국어 단편으로 쓴다.
주인공의 이름과 출생지, 직업, 주요 사건은 입력의 설정을 따른다. 친구에게 다른 이름을 붙인다. 두 사람은 같은 출생 시대에 속하고, 만난 나이는 주인공이 살아 있는 나이여야 한다.
어떤 계기로 만났고, 둘 사이의 결정이 누구에게 무엇을 돌려주거나 빼앗았는지 장면으로 보여준다. 본문은 650~1,050자, 3~5문단을 목표로 한다.`;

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

function validPersonContext(person) {
  return hasExactly(person, ['name', 'occupation', 'birthPlace', 'lastAge', 'events']) &&
    textIn(person.name, 36) && textIn(person.occupation, 100) && textIn(person.birthPlace, 100) &&
    numberIn(person.lastAge, 1, 115) && Array.isArray(person.events) && person.events.length <= 7 &&
    person.events.every(event => hasExactly(event, ['age', 'title']) &&
      numberIn(event.age, 0, person.lastAge) && textIn(event.title, 90));
}

export function storyRequest(value) {
  const isFriend = value?.mode === 'friend';
  const keys = ['mode', 'eraId', 'cues'];
  if (isFriend) keys.push('friendCues', 'person');
  if (!hasExactly(value, keys) || (!isFriend && value.mode !== 'life') || !validCues(value.cues)) return null;
  const era = ERAS.find(item => item.id === value.eraId);
  if (!era || (isFriend && (!validCues(value.friendCues) || !validPersonContext(value.person)))) return null;
  return { ...value, era };
}

function contextFor(cues) {
  return {
    primary: MOTIFS[cues.primary],
    secondary: MOTIFS[cues.secondary],
  };
}

export function storyPrompt(request, referenceYear) {
  const isFriend = request.mode === 'friend';
  const variation = request.cues.variation + (isFriend ? request.friendCues.variation : 0);
  const references = selectReferences(request.era.id, variation);
  const context = {
    era: request.era.label,
    birthYear: request.era.birthYear,
    referenceYear,
    motifs: contextFor(request.cues),
    references: references.map(({ id, period, place, evidence, scene }) => ({ id, period, place, evidence, scene })),
    ...(isFriend ? { friendMotifs: contextFor(request.friendCues), previousLife: request.person } : {}),
  };
  return {
    references,
    instructions: COMMON_INSTRUCTIONS + '\n\n' + (isFriend ? FRIEND_INSTRUCTIONS : LIFE_INSTRUCTIONS),
    input: JSON.stringify(context),
    format: {
      type: 'json_schema',
      name: isFriend ? 'facetory_friend_story' : 'facetory_life_story',
      strict: true,
      schema: isFriend ? friendSchema : lifeSchema,
    },
    maxOutputTokens: isFriend ? 1700 : 5200,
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

  if (request.mode === 'friend') {
    if (!textIn(result.friendName, 36) || result.friendName === request.person.name ||
        !numberIn(result.meetingAge, 0, request.person.lastAge) || !validParagraphs(result.paragraphs)) return null;
    const length = result.paragraphs.join('\n').trim().length;
    if (length < 480 || length > 1500) return null;
    return {
      title: result.title, friendName: result.friendName, paragraphs: result.paragraphs, sources,
      meeting: timelineDate(era, result.meetingAge, referenceYear).label,
    };
  }

  const profile = result.character;
  if (!validProfile(profile) || !validChapters(result.chapters, profile.lastAge) ||
      !validTimeline(result.timeline, profile.lastAge)) return null;
  const storyLength = result.chapters.flatMap(chapter => chapter.paragraphs).join('\n').trim().length;
  if (storyLength < 2200 || storyLength > 3700) return null;
  return {
    title: result.title, character: profile, eraId: era.id, eraLabel: era.label, storyLength,
    chapters: result.chapters, sources,
    temperament: MOTIFS[request.cues.primary].temperament,
    motif: MOTIFS[request.cues.primary].image,
    timeline: result.timeline.map(event => ({ ...event, ...timelineDate(era, event.age, referenceYear) })),
  };
}
