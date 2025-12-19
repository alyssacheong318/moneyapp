
import { Routes, Route } from "react-router-dom";
import CardsLayout from "../pages/CardsLayout";
import CardsRedirect from "../pages/CardsRedirect";
import CardDetailPage from "../pages/CardDetailPage";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/cards" element={<CardsLayout />}>
        <Route index element={<CardsRedirect />} />
        <Route path=":cardId" element={<CardDetailPage />} />
      </Route>
    </Routes>
  );
}
