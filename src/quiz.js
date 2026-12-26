// 퀴즈 문제. 난이도마다 여러 문제 중 5개를 무작위로 낸다.
// answer 는 parts.js 의 key. 문제를 더하려면 한 줄만 추가하면 된다.
export const QUIZ_SIZE = 5;
export const LEVELS = {
  easy: { name: '쉬움', who: '초등학생에게 알맞아요', items: [
    { q: '온몸으로 피를 힘껏 뿜어내는 방은 어디일까요?', answer: 'lv', hint: '네 방 가운데 벽이 가장 두꺼워요.', why: '좌심실은 머리부터 발끝까지 피를 보내야 해서 힘이 가장 세요.' },
    { q: '온몸을 돌고 온 피가 가장 먼저 들어오는 방은 어디일까요?', answer: 'ra', hint: '대정맥과 바로 이어진 방이에요.', why: '온몸을 돌고 온 피는 대정맥을 지나 우심방으로 들어와요.' },
    { q: '피를 폐로 밀어 보내는 방은 어디일까요?', answer: 'rv', hint: '폐동맥과 이어진 방이에요.', why: '우심실이 오므라들면 피가 폐동맥을 지나 폐로 가요.' },
    { q: '폐에서 산소를 받은 피가 들어오는 방은 어디일까요?', answer: 'la', hint: '위쪽에 있고 빨간 피가 모이는 방이에요.', why: '산소를 받은 피는 폐정맥을 지나 좌심방으로 들어와요.' },
    { q: '우리 몸에서 가장 굵은 혈관은 무엇일까요?', answer: 'ao', hint: '좌심실에서 위로 나와 지팡이처럼 휘어져요.', why: '대동맥은 온몸으로 가는 피가 모두 지나는 길이라 아주 굵어요.' },
    { q: '온몸을 돌고 온 피가 심장으로 돌아오는 혈관은 무엇일까요?', answer: 'vc', hint: '우심방의 위와 아래에 이어진 파란 길이에요.', why: '대정맥은 위쪽과 아래쪽, 두 갈래로 우심방에 들어와요.' },
    { q: '산소를 받으러 폐로 가는 피는 어느 혈관을 지날까요?', answer: 'pa', hint: '우심실에서 나와 양쪽으로 갈라지는 파란 길이에요.', why: '폐동맥은 양쪽 폐로 갈라져서 피를 보내요.' },
    { q: '폐에서 산소를 받은 피는 어느 혈관으로 돌아올까요?', answer: 'pv', hint: '좌심방으로 들어오는 빨간 길이고 보통 네 갈래예요.', why: '폐정맥은 산소가 많은 피를 좌심방으로 데려와요.' },
  ] },
  hard: { name: '도전', who: '중학생에게 알맞아요', items: [
    { q: '이름은 ‘동맥’인데 정맥혈이 흐르는 혈관은 무엇일까요?', answer: 'pa', hint: '심장에서 나가지만 아직 산소를 받지 못한 피예요.', why: '폐동맥은 심장에서 나가므로 동맥이지만, 폐에 가기 전이라 정맥혈이 흘러요.' },
    { q: '이름은 ‘정맥’인데 동맥혈이 흐르는 혈관은 무엇일까요?', answer: 'pv', hint: '방금 산소를 받고 심장으로 들어오는 피예요.', why: '폐정맥은 심장으로 들어오므로 정맥이지만, 산소를 받은 뒤라 동맥혈이 흘러요.' },
    { q: '네 방 가운데 근육 벽이 가장 두꺼운 방은 어디일까요?', answer: 'lv', hint: '피를 가장 멀리 보내는 방이에요. 단면 보기로 비교해 보세요.', why: '좌심실은 온몸으로 피를 보내야 해서 가장 센 힘이 필요해요.' },
    { q: '체순환을 마친 피가 도착하는 방은 어디일까요?', answer: 'ra', hint: '좌심실, 대동맥, 온몸, 대정맥 다음이에요.', why: '체순환은 좌심실에서 시작해 우심방에서 끝나요.' },
    { q: '폐순환을 마친 피가 도착하는 방은 어디일까요?', answer: 'la', hint: '우심실, 폐동맥, 폐, 폐정맥 다음이에요.', why: '폐순환은 우심실에서 시작해 좌심방에서 끝나요.' },
    { q: '좌심실이 수축할 때 닫혀서 피가 좌심방으로 돌아가지 못하게 막는 판막은 무엇일까요?', answer: 'mv', hint: '좌심방과 좌심실 사이에 있고, 얇은 막이 두 장이에요.', why: '승모판(이첨판)이 닫히기 때문에 피가 대동맥 쪽으로만 나가요.' },
    { q: '우심방과 우심실 사이에 있는 판막은 무엇일까요?', answer: 'tv', hint: '얇은 막이 세 장이라 붙은 이름이에요.', why: '삼첨판의 ‘삼’은 막이 세 장이라는 뜻이에요.' },
    { q: '우심실이 수축할 때 열려서 피를 폐로 내보내는 판막은 무엇일까요?', answer: 'pvv', hint: '우심실과 폐동맥 사이에 있어요.', why: '우심실이 수축하면 폐동맥판은 열리고 삼첨판은 닫혀요.' },
    { q: '온몸으로 나간 피가 좌심실로 되돌아오지 못하게 막는 판막은 무엇일까요?', answer: 'aov', hint: '좌심실과 대동맥 사이에 있어요.', why: '좌심실이 다시 펴질 때 대동맥판이 닫혀 피가 거꾸로 흐르지 않아요.' },
  ] },
};

const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// 화면과 무관한 진행·채점 규칙
export class Quiz {
  constructor(level) {
    this.level = level;
    this.items = shuffle(LEVELS[level].items).slice(0, QUIZ_SIZE);
    this.index = 0;
    this.score = 0; // 한 번에 맞힌 수
    this.misses = 0;
    this.status = 'asking'; // asking | correct | revealed | done
    this.lastWrong = null;
  }
  get item() { return this.items[this.index]; }
  answer(key) {
    if (this.status !== 'asking') return;
    if (key === this.item.answer) {
      this.status = 'correct';
      if (this.misses === 0) this.score++;
      return;
    }
    this.misses++;
    this.lastWrong = key;
    if (this.misses >= 3) this.status = 'revealed';
  }
  next() {
    if (this.index === this.items.length - 1) { this.status = 'done'; return; }
    this.index++;
    this.misses = 0;
    this.lastWrong = null;
    this.status = 'asking';
  }
}
