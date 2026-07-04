import { Routes, Route, Outlet } from 'react-router-dom'
import SiteHeader from '@/components/SiteHeader'
import { RequireAuth, RedirectIfAuthed } from '@/components/guards'

import Landing from '@/pages/Landing'
import Login from '@/pages/Login'
import Signup from '@/pages/Signup'
import Pricing from '@/pages/Pricing'
import Dashboard from '@/pages/Dashboard'
import Assets from '@/pages/Assets'
import StrategiesList from '@/pages/strategies/StrategiesList'
import StrategyDetail from '@/pages/strategies/StrategyDetail'
import TradingHome from '@/pages/trading/TradingHome'
import OrderPage from '@/pages/trading/OrderPage'
import AutoList from '@/pages/trading/AutoList'
import AutoDetail from '@/pages/trading/AutoDetail'
import KeysPage from '@/pages/trading/KeysPage'
import NotFound from '@/pages/NotFound'

function Layout() {
  return (
    <div className="flex min-h-screen flex-col antialiased">
      <SiteHeader />
      <div className="flex-1">
        <Outlet />
      </div>
      <footer className="mt-20 border-t border-line/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-8 text-xs text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <span className="font-medium text-ink-muted">
            Trade<span className="text-brand">Coin</span>
            <span className="ml-2 text-ink-faint">코인 자동매매 · 전략 마켓플레이스</span>
          </span>
          <span>⚠️ 투자 유의: 암호화폐 거래는 원금 손실 위험이 있습니다. 페이퍼 모드로 충분히 검증하세요.</span>
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* public */}
        <Route path="/" element={<Landing />} />
        <Route path="/pricing" element={<Pricing />} />

        {/* auth pages — redirect away if already signed in */}
        <Route element={<RedirectIfAuthed />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
        </Route>

        {/* protected */}
        <Route element={<RequireAuth />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/assets" element={<Assets />} />
          <Route path="/strategies" element={<StrategiesList />} />
          <Route path="/strategies/:id" element={<StrategyDetail />} />
          <Route path="/trading" element={<TradingHome />} />
          <Route path="/trading/order" element={<OrderPage />} />
          <Route path="/trading/auto" element={<AutoList />} />
          <Route path="/trading/auto/:id" element={<AutoDetail />} />
          <Route path="/trading/keys" element={<KeysPage />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
