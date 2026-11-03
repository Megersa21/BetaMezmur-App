import { useState, type FormEvent } from 'react';
import RichTextEditor from './components/RichTextEditor';
import './App.css';

type Role = 'Super Admin' | 'Language Admin' | 'Minor Admin';
type Language = 'Amharic' | 'Afaan Oromoo';
type HymnStatus = 'Draft' | 'Pending Approval' | 'Published';

type Page =
  | 'Dashboard'
  | 'Categories'
  | 'Manage Hymns'
  | 'Approval Requests'
  | 'User Management'
  | 'Archived Hymns'
  | 'Audit Logs'
  | 'Notifications'
  | 'Settings';

type Category = {
  id: number;
  oromoName: string;
  amharicName: string;
  imagePath: string;
};

type Hymn = {
  id: number;
  title: string;
  language: Language;
  category: string;
  lyrics: string;
  source: string;
  permissionConfirmed: boolean;
  status: HymnStatus;
  createdBy: Role;
  revisionOf?: number;
};

type HymnValues = Omit<Hymn, 'id' | 'createdBy' | 'revisionOf'>;

type MenuItem = {
  name: Page;
  icon: string;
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

const initialHymns: Hymn[] = [
  {
    id: 1,
    title: 'Mezmur 1',
    category: 'St. Gabriel',
    language: 'Afaan Oromoo',
    lyrics: '<p>Demo hymn lyrics.</p>',
    source: '',
    permissionConfirmed: false,
    status: 'Published',
    createdBy: 'Super Admin',
  },
  {
    id: 2,
    title: 'Mezmur 2',
    category: 'St. Mary',
    language: 'Amharic',
    lyrics: '<p>Demo hymn lyrics.</p>',
    source: '',
    permissionConfirmed: false,
    status: 'Published',
    createdBy: 'Super Admin',
  },
  {
    id: 3,
    title: 'Mezmur 3',
    category: 'St. Michael',
    language: 'Afaan Oromoo',
    lyrics: '<p>Demo hymn lyrics.</p>',
    source: '',
    permissionConfirmed: false,
    status: 'Draft',
    createdBy: 'Minor Admin',
  },
  {
    id: 4,
    title: 'Mezmur 4',
    category: 'All Saints',
    language: 'Amharic',
    lyrics: '<p>Demo hymn lyrics.</p>',
    source: '',
    permissionConfirmed: false,
    status: 'Published',
    createdBy: 'Super Admin',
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

const roleDescriptions: Record<Role, string> = {
  'Super Admin': 'Full application control',
  'Language Admin': 'Language content manager',
  'Minor Admin': 'Hymn contributor',
};

function App() {
  const [role, setRole] = useState<Role>('Super Admin');
  const [language, setLanguage] = useState<Language>('Afaan Oromoo');
  const [activePage, setActivePage] = useState<Page>('Dashboard');
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [hymns, setHymns] = useState<Hymn[]>(initialHymns);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showHymnForm, setShowHymnForm] = useState(false);
  const [editingHymn, setEditingHymn] = useState<Hymn | null>(null);

  const menuItems: MenuItem[] = [
    { name: 'Dashboard', icon: '▦' },
    ...(role === 'Super Admin'
      ? [{ name: 'Categories' as Page, icon: '▤' }]
      : []),
    { name: 'Manage Hymns', icon: '♫' },
    ...(role === 'Super Admin'
      ? [
          { name: 'Approval Requests' as Page, icon: '✓' },
          { name: 'User Management' as Page, icon: '♙' },
        ]
      : []),
    { name: 'Archived Hymns', icon: '▣' },
    ...(role === 'Super Admin'
      ? [{ name: 'Audit Logs' as Page, icon: '◷' }]
      : []),
    { name: 'Notifications', icon: '♧' },
    { name: 'Settings', icon: '⚙' },
  ];

  function navigate(page: Page) {
    setActivePage(page);
    setShowCategoryForm(false);
    setShowHymnForm(false);
    setEditingHymn(null);
  }

  function addCategory(names: { oromoName: string; amharicName: string }) {
    setCategories((previous) => [
      ...previous,
      {
        id: Date.now(),
        ...names,
        imagePath: generateImagePath(names.oromoName),
      },
    ]);
    setShowCategoryForm(false);
  }

  function canEditHymn(hymn: Hymn): boolean {
    if (role === 'Super Admin') return true;

    if (hymn.language !== language) return false;

    if (role === 'Language Admin') return true;

    if (role === 'Minor Admin') {
      if (hymn.status === 'Published') return true;

      return (
        hymn.createdBy === 'Minor Admin' &&
        (hymn.status === 'Draft' || hymn.status === 'Pending Approval')
      );
    }

    return false;
  }

  function openEditHymn(hymn: Hymn) {
    if (!canEditHymn(hymn)) return;

    setEditingHymn(hymn);
    setShowHymnForm(true);
  }

  function saveHymn(values: HymnValues) {
    if (!editingHymn) {
      const newHymn: Hymn = {
        ...values,
        id: Date.now(),
        createdBy: role,
      };

      setHymns((previous) => [newHymn, ...previous]);
    } else {
      const isMinorPublishedEdit =
        role === 'Minor Admin' && editingHymn.status === 'Published';

      if (isMinorPublishedEdit) {
        // Keep the published hymn unchanged.
        // Store the proposed changes as a separate approval request.
        const revision: Hymn = {
          ...values,
          id: Date.now(),
          createdBy: role,
          status: 'Pending Approval',
          revisionOf: editingHymn.id,
        };

        setHymns((previous) => [revision, ...previous]);
      } else {
        // Editing an existing draft or an existing revision.
        setHymns((previous) =>
          previous.map((hymn) =>
            hymn.id === editingHymn.id
              ? {
                  ...hymn,
                  ...values,
                  status:
                    role === 'Minor Admin' ? values.status : values.status,
                }
              : hymn,
          ),
        );
      }
    }

    setEditingHymn(null);
    setShowHymnForm(false);
  }

  function handleApprovalDecision(id: number, approved: boolean) {
    setHymns((previous) => {
      const submittedHymn = previous.find((hymn) => hymn.id === id);

      if (!submittedHymn) return previous;

      // This is an edit request for an existing published hymn.
      if (submittedHymn.revisionOf !== undefined) {
        if (approved) {
          return previous
            .map((hymn) =>
              hymn.id === submittedHymn.revisionOf
                ? {
                    ...hymn,
                    title: submittedHymn.title,
                    language: submittedHymn.language,
                    category: submittedHymn.category,
                    lyrics: submittedHymn.lyrics,
                    source: submittedHymn.source,
                    permissionConfirmed: submittedHymn.permissionConfirmed,
                    status: 'Published' as HymnStatus,
                  }
                : hymn,
            )
            .filter((hymn) => hymn.id !== id);
        }

        // Keep a rejected revision as a draft so it can be corrected.
        return previous.map((hymn) =>
          hymn.id === id ? { ...hymn, status: 'Draft' as HymnStatus } : hymn,
        );
      }

      // This is a new hymn submission.
      return previous.map((hymn) =>
        hymn.id === id
          ? {
              ...hymn,
              status: approved
                ? ('Published' as HymnStatus)
                : ('Draft' as HymnStatus),
            }
          : hymn,
      );
    });
  }

  const pageTitle = showCategoryForm
    ? 'Add Category'
    : showHymnForm
      ? editingHymn
        ? 'Edit Hymn'
        : 'Add New Hymn'
      : activePage;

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

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="navigation">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${activePage === item.name ? 'active' : ''}`}
              onClick={() => navigate(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.name}</span>
              {item.name === 'Approval Requests' && role === 'Super Admin' && (
                <span className="nav-count">
                  {
                    hymns.filter((hymn) => hymn.status === 'Pending Approval')
                      .length
                  }
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="admin-avatar">{role.charAt(0)}</div>
          <div className="admin-details">
            <strong>{role}</strong>
            <span>{roleDescriptions[role]}</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">BetaMezmur / {pageTitle}</p>
            <h1>{pageTitle}</h1>
          </div>

          <div className="topbar-right">
            <label className="role-switcher">
              <span>Preview role</span>
              <select
                value={role}
                onChange={(event) => {
                  setRole(event.target.value as Role);
                  setShowCategoryForm(false);
                  setShowHymnForm(false);
                  setEditingHymn(null);
                  setActivePage('Dashboard');
                }}
              >
                <option value="Super Admin">Super Admin</option>
                <option value="Language Admin">Language Admin</option>
                <option value="Minor Admin">Minor Admin</option>
              </select>
            </label>

            {role !== 'Super Admin' && (
              <label className="role-switcher language-switcher">
                <span>Assigned language</span>
                <select
                  value={language}
                  onChange={(event) =>
                    setLanguage(event.target.value as Language)
                  }
                >
                  <option value="Afaan Oromoo">Afaan Oromoo</option>
                  <option value="Amharic">Amharic</option>
                </select>
              </label>
            )}

            <button
              className="notification-button"
              onClick={() => navigate('Notifications')}
              aria-label="Open notifications"
            >
              ♧
              <span className="notification-dot" />
            </button>

            <div className="top-avatar">{role.charAt(0)}</div>
          </div>
        </header>

        {activePage === 'Dashboard' && (
          <Dashboard
            role={role}
            language={language}
            categoriesCount={categories.length}
            hymns={hymns}
            onNavigate={navigate}
          />
        )}

        {activePage === 'Categories' &&
          role === 'Super Admin' &&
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

        {activePage === 'Manage Hymns' &&
          (showHymnForm ? (
            <HymnForm
              key={editingHymn?.id ?? 'new-hymn'}
              role={role}
              language={language}
              categories={categories}
              initialHymn={editingHymn}
              onSave={saveHymn}
              onCancel={() => {
                setShowHymnForm(false);
                setEditingHymn(null);
              }}
            />
          ) : (
            <ManageHymns
              role={role}
              language={language}
              hymns={hymns}
              onAdd={() => {
                setEditingHymn(null);
                setShowHymnForm(true);
              }}
              onEdit={openEditHymn}
              canEditHymn={canEditHymn}
            />
          ))}

        {activePage === 'Approval Requests' && role === 'Super Admin' && (
          <ApprovalRequests hymns={hymns} onDecision={handleApprovalDecision} />
        )}

        {activePage !== 'Dashboard' &&
          activePage !== 'Categories' &&
          activePage !== 'Manage Hymns' &&
          activePage !== 'Approval Requests' && (
            <PlaceholderPage
              page={activePage}
              role={role}
              language={language}
            />
          )}
      </main>
    </div>
  );
}

function Dashboard({
  role,
  language,
  categoriesCount,
  hymns,
  onNavigate,
}: {
  role: Role;
  language: Language;
  categoriesCount: number;
  hymns: Hymn[];
  onNavigate: (page: Page) => void;
}) {
  const isSuperAdmin = role === 'Super Admin';
  const isMinorAdmin = role === 'Minor Admin';

  const visibleHymns = isSuperAdmin
    ? hymns
    : hymns.filter((hymn) => hymn.language === language);

  const stats = isSuperAdmin
    ? [
        {
          title: 'Total Categories',
          value: String(categoriesCount),
          icon: '▤',
        },
        {
          title: 'Total Hymns',
          value: String(hymns.length),
          icon: '♫',
        },
        {
          title: 'Published Hymns',
          value: String(
            hymns.filter((hymn) => hymn.status === 'Published').length,
          ),
          icon: '✓',
        },
        {
          title: 'Pending Approval',
          value: String(
            hymns.filter((hymn) => hymn.status === 'Pending Approval').length,
          ),
          icon: '◷',
        },
      ]
    : isMinorAdmin
      ? [
          {
            title: 'My Drafts',
            value: String(
              visibleHymns.filter(
                (hymn) =>
                  hymn.status === 'Draft' && hymn.createdBy === 'Minor Admin',
              ).length,
            ),
            icon: '✎',
          },
          {
            title: 'Pending Approval',
            value: String(
              visibleHymns.filter((hymn) => hymn.status === 'Pending Approval')
                .length,
            ),
            icon: '◷',
          },
          {
            title: 'My Contributions',
            value: String(
              visibleHymns.filter((hymn) => hymn.createdBy === 'Minor Admin')
                .length,
            ),
            icon: '♫',
          },
        ]
      : [
          {
            title: 'Total Hymns',
            value: String(visibleHymns.length),
            icon: '♫',
          },
          {
            title: 'Published Hymns',
            value: String(
              visibleHymns.filter((hymn) => hymn.status === 'Published').length,
            ),
            icon: '✓',
          },
          {
            title: 'Draft Hymns',
            value: String(
              visibleHymns.filter((hymn) => hymn.status === 'Draft').length,
            ),
            icon: '✎',
          },
        ];

  return (
    <section className="page-content">
      <div className="welcome-section">
        <div>
          <span className="welcome-eyebrow">BETAMEZMUR CONTENT MANAGEMENT</span>
          <h2>Welcome back, {role}!</h2>
          <p>
            {isSuperAdmin
              ? 'Oversee hymn content, administrators, and publishing activity.'
              : `Manage ${language} hymn content and keep the collection updated.`}
          </p>
        </div>
        <div className="welcome-icon">♫</div>
      </div>

      <div className="stats-grid">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      {isSuperAdmin && (
        <div className="dashboard-lower-grid">
          <div className="content-card">
            <div className="section-heading">
              <div>
                <h2>Language overview</h2>
                <p>Hymn collection by language</p>
              </div>
            </div>

            <div className="language-overview">
              {(['Afaan Oromoo', 'Amharic'] as Language[]).map((lang) => {
                const count = hymns.filter(
                  (hymn) => hymn.language === lang,
                ).length;
                const percentage = hymns.length
                  ? `${(count / hymns.length) * 100}%`
                  : '0%';

                return (
                  <div className="language-row" key={lang}>
                    <div>
                      <strong>{lang}</strong>
                      <span>{count} hymns</span>
                    </div>
                    <div className="progress-track">
                      <div style={{ width: percentage }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="content-card quick-actions">
            <div className="section-heading">
              <div>
                <h2>Quick actions</h2>
                <p>Common administration tasks</p>
              </div>
            </div>
            <button onClick={() => onNavigate('Categories')}>
              ＋ Manage categories
            </button>
            <button onClick={() => onNavigate('User Management')}>
              ＋ Manage administrators
            </button>
          </div>
        </div>
      )}

      {isMinorAdmin && (
        <div className="content-card notice-card">
          <h2>Submission reminder</h2>
          <p>
            Your submitted hymns and updates must be reviewed by a Super Admin
            before they are published.
          </p>
        </div>
      )}

      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>
              {isMinorAdmin
                ? 'My recent contributions'
                : 'Recently added hymns'}
            </h2>
            <p>
              {isMinorAdmin
                ? 'Track your hymn submissions.'
                : 'Review recent hymn content.'}
            </p>
          </div>
        </div>
        <HymnTable
          hymns={visibleHymns.filter(
            (hymn) => !isMinorAdmin || hymn.createdBy === 'Minor Admin',
          )}
        />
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
      <span>Current session data</span>
    </div>
  );
}

function HymnTable({ hymns }: { hymns: Hymn[] }) {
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
          {hymns.map((hymn) => (
            <tr key={hymn.id}>
              <td>
                <strong>{hymn.title}</strong>
              </td>
              <td>{hymn.category}</td>
              <td>{hymn.language}</td>
              <td>
                <span
                  className={`status ${hymn.status
                    .toLowerCase()
                    .replace(' ', '-')}`}
                >
                  {hymn.status}
                </span>
              </td>
            </tr>
          ))}
          {hymns.length === 0 && (
            <tr>
              <td colSpan={4}>No hymns found.</td>
            </tr>
          )}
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
          ＋ Add Category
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
            Add the corresponding image file to the Flutter assets folder later.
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

function HymnForm({
  role,
  language,
  categories,
  initialHymn,
  onSave,
  onCancel,
}: {
  role: Role;
  language: Language;
  categories: Category[];
  initialHymn: Hymn | null;
  onSave: (hymn: HymnValues) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initialHymn?.title ?? '');

  const [selectedLanguage, setSelectedLanguage] = useState<Language>(
    initialHymn?.language ??
      (role === 'Super Admin' ? 'Afaan Oromoo' : language),
  );

  const initialCategory = categories.find(
    (category) =>
      category.oromoName === initialHymn?.category ||
      category.amharicName === initialHymn?.category,
  );

  const [categoryId, setCategoryId] = useState(
    initialCategory
      ? String(initialCategory.id)
      : categories.length
        ? String(categories[0].id)
        : '',
  );

  const [lyrics, setLyrics] = useState(initialHymn?.lyrics ?? '');
  const [source, setSource] = useState(initialHymn?.source ?? '');
  const [permissionConfirmed, setPermissionConfirmed] = useState(
    initialHymn?.permissionConfirmed ?? false,
  );
  const [error, setError] = useState('');

  const isEditing = initialHymn !== null;
  const isMinorPublishedEdit =
    role === 'Minor Admin' && initialHymn?.status === 'Published';

  const selectedCategory = categories.find(
    (category) => String(category.id) === categoryId,
  );

  function submit(status: HymnStatus) {
    setError('');

    if (!title.trim()) {
      setError('Please enter the hymn title.');
      return;
    }

    if (!selectedCategory) {
      setError('Please select a category.');
      return;
    }

    if (!lyrics.replace(/<[^>]*>/g, '').trim()) {
      setError('Please enter the hymn lyrics.');
      return;
    }

    if (status !== 'Draft' && (!source.trim() || !permissionConfirmed)) {
      setError(
        'A source and copyright permission confirmation are required before submission or publishing.',
      );
      return;
    }

    onSave({
      title: title.trim(),
      language: selectedLanguage,
      category:
        selectedLanguage === 'Amharic'
          ? selectedCategory.amharicName
          : selectedCategory.oromoName,
      lyrics,
      source: source.trim(),
      permissionConfirmed,
      status,
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    submit(role === 'Minor Admin' ? 'Pending Approval' : 'Published');
  }

  return (
    <section className="page-content">
      <div className="content-card hymn-form-card">
        <div className="section-heading">
          <div>
            <h2>{isEditing ? 'Edit Hymn Information' : 'Hymn Information'}</h2>
            <p>
              {isMinorPublishedEdit
                ? 'Your changes will be submitted for approval. The published hymn will remain unchanged until approval.'
                : role === 'Minor Admin'
                  ? 'Save your work as a draft or submit it for approval.'
                  : isEditing
                    ? 'Update the hymn information and save your changes.'
                    : 'Add hymn content to the collection.'}
            </p>
          </div>
        </div>

        <form className="hymn-form" onSubmit={handleSubmit}>
          <div className="hymn-form-grid">
            <div className="hymn-field">
              <label htmlFor="hymn-title">Hymn title *</label>
              <input
                id="hymn-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Enter the hymn title"
                maxLength={150}
              />
            </div>

            <div className="hymn-field">
              <label htmlFor="hymn-language">Language *</label>
              <select
                id="hymn-language"
                value={selectedLanguage}
                disabled={role !== 'Super Admin'}
                onChange={(event) =>
                  setSelectedLanguage(event.target.value as Language)
                }
              >
                <option value="Afaan Oromoo">Afaan Oromoo</option>
                <option value="Amharic">Amharic</option>
              </select>
            </div>

            <div className="hymn-field full-width">
              <label htmlFor="hymn-category">Category *</label>
              <select
                id="hymn-category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {selectedLanguage === 'Amharic'
                      ? category.amharicName
                      : category.oromoName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="hymn-field">
            <label>Hymn lyrics *</label>
            <p className="form-hint">
              Write in Amharic (Ge'ez) or Afaan Oromoo (Qubee). Use the toolbar
              to format your lyrics.
            </p>
            <RichTextEditor
              content={lyrics}
              onChange={setLyrics}
              placeholder="Start writing the hymn lyrics..."
            />
          </div>

          <div className="hymn-field">
            <label htmlFor="hymn-source">Source / Copyright information</label>
            <input
              id="hymn-source"
              value={source}
              onChange={(event) => setSource(event.target.value)}
              placeholder="Enter the source or copyright permission details"
              maxLength={500}
            />
          </div>

          <label className="permission-checkbox">
            <input
              type="checkbox"
              checked={permissionConfirmed}
              onChange={(event) => setPermissionConfirmed(event.target.checked)}
            />
            <span>
              I confirm that I have the right or permission to submit and
              publish this hymn.
            </span>
          </label>

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions hymn-form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onCancel}
            >
              Cancel
            </button>

            <button
              type="button"
              className="secondary-button"
              onClick={() => submit('Draft')}
            >
              Save Draft
            </button>

            <button type="submit" className="primary-button">
              {role === 'Minor Admin'
                ? 'Submit for Approval'
                : isEditing
                  ? 'Save Changes'
                  : 'Publish Hymn'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

function ManageHymns({
  role,
  language,
  hymns,
  onAdd,
  onEdit,
  canEditHymn,
}: {
  role: Role;
  language: Language;
  hymns: Hymn[];
  onAdd: () => void;
  onEdit: (hymn: Hymn) => void;
  canEditHymn: (hymn: Hymn) => boolean;
}) {
  const visibleHymns =
    role === 'Super Admin'
      ? hymns
      : hymns.filter((hymn) => hymn.language === language);

  return (
    <section className="page-content">
      <div className="section-heading page-heading">
        <div>
          <h2>Manage Hymns</h2>
          <p>
            {role === 'Super Admin'
              ? 'Manage hymns in both supported languages.'
              : `Manage ${language} hymns.`}
          </p>
        </div>

        <button className="primary-button" onClick={onAdd}>
          ＋ Add New Hymn
        </button>
      </div>

      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>Hymn Collection</h2>
            <p>
              {visibleHymns.length} hymn
              {visibleHymns.length === 1 ? '' : 's'} in this collection.
            </p>
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Hymn title</th>
                <th>Category</th>
                <th>Language</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {visibleHymns.map((hymn) => (
                <tr key={hymn.id}>
                  <td>
                    <strong>{hymn.title}</strong>
                    {hymn.revisionOf !== undefined && (
                      <small className="revision-label">Proposed update</small>
                    )}
                  </td>
                  <td>{hymn.category}</td>
                  <td>{hymn.language}</td>
                  <td>
                    <span
                      className={`status ${hymn.status
                        .toLowerCase()
                        .replace(' ', '-')}`}
                    >
                      {hymn.status}
                    </span>
                  </td>
                  <td>
                    {canEditHymn(hymn) ? (
                      <button
                        type="button"
                        className="secondary-button edit-hymn-button"
                        onClick={() => onEdit(hymn)}
                      >
                        Edit
                      </button>
                    ) : (
                      <span className="form-hint">View only</span>
                    )}
                  </td>
                </tr>
              ))}

              {visibleHymns.length === 0 && (
                <tr>
                  <td colSpan={5}>No hymns found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function ApprovalRequests({
  hymns,
  onDecision,
}: {
  hymns: Hymn[];
  onDecision: (id: number, approved: boolean) => void;
}) {
  const pending = hymns.filter((hymn) => hymn.status === 'Pending Approval');

  return (
    <section className="page-content">
      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>Pending Hymn Submissions</h2>
            <p>Review new hymns and proposed changes from Minor Admins.</p>
          </div>
        </div>

        {pending.length === 0 ? (
          <p className="empty-state">There are no pending hymn submissions.</p>
        ) : (
          pending.map((hymn) => (
            <div className="approval-item" key={hymn.id}>
              <div>
                <h3>{hymn.title}</h3>
                <p>
                  {hymn.language} · {hymn.category}
                </p>
                <p>Submitted by: {hymn.createdBy}</p>
                <p>Source: {hymn.source || 'Not provided'}</p>

                {hymn.revisionOf !== undefined && (
                  <p>
                    <strong>Proposed update:</strong> This request changes an
                    existing published hymn. The original remains published
                    until approval.
                  </p>
                )}
              </div>

              <div className="approval-actions">
                <button
                  className="secondary-button"
                  onClick={() => onDecision(hymn.id, false)}
                >
                  Reject
                </button>
                <button
                  className="primary-button"
                  onClick={() => onDecision(hymn.id, true)}
                >
                  Approve & Publish
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function PlaceholderPage({
  page,
  role,
  language,
}: {
  page: Page;
  role: Role;
  language: Language;
}) {
  const descriptions: Partial<Record<Page, string>> = {
    'Approval Requests':
      'Review hymn submissions and changes from Minor Admins.',
    'User Management':
      'Create administrator accounts, assign roles, and manage access.',
    'Archived Hymns': `View and restore archived hymns${
      role === 'Super Admin' ? ' in both languages' : ` for ${language}`
    }.`,
    'Audit Logs':
      'Review important administrative actions and security events.',
    Notifications: 'View dashboard notifications and important updates.',
    Settings: 'Manage your administrator account preferences.',
  };

  return (
    <section className="page-content">
      <div className="content-card placeholder-card">
        <div className="placeholder-icon">✦</div>
        <h2>{page}</h2>
        <p>
          {descriptions[page] ??
            'This section will be implemented in a later step.'}
        </p>
        <span>Planned feature — not connected to the backend yet</span>
      </div>
    </section>
  );
}

export default App;
