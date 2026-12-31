# 안장 위의 제왕
그대가 안장 위의 제왕인가? — 자전거 동호회 주간 기록 랭킹

`config.js`가 비어 있으면 **체험 모드**(이 기기에만 저장)로 동작합니다.

## 설정 순서
### 1. Supabase (데이터 저장)
1. https://supabase.com 에서 무료 가입 후 **New project** (지역은 Seoul 선택)
2. **Authentication → Sign In / Providers → Email**: **Confirm email 끄기**, 최소 비밀번호 6자
3. **SQL Editor**: `supabase/schema.sql` 전체를 붙여넣고, `'바꿔주세요'`를 초대코드로 바꾼 뒤 **Run**
   (초대코드는 여기에만 입력하고 GitHub에는 올리지 마세요)
4. **Project Settings → API Keys**: Project URL과 **publishable(anon) 키**를 `config.js`에 입력
   이어서 새 창에 `supabase/village.sql` 전체를 붙여넣고 **Run** (하트, 새 점수, 음악과 사진. 이미 쓰던 앱을 업데이트할 때는 이 파일만 실행)
5. 앱에서 본인 아이디로 가입한 뒤 SQL Editor에서 실행:
   `update public.profiles set is_admin = true where nickname = '내아이디';`

### 2. GitHub Pages (앱 공개)
저장소 **Settings → Pages → Deploy from a branch → main / (root)**

### 3. 캡처 자동 삭제
저장소 **Settings → Secrets and variables → Actions**에 `SUPABASE_URL`, `SUPABASE_SECRET_KEY`를 등록합니다.
**secret 키는 여기에만 넣고 파일에는 절대 적지 마세요.** 등록 후 **Actions** 탭에서 한 번 수동 실행해 확인합니다.

## 알아둘 점
- 캡처는 업로드 30일 후 매일 새벽 작업에서 삭제됩니다. 거리·고도 기록은 남습니다.
- 공개 저장소는 60일 동안 활동이 없으면 GitHub가 예약 작업을 멈춥니다. Actions 탭에서 다시 켜면 됩니다.
- Supabase 무료 프로젝트는 1주일 동안 사용이 거의 없으면 일시정지될 수 있습니다.
- 캡처 인식은 틀릴 수 있어 저장 전에 직접 확인합니다. 값 수정이 가능하므로 관리자가 캡처를 대조할 수 있습니다.

## 마을
로그인하면 자전거로 다니는 마을이 나옵니다. 방향키나 방향 버튼으로 움직이고, 건물을 누르면 알아서 달려갑니다.
인증센터(업로드) → 칭찬의 광장(하트) → 랭킹 확인소 → 관리자 숙소(관리자만)

- 점수 = 인증 30점 + 거리(km) + 획득고도(m)/20 + 좋아요 점수(준 하트 + 받은 하트)
- 하트는 이번 주에 인증한 회원에게 한 사람당 1개, 일주일에 10개까지 줄 수 있습니다.
- 2027년 1월 4일 주부터 적용합니다. 그 전 주는 인증 100점이고 하트는 점수에 들어가지 않습니다.
- 코드: `map.js`(지도와 길), `village.js`(그림과 움직임), `app.js`(화면)

## 관리자 기능
- **기록 다운로드**: 누적된 전체 기록과 회원별 합계를 `.xlsx`로 받습니다.
- **배경음악**: MP3·M4A를 올리고 앱에 나올 곡을 고릅니다. 허락받은 음악만 올려 주세요.
- **라이딩 사진**: 올린 사진이 지도 오른쪽 전광판에 나옵니다(최근 10장, 눌러서 전체 보기).
- **전체기록 초기화**: 확인 후 모든 기록과 캡처를 지웁니다. 되돌릴 수 없으며, 회원 계정은 남습니다.

## 시험
`npm test`
