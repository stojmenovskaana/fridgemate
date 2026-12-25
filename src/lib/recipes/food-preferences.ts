export type ProfileDiet =
  | "none"
  | "vegetarian"
  | "vegan"
  | "pescatarian";

export type FoodPreferences = {
  diet: ProfileDiet;
  allergies: string[];
  dislikedIngredients: string[];
};

export const EMPTY_FOOD_PREFERENCES: FoodPreferences = {
  diet: "none",
  allergies: [],
  dislikedIngredients: [],
};

const allowedDiets: ProfileDiet[] = [
  "none",
  "vegetarian",
  "vegan",
  "pescatarian",
];

const meat = [
  "meat",
  "chicken",
  "beef",
  "pork",
  "turkey",
  "lamb",
  "veal",
  "duck",
  "bacon",
  "ham",
  "sausage",
  "salami",
  "pepperoni",
  "prosciutto",
  "pancetta",
  "steak",
  "meatball",
  "gelatin",
  "gelatine",
  "lard",
];

const seafood = [
  "fish",
  "seafood",
  "salmon",
  "tuna",
  "cod",
  "sardine",
  "anchovy",
  "trout",
  "mackerel",
  "shrimp",
  "prawn",
  "crab",
  "lobster",
  "squid",
  "octopus",
  "mussel",
  "clam",
  "oyster",
  "scallop",
];

const dairy = [
  "milk",
  "cream",
  "cheese",
  "butter",
  "yogurt",
  "yoghurt",
  "parmesan",
  "feta",
  "cheddar",
  "mozzarella",
  "ricotta",
  "mascarpone",
  "whey",
  "casein",
  "ghee",
];

const eggs = [
  "egg",
  "mayonnaise",
  "aioli",
  "custard",
  "meringue",
];

const dietRestrictions: Record<ProfileDiet, string[]> = {
  none: [],
  pescatarian: meat,
  vegetarian: [...meat, ...seafood],
  vegan: [
    ...meat,
    ...seafood,
    ...dairy,
    ...eggs,
    "honey",
  ],
};

const allergenGroups = [
  {
    names: ["milk", "dairy", "lactose"],
    ingredients: [...dairy, "buttermilk", "milk powder"],
  },
  {
    names: ["egg", "eggs"],
    ingredients: eggs,
  },
  {
    names: ["peanut", "groundnut", "nut"],
    ingredients: ["peanut", "groundnut", "arachis"],
  },
  {
    names: [
      "nut",
      "tree nut",
      "almond",
      "cashew",
      "walnut",
      "hazelnut",
      "pistachio",
      "pecan",
      "macadamia",
    ],
    ingredients: [
      "nut",
      "almond",
      "cashew",
      "walnut",
      "hazelnut",
      "pistachio",
      "pecan",
      "brazil nut",
      "macadamia",
      "marzipan",
      "praline",
    ],
  },
  {
    names: [
      "shellfish",
      "crustacean",
      "mollusc",
      "shrimp",
      "prawn",
      "crab",
      "lobster",
      "mussel",
      "clam",
      "oyster",
      "squid",
      "octopus",
      "scallop",
    ],
    ingredients: [
      "shellfish",
      "shrimp",
      "prawn",
      "crab",
      "lobster",
      "crayfish",
      "mussel",
      "clam",
      "oyster",
      "squid",
      "octopus",
      "scallop",
    ],
  },
  {
    names: [
      "fish",
      "salmon",
      "tuna",
      "cod",
      "anchovy",
      "sardine",
      "trout",
      "mackerel",
    ],
    ingredients: seafood,
  },
  {
    names: ["gluten", "wheat", "barley", "rye", "oat",
      "celiac", "coeliac"],
    ingredients: [
      "wheat",
      "barley",
      "rye",
      "oat",
      "spelt",
      "flour",
      "bread",
      "pasta",
      "noodle",
      "couscous",
      "bulgur",
      "semolina",
      "seitan",
      "malt",
      "soy sauce",
    ],
  },
  {
    names: ["soy", "soya", "soybean"],
    ingredients: [
      "soy",
      "soya",
      "soybean",
      "tofu",
      "tempeh",
      "miso",
      "edamame",
    ],
  },
  {
    names: ["sesame"],
    ingredients: ["sesame", "tahini"],
  },
  {
    names: ["mustard"],
    ingredients: ["mustard"],
  },
  {
    names: ["celery"],
    ingredients: ["celery", "celeriac"],
  },
  {
    names: ["lupin"],
    ingredients: ["lupin", "lupine"],
  },
  {
    names: ["sulfite", "sulphite"],
    ingredients: [
      "sulfite",
      "sulphite",
      "sulfur dioxide",
      "sulphur dioxide",
    ],
  },
];

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(new RegExp("[^\\p{L}\\p{N}]+", "gu"), " ")
    .trim();
}

function termVariants(term: string): string[] {
  const normalized = normalize(term);

  if (!normalized) return [];

  const words = normalized.split(" ");
  const last = words.pop()!;
  const prefix = words.join(" ");

  const variants = new Set([
    last,
    `${last}s`,
    `${last}es`,
  ]);

  if (last.endsWith("s")) {
    variants.add(last.slice(0, -1));
  }

  if (last.endsWith("es")) {
    variants.add(last.slice(0, -2));
  }

  if (last.endsWith("ies")) {
    variants.add(`${last.slice(0, -3)}y`);
  }

  if (last.endsWith("y")) {
    variants.add(`${last.slice(0, -1)}ies`);
  }

  return Array.from(variants)
    .filter(Boolean)
    .map((word) => `${prefix} ${word}`.trim());
}

export function containsFood(
  text: string,
  term: string
): boolean {
  const normalizedText = ` ${normalize(text)} `;

  return termVariants(term).some((variant) =>
    normalizedText.includes(` ${variant} `)
  );
}

function readList(value: unknown): string[] {
  if (
    !Array.isArray(value) ||
    value.length > 30 ||
    value.some(
      (item) =>
        typeof item !== "string" ||
        item.trim().length > 80
    )
  ) {
    throw new Error("Invalid stored food preferences.");
  }

  return Array.from(
    new Set(
      value
        .map((item: string) => item.trim())
        .filter(Boolean)
    )
  );
}

export function parseFoodPreferences(
  value: unknown
): FoodPreferences {
  if (value === null || value === undefined) {
    return EMPTY_FOOD_PREFERENCES;
  }

  if (
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error("Invalid stored food preferences.");
  }

  const data = value as Record<string, unknown>;
  const diet = data.dietary_preference as ProfileDiet;

  if (!allowedDiets.includes(diet)) {
    throw new Error("Invalid dietary preference.");
  }

  return {
    diet,
    allergies: readList(data.allergies),
    dislikedIngredients: readList(data.disliked_ingredients),
  };
}

export function resolveDiet(
  profileDiet: ProfileDiet,
  requestedDiet = ""
): ProfileDiet {
  const requested = normalize(requestedDiet);

  const priorities: Record<ProfileDiet, number> = {
    none: 0,
    pescatarian: 1,
    vegetarian: 2,
    vegan: 3,
  };

  if (
    allowedDiets.includes(requested as ProfileDiet) &&
    priorities[requested as ProfileDiet] >
      priorities[profileDiet]
  ) {
    return requested as ProfileDiet;
  }

  return profileDiet;
}

export function getAllergyRestrictions(
  allergies: string[]
): string[] {
  const restrictions = new Set(allergies);

  for (const allergy of allergies) {
    for (const group of allergenGroups) {
      if (
        group.names.some((name) =>
          containsFood(allergy, name)
        )
      ) {
        group.ingredients.forEach((ingredient) =>
          restrictions.add(ingredient)
        );
      }
    }
  }

  return Array.from(restrictions);
}

export function getExcludedIngredients(
  preferences: FoodPreferences,
  additionalAvoid = ""
): string[] {
  return Array.from(
    new Set([
      ...getAllergyRestrictions(preferences.allergies),
      ...preferences.dislikedIngredients,
      ...additionalAvoid.split(/[,;\n]/),
    ].map((item) => item.trim()).filter(Boolean))
  );
}

export function hasFoodConflict(
  ingredients: string[],
  preferences: FoodPreferences,
  requestedDiet = "",
  additionalAvoid = ""
): boolean {
  const diet = resolveDiet(
    preferences.diet,
    requestedDiet
  );

  const excluded = getExcludedIngredients(
    preferences,
    additionalAvoid
  );

  return ingredients.some((ingredient) => {
    const excludedConflict = excluded.some((term) =>
      containsFood(ingredient, term)
    );

    const dietConflict = dietRestrictions[diet].some(
      (term) => containsFood(ingredient, term)
    );

    return excludedConflict || dietConflict;
  });
}