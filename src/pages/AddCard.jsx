import { useState } from "react";
import { useStore } from "../hooks/usePersistentStore.jsx";
import { useNavigate, useLocation } from "react-router-dom";

import FormCard from "../components/form/FormCard.jsx";
import FormField from "../components/form/FormField.jsx";
import FormInput from "../components/form/FormInput.jsx";
import FormActions from "../components/form/FormActions.jsx";

export default function AddCardPage() {
  const { addCard } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [name, setName] = useState("");
  const [creditLimit, setCreditLimit] = useState("");
  const [closingDay, setClosingDay] = useState("");
  const [dueDay, setDueDay] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    addCard({
      id: crypto.randomUUID(),
      name: name.trim(),
      creditLimit: Number(creditLimit) || 0,
      closingDay: closingDay ? Number(closingDay) : null,
      dueDay: dueDay ? Number(dueDay) : null,
      note: "",
    });

    navigate(
      location?.state?.from === "installments"
        ? "/installments"
        : "/cards"
    );
  };

  return (
    <section className="space-y-6">
      <h2 className="text-xl font-semibold">新增信用卡</h2>

      <form onSubmit={handleSubmit}>
        <FormCard>
          <div className="space-y-6">
            <FormField label="卡片名稱">
              <FormInput
                placeholder="例如：國泰世華、玉山 U Bear"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>

            <FormField label="信用額度">
              <FormInput
                type="number"
                placeholder="例如：80000"
                value={creditLimit}
                onChange={(e) => setCreditLimit(e.target.value)}
              />
            </FormField>

            <div className="grid grid-cols-2 gap-4">
              <FormField label="結帳日（每月）">
                <FormInput
                  type="number"
                  min="1"
                  max="31"
                  value={closingDay}
                  onChange={(e) => setClosingDay(e.target.value)}
                />
              </FormField>

              <FormField label="繳費截止日（每月）">
                <FormInput
                  type="number"
                  min="1"
                  max="31"
                  value={dueDay}
                  onChange={(e) => setDueDay(e.target.value)}
                />
              </FormField>
            </div>

            <FormActions>
              <button
                type="submit"
                className="rounded-xl bg-cyan-600 px-6 py-2 text-white hover:bg-cyan-500"
              >
                新增信用卡
              </button>
            </FormActions>
          </div>
        </FormCard>
      </form>
    </section>
  );
}
