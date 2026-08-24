import { useEffect, useRef, useCallback, useState } from "react";
import { usePlanStore } from "../stores/planStore";
import { useUIStore } from "../stores/uiStore";

let lastLoadedDate: string | null = null;

export function usePlans() {
  const selectedDate = useUIStore((s) => s.selectedDate);
  const setLoading = useUIStore((s) => s.setLoading);
  const plans = usePlanStore((s) => s.plans);
  const loadPlans = usePlanStore((s) => s.loadPlans);
  const addPlan = usePlanStore((s) => s.addPlan);
  const togglePlan = usePlanStore((s) => s.togglePlan);
  const removePlan = usePlanStore((s) => s.removePlan);
  const editPlanContent = usePlanStore((s) => s.editPlanContent);
  const reorderPlan = usePlanStore((s) => s.reorderPlan);
  const loadedRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (lastLoadedDate === selectedDate && loadedRef.current) return;
    loadedRef.current = true;
    lastLoadedDate = selectedDate;
    setLoading(true);
    setError(null);
    loadPlans(selectedDate)
      .catch((err) => {
        setError(String(err));
        loadedRef.current = false;
      })
      .finally(() => setLoading(false));
  }, [selectedDate, loadPlans, setLoading, reloadToken]);

  const retry = useCallback(() => {
    setReloadToken((t) => t + 1);
  }, []);

  const dailyPlans = plans.filter((p) => p.is_daily);
  const datePlans = plans.filter((p) => !p.is_daily);

  const handleAddPlan = useCallback(
    async (content: string) => {
      return addPlan({ date: selectedDate, content });
    },
    [selectedDate, addPlan]
  );

  const handleAddDailyPlan = useCallback(
    async (content: string) => {
      return addPlan({ date: "daily", content, is_daily: true });
    },
    [addPlan]
  );

  return {
    plans,
    dailyPlans,
    datePlans,
    selectedDate,
    error,
    retry,
    addPlan: handleAddPlan,
    addDailyPlan: handleAddDailyPlan,
    togglePlan,
    removePlan,
    editPlanContent,
    reorderPlan,
  };
}
