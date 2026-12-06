export const MOTIFS = {
  'attention': { image: '사이의 여백', temperament: '빠진 자리가 마음에 남으면 다시 돌아가 확인한다.' },
  'connection': { image: '사이에 놓인 다리', temperament: '서로 닿지 않는 자리 사이에 먼저 다리를 놓는다.' },
  'listening': { image: '입가에 멈춘 말', temperament: '급히 답하기보다 상대의 말이 끝날 때까지 기다린다.' },
  'voice': { image: '멀리 가는 한마디', temperament: '다른 사람이 꺼내기 어려운 말을 때로 먼저 꺼낸다.' },
  'adaptation': { image: '굽이에서 돌아가는 길', temperament: '막힌 자리에서 작은 우회로를 찾아 다시 시도한다.' },
  'steadiness': { image: '끝까지 남는 윤곽', temperament: '쉬운 선택이 다가와도 자신이 맡은 일을 오래 붙든다.' },
};

// The anchors select literary images. They are not population norms.
const FEATURES = [
  { key: 'eyeRatio', label: '눈 사이 간격', anchor: 25, scale: 9, lower: 'connection', higher: 'attention' },
  { key: 'mouthRatio', label: '입 너비', anchor: 37, scale: 12, lower: 'listening', higher: 'voice' },
  { key: 'jawRatio', label: '턱 너비', anchor: 75, scale: 13, lower: 'adaptation', higher: 'steadiness' },
];

export function faceInspiration(ratios) {
  const observations = FEATURES.map(feature => {
    const ratio = ratios?.[feature.key];
    if (!Number.isFinite(ratio) || ratio <= 0) {
      throw new Error('얼굴 비율을 측정하지 못했습니다. 정면 사진으로 다시 시도해 주세요.');
    }
    const percent = Math.round(ratio * 100);
    return {
      label: feature.label,
      percent,
      motif: percent < feature.anchor ? feature.lower : feature.higher,
      distance: Math.abs(percent - feature.anchor) / feature.scale,
    };
  });
  const [eyes, mouth, jaw] = observations;
  const variation = (eyes.percent * 11 + mouth.percent * 17 + jaw.percent * 23) % 32;
  const [primary, secondary] = observations.sort((a, b) => b.distance - a.distance);
  return {
    cues: { primary: primary.motif, secondary: secondary.motif, variation },
    measurement: { label: primary.label, percent: primary.percent },
  };
}
