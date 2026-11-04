import { useState, type FormEvent } from 'react';
import Categories from './components/categories/Categories';
import {
  initialCategories,
  generateImagePath,
  type Category,
  type Language,
} from './components/categories/categoriesData';
import RichTextEditor from './components/RichTextEditor';
import { useLanguage } from './i18n/LanguageContext';
import type { TranslationKey } from './i18n/translations';
import './styles/global.css';
import './styles/layout.css';
import './styles/dashboard.css';
import './styles/categories.css';
import './styles/category-form.css';
import './styles/responsive.css';

type Role = 'Super Admin' | 'Language Admin' | 'Minor Admin';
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

const pageKeys: Record<Page, TranslationKey> = {
  Dashboard: 'dashboard',
  Categories: 'categories',
  'Manage Hymns': 'manageHymns',
  'Approval Requests': 'approvalRequests',
  'User Management': 'userManagement',
  'Archived Hymns': 'archivedHymns',
  'Audit Logs': 'auditLogs',
  Notifications: 'notifications',
  Settings: 'settings',
};

const roleKeys: Record<Role, TranslationKey> = {
  'Super Admin': 'superAdmin',
  'Language Admin': 'languageAdmin',
  'Minor Admin': 'minorAdmin',
};

const roleDescriptionKeys: Record<Role, TranslationKey> = {
  'Super Admin': 'fullApplicationControl',
  'Language Admin': 'languageContentManager',
  'Minor Admin': 'hymnContributor',
};

const statusKeys: Record<HymnStatus, TranslationKey> = {
  Draft: 'draft',
  'Pending Approval': 'pending',
  Published: 'published',
};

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

function App() {
  const { interfaceLanguage, setInterfaceLanguage, t } = useLanguage();

  const [role, setRole] = useState<Role>('Super Admin');
  const [language, setLanguage] = useState<Language>('Afaan Oromoo');
  const [activePage, setActivePage] = useState<Page>('Dashboard');

  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [hymns, setHymns] = useState<Hymn[]>(initialHymns);

  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [showHymnForm, setShowHymnForm] = useState(false);
  const [editingHymn, setEditingHymn] = useState<Hymn | null>(null);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);

  // Notifications are accessed through the topbar bell, not the sidebar.
  const menuItems: { name: Page; icon: string }[] = [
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

    { name: 'Settings', icon: '⚙' },
  ];

  function navigate(page: Page) {
    setActivePage(page);
    setShowCategoryForm(false);
    setShowHymnForm(false);
    setEditingHymn(null);
    setIsMobileMenuOpen(false);
    setIsMoreMenuOpen(false);
  }

  function saveCategory(names: { oromoName: string; amharicName: string }) {
    if (editingCategory) {
      setCategories((previous) =>
        previous.map((category) =>
          category.id === editingCategory.id
            ? {
                ...category,
                ...names,
                imagePath: generateImagePath(
                  names.oromoName || names.amharicName,
                ),
              }
            : category,
        ),
      );
    } else {
      setCategories((previous) => [
        ...previous,
        {
          id: Date.now(),
          ...names,
          imagePath: generateImagePath(names.oromoName || names.amharicName),
        },
      ]);
    }

    setEditingCategory(null);
    setShowCategoryForm(false);
  }

  function canEditHymn(hymn: Hymn) {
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
      setHymns((previous) => [
        {
          ...values,
          id: Date.now(),
          createdBy: role,
        },
        ...previous,
      ]);
    } else {
      const isMinorPublishedEdit =
        role === 'Minor Admin' && editingHymn.status === 'Published';

      if (isMinorPublishedEdit) {
        const revision: Hymn = {
          ...values,
          id: Date.now(),
          createdBy: role,
          status: 'Pending Approval',
          revisionOf: editingHymn.id,
        };

        setHymns((previous) => [revision, ...previous]);
      } else {
        setHymns((previous) =>
          previous.map((hymn) =>
            hymn.id === editingHymn.id ? { ...hymn, ...values } : hymn,
          ),
        );
      }
    }

    setEditingHymn(null);
    setShowHymnForm(false);
  }

  function handleApprovalDecision(id: number, approved: boolean) {
    setHymns((previous) => {
      const submitted = previous.find((hymn) => hymn.id === id);

      if (!submitted) return previous;

      if (submitted.revisionOf !== undefined) {
        if (approved) {
          return previous
            .map((hymn) =>
              hymn.id === submitted.revisionOf
                ? {
                    ...hymn,
                    title: submitted.title,
                    language: submitted.language,
                    category: submitted.category,
                    lyrics: submitted.lyrics,
                    source: submitted.source,
                    permissionConfirmed: submitted.permissionConfirmed,
                    status: 'Published' as HymnStatus,
                  }
                : hymn,
            )
            .filter((hymn) => hymn.id !== id);
        }

        return previous.map((hymn) =>
          hymn.id === id ? { ...hymn, status: 'Draft' as HymnStatus } : hymn,
        );
      }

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

  function changeRole(value: string) {
    setRole(value as Role);
    setShowCategoryForm(false);
    setShowHymnForm(false);
    setEditingHymn(null);
    setActivePage('Dashboard');
    setIsMobileMenuOpen(false);
    setIsMoreMenuOpen(false);
  }

  function changeInterfaceLanguage(value: string) {
    setInterfaceLanguage(value as 'en' | 'am' | 'om');
    setIsMoreMenuOpen(false);
  }

  function changeAssignedLanguage(value: string) {
    setLanguage(value as Language);
    setIsMoreMenuOpen(false);
  }

  const pageTitle = showCategoryForm
    ? t('addCategory')
    : showHymnForm
      ? editingHymn
        ? t('editHymnInformation')
        : t('addNewHymn')
      : t(pageKeys[activePage]);

  return (
    <div className="app-layout">
      <aside className={`sidebar ${isMobileMenuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-icon">B</div>

          <div>
            <h2>BetaMezmur</h2>
            <span>{t('adminPanel')}</span>
          </div>
        </div>

        <div className="sidebar-label">{t('workspace')}</div>

        <nav className="navigation">
          {menuItems.map((item) => (
            <button
              key={item.name}
              type="button"
              className={`nav-item ${activePage === item.name ? 'active' : ''}`}
              onClick={() => navigate(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{t(pageKeys[item.name])}</span>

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
            <strong>{t(roleKeys[role])}</strong>
            <span>{t(roleDescriptionKeys[role])}</span>
          </div>
        </div>
      </aside>

      {isMobileMenuOpen && (
        <button
          type="button"
          className="mobile-menu-overlay"
          aria-label="Close navigation menu"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <main className="main-content">
        <header className="topbar">
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMobileMenuOpen}
            onClick={() => setIsMobileMenuOpen((previous) => !previous)}
          >
            {isMobileMenuOpen ? '✕' : '☰'}
          </button>

          <div className="topbar-heading">
            <p className="breadcrumb">BetaMezmur / {pageTitle}</p>
            <h1>{pageTitle}</h1>
          </div>

          <div className="topbar-right">
            {/* Desktop controls */}
            <div className="desktop-topbar-controls">
              <label className="role-switcher">
                <span>{t('previewRole')}</span>

                <select
                  value={role}
                  onChange={(event) => changeRole(event.target.value)}
                >
                  {(
                    ['Super Admin', 'Language Admin', 'Minor Admin'] as Role[]
                  ).map((item) => (
                    <option key={item} value={item}>
                      {t(roleKeys[item])}
                    </option>
                  ))}
                </select>
              </label>

              {role !== 'Super Admin' && (
                <label className="role-switcher language-switcher">
                  <span>{t('assignedLanguage')}</span>

                  <select
                    value={language}
                    onChange={(event) =>
                      changeAssignedLanguage(event.target.value)
                    }
                  >
                    <option value="Afaan Oromoo">Afaan Oromoo</option>
                    <option value="Amharic">Amharic</option>
                  </select>
                </label>
              )}

              <label className="role-switcher interface-language-switcher">
                <span>
                  {interfaceLanguage === 'am'
                    ? 'የበይነገጽ ቋንቋ'
                    : interfaceLanguage === 'om'
                      ? 'Afaan Interfeeysii'
                      : 'Interface language'}
                </span>

                <select
                  value={interfaceLanguage}
                  onChange={(event) =>
                    changeInterfaceLanguage(event.target.value)
                  }
                  aria-label="Interface language"
                >
                  <option value="en">English</option>
                  <option value="am">አማርኛ</option>
                  <option value="om">Afaan Oromoo</option>
                </select>
              </label>
            </div>

            {/* Notification bell */}
            <button
              type="button"
              className="notification-button"
              onClick={() => navigate('Notifications')}
              aria-label={t('notifications')}
              title={t('notifications')}
            >
              <svg
                viewBox="0 0 24 24"
                width="21"
                height="21"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                <path d="M10 21h4" />
              </svg>
              <span className="notification-dot" />
            </button>

            {/* Mobile three-dot menu */}
            <div className="mobile-more-container">
              <button
                type="button"
                className="mobile-more-button"
                aria-label="More options"
                aria-expanded={isMoreMenuOpen}
                onClick={() => setIsMoreMenuOpen((previous) => !previous)}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="22"
                  height="22"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="5" r="1.8" />
                  <circle cx="12" cy="12" r="1.8" />
                  <circle cx="12" cy="19" r="1.8" />
                </svg>
              </button>

              {isMoreMenuOpen && (
                <>
                  <button
                    type="button"
                    className="mobile-more-overlay"
                    aria-label="Close options menu"
                    onClick={() => setIsMoreMenuOpen(false)}
                  />

                  <div className="mobile-more-dropdown">
                    <div className="mobile-more-heading">
                      {interfaceLanguage === 'am'
                        ? 'სხვა პარამეტრები'
                        : interfaceLanguage === 'om'
                          ? 'Filannoowwan biroo'
                          : 'More options'}
                    </div>

                    <label className="mobile-option-field">
                      <span>{t('previewRole')}</span>
                      <select
                        value={role}
                        onChange={(event) => changeRole(event.target.value)}
                      >
                        {(
                          [
                            'Super Admin',
                            'Language Admin',
                            'Minor Admin',
                          ] as Role[]
                        ).map((item) => (
                          <option key={item} value={item}>
                            {t(roleKeys[item])}
                          </option>
                        ))}
                      </select>
                    </label>

                    {role !== 'Super Admin' && (
                      <label className="mobile-option-field">
                        <span>{t('assignedLanguage')}</span>
                        <select
                          value={language}
                          onChange={(event) =>
                            changeAssignedLanguage(event.target.value)
                          }
                        >
                          <option value="Afaan Oromoo">Afaan Oromoo</option>
                          <option value="Amharic">Amharic</option>
                        </select>
                      </label>
                    )}

                    <label className="mobile-option-field">
                      <span>
                        {interfaceLanguage === 'am'
                          ? 'የበይነገጽ ቋንቋ'
                          : interfaceLanguage === 'om'
                            ? 'Afaan Interfeeysii'
                            : 'Interface language'}
                      </span>
                      <select
                        value={interfaceLanguage}
                        onChange={(event) =>
                          changeInterfaceLanguage(event.target.value)
                        }
                      >
                        <option value="en">English</option>
                        <option value="am">አማርኛ</option>
                        <option value="om">Afaan Oromoo</option>
                      </select>
                    </label>
                  </div>
                </>
              )}
            </div>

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
              initialCategory={editingCategory}
              onSave={saveCategory}
              onCancel={() => {
                setShowCategoryForm(false);
                setEditingCategory(null);
              }}
            />
          ) : (
            <Categories
              categories={categories}
              onAdd={() => {
                setEditingCategory(null);
                setShowCategoryForm(true);
              }}
              onEdit={(category) => {
                setEditingCategory(category);
                setShowCategoryForm(true);
              }}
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
  const { t } = useLanguage();

  const isSuperAdmin = role === 'Super Admin';
  const isMinorAdmin = role === 'Minor Admin';

  const visibleHymns = isSuperAdmin
    ? hymns
    : hymns.filter((hymn) => hymn.language === language);

  const stats = isSuperAdmin
    ? [
        { title: t('totalCategories'), value: categoriesCount, icon: '▤' },
        { title: t('totalHymns'), value: hymns.length, icon: '♫' },
        {
          title: t('publishedHymns'),
          value: hymns.filter((hymn) => hymn.status === 'Published').length,
          icon: '✓',
        },
        {
          title: t('pendingApproval'),
          value: hymns.filter((hymn) => hymn.status === 'Pending Approval')
            .length,
          icon: '◷',
        },
      ]
    : isMinorAdmin
      ? [
          {
            title: t('myDrafts'),
            value: visibleHymns.filter(
              (hymn) =>
                hymn.status === 'Draft' && hymn.createdBy === 'Minor Admin',
            ).length,
            icon: '✎',
          },
          {
            title: t('pendingApproval'),
            value: visibleHymns.filter(
              (hymn) => hymn.status === 'Pending Approval',
            ).length,
            icon: '◷',
          },
          {
            title: t('myContributions'),
            value: visibleHymns.filter(
              (hymn) => hymn.createdBy === 'Minor Admin',
            ).length,
            icon: '♫',
          },
        ]
      : [
          {
            title: t('totalHymns'),
            value: visibleHymns.length,
            icon: '♫',
          },
          {
            title: t('publishedHymns'),
            value: visibleHymns.filter((hymn) => hymn.status === 'Published')
              .length,
            icon: '✓',
          },
          {
            title: t('draftHymns'),
            value: visibleHymns.filter((hymn) => hymn.status === 'Draft')
              .length,
            icon: '✎',
          },
        ];

  return (
    <section className="page-content">
      <div className="welcome-section">
        <div>
          <span className="welcome-eyebrow">{t('contentManagement')}</span>
          <h2>
            {t('welcomeBack')}, {t(roleKeys[role])}!
          </h2>
          <p>
            {isSuperAdmin
              ? t('overseeContent')
              : t('manageLanguageContent', { language })}
          </p>
        </div>
        <div className="welcome-icon">♫</div>
      </div>

      <div className="stats-grid">
        {stats.map((stat) => (
          <StatCard
            key={stat.title}
            title={stat.title}
            value={String(stat.value)}
            icon={stat.icon}
          />
        ))}
      </div>

      {isSuperAdmin && (
        <div className="dashboard-lower-grid">
          <div className="content-card">
            <div className="section-heading">
              <div>
                <h2>{t('languageOverview')}</h2>
                <p>{t('collectionByLanguage')}</p>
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
                      <span>
                        {count} {t('hymns')}
                      </span>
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
                <h2>{t('quickActions')}</h2>
                <p>{t('commonTasks')}</p>
              </div>
            </div>
            <button onClick={() => onNavigate('Categories')}>
              ＋ {t('manageCategories')}
            </button>
            <button onClick={() => onNavigate('User Management')}>
              ＋ {t('manageAdministrators')}
            </button>
          </div>
        </div>
      )}

      {isMinorAdmin && (
        <div className="content-card notice-card">
          <h2>{t('submissionReminder')}</h2>
          <p>{t('submissionReminderText')}</p>
        </div>
      )}

      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>
              {isMinorAdmin
                ? t('recentContributions')
                : t('recentlyAddedHymns')}
            </h2>
            <p>
              {isMinorAdmin ? t('trackSubmissions') : t('reviewRecentContent')}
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
  const { t } = useLanguage();

  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <p>{title}</p>
      <h2>{value}</h2>
      <span>{t('currentSessionData')}</span>
    </div>
  );
}

function HymnTable({ hymns }: { hymns: Hymn[] }) {
  const { t } = useLanguage();

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>{t('hymnTitle')}</th>
            <th>{t('category')}</th>
            <th>{t('language')}</th>
            <th>{t('status')}</th>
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
                  {t(statusKeys[hymn.status])}
                </span>
              </td>
            </tr>
          ))}
          {hymns.length === 0 && (
            <tr>
              <td colSpan={4}>{t('noHymnsFound')}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
// add categoiry form component

function CategoryForm({
  initialCategory,
  onSave,
  onCancel,
}: {
  initialCategory: Category | null;
  onSave: (names: { oromoName: string; amharicName: string }) => void;
  onCancel: () => void;
}) {
  const { t, interfaceLanguage } = useLanguage();

  const [englishCategoryLanguage, setEnglishCategoryLanguage] =
    useState<Language>('Amharic');

  const [amharicName, setAmharicName] = useState(
    initialCategory?.amharicName ?? '',
  );

  const [oromoName, setOromoName] = useState(initialCategory?.oromoName ?? '');

  const [categoryName, setCategoryName] = useState('');

  const [error, setError] = useState('');

  const isEditing = initialCategory !== null;

  const selectedLanguage: Language =
    interfaceLanguage === 'am'
      ? 'Amharic'
      : interfaceLanguage === 'om'
        ? 'Afaan Oromoo'
        : englishCategoryLanguage;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isEditing) {
      if (!amharicName.trim() || !oromoName.trim()) {
        setError(t('enterBothCategoryNames'));
        return;
      }

      onSave({
        amharicName: amharicName.trim(),
        oromoName: oromoName.trim(),
      });

      return;
    }

    if (!categoryName.trim()) {
      setError(t('enterBothCategoryNames'));
      return;
    }

    onSave({
      oromoName: selectedLanguage === 'Afaan Oromoo' ? categoryName.trim() : '',
      amharicName: selectedLanguage === 'Amharic' ? categoryName.trim() : '',
    });
  }

  return (
    <section className="page-content">
      <div className="content-card category-form-card">
        <div className="section-heading">
          <div>
            <h2>{isEditing ? t('edit') : t('newCategoryInformation')}</h2>
            <p>{t('enterCategoryNames')}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="category-form">
          {isEditing ? (
            <>
              <label htmlFor="category-amharic">
                {t('categoryNameAmharic')}
              </label>
              <input
                id="category-amharic"
                value={amharicName}
                onChange={(event) => {
                  setAmharicName(event.target.value);
                  setError('');
                }}
                placeholder="ምሳሌ፡ ቅዱስ ገብርኤል"
              />

              <label htmlFor="category-oromo">{t('categoryNameOromo')}</label>
              <input
                id="category-oromo"
                value={oromoName}
                onChange={(event) => {
                  setOromoName(event.target.value);
                  setError('');
                }}
                placeholder="Example: Qulqulluu Gabri'eel"
              />
            </>
          ) : (
            <>
              {interfaceLanguage === 'en' && (
                <div className="category-language-field">
                  <label htmlFor="category-language">{t('language')}</label>

                  <select
                    id="category-language"
                    className="category-language-select"
                    value={englishCategoryLanguage}
                    onChange={(event) => {
                      setEnglishCategoryLanguage(
                        event.target.value as Language,
                      );
                      setCategoryName('');
                      setError('');
                    }}
                  >
                    <option value="Amharic">Amharic</option>
                    <option value="Afaan Oromoo">Afaan Oromoo</option>
                  </select>
                </div>
              )}

              <label htmlFor="category-name">
                {selectedLanguage === 'Amharic'
                  ? t('categoryNameAmharic')
                  : t('categoryNameOromo')}
              </label>

              <input
                id="category-name"
                value={categoryName}
                onChange={(event) => {
                  setCategoryName(event.target.value);
                  setError('');
                }}
                placeholder={
                  selectedLanguage === 'Amharic'
                    ? 'ምሳሌ፡ ቅዱስ ገብርኤል'
                    : "Example: Qulqulluu Gabri'eel"
                }
              />
            </>
          )}

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onCancel}
            >
              {t('cancel')}
            </button>

            <button type="submit" className="primary-button">
              {t('saveCategory')}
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
  const { t } = useLanguage();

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
      setError(t('enterHymnTitleError'));
      return;
    }

    if (!selectedCategory) {
      setError(t('selectCategoryError'));
      return;
    }

    if (!lyrics.replace(/<[^>]*>/g, '').trim()) {
      setError(t('enterLyricsError'));
      return;
    }

    if (status !== 'Draft' && (!source.trim() || !permissionConfirmed)) {
      setError(t('copyrightRequired'));
      return;
    }

    onSave({
      title: title.trim(),
      language: selectedLanguage,
      category:
        selectedLanguage === 'Amharic'
          ? selectedCategory.amharicName || selectedCategory.oromoName
          : selectedCategory.oromoName || selectedCategory.amharicName,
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
            <h2>
              {isEditing ? t('editHymnInformation') : t('hymnInformation')}
            </h2>
            <p>
              {isMinorPublishedEdit
                ? t('publishedEditDescription')
                : role === 'Minor Admin'
                  ? t('minorAdminDescription')
                  : isEditing
                    ? t('editHymnDescription')
                    : t('addHymnDescription')}
            </p>
          </div>
        </div>

        <form className="hymn-form" onSubmit={handleSubmit}>
          <div className="hymn-form-grid">
            <div className="hymn-field">
              <label htmlFor="hymn-title">{t('hymnTitleRequired')}</label>
              <input
                id="hymn-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t('enterHymnTitle')}
                maxLength={150}
              />
            </div>

            <div className="hymn-field">
              <label htmlFor="hymn-language">{t('language')} *</label>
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
              <label htmlFor="hymn-category">{t('selectCategory')}</label>
              <select
                id="hymn-category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {selectedLanguage === 'Amharic'
                      ? category.amharicName || category.oromoName
                      : category.oromoName || category.amharicName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="hymn-field">
            <label>{t('hymnLyrics')}</label>
            <p className="form-hint">{t('lyricsInstruction')}</p>
            <RichTextEditor
              content={lyrics}
              onChange={setLyrics}
              placeholder={t('lyricsPlaceholder')}
            />
          </div>

          <div className="hymn-field">
            <label htmlFor="hymn-source">{t('copyrightInformation')}</label>
            <input
              id="hymn-source"
              value={source}
              onChange={(event) => setSource(event.target.value)}
              placeholder={t('sourcePlaceholder')}
              maxLength={500}
            />
          </div>

          <label className="permission-checkbox">
            <input
              type="checkbox"
              checked={permissionConfirmed}
              onChange={(event) => setPermissionConfirmed(event.target.checked)}
            />
            <span>{t('permissionConfirmation')}</span>
          </label>

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions hymn-form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onCancel}
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => submit('Draft')}
            >
              {t('saveDraft')}
            </button>
            <button type="submit" className="primary-button">
              {role === 'Minor Admin'
                ? t('submitForApproval')
                : isEditing
                  ? t('saveChanges')
                  : t('publishHymn')}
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
  const { t } = useLanguage();

  const visibleHymns =
    role === 'Super Admin'
      ? hymns
      : hymns.filter((hymn) => hymn.language === language);

  return (
    <section className="page-content">
      <div className="section-heading page-heading">
        <div>
          <h2>{t('manageHymns')}</h2>
          <p>
            {role === 'Super Admin'
              ? t('manageBothLanguages')
              : t('manageLanguageHymns', { language })}
          </p>
        </div>
        <button className="primary-button" onClick={onAdd}>
          ＋ {t('addNewHymn')}
        </button>
      </div>

      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>{t('hymnCollection')}</h2>
            <p>
              {visibleHymns.length} {t('hymns')}
            </p>
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>{t('hymnTitle')}</th>
                <th>{t('category')}</th>
                <th>{t('language')}</th>
                <th>{t('status')}</th>
                <th>{t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              {visibleHymns.map((hymn) => (
                <tr key={hymn.id}>
                  <td>
                    <strong>{hymn.title}</strong>
                    {hymn.revisionOf !== undefined && (
                      <small className="revision-label">
                        {t('proposedUpdate')}
                      </small>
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
                      {t(statusKeys[hymn.status])}
                    </span>
                  </td>
                  <td>
                    {canEditHymn(hymn) ? (
                      <button
                        type="button"
                        className="secondary-button edit-hymn-button"
                        onClick={() => onEdit(hymn)}
                      >
                        {t('edit')}
                      </button>
                    ) : (
                      <span className="form-hint">{t('viewOnly')}</span>
                    )}
                  </td>
                </tr>
              ))}
              {visibleHymns.length === 0 && (
                <tr>
                  <td colSpan={5}>{t('noHymnsFound')}</td>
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
  const { t } = useLanguage();

  const pending = hymns.filter((hymn) => hymn.status === 'Pending Approval');

  return (
    <section className="page-content">
      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>{t('pendingSubmissions')}</h2>
            <p>{t('reviewSubmissions')}</p>
          </div>
        </div>

        {pending.length === 0 ? (
          <p className="empty-state">{t('noPendingSubmissions')}</p>
        ) : (
          pending.map((hymn) => (
            <div className="approval-item" key={hymn.id}>
              <div>
                <h3>{hymn.title}</h3>
                <p>
                  {hymn.language} · {hymn.category}
                </p>
                <p>
                  {t('submittedBy')}: {t(roleKeys[hymn.createdBy])}
                </p>
                <p>
                  {t('source')}: {hymn.source || t('notProvided')}
                </p>
                {hymn.revisionOf !== undefined && (
                  <p>
                    <strong>{t('proposedChange')}</strong>{' '}
                    {t('originalRemainsPublished')}
                  </p>
                )}
              </div>
              <div className="approval-actions">
                <button
                  className="secondary-button"
                  onClick={() => onDecision(hymn.id, false)}
                >
                  {t('reject')}
                </button>
                <button
                  className="primary-button"
                  onClick={() => onDecision(hymn.id, true)}
                >
                  {t('approvePublish')}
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
  const { t } = useLanguage();

  const descriptions: Partial<Record<Page, TranslationKey>> = {
    'Approval Requests': 'reviewSubmissionsDescription',
    'User Management': 'userManagementDescription',
    'Archived Hymns': 'archivedHymnsDescription',
    'Audit Logs': 'auditLogsDescription',
    Notifications: 'notificationsDescription',
    Settings: 'settingsDescription',
  };

  const description = descriptions[page];

  return (
    <section className="page-content">
      <div className="content-card placeholder-card">
        <div className="placeholder-icon">✦</div>
        <h2>{t(pageKeys[page])}</h2>
        <p>
          {page === 'Archived Hymns' && role === 'Super Admin'
            ? `${t('archivedHymnsDescription')} (${t('manageBothLanguages')})`
            : page === 'Archived Hymns' && role !== 'Super Admin'
              ? `${t('archivedHymnsDescription')} (${language})`
              : description
                ? t(description)
                : t('featureComingLater')}
        </p>
        <span>{t('plannedFeature')}</span>
      </div>
    </section>
  );
}

export default App;
