import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import Board from "../omok/Board";
import { BLACK } from "../omok/board";
import EnterForm from "../components/EnterForm";
import Nav from "../components/Nav";
import LiveMatch from "../match/LiveMatch";
import Seat from "../match/Seat";
import * as api from "../lib/api";
import { useRoom } from "../lib/useRoom";
import NotFound from "./NotFound";

const emptyBoard = <Board moves={[]} win={null} canPlay={false} myColor={BLACK} onPlace={() => {}} />;

function Header({ sub }) {
  return (
    <header>
      <Nav />
      <h1>오목</h1>
      {sub && <p className="sub">{sub}</p>}
    </header>
  );
}

// 초대 링크로 열리는 화면. 방에 들어온 사람이면 대국을, 아니면 초대장을 보여 줘요
export default function Room() {
  const { code } = useParams();
  const { user, loading } = useAuth();
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setInvite(await api.getInvite(code));
    } catch (caught) {
      setError(caught);
    }
  }, [code]);

  // 로그인한 사람이 바뀌면 내가 이 방 사람인지도 다시 물어봐요
  useEffect(() => {
    if (!loading) load();
  }, [load, loading, user?.id]);

  if (error?.status === 404) return <NotFound title="없는 방이에요" text="초대 링크가 잘리지 않았는지 확인해 주세요." />;
  if (error) {
    return (
      <main className="page">
        <Nav />
        <h1>방을 열지 못했어요</h1>
        <p className="sub">{error.message}</p>
        <div className="actions"><button type="button" onClick={load}>다시 시도</button></div>
      </main>
    );
  }
  if (!invite || loading) return null;
  if (user && invite.member) return <JoinedRoom key={`${code}-${user.id}`} code={code} onLeft={load} />;
  return <Invitation invite={invite} onJoined={load} />;
}

function Invitation({ invite, onJoined }) {
  const { user } = useAuth();
  const location = useLocation();
  const closed = invite.full ? "이미 두 사람이 들어온 방이에요." : invite.expired ? "하루가 지나 끝난 초대예요." : null;

  const join = async () => {
    await api.joinRoom(invite.code);
    await onJoined();
  };

  return (
    <main className="app room">
      {emptyBoard}
      <Header />
      <aside>
        <div className="result">
          {closed ? (
            <><p>{closed}</p><small>친구에게 새 링크를 부탁하거나 직접 방을 만들어 보세요.</small></>
          ) : (
            <><p>{invite.hostNickname} 님이 한 판 두자고 해요.</p><small>한 수에 60초, 다섯 알을 먼저 이으면 이겨요.</small></>
          )}
        </div>
        {closed
          ? <div className="actions"><Link className="button" to="/">라운지로 가기</Link></div>
          : <EnterForm button="들어가기" onEnter={join} />}
        {!user && (
          <p className="note">
            이미 가입했다면 <Link to="/login" state={{ from: location.pathname }}>로그인하고 들어가세요</Link>.
          </p>
        )}
      </aside>
    </main>
  );
}

function JoinedRoom({ code, onLeft }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const room = useRoom(code);
  const { view, online, error, setError } = room;

  const ready = async (value) => {
    setError("");
    try {
      await api.setReady(code, value);
    } catch (caught) {
      setError(caught.message);
    }
  };

  const leave = async () => {
    try {
      await api.leaveRoom(code);
      navigate("/");
    } catch (caught) {
      setError(caught.message);
      onLeft();
    }
  };

  if (!view) {
    return (
      <main className="app room">
        {emptyBoard}
        <Header />
        <aside><div className="result" aria-live="polite"><p>방에 들어가고 있어요.</p></div></aside>
      </main>
    );
  }

  const me = view.players.find((player) => player.me);
  const opponent = view.players.find((player) => !player.me);

  if (view.match) {
    return (
      <main className="app room">
        <LiveMatch room={room} me={me} opponent={opponent} guest={user.guest} onReady={ready} header={<Header />} />
      </main>
    );
  }

  return (
    <main className="app room">
      {emptyBoard}
      <Header sub="한 수에 60초, 다섯 알을 먼저 이으면 이겨요. 흑과 백은 시작할 때 무작위로 정해요." />
      <aside>
        <div className="players">
          <Seat name={`${me.nickname} (나)`} stone="any" note={me.ready ? "준비됐어요" : "아직 준비 전"} active={me.ready} />
          {opponent ? (
            <Seat name={opponent.nickname} stone="any" active={opponent.ready}
              note={!opponent.connected ? "자리를 비웠어요" : opponent.ready ? "준비됐어요" : "아직 준비 전"} />
          ) : (
            <Seat name="친구 자리" stone="none" note="아직 비어 있어요" />
          )}
        </div>
        <div className="result" aria-live="polite">
          {!online ? <p>다시 연결하고 있어요.</p>
            : error ? <p>{error}.</p>
              : !opponent ? <><p>친구에게 이 링크를 보내세요.</p><small>하루 동안 쓸 수 있어요. 이 화면을 열어 두면 친구가 들어올 때 바로 보여요.</small></>
                : me.ready ? <p>상대가 준비하면 바로 시작해요.</p>
                  : <p>{opponent.ready ? "상대는 준비됐어요. 준비를 누르면 시작해요." : "둘 다 준비를 누르면 시작해요."}</p>}
        </div>
        {!opponent && <InviteLink />}
        {opponent && (
          <div className="actions">
            <button type="button" className={me.ready ? "" : "primary"} disabled={!online} onClick={() => ready(!me.ready)}>
              {me.ready ? "준비 취소" : "준비"}
            </button>
            {!me.host && <button type="button" onClick={leave}>방 나가기</button>}
          </div>
        )}
      </aside>
    </main>
  );
}

function InviteLink() {
  const link = location.origin + location.pathname;
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false); // 복사를 막아 둔 브라우저에서는 칸에서 직접 복사할 수 있어요
    }
  };

  return (
    <div className="invite-link">
      <input readOnly value={link} aria-label="초대 링크" onFocus={(e) => e.target.select()} />
      <button type="button" onClick={copy}>{copied ? "복사했어요" : "링크 복사"}</button>
    </div>
  );
}
