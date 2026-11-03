import { useState, type FormEvent } from 'react';
import './App.css';

type Page = 'Dashboard' | 'Categories' | 'Manage Hymns';

type Category = {
  id: number;
  oromoName: string;
  amharicName: string;
  imagePath: string;
};

const initialCategories: Category[] = [
  {
    id: 1,
    oromoName: "Qulqulluu Gabri'eel",
    amharicName: 'ቅዱስ ገብርኤል',
    imagePath: 'assets/images/categories/st-gabriel.jpg',
  },
  {
    id: 2,
    oromoName: 'Qulqulleettii Maariyaam',
    amharicName: 'ቅድስት ማርያም',
    imagePath: 'assets/images/categories/st-mary.jpg',
  },
  {
    id: 3,
    oromoName: "Qulqulluu Mikaa'el",
    amharicName: 'ቅዱስ ሚካኤል',
    imagePath: 'assets/images/categories/st-michael.jpg',
  },
  {
    id: 4,
    oromoName: 'Qulqulloota Hunda',
    amharicName: 'ሁሉም ቅዱሳን',
    imagePath: 'assets/images/categories/all-saints.jpg',
  },
  {
    id: 5,
    oromoName: 'Gooftaa',
    amharicName: 'ጌታ',
    imagePath: 'assets/images/categories/the-lord.jpg',
  },
];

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

function generateImagePath(categoryName: string): string {
  const slug = categoryName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return `assets/images/categories/${slug || 'new-category'}.jpg`;
}

function App() {
  const [activePage, setActivePage] = useState<Page>('Dashboard');
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [showCategoryForm, setShowCategoryForm] = useState(false);

  const menuItems: { name: Page; icon: string }[] = [
    { name: 'Dashboard', icon: '▦' },
    { name: 'Categories', icon: '▤' },
    { name: 'Manage Hymns', icon: '♫' },
  ];

  function addCategory(names: { oromoName: string; amharicName: string }) {
    const newCategory: Category = {
      id: Date.now(),
      oromoName: names.oromoName,
      amharicName: names.amharicName,
      imagePath: generateImagePath(names.oromoName),
    };

    setCategories((previous) => [...previous, newCategory]);
    setShowCategoryForm(false);
  }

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
              onClick={() => {
                setActivePage(item.name);
                setShowCategoryForm(false);
              }}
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
            <h1>{showCategoryForm ? 'Add Category' : activePage}</h1>
          </div>
          <div className="topbar-right">
            <span className="admin-label">Admin Panel</span>
            <div className="top-avatar">A</div>
          </div>
        </header>

        {activePage === 'Dashboard' && <Dashboard />}

        {activePage === 'Categories' &&
          (showCategoryForm ? (
            <CategoryForm
              onSave={addCategory}
              onCancel={() => setShowCategoryForm(false)}
            />
          ) : (
            <Categories
              categories={categories}
              onAdd={() => setShowCategoryForm(true)}
            />
          ))}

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

function Categories({
  categories,
  onAdd,
}: {
  categories: Category[];
  onAdd: () => void;
}) {
  return (
    <section className="page-content">
      <div className="section-heading page-heading">
        <div>
          <h2>Hymn Categories</h2>
          <p>Organize hymns into their appropriate categories.</p>
        </div>
        <button className="primary-button" onClick={onAdd}>
          + Add Category
        </button>
      </div>

      <div className="category-grid">
        {categories.map((category) => (
          <div className="category-card" key={category.id}>
            <div className="category-icon">✦</div>
            <h3>{category.oromoName}</h3>
            <p>{category.amharicName}</p>
            <span className="category-image-path">{category.imagePath}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function CategoryForm({
  onSave,
  onCancel,
}: {
  onSave: (names: { oromoName: string; amharicName: string }) => void;
  onCancel: () => void;
}) {
  const [oromoName, setOromoName] = useState('');
  const [amharicName, setAmharicName] = useState('');
  const [error, setError] = useState('');

  const generatedImagePath = oromoName.trim()
    ? generateImagePath(oromoName)
    : 'Enter an Afaan Oromoo name to generate the image path';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!oromoName.trim() || !amharicName.trim()) {
      setError('Please enter both Afaan Oromoo and Amharic names.');
      return;
    }

    onSave({
      oromoName: oromoName.trim(),
      amharicName: amharicName.trim(),
    });
  }

  return (
    <section className="page-content">
      <div className="content-card category-form-card">
        <div className="section-heading">
          <div>
            <h2>New Category Information</h2>
            <p>Enter the category names in both supported languages.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="category-form">
          <label htmlFor="oromoName">Category name — Afaan Oromoo</label>
          <input
            id="oromoName"
            value={oromoName}
            onChange={(event) => setOromoName(event.target.value)}
            placeholder="Example: Qulqulluu Gabri'eel"
          />

          <label htmlFor="amharicName">Category name — Amharic</label>
          <input
            id="amharicName"
            value={amharicName}
            onChange={(event) => setAmharicName(event.target.value)}
            placeholder="ምሳሌ፡ ቅዱስ ገብርኤል"
          />

          <label>Automatically generated category image path</label>
          <div className="category-image-path">{generatedImagePath}</div>
          <p className="form-hint">
            The image path is generated automatically from the Afaan Oromoo
            category name. The corresponding image file must be added to the
            Flutter assets folder later.
          </p>

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onCancel}
            >
              Cancel
            </button>
            <button type="submit" className="primary-button">
              Save Category
            </button>
          </div>
        </form>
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
