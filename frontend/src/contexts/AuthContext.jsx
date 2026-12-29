import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as api from "../lib/api";

const AuthContext = createContext(null);

// user: { id, guest, email, nickname }. 들어오지 않았으면 null
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const checkRef = useRef(0); // 늦게 온 옛날 답이 새 로그인을 덮지 않게 번호를 매겨요

  const changeUser = useCallback((next) => {
    checkRef.current += 1;
    setUser(next);
    setLoading(false);
    return next;
  }, []);

  const checkLogin = useCallback(async () => {
    checkRef.current += 1;
    const check = checkRef.current;
    try {
      const me = await api.getMe();
      if (check === checkRef.current) changeUser(me);
    } catch {
      if (check === checkRef.current) setLoading(false); // 서버가 잠깐 안 되는 것은 로그아웃이 아니에요
    }
  }, [changeUser]);

  useEffect(() => {
    checkLogin();
  }, [checkLogin]);

  const value = useMemo(() => ({
    user,
    loading,
    checkLogin,
    enterAsGuest: async (nickname) => changeUser(await api.enterAsGuest(nickname)),
    signup: async (form) => changeUser(await api.signup(form)),
    login: async (form) => changeUser(await api.login(form)),
    logout: async () => {
      await api.logout();
      changeUser(null);
    },
  }), [user, loading, checkLogin, changeUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
