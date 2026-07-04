import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/api";
import { addVersion } from "@/lib/strategy";

export default function AddVersionForm({
  strategyId,
  currentSource,
}: {
  strategyId: string;
  currentSource: string | null;
}) {
  const queryClient = useQueryClient();

  const [sourceCode, setSourceCode] = useState(currentSource ?? "");
  const [changelog, setChangelog] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      addVersion(strategyId, {
        source_code: sourceCode || null,
        changelog: changelog.trim() || null,
      }),
    onSuccess: () => {
      setChangelog("");
      void queryClient.invalidateQueries({ queryKey: ["strategy", strategyId] });
    },
    onError: (err) => {
      setError(err instanceof ApiError ? "새 버전 저장에 실패했습니다." : "서버에 연결할 수 없습니다.");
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
      <textarea
        className="input font-mono"
        name="source_code"
        rows={8}
        placeholder="# 전략 코드 (Python)"
        value={sourceCode}
        onChange={(e) => setSourceCode(e.target.value)}
      />
      <input
        className="input"
        name="changelog"
        placeholder="변경 사항 (선택)"
        value={changelog}
        onChange={(e) => setChangelog(e.target.value)}
      />
      {error && <p className="text-sm text-down">{error}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary">
        {pending ? "저장 중…" : "새 버전 저장"}
      </button>
    </form>
  );
}
