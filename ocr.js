// 캡처의 글자 읽기. 프로그램은 이 앱의 ocr/ 폴더에서 받고, 안 되면 외부 서버(jsDelivr)에서 한 번 더 받아 본다.
const home = new URL('ocr', document.baseURI).href, cdn = 'https://cdn.jsdelivr.net/npm';
const SOURCES = [
  { name: '앱', script: `${home}/tesseract.min.js`, options: { workerPath: `${home}/worker.min.js`, corePath: home, langPath: home, workerBlobURL: false } },
  { name: '외부', script: `${cdn}/tesseract.js@5.1.1/dist/tesseract.min.js`, options: { cacheMethod: 'none' } },
];
const QUIET = 60000; // 이만큼 아무 진행이 없으면 멈춘 것으로 본다

const addScript = src => new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('프로그램')); }; document.head.append(s);
});
const PART = { 'loading tesseract core': '엔진', 'loading language traineddata': '글자 자료', 'recognizing text': '읽기' };

const attempt = ({ script, options }, image, tell) => new Promise((ok, no) => {
  let worker = null, part = '프로그램', timer, ended = false;
  const end = (act, value) => { if (ended) return; ended = true; clearTimeout(timer); worker?.terminate(); act(value); };
  const fail = why => end(no, Object.assign(new Error(`${part}${why}`), { reading: part === '읽기' }));
  const alive = () => { clearTimeout(timer); if (!ended) timer = setTimeout(fail, QUIET, ' 시간 초과'); };
  (async () => {
    alive(); if (!window.Tesseract) await addScript(script);
    worker = await window.Tesseract.createWorker(['kor', 'eng'], 1, {
      ...options, errorHandler: () => fail(' 실패'), // 이것이 없으면 글자 자료를 못 받았을 때 끝없이 기다린다
      logger: m => { alive(); part = PART[m.status] || part; if (!ended) tell(part === '읽기' ? m.progress : null); },
    });
    if (ended) return worker.terminate();
    part = '읽기'; alive(); tell(0);
    end(ok, (await worker.recognize(image)).data.text);
  })().catch(() => fail(' 실패'));
});

// tell(진행률): 준비하는 동안은 null, 읽는 동안은 0~1. 실패하면 error.reading으로 내려받기 문제인지 읽기 문제인지 알린다
export const readText = async (image, tell = () => {}) => {
  const why = []; let last;
  for (const s of SOURCES) try { return await attempt(s, image, tell); } catch (e) { last = e; why.push(`${s.name} ${e.message}`); }
  throw Object.assign(new Error(why.join(', ')), { reading: last.reading });
};
