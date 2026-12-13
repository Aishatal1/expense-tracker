<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    /** Return a short list of expenses with their main attributes. */
    public function index(): JsonResponse
    {
        return response()->json(Expense::query()
            ->select(['id', 'title', 'amount', 'category', 'expense_date'])
            ->orderByDesc('expense_date')
            ->get());
    }

    /** Return all saved details for one expense. */
    public function show(Expense $expense): JsonResponse
    {
        return response()->json($expense);
    }

    /** Save a new expense. */
    public function store(Request $request): JsonResponse
    {
        $expense = Expense::create($request->validate($this->rules()));

        return response()->json($expense, 201);
    }

    /** Change an existing expense. */
    public function update(Request $request, Expense $expense): JsonResponse
    {
        $expense->update($request->validate($this->rules(partial: true)));

        return response()->json($expense);
    }

    /** Remove an expense. */
    public function destroy(Expense $expense): JsonResponse
    {
        $expense->delete();

        return response()->json(null, 204);
    }

    private function rules(bool $partial = false): array
    {
        $required = $partial ? 'sometimes|required|' : 'required|';

        return [
            'title' => $required.'string|max:255',
            'amount' => $required.'numeric|min:0.01',
            'category' => $required.'string|max:100',
            'description' => 'sometimes|nullable|string',
            'expense_date' => $required.'date',
            'payment_method' => 'sometimes|nullable|string|max:100',
        ];
    }
}
