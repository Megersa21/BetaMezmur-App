import { useLanguage } from '../../i18n/LanguageContext';
import type { Category } from './categoriesData';
import CategoryCard from './CategoryCard';

type CategoriesProps = {
  categories: Category[];
  onAdd: () => void;
};

export default function Categories({ categories, onAdd }: CategoriesProps) {
  const { interfaceLanguage, t } = useLanguage();

  const categoryLanguage =
    interfaceLanguage === 'am' ? 'Amharic' : 'Afaan Oromoo';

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
            <CategoryCard
              key={category.id}
              category={category}
              language={categoryLanguage}
            />
          ))
        ) : (
          <p>{t('noResults')}</p>
        )}
      </div>
    </section>
  );
}
