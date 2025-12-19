
import { useState, useEffect } from "react";

const DEFAULT_CUTOFF_DAY = 25;

export function useBillingMonth(cutoffDay = DEFAULT_CUTOFF_DAY) {
  const today = new Date();

  const calcBillingMonth = (date) => {
    const y = date.getFullYear();
    const m = date.getMonth();
    const d = date.getDate();

    if (d > cutoffDay) {
      return new Date(y, m + 1, 1);
    }
    return new Date(y, m, 1);
  };

  const [billingMonth, setBillingMonth] = useState(() =>
    calcBillingMonth(today)
  );

  useEffect(() => {
    setBillingMonth(calcBillingMonth(today));
  }, [cutoffDay]);

  const goPrev = () => {
    setBillingMonth(prev =>
      new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
    );
  };

  const goNext = () => {
    setBillingMonth(prev =>
      new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
    );
  };

  return { billingMonth, goPrev, goNext };
}
