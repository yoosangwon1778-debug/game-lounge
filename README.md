# 게임 라운지

링크 하나로 친구를 불러 두는 실시간 오목. 가입하지 않아도 닉네임만으로 둘 수 있고, 가입하면 전적이 남아요.
컴퓨터와 하는 오목, 체스, 원카드, 블랙잭도 들어 있어요.

- 백엔드: Java 21, Spring Boot 4.2, Spring Data JPA, Spring Security, WebSocket(STOMP), MySQL 8.4, Flyway
- 프론트엔드: React 19, React Router, Vite

코드를 읽을 때는 [docs/코드-읽는-순서.md](docs/코드-읽는-순서.md)부터 보세요.

## 할 수 있는 것

- 초대 링크로 방을 열고, 둘 다 준비하면 시작해요. 한 판 더 두면 흑과 백이 바뀌어요.
- 한 수에 60초예요. 끊겨도 1분 안에 돌아오면 이어서 두고, 서버를 다시 켜도 두던 판이 남아요.
- 끝난 판은 전적에 남고 한 수씩 다시 볼 수 있어요. 게스트로 둔 판은 가입할 때 그대로 옮겨져요.

## 신경 쓴 것

- **판정은 서버가 해요.** 브라우저는 "여기에 두고 싶다"고만 보내고, 누구인지, 차례인지, 둘 수 있는 자리인지는 서버가 확인해요.
- **동시에 온 수는 하나만 받아요.** 판을 `SELECT ... FOR UPDATE`로 잠그고, `(판 번호, 수 번호)`를 기본 키로 둬서 DB도 한 번 더 막아요.
- **저장한 뒤에 알려요.** 커밋이 끝난 다음에만 두 사람에게 새 판을 보내요.
- **수순만 저장해요.** 판은 수순을 처음부터 다시 두어 만들어요. 그래서 재접속, 서버 재시작, 복기가 모두 같은 코드예요.
- **실시간 연결도 검사해요.** 로그인한 사람만, 같은 주소에서만 연결되고, 다른 사람의 알림을 엿보거나 서버인 척 보낼 수 없어요.

## 내 컴퓨터에서 켜기

Java 21, Node 22, Docker가 있어야 해요.

```bash
# 1. MySQL (처음 한 번만 .env를 만들어 비밀번호를 정해요)
cp .env.example .env
docker compose up -d

# 2. 백엔드. .env에 정한 비밀번호를 그대로 적어요
cd backend
LOUNGE_DB_PASSWORD=정한비밀번호 ./gradlew bootRun

# 3. 프론트엔드 (다른 터미널)
cd frontend
npm install
npm run dev
```

http://localhost:5173 을 열어요. 혼자 시험할 때는 한쪽을 시크릿 창으로 열면 두 사람이 돼요.

Windows PowerShell에서는 2번을 이렇게 써요.

```powershell
$env:LOUNGE_DB_PASSWORD="정한비밀번호"; .\gradlew.bat bootRun
```

`.env`에서 포트를 바꿨다면 `LOUNGE_DB_URL=jdbc:mysql://localhost:바꾼포트/gamelounge`도 함께 넣어요.

## 테스트

```bash
cd backend && LOUNGE_DB_PASSWORD=정한비밀번호 ./gradlew test   # 진짜 MySQL(gamelounge_test)로 돌아요
cd e2e && npm install && npx playwright install chromium && npm test   # 서버와 화면을 켜 둔 채로
```

## 배포

`Dockerfile`이 화면과 서버를 이미지 하나로 묶어요. MySQL 8.4와 아래 환경 변수가 필요해요.

| 이름 | 값 |
| --- | --- |
| `LOUNGE_DB_URL` | `jdbc:mysql://주소:포트/DB이름` |
| `LOUNGE_DB_USER`, `LOUNGE_DB_PASSWORD` | DB 계정 |
| `LOUNGE_SECURE_COOKIE` | `true` (HTTPS에서만 쿠키를 보내요) |
| `LOUNGE_FORWARD_HEADERS` | `native` (배포 서비스의 프록시 뒤에 있을 때만) |

누가 연결돼 있는지는 서버 메모리에 있어서 **서버는 한 대로** 켜야 해요.

## 아직 없는 것

- 체스와 끝말잇기 대전. 규칙은 `GameRule`을 구현해서 더해요.
- 비밀번호 찾기, 이메일 인증, 모르는 사람과 자동으로 만나기, 채팅
- 오래된 게스트 계정과 방을 지우는 일
