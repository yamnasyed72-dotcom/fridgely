import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const ingredientSchema = z.object({
  name: z.string().trim().min(1, 'Ingredient name is required.'),
  quantity: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Number(val)) && Number(val) > 0, {
      message: 'Quantity must be greater than 0.',
    }),
  unit: z.string().trim().min(1, 'Unit is required (e.g., pcs, g, ml).'),
  category: z.enum(['Fridge', 'Freezer', 'Pantry']),
  purchaseDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format for purchase date.'),
  expiryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format for expiry date.'),
});