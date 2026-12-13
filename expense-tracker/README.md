# Personal Expense Tracker API

A small Laravel API for viewing personal expenses. It uses SQLite, so no database server setup is needed.

## Run it

```bash
cd expense-tracker
php artisan migrate --seed
php artisan serve
```

The server usually runs at `http://127.0.0.1:8000`.

## API endpoints

The API returns JSON. Send request data as JSON with `Content-Type: application/json`.

### List expenses

`GET /api/expenses`

Returns the main attributes for every expense: `id`, `title`, `amount`, `category`, and `expense_date`.

### Get one expense

`GET /api/expenses/{id}`

Example: `GET /api/expenses/1`

Returns all details for that expense, including its description, payment method, and timestamps. If the ID does not exist, Laravel returns `404 Not Found`.

### Add an expense

`POST /api/expenses`

Send `title`, `amount`, `category`, and `expense_date`. `description` and `payment_method` are optional.

```json
{
  "title": "Coffee",
  "amount": 3.25,
  "category": "Food",
  "expense_date": "2026-12-12",
  "description": "Coffee between classes",
  "payment_method": "Cash"
}
```

### Update an expense

`PUT /api/expenses/{id}` or `PATCH /api/expenses/{id}`

Send the fields to change. `PATCH` can update only a few fields; `PUT` expects the main required fields.

### Delete an expense

`DELETE /api/expenses/{id}`

Returns `204 No Content` when successful.

Invalid input returns `422` with validation errors.

## Sample data

The seeder adds two sample expenses (lunch and a bus ticket). If you run the seeder again, it will add them again.

## Code structure

- `routes/api.php` defines the API URLs and connects them to controller methods.
- `app/Http/Controllers/ExpenseController.php` contains the logic for listing, viewing, adding, editing, and deleting expenses.
- `app/Models/Expense.php` represents one expense and specifies which fields can be saved.
- `database/migrations/` defines the `expenses` database table.
- `database/seeders/` inserts sample expenses for trying the API.
- `bootstrap/app.php` tells Laravel to load `routes/api.php` under the `/api` prefix.
- `routes/web.php` is for browser page routes; these expense endpoints are API routes instead.
