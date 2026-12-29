import { NavLink, Outlet } from 'react-router-dom'
import AdminGuard from './AdminGuard'

export default function AdminLayout() {
  return (
    <AdminGuard>
      <section className="page-pad admin-shell">
        <header className="admin-shell__head">
          <h1>Admin</h1>
          <nav className="admin-shell__nav" aria-label="Admin">
            <NavLink to="/admin/apps" end>
              Apps
            </NavLink>
            <NavLink to="/admin/payments">Payments</NavLink>
          </nav>
        </header>
        <Outlet />
      </section>
    </AdminGuard>
  )
}