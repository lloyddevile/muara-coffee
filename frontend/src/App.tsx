import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtoStoreProvider } from './data/store'
import DemoPicker from './pages/proto/DemoPicker'
import OrderMenu from './pages/proto/order/OrderMenu'
import OrderReview from './pages/proto/order/OrderReview'
import CashierOrders from './pages/proto/cashier/CashierOrders'
import CashierHistory from './pages/proto/cashier/CashierHistory'
import CashierStock from './pages/proto/cashier/CashierStock'
import BaristaQueue from './pages/proto/barista/BaristaQueue'
import BaristaDone from './pages/proto/barista/BaristaDone'
import BaristaRecipes from './pages/proto/barista/BaristaRecipes'
import AdminDashboard from './pages/proto/admin/AdminDashboard'
import AdminMenu from './pages/proto/admin/AdminMenu'
import AdminTables from './pages/proto/admin/AdminTables'

export default function App() {
  return (
    <ProtoStoreProvider>
      <Routes>
        {/* Pilih demo 4 aktor */}
        <Route path="/" element={<DemoPicker />} />

        {/* Pelanggan */}
        <Route path="/order" element={<OrderMenu />} />
        <Route path="/order/review" element={<OrderReview />} />

        {/* Kasir */}
        <Route path="/cashier" element={<CashierOrders />} />
        <Route path="/cashier/history" element={<CashierHistory />} />
        <Route path="/cashier/stock" element={<CashierStock />} />

        {/* Barista */}
        <Route path="/barista" element={<BaristaQueue />} />
        <Route path="/barista/done" element={<BaristaDone />} />
        <Route path="/barista/recipes" element={<BaristaRecipes />} />

        {/* Owner / Admin */}
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/menu" element={<AdminMenu />} />
        <Route path="/admin/tables" element={<AdminTables />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ProtoStoreProvider>
  )
}
