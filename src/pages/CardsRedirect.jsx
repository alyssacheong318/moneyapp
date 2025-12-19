import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../hooks/usePersistentStore.jsx";

export default function CardsRedirect() {
  const navigate = useNavigate();
  const { state = {} } = useStore();
  const cards = Array.isArray(state.cards) ? state.cards : [];

  useEffect(() => {
    if (cards.length > 0) {
      navigate(`/cards/${cards[0].id}`, { replace: true });
    }
  }, [cards, navigate]);

  return null;
}
