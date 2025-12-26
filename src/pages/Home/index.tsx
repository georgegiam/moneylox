import { useState } from "react";

interface Expense {
  id: string;
  name: string;
  amount: number;
}

type CategoryExpenses = {
  fixedCosts: Expense[];
  investments: Expense[];
  savings: Expense[];
  guiltFree: Expense[];
};

interface ExpenseFormProps {
  category: keyof CategoryExpenses;
  onAddExpense: (
    category: keyof CategoryExpenses,
    name: string,
    amount: number
  ) => void;
  placeholder: string;
}

function ExpenseForm({
  category,
  onAddExpense,
  placeholder,
}: ExpenseFormProps) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && amount && Number(amount) > 0) {
      onAddExpense(category, name.trim(), Number(amount));
      setName("");
      setAmount("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mb-3">
      <div className="input-group input-group-sm mb-2">
        <input
          type="text"
          className="form-control"
          placeholder={placeholder}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="input-group input-group-sm">
        <span className="input-group-text">£</span>
        <input
          type="number"
          className="form-control"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          min="0"
          step="0.01"
        />
        <button type="submit" className="btn btn-primary btn-sm">
          Add
        </button>
      </div>
    </form>
  );
}

interface ExpenseListProps {
  expenses: Expense[];
  onRemove: (id: string) => void;
  allocated: number;
}

function ExpenseList({ expenses, onRemove, allocated }: ExpenseListProps) {
  const totalSpent = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const remaining = allocated - totalSpent;

  return (
    <div>
      {expenses.length > 0 && (
        <div className="mb-2">
          <small className="text-muted">
            Spent: £{totalSpent.toFixed(2)} / £{allocated.toFixed(2)}
          </small>
          <div className="progress" style={{ height: "5px" }}>
            <div
              className={`progress-bar ${
                totalSpent > allocated ? "bg-danger" : "bg-success"
              }`}
              style={{
                width: `${Math.min((totalSpent / allocated) * 100, 100)}%`,
              }}
            ></div>
          </div>
          <small
            className={`${remaining >= 0 ? "text-success" : "text-danger"}`}
          >
            {remaining >= 0
              ? `£${remaining.toFixed(2)} remaining`
              : `£${Math.abs(remaining).toFixed(2)} over budget`}
          </small>
        </div>
      )}
      <ul className="list-group list-group-flush">
        {expenses.map((expense) => (
          <li
            key={expense.id}
            className="list-group-item d-flex justify-content-between align-items-center px-0 py-1"
          >
            <small>{expense.name}</small>
            <div>
              <small className="me-2">£{expense.amount.toFixed(2)}</small>
              <button
                onClick={() => onRemove(expense.id)}
                className="btn btn-sm btn-outline-danger py-0 px-1"
                style={{ fontSize: "0.7rem" }}
              >
                ×
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Home() {
  const [salary, setSalary] = useState<string>("");
  const [fixedCosts, setFixedCosts] = useState<string>("50");
  const [investments, setInvestments] = useState<string>("15");
  const [savings, setSavings] = useState<string>("10");
  const [guiltFree, setGuiltFree] = useState<string>("25");

  const [expenses, setExpenses] = useState<CategoryExpenses>({
    fixedCosts: [],
    investments: [],
    savings: [],
    guiltFree: [],
  });

  const addExpense = (
    category: keyof CategoryExpenses,
    name: string,
    amount: number
  ) => {
    const newExpense: Expense = {
      id: Date.now().toString(),
      name,
      amount,
    };
    setExpenses((prev) => ({
      ...prev,
      [category]: [...prev[category], newExpense],
    }));
  };

  const removeExpense = (category: keyof CategoryExpenses, id: string) => {
    setExpenses((prev) => ({
      ...prev,
      [category]: prev[category].filter((expense) => expense.id !== id),
    }));
  };

  const getTotalSpent = (category: keyof CategoryExpenses): number => {
    return expenses[category].reduce((sum, expense) => sum + expense.amount, 0);
  };

  const totalPercentage =
    Number(fixedCosts) +
    Number(investments) +
    Number(savings) +
    Number(guiltFree);

  const salaryNum = Number(salary) || 0;

  const calculations = {
    fixedCosts: (salaryNum * Number(fixedCosts)) / 100,
    investments: (salaryNum * Number(investments)) / 100,
    savings: (salaryNum * Number(savings)) / 100,
    guiltFree: (salaryNum * Number(guiltFree)) / 100,
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <h1 className="text-center mb-4">MoneyLox Budget Calculator</h1>

          <div className="card shadow-sm mb-3">
            <div className="card-body">
              <h5 className="card-title mb-3">Monthly Salary</h5>
              <div className="input-group input-group-lg">
                <span className="input-group-text">£</span>
                <input
                  type="number"
                  className="form-control"
                  placeholder="Enter your monthly salary"
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                  min="0"
                  step="0.01"
                />
              </div>
            </div>
          </div>

          <div className="alert alert-info" role="alert">
            <h5 className="alert-heading">Recommended Budget Split</h5>
            <ul>
              <li>
                <strong>50–60%</strong> → Fixed Costs (rent, bills, essentials)
              </li>
              <li>
                <strong>5–10%</strong> → Investments
              </li>
              <li>
                <strong>5–10%</strong> → Savings
              </li>
              <li>
                <strong>20–35%</strong> → Guilt-Free Spending
              </li>
            </ul>
            <hr />
            <p className="mb-0">
              Stay on track and adjust based on your lifestyle.
              <a
                className="ms-1"
                href="https://www.youtube.com/watch?v=zzYpMBjbPlc&t=10s"
                target="_blank"
              >
                Reference
              </a>
            </p>
          </div>

          <div className="card shadow-sm mb-4">
            <div className="card-body">
              <h5 className="card-title mb-3">Budget Percentages</h5>

              <div className="mb-3">
                <label className="form-label d-flex justify-content-between">
                  <span>Fixed Costs</span>
                  <span className="text-primary fw-bold">{fixedCosts}%</span>
                </label>
                <input
                  type="range"
                  className="form-range"
                  min="0"
                  max="100"
                  value={fixedCosts}
                  onChange={(e) => setFixedCosts(e.target.value)}
                />
              </div>

              <div className="mb-3">
                <label className="form-label d-flex justify-content-between">
                  <span>Investments</span>
                  <span className="text-primary fw-bold">{investments}%</span>
                </label>
                <input
                  type="range"
                  className="form-range"
                  min="0"
                  max="100"
                  value={investments}
                  onChange={(e) => setInvestments(e.target.value)}
                />
              </div>

              <div className="mb-3">
                <label className="form-label d-flex justify-content-between">
                  <span>Savings</span>
                  <span className="text-primary fw-bold">{savings}%</span>
                </label>
                <input
                  type="range"
                  className="form-range"
                  min="0"
                  max="100"
                  value={savings}
                  onChange={(e) => setSavings(e.target.value)}
                />
              </div>

              <div className="mb-3">
                <label className="form-label d-flex justify-content-between">
                  <span>Guilt Free</span>
                  <span className="text-primary fw-bold">{guiltFree}%</span>
                </label>
                <input
                  type="range"
                  className="form-range"
                  min="0"
                  max="100"
                  value={guiltFree}
                  onChange={(e) => setGuiltFree(e.target.value)}
                />
              </div>

              <div className="mt-4">
                <div
                  className={`alert ${
                    totalPercentage === 100
                      ? "alert-success"
                      : totalPercentage > 100
                      ? "alert-danger"
                      : "alert-warning"
                  } mb-0`}
                >
                  <strong>Total: {totalPercentage}%</strong>
                  {totalPercentage !== 100 && (
                    <span className="ms-2">
                      {totalPercentage > 100
                        ? `(${totalPercentage - 100}% over budget)`
                        : `(${100 - totalPercentage}% remaining)`}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {salaryNum > 0 && (
            <div className="card shadow-sm">
              <div className="card-body">
                <h5 className="card-title mb-3">Your Budget Breakdown</h5>

                <div className="row g-3">
                  {/* Fixed Costs */}
                  <div className="col-md-6">
                    <div className="card bg-light">
                      <div className="card-body">
                        <h6 className="text-muted mb-1">Fixed Costs</h6>
                        <h3 className="mb-0">
                          £{calculations.fixedCosts.toFixed(2)}
                        </h3>
                        <small className="text-muted">{fixedCosts}%</small>

                        <div className="mt-3">
                          <ExpenseForm
                            category="fixedCosts"
                            onAddExpense={addExpense}
                            placeholder="e.g., Rent, Mortgage"
                          />
                          <ExpenseList
                            expenses={expenses.fixedCosts}
                            onRemove={(id) => removeExpense("fixedCosts", id)}
                            allocated={calculations.fixedCosts}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Investments */}
                  <div className="col-md-6">
                    <div className="card bg-light">
                      <div className="card-body">
                        <h6 className="text-muted mb-1">Investments</h6>
                        <h3 className="mb-0">
                          £{calculations.investments.toFixed(2)}
                        </h3>
                        <small className="text-muted">{investments}%</small>

                        <div className="mt-3">
                          <ExpenseForm
                            category="investments"
                            onAddExpense={addExpense}
                            placeholder="e.g., Stocks, Funds"
                          />
                          <ExpenseList
                            expenses={expenses.investments}
                            onRemove={(id) => removeExpense("investments", id)}
                            allocated={calculations.investments}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Savings */}
                  <div className="col-md-6">
                    <div className="card bg-light">
                      <div className="card-body">
                        <h6 className="text-muted mb-1">Savings</h6>
                        <h3 className="mb-0">
                          £{calculations.savings.toFixed(2)}
                        </h3>
                        <small className="text-muted">{savings}%</small>

                        <div className="mt-3">
                          <ExpenseForm
                            category="savings"
                            onAddExpense={addExpense}
                            placeholder="e.g., Emergency Fund"
                          />
                          <ExpenseList
                            expenses={expenses.savings}
                            onRemove={(id) => removeExpense("savings", id)}
                            allocated={calculations.savings}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Guilt Free */}
                  <div className="col-md-6">
                    <div className="card bg-light">
                      <div className="card-body">
                        <h6 className="text-muted mb-1">Guilt Free</h6>
                        <h3 className="mb-0">
                          £{calculations.guiltFree.toFixed(2)}
                        </h3>
                        <small className="text-muted">{guiltFree}%</small>

                        <div className="mt-3">
                          <ExpenseForm
                            category="guiltFree"
                            onAddExpense={addExpense}
                            placeholder="e.g., Entertainment"
                          />
                          <ExpenseList
                            expenses={expenses.guiltFree}
                            onRemove={(id) => removeExpense("guiltFree", id)}
                            allocated={calculations.guiltFree}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
