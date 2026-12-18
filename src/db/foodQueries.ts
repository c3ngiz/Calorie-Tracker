import { getDatabase } from '@/db/database';
import type { Food, RecipeIngredientInput, RecipeIngredientWithFood } from '@/types/models';
import { normalizeRecipeTo100g } from '@/utils/macros';

export interface CreateFoodInput {
  name: string;
  carbsPer100g: number;
  proteinPer100g: number;
  fatPer100g: number;
  defaultPortionGrams?: number;
}

export interface DeleteFoodResult {
  deleted: boolean;
  reason?: string;
}

/**
 * Fetches all saved foods and recipes, optionally filtered by a case-insensitive name search.
 */
export function getAllFoods(searchQuery?: string): Food[] {
  const db = getDatabase();
  const trimmed = searchQuery?.trim() ?? '';
  const whereClause = trimmed.length > 0 ? 'WHERE name LIKE ?' : '';
  const params = trimmed.length > 0 ? [`%${trimmed}%`] : [];

  return db.getAllSync<Food>(
    `SELECT * FROM foods ${whereClause} ORDER BY is_recipe DESC, name COLLATE NOCASE ASC`,
    params
  );
}

/**
 * Fetches foods ordered by most recently logged in diary_entries, falling back to newest created.
 */
export function getRecentFoods(searchQuery?: string, limit = 15): Food[] {
  const db = getDatabase();
  const trimmed = searchQuery?.trim() ?? '';
  const whereClause = trimmed.length > 0 ? 'WHERE f.name LIKE ?' : '';
  const params: Array<string | number> = trimmed.length > 0 ? [`%${trimmed}%`, limit] : [limit];

  return db.getAllSync<Food>(
    `SELECT f.*
     FROM foods f
     LEFT JOIN (
       SELECT food_id, MAX(id) AS last_log_id
       FROM diary_entries
       GROUP BY food_id
     ) recent ON recent.food_id = f.id
     ${whereClause}
     ORDER BY recent.last_log_id DESC, f.id DESC
     LIMIT ?`,
    params
  );
}

/**
 * Fetches a single food or recipe by ID.
 */
export function getFoodById(id: number): Food | null {
  const db = getDatabase();
  return db.getFirstSync<Food>('SELECT * FROM foods WHERE id = ?', [id]);
}

/**
 * Inserts a new single food item normalized per 100g.
 */
export function createFood(input: CreateFoodInput): number {
  const db = getDatabase();
  const name = input.name.trim();
  if (!name) {
    throw new Error('Food name is required.');
  }

  const portionGrams =
    input.defaultPortionGrams && input.defaultPortionGrams > 0 ? input.defaultPortionGrams : 100;

  const result = db.runSync(
    `INSERT INTO foods (name, carbs_per_100g, protein_per_100g, fat_per_100g, is_recipe, default_portion_grams, servings)
     VALUES (?, ?, ?, ?, 0, ?, 1)`,
    [name, input.carbsPer100g, input.proteinPer100g, input.fatPer100g, portionGrams]
  );

  return result.lastInsertRowId;
}

/**
 * Atomically creates a normalized per-100g recipe in `foods` along with its `recipe_ingredients`.
 */
export function createRecipe(
  name: string,
  ingredients: ReadonlyArray<RecipeIngredientInput>,
  servings = 1
): number {
  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new Error('Recipe name is required.');
  }

  const validIngredients = ingredients.filter((item) => item.grams > 0);
  if (validIngredients.length === 0) {
    throw new Error('Add at least one ingredient with weight greater than 0g.');
  }

  const safeServings = Number.isFinite(servings) && servings > 0 ? servings : 1;
  const normalized = normalizeRecipeTo100g(validIngredients);
  const perServingGrams = Math.max(1, normalized.totalGrams / safeServings);
  const db = getDatabase();
  let recipeFoodId = 0;

  db.withTransactionSync(() => {
    const foodRes = db.runSync(
      `INSERT INTO foods (name, carbs_per_100g, protein_per_100g, fat_per_100g, is_recipe, default_portion_grams, servings)
       VALUES (?, ?, ?, ?, 1, ?, ?)`,
      [
        trimmedName,
        normalized.per100g.carbs_per_100g,
        normalized.per100g.protein_per_100g,
        normalized.per100g.fat_per_100g,
        perServingGrams,
        safeServings,
      ]
    );

    recipeFoodId = foodRes.lastInsertRowId;

    for (const item of validIngredients) {
      db.runSync(
        `INSERT INTO recipe_ingredients (recipe_food_id, ingredient_food_id, grams)
         VALUES (?, ?, ?)`,
        [recipeFoodId, item.food.id, item.grams]
      );
    }
  });

  return recipeFoodId;
}

/**
 * Updates an existing single food item normalized per 100g.
 */
export function updateFood(id: number, input: CreateFoodInput): void {
  const db = getDatabase();
  const name = input.name.trim();
  if (!name) {
    throw new Error('Food name is required.');
  }

  const portionGrams =
    input.defaultPortionGrams && input.defaultPortionGrams > 0 ? input.defaultPortionGrams : 100;

  db.runSync(
    `UPDATE foods
     SET name = ?, carbs_per_100g = ?, protein_per_100g = ?, fat_per_100g = ?, default_portion_grams = ?
     WHERE id = ? AND is_recipe = 0`,
    [name, input.carbsPer100g, input.proteinPer100g, input.fatPer100g, portionGrams, id]
  );
}

/**
 * Atomically updates a saved recipe's normalized per-100g macros and ingredient list.
 */
export function updateRecipe(
  id: number,
  name: string,
  ingredients: ReadonlyArray<RecipeIngredientInput>,
  servings = 1
): void {
  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new Error('Recipe name is required.');
  }

  const validIngredients = ingredients.filter((item) => item.grams > 0);
  if (validIngredients.length === 0) {
    throw new Error('Add at least one ingredient with weight greater than 0g.');
  }

  const safeServings = Number.isFinite(servings) && servings > 0 ? servings : 1;
  const normalized = normalizeRecipeTo100g(validIngredients);
  const perServingGrams = Math.max(1, normalized.totalGrams / safeServings);
  const db = getDatabase();

  db.withTransactionSync(() => {
    db.runSync(
      `UPDATE foods
       SET name = ?, carbs_per_100g = ?, protein_per_100g = ?, fat_per_100g = ?, default_portion_grams = ?, servings = ?
       WHERE id = ? AND is_recipe = 1`,
      [
        trimmedName,
        normalized.per100g.carbs_per_100g,
        normalized.per100g.protein_per_100g,
        normalized.per100g.fat_per_100g,
        perServingGrams,
        safeServings,
        id,
      ]
    );

    db.runSync('DELETE FROM recipe_ingredients WHERE recipe_food_id = ?', [id]);

    for (const item of validIngredients) {
      db.runSync(
        `INSERT INTO recipe_ingredients (recipe_food_id, ingredient_food_id, grams)
         VALUES (?, ?, ?)`,
        [id, item.food.id, item.grams]
      );
    }
  });
}

/**
 * Returns the ingredient breakdown of a saved recipe.
 */
export function getRecipeDetails(recipeFoodId: number): RecipeIngredientWithFood[] {
  const db = getDatabase();
  return db.getAllSync<RecipeIngredientWithFood>(
    `SELECT
       ri.id,
       ri.recipe_food_id,
       ri.ingredient_food_id,
       ri.grams,
       f.name AS ingredient_name,
       f.carbs_per_100g,
       f.protein_per_100g,
       f.fat_per_100g,
       COALESCE(f.default_portion_grams, 100) AS default_portion_grams
     FROM recipe_ingredients ri
     INNER JOIN foods f ON ri.ingredient_food_id = f.id
     WHERE ri.recipe_food_id = ?
     ORDER BY ri.id ASC`,
    [recipeFoodId]
  );
}

/**
 * Deletes a food or recipe. Blocks deletion if the food is referenced as an ingredient in a recipe.
 */
export function deleteFood(id: number): DeleteFoodResult {
  const db = getDatabase();
  const usage = db.getFirstSync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM recipe_ingredients WHERE ingredient_food_id = ?',
    [id]
  );

  if (usage && usage.count > 0) {
    return {
      deleted: false,
      reason: 'This food is used as an ingredient in a saved recipe. Delete the recipe first.',
    };
  }

  db.runSync('DELETE FROM foods WHERE id = ?', [id]);
  return { deleted: true };
}
