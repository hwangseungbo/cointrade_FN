import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { addKey } from '@/lib/exchange'

export default function AddKeyForm() {
  const queryClient = useQueryClient()
  const [exchange, setExchange] = useState('upbit')
  const [label, setLabel] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [apiSecret, setApiSecret] = useState('')
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () => addKey({ exchange, label, api_key: apiKey, api_secret: apiSecret }),
    onSuccess: () => {
      setError(null)
      setLabel('')
      setApiKey('')
      setApiSecret('')
      void queryClient.invalidateQueries({ queryKey: ['exchange-keys'] })
    },
    onError: (e) => setError(e.message),
  })
  const pending = mutation.isPending

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    mutation.mutate()
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <select
          name="exchange"
          className="input"
          value={exchange}
          onChange={(e) => setExchange(e.target.value)}
        >
          <option value="upbit">업비트 (Upbit)</option>
          <option value="bithumb">빗썸 (Bithumb)</option>
        </select>
        <input
          className="input"
          name="label"
          placeholder="라벨 (예: main)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
      </div>
      <input
        className="input"
        name="api_key"
        placeholder="API Key"
        required
        autoComplete="off"
        value={apiKey}
        onChange={(e) => setApiKey(e.target.value)}
      />
      <input
        className="input"
        name="api_secret"
        type="password"
        placeholder="API Secret"
        required
        autoComplete="off"
        value={apiSecret}
        onChange={(e) => setApiSecret(e.target.value)}
      />
      {error && <p className="text-sm text-down">{error}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary">
        {pending ? '등록 중…' : '키 등록'}
      </button>
    </form>
  )
}
