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

// 한 번만 읽으면 가는 글자(1과 소수점)를 놓치기 쉬워서, 글자의 크기와 폭을 바꿔 가며 다시 읽는다. [가로, 세로, 읽는 방식]
const WAYS = [[1.1, 0.7, '11'], [1.1, 0.7, '6'], [1, 1, '6'], [0.9, 0.6, '6'], [1.5, 1, '6']];
const resize = (bmp, x, y) => {
  const k = Math.min(1, 1170 / Math.min(bmp.width, bmp.height)), c = document.createElement('canvas'); // 화면이 큰 기기의 캡처는 보통 크기로 맞춘다
  c.width = Math.max(1, Math.round(bmp.width * k * x)); c.height = Math.max(1, Math.round(bmp.height * k * y));
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height); return c;
};

const attempt = ({ script, options }, bmp, tell, enough) => new Promise((ok, no) => {
  const texts = []; let worker = null, part = '프로그램', timer, ended = false;
  const end = (act, value) => { if (ended) return; ended = true; clearTimeout(timer); worker?.terminate(); act(value); };
  const fail = why => end(no, Object.assign(new Error(`${part}${why}`), { reading: part === '읽기' }));
  const alive = () => { clearTimeout(timer); if (!ended) timer = setTimeout(fail, QUIET, ' 시간 초과'); };
  (async () => {
    alive(); if (!window.Tesseract) await addScript(script);
    worker = await window.Tesseract.createWorker(['kor', 'eng'], 1, {
      ...options, errorHandler: () => fail(' 실패'), // 이것이 없으면 글자 자료를 못 받았을 때 끝없이 기다린다
      logger: m => { alive(); part = PART[m.status] || part; if (!ended) tell(part === '읽기' ? Math.min(.99, (texts.length + m.progress) / 3) : null); }, // 보통 두세 번 만에 끝난다
    });
    if (ended) return worker.terminate();
    part = '읽기'; alive(); tell(0);
    for (const [x, y, mode] of WAYS) {
      await worker.setParameters({ tessedit_pageseg_mode: mode });
      texts.push((await worker.recognize(resize(bmp, x, y))).data.text);
      if (ended || enough(texts)) break;
    }
    end(ok, texts);
  })().catch(() => fail(' 실패'));
});

// tell(진행률): 준비하는 동안은 null, 읽는 동안은 0~1. 실패하면 error.reading으로 내려받기 문제인지 읽기 문제인지 알린다
// enough(글들): 지금까지 읽은 것으로 충분한지. 읽은 글을 모두 돌려준다
export const readText = async (bmp, tell, enough) => {
  const why = []; let last;
  for (const s of SOURCES) try { return await attempt(s, bmp, tell, enough); } catch (e) { last = e; why.push(`${s.name} ${e.message}`); }
  throw Object.assign(new Error(why.join(', ')), { reading: last.reading });
};
