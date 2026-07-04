import { apiFetch } from '@/lib/api'

export type Plan = {
  id: string
  code: string
  name: string
  price_amount: string
  currency: string
  billing_interval: string
  features: Record<string, unknown>
  is_active: boolean
}

export type Subscription = {
  id: string
  status: string
  current_period_start: string | null
  current_period_end: string | null
  cancel_at_period_end: boolean
  created_at: string
  plan: Plan
}

export async function getPlans(): Promise<Plan[]> {
  try {
    return await apiFetch<Plan[]>('/plans', { auth: false })
  } catch {
    return []
  }
}

/** The current user's active subscription, or null (also null when logged out). */
export async function getMySubscription(): Promise<Subscription | null> {
  try {
    return await apiFetch<Subscription | null>('/subscriptions/me')
  } catch {
    return null
  }
}

export async function subscribe(planCode: string): Promise<void> {
  await apiFetch('/subscriptions', {
    method: 'POST',
    json: { plan_code: planCode },
  })
}

export async function cancelSubscription(): Promise<void> {
  await apiFetch('/subscriptions/cancel', { method: 'POST' })
}

export async function resumeSubscription(): Promise<void> {
  await apiFetch('/subscriptions/resume', { method: 'POST' })
}
