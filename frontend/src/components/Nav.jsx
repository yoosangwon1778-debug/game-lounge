import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function Nav() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const leave = async () => {
    try {
      await logout();
      navigate("/");
    } catch {
      // 서버에 닿지 못하면 로그인된 상태가 그대로 남아요
    }
  };

  return (
    <nav className="nav" aria-label="주요 메뉴">
      <NavLink to="/" end>라운지</NavLink>
      {user && <NavLink to="/me">내 전적</NavLink>}
      {!loading && (
        <span className="nav-user">
          {user && <span className="nav-name">{user.nickname}</span>}
          {user && !user.guest
            ? <button type="button" onClick={leave}>로그아웃</button>
            : <NavLink to="/login">로그인</NavLink>}
        </span>
      )}
    </nav>
  );
}
