import type { Category, Language } from './categoriesData';

type CategoryCardProps = {
  category: Category;
  language: Language | 'Both';
};

function CategoryCard({ category, language }: CategoryCardProps) {
  return (
    <div className="category-card">
      <div className="category-icon">✦</div>

      {language === 'Both' ? (
        <div className="category-card-names">
          <h3>{category.amharicName}</h3>
          <p>{category.oromoName}</p>
        </div>
      ) : (
        <h3>
          {language === 'Afaan Oromoo'
            ? category.oromoName
            : category.amharicName}
        </h3>
      )}

      <span className="category-image-path">{category.imagePath}</span>
    </div>
  );
}

export default CategoryCard;
