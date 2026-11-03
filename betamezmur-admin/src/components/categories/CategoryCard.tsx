import type { Category, Language } from './categoriesData';

type CategoryCardProps = {
  category: Category;
  language: Language;
};

function CategoryCard({ category, language }: CategoryCardProps) {
  const categoryName =
    language === 'Afaan Oromoo' ? category.oromoName : category.amharicName;

  return (
    <div className="category-card">
      <div className="category-icon">✦</div>

      <h3>{categoryName}</h3>

      <span className="category-image-path">{category.imagePath}</span>
    </div>
  );
}

export default CategoryCard;
