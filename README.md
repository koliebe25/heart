# 3D 심장 박동과 혈류 시뮬레이터

`index.html`을 브라우저에서 열면 바로 실행됩니다. 설치도 인터넷도 필요 없습니다.

## 고치는 방법

- 설명 문구: `src/parts.js`
- 퀴즈 문제: `src/quiz.js`
- 심장 모양과 박동: `src/anatomy.js`
- 피의 흐름: `src/flow.js`
- 화면 디자인: `src/style.css`, `src/template.html`

수정한 뒤 `npm install`, `npm run build`를 실행하면 `index.html`이 다시 만들어집니다. `npm test`는 피가 벽이나 닫힌 판막을 통과하지 않는지, 퀴즈 채점이 맞는지 확인합니다.

수업용으로 단순화한 모형이며 진단에 쓰는 자료가 아닙니다. 3D 표현에는 [Three.js](https://threejs.org)(MIT)를 사용했습니다.
