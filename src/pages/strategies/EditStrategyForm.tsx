import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/api";
import { editStrategy } from "@/lib/strategy";

export default function EditStrategyForm({
  strategyId,
  name,
  description,
  visibility,
  status,
}: {
  strategyId: string;
  name: string;
  description: string | null;
  visibility: string;
  status: string;
}) {
  const queryClient = useQueryClient();

  const [nameValue, setNameValue] = useState(name);
  const [descriptionValue, setDescriptionValue] = useState(description ?? "");
  const [visibilityValue, setVisibilityValue] = useState(visibility);
  const [statusValue, setStatusValue] = useState(status);
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      editStrategy(strategyId, {
        name: nameValue.trim() || null,
        description: descriptionValue.trim() || null,
        visibility: visibilityValue || null,
        status: statusValue || null,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["strategy", strategyId] });
    },
    onError: (err) => {
      setError(err instanceof ApiError ? "수정에 실패했습니다." : "서버에 연결할 수 없습니다.");
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    mutation.mutate();
  }

  const pending = mutation.isPending;

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <input
        className="input"
        name="name"
        required
        value={nameValue}
        onChange={(e) => setNameValue(e.target.value)}
      />
      <input
        className="input"
        name="description"
        placeholder="설명 (선택)"
        value={descriptionValue}
        onChange={(e) => setDescriptionValue(e.target.value)}
      />
      <div className="grid grid-cols-2 gap-3">
        <select
          className="input"
          name="visibility"
          value={visibilityValue}
          onChange={(e) => setVisibilityValue(e.target.value)}
        >
          <option value="private">비공개</option>
          <option value="unlisted">링크 공유</option>
          <option value="public">공개</option>
        </select>
        <select
          className="input"
          name="status"
          value={statusValue}
          onChange={(e) => setStatusValue(e.target.value)}
        >
          <option value="draft">초안</option>
          <option value="active">활성</option>
          <option value="archived">보관</option>
        </select>
      </div>
      {error && <p className="text-sm text-down">{error}</p>}
      <button type="submit" disabled={pending} className="btn btn-ghost">
        {pending ? "저장 중…" : "정보 저장"}
      </button>
    </form>
  );
}
