import Navbar from '../components/Navbar'
import { getUser } from '../auth'
import './Dashboard.css'

function Dashboard() {
  const user = getUser()

  return (
    <div className="dashboard">
      <Navbar />

      <main className="dashboard-main">
        <section className="dashboard-welcome">
          <div>
            <h1>Welcome, {user.username}!</h1>
            <p>Signed in as {user.email}</p>
          </div>
          <span className={`role-badge ${user.is_admin ? 'role-badge--admin' : ''}`}>
            {user.is_admin ? 'Admin' : 'User'}
          </span>
        </section>

        <section className="dashboard-empty">
          <h2>Products coming soon</h2>
          <p>The store catalogue will appear here.</p>
        </section>
      </main>
    </div>
  )
}

export default Dashboard
