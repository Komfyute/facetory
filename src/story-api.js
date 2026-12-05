import { readStory, storyPrompt, storyRequest } from './story-generation.js';

const REQUEST_BYTES = 4096;
const DEFAULT_MODEL = 'gpt-4.1-mini';
const OPENAI_RESPONSES_URL = 'https://api.openai.com/v1/responses';
const MAX_WAIT_MS = 90_000;

function json(data, status = 200, headers = {}) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

function problem(status, code, message, headers) {
  return json({ error: { code, message } }, status, headers);
}

async function smallJson(request) {
  if (Number(request.headers.get('Content-Length')) > REQUEST_BYTES) throw new RangeError();
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > REQUEST_BYTES) {
        await reader.cancel();
        throw new RangeError();
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

function currentYearInKorea() {
  return Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Seoul', year: 'numeric' }).format(new Date()));
}

export async function handleStoryRequest(request, env, send = fetch, referenceYear = currentYearInKorea()) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) {
    return problem(403, 'ORIGIN', 'Facetory 페이지에서 이야기를 만들어 주세요.');
  }
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return problem(415, 'CONTENT_TYPE', '시대와 얼굴 단서는 JSON으로 전송해야 합니다.');
  }

  let value;
  try {
    value = await smallJson(request);
  } catch (error) {
    if (error instanceof RangeError) return problem(413, 'REQUEST_SIZE', '이야기 요청이 너무 큽니다.');
    return problem(400, 'INVALID_JSON', '이야기 요청을 읽을 수 없습니다.');
  }
  const valid = storyRequest(value);
  if (!valid) return problem(400, 'INVALID_INPUT', '시대와 얼굴 단서를 다시 선택해 주세요.');

  const apiKey = env.OPENAI_API_KEY?.trim();
  if (!apiKey) return problem(503, 'NO_API_KEY', '서버에 OpenAI API 키가 설정되면 이야기를 만들 수 있어요.');
  const limit = env.STORY_RATE_LIMIT;
  if (limit) {
    try {
      const { success } = await limit.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'local' });
      if (!success) return problem(429, 'RATE_LIMIT', '이야기를 연달아 요청했어요. 잠시 뒤에 다시 시도해 주세요.', { 'Retry-After': '60' });
    } catch {
      return problem(503, 'RATE_LIMIT_UNAVAILABLE', '요청을 잠시 처리할 수 없어요. 다시 시도해 주세요.');
    }
  }

  const prompt = storyPrompt(valid, referenceYear);
  let upstream;
  try {
    upstream = await send(OPENAI_RESPONSES_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.OPENAI_MODEL?.trim() || DEFAULT_MODEL,
        store: false,
        instructions: prompt.instructions,
        input: prompt.input,
        text: { format: prompt.format },
        max_output_tokens: prompt.maxOutputTokens,
      }),
      signal: AbortSignal.timeout(MAX_WAIT_MS),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      return problem(504, 'TIMEOUT', '이야기를 쓰는 데 시간이 오래 걸렸어요. 다시 시도해 주세요.');
    }
    return problem(502, 'NETWORK', '이야기 생성 서버에 연결할 수 없어요. 잠시 뒤 다시 시도해 주세요.');
  }

  if (upstream.status === 429) {
    return problem(503, 'UPSTREAM_LIMIT', 'OpenAI의 사용 한도에 도달했어요. 크레딧이나 사용 한도를 확인해 주세요.');
  }
  if (upstream.status === 401 || upstream.status === 403 || upstream.status === 404) {
    return problem(503, 'UPSTREAM_ACCESS', '서버의 OpenAI 키 또는 모델 설정을 확인해 주세요.');
  }
  if (!upstream.ok) return problem(502, 'UPSTREAM_ERROR', '이야기 생성 요청에 실패했어요. 다시 시도해 주세요.');

  let story;
  try {
    story = readStory(await upstream.json(), valid, referenceYear, prompt.references);
  } catch {
    return problem(502, 'UNREADABLE_STORY', '이야기 응답을 읽지 못했어요. 다시 시도해 주세요.');
  }
  if (!story) return problem(502, 'INCOMPLETE_STORY', '이야기의 분량이나 연표가 맞지 않아요. 다시 시도해 주세요.');
  return json(story);
}
