export const ERAS = [
  { id: 'prehistoric', label: '선사시대', birthYear: null, description: '한반도 신석기 · 물가의 마을' },
  { id: 'joseon', label: '조선시대', birthYear: 1780, description: '조선 후기 · 장터와 나루' },
  { id: 'empire', label: '대한제국시대', birthYear: 1899, description: '1899년 출생 · 인쇄와 철도의 시대' },
  { id: 'colonial', label: '일제강점기', birthYear: 1920, description: '1920년 출생 · 식민 통치와 광복' },
  { id: 'present', label: '대한민국 현재', birthYear: 2003, description: '2003년 출생 · 도시와 가상 미래' },
];

export function timelineDate(era, age, referenceYear) {
  if (era.birthYear === null) return { year: null, label: `${age}세` };
  const year = era.birthYear + age;
  let period = '';
  if (year > referenceYear) period = ' · 가상 미래';
  else if (year === 1897) period = ' · 대한제국 수립';
  else if (year > 1897 && year < 1910) period = ' · 대한제국';
  else if (year === 1910) period = ' · 병합';
  else if (year > 1910 && year < 1945) period = ' · 일제강점기';
  else if (year === 1945) period = ' · 광복';
  else if (year > 1945 && year < 1948) period = ' · 광복 후';
  else if (year >= 1948 && era.birthYear < 1948) period = ' · 대한민국';
  return { year, label: `${age}세 · ${year}년${period}` };
}
