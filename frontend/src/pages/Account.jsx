import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import Field from "../components/Field";
import Nav from "../components/Nav";

// 보내는 동안 버튼을 막고, 틀린 칸의 문구를 나눠 줘요
function useSubmit(action) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action(Object.fromEntries(new FormData(e.currentTarget)));
      navigate(location.state?.from ?? "/", { replace: true });
    } catch (caught) {
      setError(caught);
      setBusy(false);
    }
  };

  const fields = error?.fields ?? {};
  const message = error && Object.keys(fields).length === 0 ? error.message : "";
  return { submit, busy, fields, message };
}

export function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const { submit, busy, fields, message } = useSubmit(login);
  return (
    <main className="page narrow">
      <Nav />
      <h1>로그인</h1>
      {user?.guest && <p className="sub">게스트로 둔 판은 로그인한 계정으로 옮겨져요.</p>}
      <form className="account" onSubmit={submit} noValidate>
        <Field label="이메일" name="email" type="email" autoComplete="email" error={fields.email} />
        <Field label="비밀번호" name="password" type="password" autoComplete="current-password" error={fields.password} />
        {message && <p className="field-error" role="alert">{message}</p>}
        <div className="actions"><button type="submit" className="primary" disabled={busy}>로그인</button></div>
      </form>
      <p className="note">처음이라면 <Link to="/signup" state={location.state}>가입하기</Link></p>
    </main>
  );
}

export function Signup() {
  const { user, signup } = useAuth();
  const location = useLocation();
  const { submit, busy, fields, message } = useSubmit(signup);
  return (
    <main className="page narrow">
      <Nav />
      <h1>가입하기</h1>
      <p className="sub">{user?.guest ? "게스트로 둔 판이 새 계정에 그대로 남아요." : "가입하면 내가 둔 판이 모두 남아요."}</p>
      <form className="account" onSubmit={submit} noValidate>
        <Field label="이메일" name="email" type="email" autoComplete="email" error={fields.email} />
        <Field label="비밀번호 (8자 이상)" name="password" type="password" autoComplete="new-password" error={fields.password} />
        <Field label="닉네임" name="nickname" autoComplete="nickname" maxLength={20}
          defaultValue={user?.guest ? user.nickname : ""} error={fields.nickname} />
        {message && <p className="field-error" role="alert">{message}</p>}
        <div className="actions"><button type="submit" className="primary" disabled={busy}>가입하기</button></div>
      </form>
      <p className="note">이미 계정이 있다면 <Link to="/login" state={location.state}>로그인</Link></p>
    </main>
  );
}
