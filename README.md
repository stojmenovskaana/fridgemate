# FridgeMate

FridgeMate is an AI-powered kitchen companion designed
to help users cook with ingredients they already have,
discover personalized recipes, track their nutrition,
and reduce food waste.

## Features

### My Fridge
- Manage available ingredients.
- Add ingredients manually or scan your fridge using AI.
- Track quantities, measurement units and expiration dates.

### Recipes
- Browse and search recipes.
- Receive personalized recipe recommendations.
- Discover recipes based on available ingredients.
- Generate new recipes using AI.
- View ingredient match percentages.
- Save favorite recipes.
- Apply dietary preferences.

### Nutrition and Meal History
- Log meals and serving sizes.
- Track estimated calories, protein, carbohydrates and fats.
- View meal history.
- Analyze nutrition trends over 7-day and 30-day periods.

### Shopping List
- Add ingredients manually.
- Add missing ingredients directly from recipes.
- Mark ingredients as purchased.
- Track shopping progress.
- Transfer purchased ingredients to My Fridge.

### User Account
- Registration and authentication.
- Personal profile.
- Dietary preferences.
- Ingredients to avoid.
- Password management.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Full-stack application framework |
| React | User interface |
| TypeScript | Type-safe development |
| Tailwind CSS | Styling |
| Supabase | Database and authentication |
| Google Gemini | AI recipe generation and image recognition |
| Lucide React | Icons |

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/stojmenovskaana/fridgemate.git
cd fridgemate
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Configure environment variables

Create a `.env.local` file in the root directory.

Contact the project maintainer for the required
Supabase development project configuration.

Configure a Gemini API key for the AI-powered features.

Never commit API keys or `.env.local` to GitHub.

The application requires a configured Supabase database
with the existing FridgeMate schema.

### 4. Run the application

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Project Structure

```text
src/
├── app/
│   ├── (auth)/
│   ├── (protected)/
│   └── api/
├── components/
└── lib/
    ├── ai/
    ├── recipes/
    └── supabase/

public/
└── images/
```

## Development Workflow

Create a separate branch for each feature:

```bash
git switch main
git pull
git switch -c feature/feature-name
```

After completing your changes:

```bash
git add .
git commit -m "Describe your changes"
git push -u origin feature/feature-name
```

Open a pull request on GitHub for review before
merging into the main branch.

## Roadmap

- [x] User authentication
- [x] Personalized dashboard
- [x] Fridge management
- [x] AI fridge scanner
- [x] AI recipe generation
- [x] Saved recipes
- [x] Nutrition tracking
- [x] Meal history
- [x] Shopping list
- [ ] Expiration notifications
- [ ] Automatic fridge inventory updates after cooking
- [ ] Meal planner
- [ ] Expanded recipe catalog and image library
- [ ] Final testing and deployment

## Project Status

FridgeMate is currently under active development.

Nutrition values are estimates, and users should always
verify recipe ingredients and food labels, particularly
when managing allergies or intolerances.
