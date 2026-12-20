import { Ingredient, Recipe } from '../types/fridgely';

function daysFromTodayISO(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const INITIAL_INGREDIENTS: Ingredient[] = [
  {
    id: 'ing-1',
    name: 'Eggs',
    quantity: 6,
    unit: 'pcs',
    category: 'Fridge',
    purchaseDate: daysFromTodayISO(-3),
    expiryDate: daysFromTodayISO(2),
  },
  {
    id: 'ing-2',
    name: 'Milk',
    quantity: 500,
    unit: 'ml',
    category: 'Fridge',
    purchaseDate: daysFromTodayISO(-2),
    expiryDate: daysFromTodayISO(1),
  },
  {
    id: 'ing-3',
    name: 'Spinach',
    quantity: 120,
    unit: 'g',
    category: 'Fridge',
    purchaseDate: daysFromTodayISO(-2),
    expiryDate: daysFromTodayISO(0),
  },
  {
    id: 'ing-4',
    name: 'Chicken Breast',
    quantity: 450,
    unit: 'g',
    category: 'Freezer',
    purchaseDate: daysFromTodayISO(-5),
    expiryDate: daysFromTodayISO(14),
  },
  {
    id: 'ing-5',
    name: 'Rolled Oats',
    quantity: 600,
    unit: 'g',
    category: 'Pantry',
    purchaseDate: daysFromTodayISO(-10),
    expiryDate: daysFromTodayISO(60),
  },
  {
    id: 'ing-6',
    name: 'Banana',
    quantity: 3,
    unit: 'pcs',
    category: 'Pantry',
    purchaseDate: daysFromTodayISO(-2),
    expiryDate: daysFromTodayISO(2),
  },
  {
    id: 'ing-7',
    name: 'Garlic',
    quantity: 1,
    unit: 'bulb',
    category: 'Pantry',
    purchaseDate: daysFromTodayISO(-7),
    expiryDate: daysFromTodayISO(21),
  },
  {
    id: 'ing-8',
    name: 'Old Cheddar',
    quantity: 100,
    unit: 'g',
    category: 'Fridge',
    purchaseDate: daysFromTodayISO(-20),
    expiryDate: daysFromTodayISO(-2),
  },
];

export const RECIPES: Recipe[] = [
  {
    id: 'rec-1',
    title: 'Spinach & Egg Scramble',
    category: 'Breakfast',
    prepTimeMinutes: 10,
    calories: 290,
    imageUrl: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=800',
    ingredients: [
      { name: 'Eggs', amount: '3 pcs' },
      { name: 'Spinach', amount: '80 g' },
      { name: 'Milk', amount: '30 ml' },
      { name: 'Salt & Pepper', amount: 'to taste' },
    ],
    instructions: [
      'Whisk eggs with milk, salt, and pepper in a bowl.',
      'Warm a non-stick skillet over medium heat and toss in spinach until wilted.',
      'Pour in egg mixture and gently fold until soft curds form.',
      'Serve warm and use up soon-to-expire greens first.',
    ],
  },
  {
    id: 'rec-2',
    title: 'Banana Oat Pancakes',
    category: 'Breakfast',
    prepTimeMinutes: 15,
    calories: 360,
    imageUrl: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=800',
    ingredients: [
      { name: 'Banana', amount: '1 pc' },
      { name: 'Rolled Oats', amount: '100 g' },
      { name: 'Eggs', amount: '1 pc' },
      { name: 'Milk', amount: '60 ml' },
    ],
    instructions: [
      'Mash the ripe banana smoothly in a mixing bowl.',
      'Stir in rolled oats, egg, and milk until a thick batter forms.',
      'Spoon batter onto a lightly greased pan and cook 2 minutes per side.',
      'Top with extra sliced banana if desired.',
    ],
  },
  {
    id: 'rec-3',
    title: 'Garlic Butter Chicken & Greens',
    category: 'Dinner',
    prepTimeMinutes: 25,
    calories: 440,
    imageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=800',
    ingredients: [
      { name: 'Chicken Breast', amount: '250 g' },
      { name: 'Garlic', amount: '3 cloves' },
      { name: 'Spinach', amount: '60 g' },
      { name: 'Cherry Tomatoes', amount: '150 g' },
    ],
    instructions: [
      'Season chicken breast and sear until golden and cooked through.',
      'Add minced garlic and cherry tomatoes for 2-3 minutes until softened.',
      'Fold in spinach until just wilted, then slice chicken and serve.',
    ],
  },
  {
    id: 'rec-4',
    title: 'Berry Smoothie Bowl',
    category: 'Snack',
    prepTimeMinutes: 8,
    calories: 275,
    imageUrl: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?w=800',
    ingredients: [
      { name: 'Banana', amount: '1 pc' },
      { name: 'Milk', amount: '120 ml' },
      { name: 'Greek Yogurt', amount: '200 g' },
      { name: 'Rolled Oats', amount: '40 g' },
    ],
    instructions: [
      'Blend banana, milk, and Greek yogurt until creamy.',
      'Pour into a bowl and sprinkle rolled oats on top.',
      'Enjoy immediately while chilled.',
    ],
  },
];