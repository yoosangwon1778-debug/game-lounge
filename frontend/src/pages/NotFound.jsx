import { Link } from "react-router-dom";
import Nav from "../components/Nav";

export default function NotFound({ title = "없는 주소예요", text = "주소가 맞는지 확인해 주세요." }) {
  return (
    <main className="page">
      <Nav />
      <h1>{title}</h1>
      <p className="sub">{text}</p>
      <div className="actions"><Link className="button" to="/">라운지로 가기</Link></div>
    </main>
  );
}
