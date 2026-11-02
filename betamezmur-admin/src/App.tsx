import { useState } from 'react';
import './App.css';

type Page = 'Dashboard' | 'Categories' | 'Manage Hymns';

const recentHymns = [
  {
    title: 'Mezmur 1',
    category: 'St. Gabriel',
    language: 'Afaan Oromoo',
    status: 'Published',
  },
  {
    title: 'Mezmur 2',
    category: 'St. Mary',
    language: 'Amharic',
    status: 'Published',
  },
  {
    title: 'Mezmur 3',
    category: 'St. Michael',
    language: 'Afaan Oromoo',
    status: 'Draft',
  },
  {
    title: 'Mezmur 4',
    category: 'All Saints',
    language: 'Amharic',
    status: 'Published',
  },
];

function App() {
  const [activePage, setActivePage] = useState<Page>('Dashboard');

  const menuItems: { name: Page; icon: string }[] = [
    { name: 'Dashboard', icon: '▦' },
    { name: 'Categories', icon: '▤' },
    { name: 'Manage Hymns', icon: '♫' },
  ];

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">B</div>
          <div>
            <h2>BetaMezmur</h2>
            <span>ADMIN PANEL</span>
          </div>
        </div>

        <div className="sidebar-label">MAIN MENU</div>

        <nav className="navigation">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${activePage === item.name ? 'active' : ''}`}
              onClick={() => setActivePage(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="admin-avatar">A</div>
          <div className="admin-details">
            <strong>Administrator</strong>
            <span>Content Manager</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">BetaMezmur / {activePage}</p>
            <h1>{activePage}</h1>
          </div>

          <div className="topbar-right">
            <span className="admin-label">Admin Panel</span>
            <div className="top-avatar">A</div>
          </div>
        </header>

        {activePage === 'Dashboard' && <Dashboard />}
        {activePage === 'Categories' && <Categories />}
        {activePage === 'Manage Hymns' && <ManageHymns />}
      </main>
    </div>
  );
}

function Dashboard() {
  return (
    <section className="page-content">
      <div className="welcome-section">
        <div>
          <h2>Welcome back, Administrator!</h2>
          <p>Manage your hymn collection and keep BetaMezmur updated.</p>
        </div>
        <div className="welcome-icon">♫</div>
      </div>

      <div className="stats-grid">
        <StatCard title="Total Categories" value="5" icon="▤" />
        <StatCard title="Total Hymns" value="120" icon="♫" />
        <StatCard title="Published Hymns" value="108" icon="✓" />
        <StatCard title="Draft Hymns" value="12" icon="✎" />
      </div>

      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>Recently Added Hymns</h2>
            <p>Review your latest hymn content.</p>
          </div>
          <button className="secondary-button">View all</button>
        </div>
        <HymnTable />
      </div>
    </section>
  );
}

function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <p>{title}</p>
      <h2>{value}</h2>
      <span>Collection overview</span>
    </div>
  );
}

function HymnTable() {
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Hymn title</th>
            <th>Category</th>
            <th>Language</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {recentHymns.map((hymn) => (
            <tr key={hymn.title}>
              <td>
                <strong>{hymn.title}</strong>
              </td>
              <td>{hymn.category}</td>
              <td>{hymn.language}</td>
              <td>
                <span className={`status ${hymn.status.toLowerCase()}`}>
                  {hymn.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Categories() {
  const categories = [
    'St. Gabriel',
    'St. Mary',
    'St. Michael',
    'All Saints',
    'The Lord',
  ];

  return (
    <section className="page-content">
      <div className="section-heading page-heading">
        <div>
          <h2>Hymn Categories</h2>
          <p>Organize hymns into their appropriate categories.</p>
        </div>
        <button className="primary-button">+ Add Category</button>
      </div>

      <div className="category-grid">
        {categories.map((category, index) => (
          <div className="category-card" key={category}>
            <div className="category-icon">✦</div>
            <h3>{category}</h3>
            <p>Category {index + 1}</p>
            <button className="text-button">Manage category →</button>
          </div>
        ))}
      </div>
    </section>
  );
}

function ManageHymns() {
  return (
    <section className="page-content">
      <div className="section-heading page-heading">
        <div>
          <h2>Manage Hymns</h2>
          <p>Add and organize written hymns by category and language.</p>
        </div>
        <button className="primary-button">+ Add New Hymn</button>
      </div>

      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>Hymn Collection</h2>
            <p>Your recently managed hymns.</p>
          </div>
        </div>
        <HymnTable />
      </div>
    </section>
  );
}

export default App;
