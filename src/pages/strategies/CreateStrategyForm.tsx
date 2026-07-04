import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/api";
import { createStrategy } from "@/lib/strategy";

export default function CreateStrategyForm() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [kind, setKind] = useState("code");
  const [visibility, setVisibility] = useState("private");
  const [sourceCode, setSourceCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: createStrategy,
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ["strategies"] });
      navigate(`/strategies/${created.id}`);
    },
    onError: (err) => {
      setError(err instanceof ApiError ? "전략 생성에 실패했습니다." : "서버에 연결할 수 없습니다.");
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("이름을 입력하세요.");
      return;
    }
    mutation.mutate({
      name: trimmedName,
      description: description.trim() || null,
      kind,
      visibility,
      source_code: sourceCode || null,
    });
  }

  const pending = mutation.isPending;

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <input
        className="input"
        name="name"
        placeholder="전략 이름"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input
        className="input"
        name="description"
        placeholder="설명 (선택)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <div className="grid grid-cols-2 gap-3">
        <select
          className="input"
          name="kind"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          <option value="code">코드</option>
          <option value="visual">비주얼</option>
        </select>
        <select
          className="input"
          name="visibility"
          value={visibility}
          onChange={(e) => setVisibility(e.target.value)}
        >
          <option value="private">비공개</option>
          <option value="unlisted">링크 공유</option>
          <option value="public">공개</option>
        </select>
      </div>
      <textarea
        className="input font-mono"
        name="source_code"
        placeholder="# 전략 코드 (Python)"
        rows={6}
        value={sourceCode}
        onChange={(e) => setSourceCode(e.target.value)}
      />
      {error && <p className="text-sm text-down">{error}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary">
        {pending ? "생성 중…" : "전략 생성"}
      </button>
    </form>
  );
}
