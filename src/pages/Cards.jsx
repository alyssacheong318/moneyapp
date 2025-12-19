import React from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useStore } from "../hooks/usePersistentStore.jsx";

export default function CardsPage() {
  const navigate = useNavigate();
  const { state = {} } = useStore();
  const cards = state?.cards || [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4">
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="font-bold">信用卡管理</h2>
          <button
            className="px-3 py-1 rounded-lg bg-blue-600 text-white text-sm"
            onClick={() => navigate("/cards/add")}
          >
            新增卡片
          </button>
        </div>

        {cards.length === 0 && (
          <div className="text-sm text-gray-500">尚未新增信用卡</div>
        )}

        {cards.map((card) => (
          <div
            key={card.id}
            className="rounded-xl bg-white p-3 shadow cursor-pointer hover:bg-gray-50"
            onClick={() => navigate(`/cards/${card.id}`)}
            role="button"
          >
            <div className="font-medium">{card.name}</div>
            <div className="text-xs text-gray-500">
              額度：NT$ {Number(card.limit || card.creditLimit || 0).toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      <div className="md:col-span-2">
        <Outlet />
      </div>
    </div>
  );
}
