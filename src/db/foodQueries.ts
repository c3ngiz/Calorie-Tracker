import { getDatabase } from '@/db/database';
import type { Food, RecipeIngredientInput, RecipeIngredientWithFood } from '@/types/models';
import { normalizeRecipeTo100g } from '@/utils/macros';

export interface CreateFoodInput {
  name: string;
  carbsPer100g: number;
  proteinPer100g: number;
  fatPer100g: number;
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

  if (trimmed.length > 0) {
    return db.getAllSync<Food>(
      'SELECT * FROM foods WHERE name LIKE ? ORDER BY is_recipe DESC, name COLLATE NOCASE ASC',
      [`%${trimmed}%`]
    );
  }

  return db.getAllSync<Food>(
    'SELECT * FROM foods ORDER BY is_recipe DESC, name COLLATE NOCASE ASC'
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

  const result = db.runSync(
    `INSERT INTO foods (name, carbs_per_100g, protein_per_100g, fat_per_100g, is_recipe)
     VALUES (?, ?, ?, ?, 0)`,
    [name, input.carbsPer100g, input.proteinPer100g, input.fatPer100g]
  );

  return result.lastInsertRowId;
}

/**
 * Atomically creates a normalized per-100g recipe in `foods` along with its `recipe_ingredients`.
 */
export function createRecipe(
  name: string,
  ingredients: ReadonlyArray<RecipeIngredientInput>
): number {
  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new Error('Recipe name is required.');
  }

  const validIngredients = ingredients.filter((item) => item.grams > 0);
  if (validIngredients.length === 0) {
    throw new Error('Add at least one ingredient with weight greater than 0g.');
  }

  const normalized = normalizeRecipeTo100g(validIngredients);
  const db = getDatabase();
  let recipeFoodId = 0;

  db.withTransactionSync(() => {
    const foodRes = db.runSync(
      `INSERT INTO foods (name, carbs_per_100g, protein_per_100g, fat_per_100g, is_recipe)
       VALUES (?, ?, ?, ?, 1)`,
      [
        trimmedName,
        normalized.per100g.carbs_per_100g,
        normalized.per100g.protein_per_100g,
        normalized.per100g.fat_per_100g,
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
       f.fat_per_100g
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
