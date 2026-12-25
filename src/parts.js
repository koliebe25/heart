// 부위 이름·설명과 보기 모드. 문구를 바꾸려면 이 파일만 고치면 된다.
// blood: 'venous'(정맥혈) | 'arterial'(동맥혈)
export const PARTS = [
  { key: 'ra', group: '방', name: '우심방', blood: 'venous',
    role: '온몸을 돌고 온 피가 처음 도착하는 방이에요. 받은 피를 아래쪽 우심실로 내려보내요.' },
  { key: 'rv', group: '방', name: '우심실', blood: 'venous',
    role: '피를 가까운 폐로 밀어내는 방이에요. 폐는 바로 옆이라 벽이 비교적 얇아요.' },
  { key: 'la', group: '방', name: '좌심방', blood: 'arterial',
    role: '폐에서 산소를 가득 실은 피가 도착하는 방이에요. 받은 피를 좌심실로 내려보내요.' },
  { key: 'lv', group: '방', name: '좌심실', blood: 'arterial',
    role: '온몸으로 피를 힘껏 뿜어내는 방이에요. 가장 멀리 보내야 해서 벽이 제일 두꺼워요.' },
  { key: 'vc', group: '혈관', name: '대정맥', blood: 'venous',
    role: '온몸을 돌고 온 피를 우심방으로 데려오는 큰 혈관이에요. 위쪽(상대정맥)과 아래쪽(하대정맥) 두 갈래로 들어와요.' },
  { key: 'pa', group: '혈관', name: '폐동맥', blood: 'venous',
    role: '우심실에서 나온 피를 양쪽 폐로 보내는 혈관이에요.',
    note: '이름은 ‘동맥’이지만 정맥혈이 흘러요. 동맥은 심장에서 나가는 혈관이라는 뜻이에요.' },
  { key: 'pv', group: '혈관', name: '폐정맥', blood: 'arterial',
    role: '폐에서 산소를 받은 피를 좌심방으로 데려오는 혈관이에요. 보통 네 갈래예요.',
    note: '이름은 ‘정맥’이지만 동맥혈이 흘러요. 정맥은 심장으로 들어오는 혈관이라는 뜻이에요.' },
  { key: 'ao', group: '혈관', name: '대동맥', blood: 'arterial',
    role: '좌심실이 뿜어낸 피를 온몸으로 보내는, 우리 몸에서 가장 굵은 동맥이에요.' },
  { key: 'tv', group: '판막', name: '삼첨판', blood: 'venous', valve: 'av',
    role: '우심방과 우심실 사이의 문이에요. 우심실이 수축할 때 닫혀서 피가 거꾸로 가지 않게 막아요.' },
  { key: 'pvv', group: '판막', name: '폐동맥판', blood: 'venous', valve: 'sl',
    role: '우심실과 폐동맥 사이의 문이에요. 우심실이 수축할 때 열려 피를 폐로 내보내요.' },
  { key: 'mv', group: '판막', name: '승모판', blood: 'arterial', valve: 'av',
    role: '좌심방과 좌심실 사이의 문이에요. 두 장으로 되어 있어 이첨판이라고도 불러요.' },
  { key: 'aov', group: '판막', name: '대동맥판', blood: 'arterial', valve: 'sl',
    role: '좌심실과 대동맥 사이의 문이에요. 좌심실이 수축할 때 열려 피를 온몸으로 내보내요.' },
];

export const PART_ID = Object.fromEntries(PARTS.map((p, i) => [p.key, i]));

export const MODES = {
  all: {
    name: '전체 보기', parts: null,
    role: '심장은 펌프 두 개가 붙어 있는 모양이에요. 오른쪽은 폐로, 왼쪽은 온몸으로 피를 보내요.',
    route: ['대정맥', '우심방', '우심실', '폐동맥', '폐', '폐정맥', '좌심방', '좌심실', '대동맥'],
    split: 5, // 이 순서부터 동맥혈
  },
  systemic: {
    name: '체순환', parts: ['lv', 'aov', 'ao', 'vc', 'ra'],
    role: '온몸을 도는 큰 바퀴예요. 산소를 나눠 준 피는 정맥혈이 되어 심장으로 돌아와요.',
    route: ['좌심실', '대동맥', '온몸', '대정맥', '우심방'],
    flip: 3, // 이 순서부터 정맥혈
  },
  pulmonary: {
    name: '폐순환', parts: ['rv', 'pvv', 'pa', 'pv', 'la'],
    role: '폐를 다녀오는 작은 바퀴예요. 폐에서 산소를 받은 피는 동맥혈이 되어 돌아와요.',
    route: ['우심실', '폐동맥', '폐', '폐정맥', '좌심방'],
    split: 3,
  },
};
