import { useLanguage } from '../../i18n/LanguageContext';
import type { Category } from './categoriesData';
import CategoryCard from './CategoryCard';

type CategoriesProps = {
  categories: Category[];
  onAdd: () => void;
  onEdit: (category: Category) => void;
};

export default function Categories({
  categories,
  onAdd,
  onEdit,
}: CategoriesProps) {
  const { interfaceLanguage, t } = useLanguage();

  const categoryLanguage =
    interfaceLanguage === 'en'
      ? 'Both'
      : interfaceLanguage === 'om'
        ? 'Afaan Oromoo'
        : 'Amharic';

  return (
    <section className="page-content categories-section">
      <div className="section-header">
        <div>
          <h2>{t('hymnCategories')}</h2>
          <p>{t('organizeCategories')}</p>
        </div>

        <button type="button" onClick={onAdd}>
          + {t('addCategory')}
        </button>
      </div>

      <div className="categories-grid">
        {categories.length > 0 ? (
          categories.map((category) => (
            <div className="category-item" key={category.id}>
              <CategoryCard category={category} language={categoryLanguage} />

              <button
                type="button"
                className="secondary-button category-edit-button"
                onClick={() => onEdit(category)}
              >
                {t('edit')}
              </button>
            </div>
          ))
        ) : (
          <p>{t('noResults')}</p>
        )}
      </div>
    </section>
  );
}
