import { useLanguage } from '../../i18n/LanguageContext';
import type { Category, Language } from './categoriesData';
import CategoryCard from './CategoryCard';

type CategoriesProps = {
  categories: Category[];
  language: Language;
  onLanguageChange: (language: Language) => void;
  onAdd: () => void;
};

function Categories({
  categories,
  language,
  onLanguageChange,
  onAdd,
}: CategoriesProps) {
  const { t } = useLanguage();

  return (
    <section className="page-content">
      <div className="section-heading page-heading">
        <div>
          <h2>{t('hymnCategories')}</h2>
          <p>{t('organizeCategories')}</p>
        </div>

        <div className="category-heading-actions">
          <label className="role-switcher language-switcher">
            <span>{t('language')}</span>

            <select
              value={language}
              onChange={(event) =>
                onLanguageChange(event.target.value as Language)
              }
            >
              <option value="Afaan Oromoo">Afaan Oromoo</option>
              <option value="Amharic">Amharic</option>
            </select>
          </label>

          <button className="primary-button" onClick={onAdd}>
            ＋ {t('addCategory')}
          </button>
        </div>
      </div>

      <div className="category-grid">
        {categories.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            language={language}
          />
        ))}

        {categories.length === 0 && (
          <p className="empty-state">No categories available.</p>
        )}
      </div>
    </section>
  );
}

export default Categories;
