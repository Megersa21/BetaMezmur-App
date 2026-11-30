import { useEffect, useState, type FormEvent } from 'react';
import Categories from './components/categories/Categories';
import {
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
import './styles/theme.css';
import { useAuth } from './auth/AuthContext';
import LoginPage from './auth/LoginPage';
import UserManagement from './components/users/UserManagement';
import {
  categoriesApi,
  languagesApi,
  hymnsApi,
  notificationsApi,
  type AdminCategory,
  type AdminHymnStatus,
  type HymnContribution,
  type Language as ApiLanguage,
} from './services/api';
import ForgotPasswordPage from './auth/ForgotPasswordPage';
import ResetPasswordPage from './auth/ResetPasswordPage';
import RegistrationPage from './auth/RegistrationPage';
import LanguageManagement from './components/languages/LanguageManagement';
import NotificationsView from './components/notifications/NotificationsView';
import SettingsView from './components/settings/SettingsView';
import ArchivedHymnsView from './components/hymns/ArchivedHymnsView';
import AuditLogsView from './components/audit-logs/AuditLogsView';

type Role = 'Super Admin' | 'Admin' | 'Language Admin' | 'Minor Admin';
type HymnPagination = {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

type HymnStatus = 'Draft' | 'Pending Approval' | 'Published' | 'Rejected';

type Page =
  | 'Dashboard'
  | 'Categories'
  | 'Manage Hymns'
  | 'Approval Requests'
  | 'User Management'
  | 'Archived Hymns'
  | 'Language Management'
  | 'Audit Logs'
  | 'Notifications'
  | 'Settings';

type Hymn = {
  id: string | number;
  translationId?: string;
  revisionId?: string;
  title: string;
  language: Language;
  category: string;
  lyrics: string;
  source: string;
  permissionConfirmed: boolean;
  status: HymnStatus;
  createdBy: Role | 'Unknown';
  revisionOf?: string | number;
};

type HymnValues = Omit<Hymn, 'id' | 'createdBy' | 'revisionOf'>;

const pageKeys: Record<Page, TranslationKey> = {
  Dashboard: 'dashboard',
  Categories: 'categories',
  'Manage Hymns': 'manageHymns',
  'Approval Requests': 'approvalRequests',
  'User Management': 'userManagement',
  'Language Management': 'languageManagement',
  'Archived Hymns': 'archivedHymns',
  'Audit Logs': 'auditLogs',
  Notifications: 'notifications',
  Settings: 'settings',
};

const roleKeys: Record<Role, TranslationKey> = {
  'Super Admin': 'superAdmin',
  Admin: 'userManagement',
  'Language Admin': 'languageAdmin',
  'Minor Admin': 'minorAdmin',
};

const roleDescriptionKeys: Record<Role, TranslationKey> = {
  'Super Admin': 'fullApplicationControl',
  Admin: 'userManagementDescription',
  'Language Admin': 'languageContentManager',
  'Minor Admin': 'hymnContributor',
};

const statusKeys: Partial<Record<HymnStatus, TranslationKey>> = {
  Draft: 'draft',
  'Pending Approval': 'pending',
  Published: 'published',
};

const statusMap: Record<AdminHymnStatus, HymnStatus> = {
  DRAFT: 'Draft',
  PENDING: 'Pending Approval',
  APPROVED: 'Published',
  REJECTED: 'Rejected',
};

function resolveHymnLanguage(language: {
  name: string;
  code: string;
}): Language | null {
  const code = language.code.trim().toLowerCase();
  const name = language.name.trim().toLowerCase();

  if (code === 'om' || name.includes('oromo') || name.includes('afaan')) {
    return 'Afaan Oromoo';
  }

  if (code === 'am' || name.includes('amharic')) {
    return 'Amharic';
  }

  return null;
}

function getAssignedHymnLanguage(
  languages: { name: string; code: string }[],
): Language | null {
  if (languages.length !== 1) {
    return null;
  }

  return resolveHymnLanguage(languages[0]);
}

function getStatusLabel(
  status: HymnStatus,
  t: (key: TranslationKey) => string,
) {
  const translationKey = statusKeys[status];

  return translationKey ? t(translationKey) : status;
}

function App() {
  const { interfaceLanguage, setInterfaceLanguage, t } = useLanguage();
  const { user, accessToken, isLoading, logout } = useAuth();

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return localStorage.getItem('betamezmur-admin-theme') === 'dark'
      ? 'dark'
      : 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('betamezmur-admin-theme', theme);
  }, [theme]);

  const [authPath, setAuthPath] = useState(() => window.location.pathname);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetToken, setResetToken] = useState(
    () => new URLSearchParams(window.location.search).get('token') ?? '',
  );

  useEffect(() => {
    function handlePopState() {
      setAuthPath(window.location.pathname);
      setShowForgotPassword(false);
    }

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  function navigateAuth(path: '/' | '/register') {
    window.history.pushState({}, '', path);
    setAuthPath(path);
    setShowForgotPassword(false);
  }

  const [activePage, setActivePage] = useState<Page>('Dashboard');
  const [categories, setCategories] = useState<Category[]>([]);
  const [adminCategories, setAdminCategories] = useState<AdminCategory[]>([]);

  const [availableLanguages, setAvailableLanguages] = useState<ApiLanguage[]>(
    [],
  );
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [categoriesError, setCategoriesError] = useState('');
  const [categoryFeedback, setCategoryFeedback] = useState('');
  const [hymns, setHymns] = useState<Hymn[]>([]);
  const [hymnsLoading, setHymnsLoading] = useState(true);
  const [hymnsError, setHymnsError] = useState('');
  const [manageHymns, setManageHymns] = useState<Hymn[]>([]);
  const [manageHymnsLoading, setManageHymnsLoading] = useState(true);
  const [manageHymnSearch, setManageHymnSearch] = useState('');
  const [manageHymnLanguageId, setManageHymnLanguageId] = useState('');

  const [manageHymnCategoryId, setManageHymnCategoryId] = useState('');
  const [manageHymnsPagination, setManageHymnsPagination] =
    useState<HymnPagination>({
      page: 1,
      limit: 50,
      totalItems: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    });
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [hymnContributions, setHymnContributions] = useState<
    HymnContribution[]
  >([]);
  const [hymnContributionsLoading, setHymnContributionsLoading] =
    useState(false);
  const [hymnContributionsError, setHymnContributionsError] = useState('');

  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [showHymnForm, setShowHymnForm] = useState(false);
  const [editingHymn, setEditingHymn] = useState<Hymn | null>(null);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const isGlobalAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  useEffect(() => {
    if (!user || !accessToken) {
      setCategories([]);
      setAdminCategories([]);
      setAvailableLanguages([]);
      setCategoriesLoading(false);
      setCategoriesError('');
      return;
    }

    let cancelled = false;

    const token = accessToken;
    const currentUser = user;

    async function loadCategories() {
      setCategoriesLoading(true);
      setCategoriesError('');

      try {
        const languageList = await languagesApi.listLanguages();

        const categoryList =
          currentUser.role === 'SUPER_ADMIN' || currentUser.role === 'ADMIN'
            ? (
                await categoriesApi.listAdminCategories(token, {
                  page: 1,
                  limit: 50,
                })
              ).data
            : (
                await categoriesApi.listAssignedCategories(token, {
                  page: 1,
                  limit: 50,
                })
              ).data;

        if (cancelled) return;

        const amharicLanguage = languageList.find(
          (language) => language.code.toLowerCase() === 'am',
        );

        const oromoLanguage = languageList.find(
          (language) => language.code.toLowerCase() === 'om',
        );

        const mappedCategories: Category[] = categoryList.map((item) => {
          const amharicTranslation = item.translations.find(
            (translation) =>
              amharicLanguage &&
              String(translation.languageId) === String(amharicLanguage.id),
          );

          const oromoTranslation = item.translations.find(
            (translation) =>
              oromoLanguage &&
              String(translation.languageId) === String(oromoLanguage.id),
          );

          return {
            id: item.id,
            amharicName: amharicTranslation?.name ?? '',
            oromoName: oromoTranslation?.name ?? '',
            imagePath: generateImagePath(
              item.slug ||
                oromoTranslation?.name ||
                amharicTranslation?.name ||
                'category',
            ),
          };
        });

        setAvailableLanguages(languageList);
        setAdminCategories(categoryList);
        setCategories(mappedCategories);
        console.log('CATEGORY API DATA:', categoryList);
        console.log('MAPPED CATEGORIES:', mappedCategories);
      } catch (error) {
        if (!cancelled) {
          setCategoriesError(
            error instanceof Error
              ? error.message
              : 'Unable to load categories.',
          );
        }
      } finally {
        if (!cancelled) {
          setCategoriesLoading(false);
        }
      }
    }

    void loadCategories();

    return () => {
      cancelled = true;
    };
  }, [user, accessToken]);

  useEffect(() => {
    if (!user || !accessToken) {
      setHymnContributions([]);
      setHymnContributionsLoading(false);
      setHymnContributionsError('');
      return;
    }

    const token = accessToken;
    let cancelled = false;

    async function loadHymnContributions() {
      setHymnContributionsLoading(true);
      setHymnContributionsError('');

      try {
        const data = await hymnsApi.getContributions(token);

        if (!cancelled) {
          setHymnContributions(data);
        }
      } catch (error) {
        if (!cancelled) {
          setHymnContributionsError(
            error instanceof Error
              ? error.message
              : 'Unable to load hymn contributions.',
          );
        }
      } finally {
        if (!cancelled) {
          setHymnContributionsLoading(false);
        }
      }
    }

    void loadHymnContributions();

    return () => {
      cancelled = true;
    };
  }, [user, accessToken]);
  useEffect(() => {
    if (!categoryFeedback) return;

    const timeout = window.setTimeout(() => {
      setCategoryFeedback('');
    }, 5000);

    return () => window.clearTimeout(timeout);
  }, [categoryFeedback]);

  useEffect(() => {
    if (!categoriesError) return;

    const timeout = window.setTimeout(() => {
      setCategoriesError('');
    }, 5000);

    return () => window.clearTimeout(timeout);
  }, [categoriesError]);

  useEffect(() => {
    if (!hymnsError) return;

    const timeout = window.setTimeout(() => {
      setHymnsError('');
    }, 5000);

    return () => window.clearTimeout(timeout);
  }, [hymnsError]);

  useEffect(() => {
    if (!logoutError) return;

    const timeout = window.setTimeout(() => {
      setLogoutError('');
    }, 5000);

    return () => window.clearTimeout(timeout);
  }, [logoutError]);

  async function refreshManageHymns(
    requestedPage = manageHymnsPagination.page,
    filterOverrides?: {
      q?: string;
      languageId?: string;
      categoryId?: string;
    },
  ) {
    const filters = {
      q: filterOverrides?.q ?? manageHymnSearch,
      languageId: filterOverrides?.languageId ?? manageHymnLanguageId,
      categoryId: filterOverrides?.categoryId ?? manageHymnCategoryId,
    };
    if (!user || !accessToken) return;

    setManageHymnsLoading(true);

    try {
      let result = await hymnsApi.listAdminHymns(accessToken, {
        page: requestedPage,
        limit: 50,
        ...(filters.q ? { q: filters.q } : {}),
        ...(filters.languageId ? { languageId: filters.languageId } : {}),
        ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      });

      const safePage = Math.max(
        1,
        Math.min(requestedPage, result.pagination.totalPages || 1),
      );

      if (safePage !== requestedPage) {
        result = await hymnsApi.listAdminHymns(accessToken, {
          page: safePage,
          limit: 50,
          ...(filters.q ? { q: filters.q } : {}),
          ...(filters.languageId ? { languageId: filters.languageId } : {}),
          ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
        });
      }

      const currentRole: Role =
        user.role === 'SUPER_ADMIN'
          ? 'Super Admin'
          : user.role === 'ADMIN'
            ? 'Admin'
            : user.role === 'LANGUAGE_ADMIN'
              ? 'Language Admin'
              : 'Minor Admin';

      const mappedHymns: Hymn[] = result.data.flatMap((item) => {
        const hymnLanguage = resolveHymnLanguage({
          name: item.languageName,
          code: '',
        });

        if (!hymnLanguage) return [];

        return [
          {
            id: item.hymnId,
            translationId: item.translationId,
            revisionId: item.revisionId,
            title: item.title,
            language: hymnLanguage,
            category:
              item.categories?.map((category) => category.name).join(', ') ||
              '—',
            lyrics: item.lyrics,
            source: '',
            permissionConfirmed: false,
            status: statusMap[item.status],
            createdBy: item.createdBy === user.id ? currentRole : 'Unknown',
          },
        ];
      });

      setManageHymns(mappedHymns);
      setManageHymnsPagination(result.pagination);
    } catch (error) {
      setHymnsError(
        error instanceof Error ? error.message : 'Unable to load hymns.',
      );
    } finally {
      setManageHymnsLoading(false);
    }
  }

  async function refreshHymns() {
    if (!user || !accessToken) return;

    setHymnsLoading(true);
    setHymnsError('');

    try {
      // Fetch the first page.
      const firstPage = await hymnsApi.listAdminHymns(accessToken, {
        page: 1,
        limit: 100,
      });

      // Keep all hymns from the first page.
      const allHymns = [...firstPage.data];

      // Fetch every remaining page.
      for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
        const nextPage = await hymnsApi.listAdminHymns(accessToken, {
          page,
          limit: 100,
        });

        allHymns.push(...nextPage.data);
      }

      const currentRole: Role =
        user.role === 'SUPER_ADMIN'
          ? 'Super Admin'
          : user.role === 'ADMIN'
            ? 'Admin'
            : user.role === 'LANGUAGE_ADMIN'
              ? 'Language Admin'
              : 'Minor Admin';

      const mappedHymns: Hymn[] = allHymns.flatMap((item) => {
        const hymnLanguage = resolveHymnLanguage({
          name: item.languageName,
          code: '',
        });

        if (!hymnLanguage) {
          return [];
        }

        return [
          {
            id: item.hymnId,
            translationId: item.translationId,
            revisionId: item.revisionId,
            title: item.title,
            language: hymnLanguage,
            category:
              item.categories?.map((category) => category.name).join(', ') ||
              '—',
            lyrics: item.lyrics,
            source: '',
            permissionConfirmed: false,
            status: statusMap[item.status],
            createdBy: item.createdBy === user.id ? currentRole : 'Unknown',
          },
        ];
      });

      setHymns(mappedHymns);
      await refreshManageHymns();
    } catch (error) {
      setHymnsError(
        error instanceof Error ? error.message : 'Unable to load hymns.',
      );
    } finally {
      setHymnsLoading(false);
    }
  }

  useEffect(() => {
    if (!user || !accessToken) {
      setHymnsLoading(false);
      setHymns([]);
      return;
    }

    void refreshHymns();

    notificationsApi
      .getUnreadCount(accessToken)
      .then((count) => setUnreadNotificationsCount(count))
      .catch(() => {});
  }, [user, accessToken]);

  async function handleLogout() {
    setIsLoggingOut(true);
    setLogoutError('');

    try {
      await logout();
    } catch {
      setLogoutError(
        'Unable to contact the server. Your local session has been cleared.',
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  if (isLoading) {
    return (
      <div className="auth-loading">
        <div className="auth-loading-spinner" />
        <p>Restoring your admin session...</p>
      </div>
    );
  }

  if (!user) {
    if (resetToken) {
      return (
        <ResetPasswordPage
          token={resetToken}
          onBackToLogin={() => {
            setResetToken('');
            window.history.replaceState({}, document.title, '/');
            setAuthPath('/');
            setShowForgotPassword(false);
          }}
        />
      );
    }

    if (showForgotPassword) {
      return <ForgotPasswordPage onBack={() => setShowForgotPassword(false)} />;
    }

    if (authPath === '/register') {
      return <RegistrationPage onBackToLogin={() => navigateAuth('/')} />;
    }

    return <LoginPage onForgotPassword={() => setShowForgotPassword(true)} />;
  }

  const role: Role =
    user.role === 'SUPER_ADMIN'
      ? 'Super Admin'
      : user.role === 'ADMIN'
        ? 'Admin'
        : user.role === 'LANGUAGE_ADMIN'
          ? 'Language Admin'
          : 'Minor Admin';

  const assignedHymnLanguage = getAssignedHymnLanguage(user.languages);

  const hasHymnLanguageAssignment =
    role === 'Super Admin' || role === 'Admin' || assignedHymnLanguage !== null;

  const language: Language = assignedHymnLanguage ?? 'Afaan Oromoo';

  const menuItems: { name: Page; icon: string }[] = [
    { name: 'Dashboard', icon: '▦' },

    ...(isGlobalAdmin ? [{ name: 'Categories' as Page, icon: '▤' }] : []),

    ...(role === 'Super Admin' ||
    role === 'Admin' ||
    role === 'Language Admin' ||
    role === 'Minor Admin'
      ? [{ name: 'Manage Hymns' as Page, icon: '📖' }]
      : []),

    ...(isGlobalAdmin
      ? [
          { name: 'Approval Requests' as Page, icon: '✓' },
          { name: 'Language Management' as Page, icon: '🌐' },
        ]
      : []),

    ...(isGlobalAdmin ? [{ name: 'User Management' as Page, icon: '♙' }] : []),

    ...(role === 'Super Admin' ||
    role === 'Admin' ||
    role === 'Language Admin' ||
    role === 'Minor Admin'
      ? [{ name: 'Archived Hymns' as Page, icon: '▣' }]
      : []),

    ...(isGlobalAdmin ? [{ name: 'Audit Logs' as Page, icon: '◷' }] : []),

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

  async function saveCategory(names: {
    oromoName: string;
    amharicName: string;
  }) {
    if (!accessToken) {
      setCategoriesError('Your session has expired. Please log in again.');
      return;
    }

    const amharicLanguage = availableLanguages.find(
      (language) => language.code.toLowerCase() === 'am',
    );

    const oromoLanguage = availableLanguages.find(
      (language) => language.code.toLowerCase() === 'om',
    );

    if (!amharicLanguage || !oromoLanguage) {
      setCategoriesError(
        'Amharic or Afaan Oromoo language configuration was not found.',
      );
      return;
    }

    setCategoriesLoading(true);
    setCategoriesError('');

    try {
      if (editingCategory) {
        const existingCategory = adminCategories.find(
          (category) => category.id === String(editingCategory.id),
        );

        if (!existingCategory) {
          throw new Error('The category could not be found on the server.');
        }

        const translations = [
          {
            languageId: amharicLanguage.id,
            name: names.amharicName,
          },
          {
            languageId: oromoLanguage.id,
            name: names.oromoName,
          },
        ];

        for (const translation of translations) {
          const existingTranslation = existingCategory.translations.find(
            (item) => item.languageId === translation.languageId,
          );

          if (existingTranslation) {
            await categoriesApi.updateCategoryTranslation(
              accessToken,
              existingCategory.id,
              translation.languageId,
              { name: translation.name },
            );
          } else {
            await categoriesApi.createCategoryTranslation(
              accessToken,
              existingCategory.id,
              translation.languageId,
              { name: translation.name },
            );
          }
        }
      } else {
        const slug =
          names.oromoName
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || `category-${Date.now()}`;

        await categoriesApi.createCategory(accessToken, {
          slug,
          translations: [
            {
              languageId: amharicLanguage.id,
              name: names.amharicName,
            },
            {
              languageId: oromoLanguage.id,
              name: names.oromoName,
            },
          ],
        });
      }

      const result = await categoriesApi.listAdminCategories(accessToken, {
        page: 1,
        limit: 100,
      });

      const updatedCategories = result.data.map((item) => {
        const amharicTranslation = item.translations.find(
          (translation) => translation.languageId === amharicLanguage.id,
        );

        const oromoTranslation = item.translations.find(
          (translation) => translation.languageId === oromoLanguage.id,
        );

        return {
          id: item.id,
          amharicName: amharicTranslation?.name ?? '',
          oromoName: oromoTranslation?.name ?? '',
          imagePath: generateImagePath(
            item.slug ||
              oromoTranslation?.name ||
              amharicTranslation?.name ||
              'category',
          ),
        };
      });

      setAdminCategories(result.data);
      setCategories(updatedCategories);
      setEditingCategory(null);
      setShowCategoryForm(false);
    } catch (error) {
      setCategoriesError(
        error instanceof Error ? error.message : 'Unable to save the category.',
      );
    } finally {
      setCategoriesLoading(false);
    }
  }

  async function handleDeleteCategory(category: Category) {
    if (!user || user.role !== 'SUPER_ADMIN') {
      setCategoriesError('Only the Super Admin can delete categories.');
      return;
    }

    if (!accessToken) {
      setCategoriesError('Your session has expired. Please log in again.');
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete this category?\n\nAmharic: ${category.amharicName}\nAfaan Oromoo: ${category.oromoName}\n\nCategories assigned to hymns cannot be deleted. This action cannot be undone.`,
    );

    if (!confirmed) return;

    setCategoriesLoading(true);
    setCategoriesError('');
    setCategoryFeedback('');

    try {
      await categoriesApi.deleteCategory(accessToken, String(category.id));

      const result = await categoriesApi.listAdminCategories(accessToken, {
        page: 1,
        limit: 100,
      });

      const amharicLanguage = availableLanguages.find(
        (language) => language.code.toLowerCase() === 'am',
      );
      const oromoLanguage = availableLanguages.find(
        (language) => language.code.toLowerCase() === 'om',
      );

      const updatedCategories: Category[] = result.data.map((item) => {
        const amharicTranslation = item.translations.find(
          (translation) =>
            String(translation.languageId) === String(amharicLanguage?.id),
        );

        const oromoTranslation = item.translations.find(
          (translation) =>
            String(translation.languageId) === String(oromoLanguage?.id),
        );

        return {
          id: item.id,
          amharicName: amharicTranslation?.name ?? '',
          oromoName: oromoTranslation?.name ?? '',
          imagePath: generateImagePath(
            item.slug ||
              oromoTranslation?.name ||
              amharicTranslation?.name ||
              'category',
          ),
        };
      });

      setAdminCategories(result.data);
      setCategories(updatedCategories);
      setCategoryFeedback('Category deleted successfully.');
    } catch (error) {
      setCategoriesError(
        error instanceof Error
          ? error.message
          : 'Unable to delete the category.',
      );
    } finally {
      setCategoriesLoading(false);
    }
  }

  function canEditHymn(hymn: Hymn) {
    if (role === 'Super Admin' || role === 'Admin') return true;

    if (!assignedHymnLanguage) return false;

    if (hymn.language !== assignedHymnLanguage) return false;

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

  async function saveHymn(values: HymnValues) {
    if (
      role !== 'Super Admin' &&
      role !== 'Admin' &&
      (!assignedHymnLanguage || values.language !== assignedHymnLanguage)
    ) {
      setHymnsError(
        'You can only manage hymns in your assigned language. Contact the Super Admin if your assignment is incorrect.',
      );
      return;
    }

    if (!accessToken) {
      setHymnsError('Your session has expired. Please log in again.');
      return;
    }

    setHymnsError('');
    setHymnsLoading(true);

    try {
      const selectedLang = availableLanguages.find((l) => {
        if (values.language === 'Amharic') return l.code.toLowerCase() === 'am';
        if (values.language === 'Afaan Oromoo')
          return l.code.toLowerCase() === 'om';
        return false;
      });

      if (!selectedLang) {
        throw new Error(
          `Language configuration for ${values.language} was not found on the server.`,
        );
      }

      if (!editingHymn) {
        // Create new hymn draft
        const created = await hymnsApi.createHymn(
          accessToken,
          selectedLang.id,
          {
            title: values.title,
            lyrics: values.lyrics,
          },
        );

        // Assign the selected category before submitting the hymn.
        if (values.category?.trim()) {
          const cat = adminCategories.find(
            (c) =>
              c.slug === values.category ||
              c.translations.some((t) => t.name === values.category),
          );

          if (!cat) {
            throw new Error(
              'The selected category could not be found. Please refresh the category list and try again.',
            );
          }

          await hymnsApi.assignCategories(accessToken, created.hymnId, [
            cat.id,
          ]);
        }

        // If submitted for approval (or not draft)
        if (values.status === 'Pending Approval' || role === 'Minor Admin') {
          await hymnsApi.submitRevision(
            accessToken,
            created.translationId,
            created.revisionId,
          );
        } else if (
          values.status === 'Published' &&
          (role === 'Super Admin' ||
            role === 'Admin' ||
            role === 'Language Admin')
        ) {
          await hymnsApi.submitRevision(
            accessToken,
            created.translationId,
            created.revisionId,
          );
          await hymnsApi.approveRevision(
            accessToken,
            created.translationId,
            created.revisionId,
            'Published by administrator.',
          );
        }
      } else {
        // Create revision for existing translation
        if (!editingHymn.translationId) {
          throw new Error(
            'Translation identifier missing for the selected hymn.',
          );
        }

        const newRevision = await hymnsApi.createRevision(
          accessToken,
          editingHymn.translationId,
          {
            title: values.title,
            lyrics: values.lyrics,
          },
        );

        if (values.status === 'Pending Approval' || role === 'Minor Admin') {
          await hymnsApi.submitRevision(
            accessToken,
            editingHymn.translationId,
            newRevision.revisionId,
          );
        } else if (
          values.status === 'Published' &&
          (role === 'Super Admin' ||
            role === 'Admin' ||
            role === 'Language Admin')
        ) {
          await hymnsApi.submitRevision(
            accessToken,
            editingHymn.translationId,
            newRevision.revisionId,
          );
          await hymnsApi.approveRevision(
            accessToken,
            editingHymn.translationId,
            newRevision.revisionId,
            'Published revision by administrator.',
          );
        }
      }

      await refreshHymns();
      setEditingHymn(null);
      setShowHymnForm(false);
    } catch (error) {
      setHymnsError(
        error instanceof Error ? error.message : 'Unable to save the hymn.',
      );
    } finally {
      setHymnsLoading(false);
    }
  }

  async function handleDeleteHymn(hymn: Hymn) {
    if (!accessToken) return;

    const reason = window.prompt(
      `Please provide a reason for archiving/deleting "${hymn.title}":`,
      'Archived by administrator.',
    );

    if (reason === null) return;
    const trimmedReason = reason.trim() || 'Archived by administrator.';

    setHymnsLoading(true);
    setHymnsError('');

    try {
      await hymnsApi.deleteHymn(accessToken, String(hymn.id), trimmedReason);
      await refreshHymns();
    } catch (error) {
      setHymnsError(
        error instanceof Error ? error.message : 'Unable to archive the hymn.',
      );
    } finally {
      setHymnsLoading(false);
    }
  }

  async function handleApprovalDecision(
    id: string | number,
    approved: boolean,
  ) {
    if (!accessToken) {
      setHymnsError('Your session has expired. Please log in again.');
      return;
    }

    const submitted = hymns.find((hymn) => hymn.id === id);

    if (!submitted) return;

    let reviewNotes: string | undefined;

    if (!approved) {
      const promptResult = window.prompt(
        'Please enter a reason or notes for rejecting this revision:',
        'Requires correction or additional verification.',
      );

      if (promptResult === null) return;
      reviewNotes =
        promptResult.trim() || 'Revision rejected by administrator.';
    } else {
      reviewNotes = 'Approved by administrator.';
    }

    setHymnsError('');
    setHymnsLoading(true);

    try {
      if (approved) {
        await hymnsApi.approveRevision(
          accessToken,
          submitted.translationId!,
          submitted.revisionId!,
          reviewNotes,
        );
      } else {
        await hymnsApi.rejectRevision(
          accessToken,
          submitted.translationId!,
          submitted.revisionId!,
          reviewNotes,
        );
      }

      await refreshHymns();
    } catch (error) {
      setHymnsError(
        error instanceof Error
          ? error.message
          : 'Unable to process the approval decision.',
      );
    } finally {
      setHymnsLoading(false);
    }
  }

  function changeInterfaceLanguage(value: string) {
    setInterfaceLanguage(value as 'en' | 'am' | 'om');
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
          <div className="brand-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M3 5.5C6.5 4.5 9.5 5.2 12 7.2V20C9.5 18 6.5 17.3 3 18.3V5.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M21 5.5C17.5 4.5 14.5 5.2 12 7.2V20C14.5 18 17.5 17.3 21 18.3V5.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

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

              {item.name === 'Approval Requests' && isGlobalAdmin && (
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
            <div className="desktop-topbar-controls">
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

            <button
              type="button"
              className="notification-button"
              onClick={() => navigate('Notifications')}
              aria-label={t('notifications')}
              title={t('notifications')}
              style={{ position: 'relative' }}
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
              {unreadNotificationsCount > 0 ? (
                <span
                  style={{
                    position: 'absolute',
                    top: '-4px',
                    right: '-4px',
                    backgroundColor: '#ef4444',
                    color: '#fff',
                    borderRadius: '10px',
                    padding: '1px 5px',
                    fontSize: '0.7rem',
                    fontWeight: 'bold',
                    lineHeight: '1',
                  }}
                >
                  {unreadNotificationsCount}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              className="theme-toggle-button"
              onClick={() =>
                setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
              }
              aria-label={
                theme === 'dark'
                  ? 'Switch to light mode'
                  : 'Switch to dark mode'
              }
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? (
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
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
                </svg>
              ) : (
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
                  <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />
                </svg>
              )}
            </button>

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
                        ? 'ሌሎች አማራጮች'
                        : interfaceLanguage === 'om'
                          ? 'Filannoowwan biroo'
                          : 'More options'}
                    </div>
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

                    <div className="mobile-account-section">
                      <button
                        type="button"
                        className="mobile-logout-button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          void handleLogout();
                        }}
                        disabled={isLoggingOut}
                      >
                        {isLoggingOut ? 'Logging out...' : 'Logout'}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="topbar-account">
              <button
                type="button"
                className="logout-button"
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                {isLoggingOut ? 'Logging out...' : 'Logout'}
              </button>
            </div>
          </div>
        </header>

        {logoutError && (
          <p className="form-error" role="alert">
            {logoutError}
          </p>
        )}

        {!hasHymnLanguageAssignment && (
          <div className="content-card" role="alert">
            <p className="form-error">
              Your account must have exactly one valid hymn language assigned
              (Amharic or Afaan Oromoo). Hymn management is unavailable until
              the Super Admin corrects your language assignment.
            </p>
          </div>
        )}

        {hymnsLoading && (
          <p className="form-hint">Loading hymns from the server...</p>
        )}

        {hymnsError &&
          !(
            showHymnForm &&
            hymnsError.includes(
              'These lyrics already exist in the selected language.',
            )
          ) && (
            <p className="form-error" role="alert">
              {hymnsError}
            </p>
          )}

        {activePage === 'Categories' && categoriesLoading && (
          <p className="form-hint">Loading categories from the server...</p>
        )}

        {activePage === 'Categories' && categoriesError && (
          <p className="form-error" role="alert">
            {categoriesError}
          </p>
        )}

        {activePage === 'Categories' && categoryFeedback && (
          <p className="form-hint" role="status">
            {categoryFeedback}
          </p>
        )}

        {activePage === 'Dashboard' && (
          <Dashboard
            role={role}
            language={language}
            hasHymnLanguageAssignment={hasHymnLanguageAssignment}
            categoriesCount={categories.length}
            hymns={hymns}
            hymnContributions={hymnContributions}
            hymnContributionsLoading={hymnContributionsLoading}
            hymnContributionsError={hymnContributionsError}
            onNavigate={navigate}
          />
        )}

        {activePage === 'Categories' &&
          isGlobalAdmin &&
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
              canDelete={user.role === 'SUPER_ADMIN'}
              onDelete={handleDeleteCategory}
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
          (!hasHymnLanguageAssignment ? (
            <section className="page-content">
              <div className="content-card">
                <h2>{t('manageHymns')}</h2>
                <p className="form-error">
                  Hymn management is disabled because your account does not have
                  exactly one valid assigned hymn language. Please contact the
                  Super Admin.
                </p>
              </div>
            </section>
          ) : showHymnForm ? (
            <HymnForm
              key={editingHymn?.id ?? 'new-hymn'}
              role={role}
              language={language}
              interfaceLanguage={interfaceLanguage}
              categories={categories}
              initialHymn={editingHymn}
              serverError={hymnsError}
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
              hymns={manageHymns}
              interfaceLanguage={interfaceLanguage}
              availableLanguages={availableLanguages}
              hymnsLoading={manageHymnsLoading}
              pagination={manageHymnsPagination}
              categories={adminCategories}
              search={manageHymnSearch}
              selectedCategoryId={manageHymnCategoryId}
              selectedLanguageId={manageHymnLanguageId}
              onLanguageChange={(value) => {
                setManageHymnLanguageId(value);
                void refreshManageHymns(1, {
                  q: manageHymnSearch,
                  languageId: value,
                  categoryId: manageHymnCategoryId,
                });
              }}
              onSearchChange={(value) => {
                setManageHymnSearch(value);
                void refreshManageHymns(1, {
                  q: value,

                  categoryId: manageHymnCategoryId,
                });
              }}
              onCategoryChange={(value) => {
                setManageHymnCategoryId(value);
                void refreshManageHymns(1, {
                  q: manageHymnSearch,

                  categoryId: value,
                });
              }}
              onPageChange={(page) => void refreshManageHymns(page)}
              onAdd={() => {
                setEditingHymn(null);
                setShowHymnForm(true);
              }}
              onEdit={openEditHymn}
              onDelete={handleDeleteHymn}
              canEditHymn={canEditHymn}
            />
          ))}

        {activePage === 'Approval Requests' && isGlobalAdmin && (
          <ApprovalRequests hymns={hymns} onDecision={handleApprovalDecision} />
        )}

        {activePage === 'User Management' && isGlobalAdmin && (
          <UserManagement />
        )}

        {activePage === 'Language Management' && isGlobalAdmin && (
          <LanguageManagement />
        )}

        {activePage === 'Archived Hymns' && (
          <ArchivedHymnsView onHymnRestored={refreshHymns} />
        )}

        {activePage === 'Audit Logs' && isGlobalAdmin && <AuditLogsView />}

        {activePage === 'Notifications' && (
          <NotificationsView
            onUnreadCountChange={setUnreadNotificationsCount}
          />
        )}

        {activePage === 'Settings' && <SettingsView />}
      </main>
    </div>
  );
}

function Dashboard({
  role,
  language,
  hasHymnLanguageAssignment,
  categoriesCount,
  hymns,
  hymnContributions,
  hymnContributionsLoading,
  hymnContributionsError,
  onNavigate,
}: {
  role: Role;
  language: Language;
  hasHymnLanguageAssignment: boolean;
  categoriesCount: number;
  hymns: Hymn[];
  hymnContributions: HymnContribution[];
  hymnContributionsLoading: boolean;
  hymnContributionsError: string;
  onNavigate: (page: Page) => void;
}) {
  const { t } = useLanguage();

  const isSuperAdmin = role === 'Super Admin';
  const isGlobalAdmin = isSuperAdmin || role === 'Admin';
  const isMinorAdmin = role === 'Minor Admin';

  const visibleHymns = isGlobalAdmin
    ? hymns
    : hasHymnLanguageAssignment
      ? hymns.filter((hymn) => hymn.language === language)
      : [];

  const stats = isGlobalAdmin
    ? [
        {
          title: t('totalCategories'),
          value: categoriesCount,
          icon: '▤',
        },
        {
          title: t('totalHymns'),
          value: hymns.length,
          icon: '',
        },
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
            icon: '',
          },
        ]
      : [
          {
            title: t('totalHymns'),
            value: visibleHymns.length,
            icon: '',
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
            {isGlobalAdmin
              ? t('overseeContent')
              : hasHymnLanguageAssignment
                ? t('manageLanguageContent', { language })
                : 'Your hymn-language assignment is missing or invalid.'}
          </p>
        </div>
        <div className="welcome-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="M3 5.5C6.5 4.5 9.5 5.2 12 7.2V20C9.5 18 6.5 17.3 3 18.3V5.5Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M21 5.5C17.5 4.5 14.5 5.2 12 7.2V20C14.5 18 17.5 17.3 21 18.3V5.5Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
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

      {isGlobalAdmin && (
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
      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>Hymn Contributions</h2>
            <p>Hymns originally added by each administrator</p>
          </div>
        </div>

        {hymnContributionsLoading ? (
          <p>Loading hymn contributions...</p>
        ) : hymnContributionsError ? (
          <p role="alert">{hymnContributionsError}</p>
        ) : hymnContributions.length === 0 ? (
          <p>
            No administrator hymn contributions found in your assigned scope.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '12px' }}>
                    Administrator
                  </th>
                  <th style={{ textAlign: 'left', padding: '12px' }}>Role</th>
                  <th style={{ textAlign: 'right', padding: '12px' }}>
                    Hymns Added
                  </th>
                </tr>
              </thead>
              <tbody>
                {hymnContributions.map((contribution) => {
                  const contributionRole: Record<
                    HymnContribution['role'],
                    string
                  > = {
                    SUPER_ADMIN: 'Super Admin',
                    ADMIN: 'Admin',
                    LANGUAGE_ADMIN: 'Language Admin',
                    MINOR_ADMIN: 'Minor Admin',
                  };

                  return (
                    <tr key={contribution.userId}>
                      <td style={{ padding: '12px' }}>
                        {contribution.fullName}
                      </td>
                      <td style={{ padding: '12px' }}>
                        {contributionRole[contribution.role]}
                      </td>
                      <td
                        style={{
                          textAlign: 'right',
                          padding: '12px',
                          fontWeight: 600,
                        }}
                      >
                        {contribution.hymnCount}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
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
          hymns={visibleHymns
            .filter((hymn) => !isMinorAdmin || hymn.createdBy === 'Minor Admin')
            .slice(0, 5)}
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
                  {getStatusLabel(hymn.status, t)}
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

function CategoryForm({
  initialCategory,
  onSave,
  onCancel,
}: {
  initialCategory: Category | null;
  onSave: (names: { oromoName: string; amharicName: string }) => void;
  onCancel: () => void;
}) {
  const { t } = useLanguage();

  const [amharicName, setAmharicName] = useState(
    initialCategory?.amharicName ?? '',
  );

  const [oromoName, setOromoName] = useState(initialCategory?.oromoName ?? '');
  const [error, setError] = useState('');

  const isEditing = initialCategory !== null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!amharicName.trim() || !oromoName.trim()) {
      setError(t('enterBothCategoryNames'));
      return;
    }

    onSave({
      amharicName: amharicName.trim(),
      oromoName: oromoName.trim(),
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
          <label htmlFor="category-amharic">{t('categoryNameAmharic')}</label>

          <input
            id="category-amharic"
            value={amharicName}
            onChange={(event) => {
              setAmharicName(event.target.value);
              setError('');
            }}
            placeholder="ምሳሌ፡ ቅዱስ ገብርኤል"
            required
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
            required
          />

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
  interfaceLanguage,
  categories,
  initialHymn,
  serverError,
  onSave,
  onCancel,
}: {
  role: Role;
  language: Language;
  interfaceLanguage: 'en' | 'am' | 'om';

  categories: Category[];
  initialHymn: Hymn | null;
  serverError: string;
  onSave: (hymn: HymnValues) => void;
  onCancel: () => void;
}) {
  const { t } = useLanguage();

  const [title, setTitle] = useState(initialHymn?.title ?? '');

  const [selectedLanguage, setSelectedLanguage] = useState<Language>(
    interfaceLanguage === 'am'
      ? 'Amharic'
      : interfaceLanguage === 'om'
        ? 'Afaan Oromoo'
        : (initialHymn?.language ??
          (role === 'Super Admin' || role === 'Admin'
            ? 'Afaan Oromoo'
            : language)),
  );
  useEffect(() => {
    if (interfaceLanguage === 'am') {
      setSelectedLanguage('Amharic');
    } else if (interfaceLanguage === 'om') {
      setSelectedLanguage('Afaan Oromoo');
    }
  }, [interfaceLanguage]);
  const initialCategory = categories.find(
    (category) =>
      category.oromoName === initialHymn?.category ||
      category.amharicName === initialHymn?.category,
  );

  const [categoryId, setCategoryId] = useState(
    initialCategory ? String(initialCategory.id) : '',
  );
  const categoryLanguage = selectedLanguage;
  const [lyrics, setLyrics] = useState(initialHymn?.lyrics ?? '');

  const source =
    selectedLanguage === 'Amharic'
      ? 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተ ክርስቲያን'
      : 'Mana Amantaa Ortodoksii Tewaahidoo Itoophiyaa';

  const [permissionConfirmed, setPermissionConfirmed] = useState(
    initialHymn?.permissionConfirmed ?? true,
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

    if (!categoryLanguage) {
      setError('Please select the category language.');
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
        categoryLanguage === 'Amharic'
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
                onChange={(event) => {
                  setTitle(event.target.value);
                  setError('');
                }}
                placeholder={t('enterHymnTitle')}
                maxLength={150}
              />
            </div>

            <div className="hymn-field">
              <label htmlFor="hymn-language">{t('language')} *</label>

              <select
                id="hymn-language"
                value={selectedLanguage}
                disabled={role !== 'Super Admin' && role !== 'Admin'}
                onChange={(event) => {
                  setSelectedLanguage(event.target.value as Language);
                  setError('');
                }}
              >
                <option value="Afaan Oromoo">Afaan Oromoo</option>
                <option value="Amharic">Amharic</option>
              </select>
            </div>

            <div className="hymn-field">
              <label htmlFor="hymn-category">{t('selectCategory')} *</label>

              <select
                id="hymn-category"
                value={categoryId}
                disabled={!categoryLanguage}
                onChange={(event) => {
                  setCategoryId(event.target.value);
                  setError('');
                }}
                style={{
                  width: '260px',
                  maxWidth: '100%',
                  minHeight: '38px',
                  padding: '7px 10px',
                }}
              >
                <option value="">Choose a category</option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {categoryLanguage === 'Amharic'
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

            <input id="hymn-source" value={source} readOnly />
          </div>

          <label className="permission-checkbox">
            <input
              type="checkbox"
              checked={permissionConfirmed}
              onChange={(event) => setPermissionConfirmed(event.target.checked)}
            />

            <span>{t('permissionConfirmation')}</span>
          </label>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          {serverError &&
            serverError.includes(
              'These lyrics already exist in the selected language.',
            ) && (
              <p className="form-error" role="alert">
                {t('duplicateLyricsError')}
              </p>
            )}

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
  hymnsLoading,
  pagination,
  interfaceLanguage,
  availableLanguages,
  categories,
  search,
  selectedCategoryId,
  selectedLanguageId,
  onLanguageChange,
  onSearchChange,
  onCategoryChange,
  onPageChange,
  onAdd,
  onEdit,
  onDelete,
  canEditHymn,
}: {
  role: Role;
  language: Language;
  hymns: Hymn[];
  hymnsLoading: boolean;
  pagination: HymnPagination;
  interfaceLanguage: 'en' | 'am' | 'om';
  availableLanguages: ApiLanguage[];
  categories: AdminCategory[];
  search: string;

  selectedCategoryId: string;
  selectedLanguageId: string;
  onLanguageChange: (value: string) => void;
  onSearchChange: (value: string) => void;

  onCategoryChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onAdd: () => void;
  onEdit: (hymn: Hymn) => void;
  onDelete?: (hymn: Hymn) => void;
  canEditHymn: (hymn: Hymn) => boolean;
}) {
  const { t } = useLanguage();

  const isGlobalAdmin = role === 'Super Admin' || role === 'Admin';
  const visibleLanguages = isGlobalAdmin
    ? availableLanguages
    : availableLanguages.filter((item) =>
        categories.some((category) =>
          category.translations.some(
            (translation) => translation.languageId === item.id,
          ),
        ),
      );
  const visibleHymns = hymns;

  return (
    <section className="page-content">
      <div className="section-heading page-heading">
        <div>
          <h2>{t('manageHymns')}</h2>
          <p>
            {isGlobalAdmin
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
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: '12px',
              width: '100%',
              marginBottom: '20px',
              flexWrap: 'wrap',
            }}
          >
            <input
              type="search"
              value={search}
              placeholder="Search hymns by title or lyrics..."
              onChange={(event) => onSearchChange(event.target.value)}
              style={{
                flex: '0 1 320px',
                width: '320px',
                maxWidth: '100%',
                minWidth: '180px',
                padding: '10px 12px',
                border: '1px solid var(--border-color, #d1d5db)',
                borderRadius: '8px',
              }}
            />

            <select
              value={selectedCategoryId}
              onChange={(event) => onCategoryChange(event.target.value)}
              style={{
                flex: '0 1 220px',
                minWidth: '180px',
                padding: '10px 12px',
                border: '1px solid var(--border-color, #d1d5db)',
                borderRadius: '8px',
              }}
            >
              <option value="">All categories</option>
              {categories.map((category) => {
                const preferredLanguage = availableLanguages.find(
                  (item) => item.code.toLowerCase() === interfaceLanguage,
                );

                const translation = preferredLanguage
                  ? (category.translations.find(
                      (item) => item.languageId === preferredLanguage.id,
                    ) ?? category.translations[0])
                  : category.translations[0];

                return (
                  <option key={category.id} value={category.id}>
                    {translation?.name ?? category.slug}
                  </option>
                );
              })}
            </select>
            <select
              value={selectedLanguageId}
              onChange={(event) => onLanguageChange(event.target.value)}
              style={{
                flex: '0 1 200px',
                width: '200px',
                maxWidth: '100%',
                minWidth: '160px',
                padding: '10px 12px',
                border: '1px solid var(--border-color, #d1d5db)',
                borderRadius: '8px',
              }}
            >
              <option value="">All languages</option>
              {visibleLanguages.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nativeName || item.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <h2>{t('hymnCollection')}</h2>
            <p>
              {pagination.totalItems} {t('hymns')}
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
              {hymnsLoading ? (
                <tr>
                  <td colSpan={5}>Loading hymns...</td>
                </tr>
              ) : visibleHymns.length > 0 ? (
                visibleHymns.map((hymn) => (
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
                        {getStatusLabel(hymn.status, t)}
                      </span>
                    </td>
                    <td>
                      <div
                        style={{
                          display: 'flex',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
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
                        {isGlobalAdmin && (
                          <button
                            type="button"
                            className="secondary-button"
                            style={{ color: '#ef4444', borderColor: '#ef4444' }}
                            onClick={() => onDelete?.(hymn)}
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5}>{t('noHymnsFound')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            marginTop: '20px',
          }}
        >
          <span className="form-hint">
            Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
          </span>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="secondary-button"
              disabled={hymnsLoading || !pagination.hasPreviousPage}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              Previous
            </button>

            <button
              type="button"
              className="secondary-button"
              disabled={hymnsLoading || !pagination.hasNextPage}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              Next
            </button>
          </div>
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
  onDecision: (id: string | number, approved: boolean) => void;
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
                  {t('submittedBy')}:{' '}
                  {hymn.createdBy === 'Unknown'
                    ? 'Unknown'
                    : t(roleKeys[hymn.createdBy])}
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

export default App;
