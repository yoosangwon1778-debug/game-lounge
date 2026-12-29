import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import Lounge from "./pages/Lounge";
import Room from "./pages/Room";
import Me from "./pages/Me";
import Review from "./pages/Review";
import { Login, Signup } from "./pages/Account";
import NotFound from "./pages/NotFound";

// 연습 게임 네 개는 크기가 커서, 들어갈 때 따로 내려받아요
const Practice = lazy(() => import("./pages/Practice"));

export default function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<Lounge />} />
        <Route path="/r/:code" element={<Room />} />
        <Route path="/me" element={<Me />} />
        <Route path="/matches/:id" element={<Review />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/practice/:game" element={<Practice />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
