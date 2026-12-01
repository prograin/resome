import { useActionState } from "react";
import { Button } from "../../components/ui/button";
import { FormFeedback } from "../students/form-feedback";
import { adminCopy } from "./copy";
import { setRankingVisibility } from "./ranking-visibility-actions";

export function RankingVisibility({ visible, locale }) {
  const [status, action, pending] = useActionState(setRankingVisibility, null);
  const fa = locale === "fa";
  const label = fa ? "نمایش رتبه‌ها برای شاگردان" : "Show rankings to students";
  return (
    <form action={action} className="student-progress__card student-progress__header">
      <span>{label}</span>
      <input type="hidden" name="visible" value={String(!visible)} />
      <Button
        type="submit"
        variant="soft"
        role="switch"
        aria-checked={visible}
        aria-label={label}
        disabled={pending}
      >
        {visible ? (fa ? "روشن" : "On") : fa ? "خاموش" : "Off"}
      </Button>
      <FormFeedback status={status} copy={adminCopy[locale]} hideSaved />
    </form>
  );
}
