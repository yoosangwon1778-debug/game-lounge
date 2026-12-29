const OFFLINE_MESSAGE = "서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요";
const FAILED_MESSAGE = "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요";
const TOO_MANY_MESSAGE = "너무 여러 번 시도했어요. 1분 뒤에 다시 해 주세요";

// fields: { email: "문구" }처럼 어느 칸이 틀렸는지. 칸과 상관없으면 비어 있어요
const createError = (message, status, fields = {}) =>
  Object.assign(new Error(message), { status, fields });

const getCsrfToken = () => {
  const cookie = document.cookie.split("; ").find((c) => c.startsWith("XSRF-TOKEN="));
  return cookie ? cookie.slice("XSRF-TOKEN=".length) : "";
};

const send = async (method, path, body) => {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (method !== "GET") headers["X-XSRF-TOKEN"] = getCsrfToken();
  let res;
  try {
    res = await fetch(path, { method, headers, body: body && JSON.stringify(body) });
  } catch {
    throw createError(OFFLINE_MESSAGE, 0);
  }
  if ([502, 503, 504].includes(res.status)) throw createError(OFFLINE_MESSAGE, res.status);
  return res;
};

const request = async (method, path, body) => {
  // 첫 POST 전에 CSRF 토큰 쿠키를 받아 둬요
  if (method !== "GET" && !getCsrfToken()) await send("GET", "/api/me");

  const res = await send(method, path, body);
  if (res.status === 204) return null;
  if (res.ok) return res.json();

  if (res.status === 429) throw createError(TOO_MANY_MESSAGE, 429);
  const answer = [400, 409].includes(res.status) ? await res.json().catch(() => ({})) : {};
  if (res.status === 409) throw createError(answer.message ?? FAILED_MESSAGE, 409);
  throw createError(FAILED_MESSAGE, res.status, answer);
};

export const getMe = async () => {
  try {
    return await request("GET", "/api/me");
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
};

export const enterAsGuest = (nickname) => request("POST", "/api/auth/guest", { nickname });
export const signup = (form) => request("POST", "/api/auth/signup", form);
export const login = (form) => request("POST", "/api/auth/login", form);
export const logout = () => request("POST", "/api/auth/logout");

export const createRoom = (game) => request("POST", "/api/rooms", { game });
export const getInvite = (code) => request("GET", `/api/rooms/${encodeURIComponent(code)}`);
export const joinRoom = (code) => request("POST", `/api/rooms/${encodeURIComponent(code)}/join`);
export const leaveRoom = (code) => request("POST", `/api/rooms/${encodeURIComponent(code)}/leave`);
export const setReady = (code, ready) =>
  request("POST", `/api/rooms/${encodeURIComponent(code)}/ready`, { ready });

export const getHistory = () => request("GET", "/api/me/matches");
export const getMatch = (id) => request("GET", `/api/matches/${encodeURIComponent(id)}`);
export const resign = (id) => request("POST", `/api/matches/${encodeURIComponent(id)}/resign`);
