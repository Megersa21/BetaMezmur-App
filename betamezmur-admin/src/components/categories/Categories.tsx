import { useLanguage } from '../../i18n/LanguageContext';
import type { Category } from './categoriesData';
import CategoryCard from './CategoryCard';

type CategoriesProps = {
  categories: Category[];
  onAdd: () => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  canDelete: boolean;
};

export default function Categories({
  categories,
  onAdd,
  onEdit,
  onDelete,
  canDelete,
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

              <div className="category-actions">
                <button
                  type="button"
                  className="secondary-button category-edit-button"
                  onClick={() => onEdit(category)}
                >
                  {t('edit')}
                </button>

                {canDelete && (
                  <button
                    type="button"
                    className="danger-button category-delete-button"
                    onClick={() => onDelete(category)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <p>{t('noResults')}</p>
        )}
      </div>
    </section>
  );
}
