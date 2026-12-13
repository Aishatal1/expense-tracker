<?php

namespace Database\Seeders;

use App\Models\Expense;
use Illuminate\Database\Seeder;

class ExpenseSeeder extends Seeder
{
    public function run(): void
    {
        Expense::create([
            'title' => 'Lunch',
            'amount' => 8.50,
            'category' => 'Food',
            'description' => 'Lunch at the university cafeteria',
            'expense_date' => '2026-12-10',
            'payment_method' => 'Cash',
        ]);

        Expense::create([
            'title' => 'Bus ticket',
            'amount' => 2.00,
            'category' => 'Transport',
            'description' => 'Trip to campus',
            'expense_date' => '2026-12-11',
            'payment_method' => 'Cash',
        ]);
    }
}
