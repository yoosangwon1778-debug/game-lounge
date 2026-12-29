// 서로 다른 브라우저 두 개로 초대부터 복기까지 진짜로 해 봐요.
// 서버와 화면을 켜 둔 상태에서 실행해요: npm test
import assert from "node:assert";
import { chromium } from "playwright";

const url = process.env.LOUNGE_URL ?? "http://localhost:5173";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });

// context가 다르면 쿠키가 나뉘어서 다른 사람이 돼요
const openPage = async () => (await browser.newContext()).newPage();
const button = (page, name) => page.getByRole("button", { name, exact: true });

// 판의 r행 c열 (0부터) 교차점을 눌러요. 숫자는 Board.jsx의 VIEW 808, PAD 44와 같아요
async function place(page, r, c) {
  const board = page.locator("svg.grid.playable"); // 내 차례가 될 때까지 기다려요
  await board.waitFor();
  const { width } = await board.boundingBox();
  const at = (i) => ((44 + (i * (808 - 88)) / 14) * width) / 808;
  await board.click({ position: { x: at(c), y: at(r) } });
}

async function waitForStones(pages, count) {
  for (const page of pages) {
    await page.waitForFunction((n) => document.querySelectorAll("svg.grid circle.stone").length === n, count);
  }
}

try {
  const host = await openPage();
  const visitor = await openPage();

  await host.goto(url);
  await host.getByLabel("닉네임").fill("방장");
  await button(host, "친구와 오목 두기").click();
  const link = await host.getByLabel("초대 링크").inputValue();

  await visitor.goto(link);
  await visitor.getByText("방장 님이 한 판 두자고 해요.").waitFor();
  await visitor.getByLabel("닉네임").fill("손님");
  await button(visitor, "들어가기").click();
  await button(visitor, "준비").click();
  await button(host, "준비").click();
  await button(host, "기권").waitFor();
  await button(visitor, "기권").waitFor();

  const hostIsBlack = (await host.title()).startsWith("내 차례");
  const [black, white] = hostIsBlack ? [host, visitor] : [visitor, host];
  const moves = [[7, 3], [8, 3], [7, 4], [8, 4], [7, 5], [8, 5], [7, 6], [8, 6], [7, 7]];
  for (const [i, [r, c]] of moves.entries()) {
    await place(i % 2 === 0 ? black : white, r, c);
    await waitForStones([host, visitor], i + 1);
    if (i === 3) await visitor.reload(); // 새로고침해도 이어져요
  }
  await black.getByText("이겼어요.").waitFor();
  await white.getByText("졌어요.").waitFor();

  await button(host, "한 판 더").click();
  await button(visitor, "한 판 더").click();
  await white.locator("svg.grid.playable").waitFor(); // 이번에는 백이던 사람이 먼저 둬요
  await button(host, "기권").click();
  await button(host, "기권하기").click();
  await visitor.getByText("상대가 기권했어요.").waitFor();

  await black.goto(`${url}/me`);
  await black.locator(".matches li").first().waitFor();
  assert.equal(await black.locator(".matches li").count(), 2);
  await black.locator(".matches a").last().click();
  await black.getByText("9수 중 9수째예요.").waitFor();
  console.log("통과: 초대, 대국, 새로고침, 한 판 더, 기권, 전적, 복기");
} finally {
  await browser.close();
}
