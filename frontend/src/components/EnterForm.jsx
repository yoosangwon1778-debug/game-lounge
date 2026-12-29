import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import Field from "./Field";

/**
 * 버튼 하나로 할 일을 해요. 아직 들어오지 않은 사람이면 닉네임을 먼저 받아 게스트로 들여보내요.
 * onEnter: 들어온 다음에 할 일
 */
export default function EnterForm({ button, onEnter }) {
  const { user, loading, enterAsGuest } = useAuth();
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (!user) await enterAsGuest(nickname);
      await onEnter();
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="enter" onSubmit={submit} noValidate>
      {!user && !loading && (
        <Field label="닉네임" name="nickname" autoComplete="nickname" maxLength={20}
          value={nickname} onChange={(e) => setNickname(e.target.value)} error={error?.fields?.nickname} />
      )}
      <div className="actions">
        <button type="submit" className="primary" disabled={busy || loading}>{button}</button>
      </div>
      {error && !error.fields?.nickname && <p className="field-error" role="alert">{error.message}</p>}
    </form>
  );
}
