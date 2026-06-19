import { z } from 'zod';
import { CATEGORIES } from '../models/Product.js';

export const productQuerySchema = z.object({
  category: z.enum(CATEGORIES).optional(),
  search: z.string().max(100).optional(),
  storeId: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(24),
  sort: z.enum(['price_asc', 'price_desc', 'name_asc', 'discount']).default('name_asc'),
});

export const nearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});
