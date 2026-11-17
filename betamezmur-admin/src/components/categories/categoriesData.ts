export type Language = 'Amharic' | 'Afaan Oromoo';

export type Category = {
  id: string | number;
  oromoName: string;
  amharicName: string;
  imagePath: string;
};

export const initialCategories: Category[] = [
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

export function generateImagePath(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return `assets/images/categories/${slug || 'new-category'}.jpg`;
}
