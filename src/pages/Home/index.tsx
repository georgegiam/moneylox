import { useState, useEffect } from "react";
import jsPDF from "jspdf";
import { useAuth } from "../../contexts/AuthContext";
import Login from "../../components/Auth/Login";
import Signup from "../../components/Auth/Signup";
import { saveExpense, getUserExpenses, deleteExpense } from "../../services/dynamodb";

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
  salary: number;
  range: { min: number; max: number };
}

function ExpenseList({ expenses, onRemove, salary, range }: ExpenseListProps) {
  const totalSpent = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const minAmount = (salary * range.min) / 100;
  const maxAmount = (salary * range.max) / 100;
  const isWithinRange = totalSpent >= minAmount && totalSpent <= maxAmount;
  const isOverBudget = totalSpent > maxAmount;
  const percentage =
    salary > 0 ? ((totalSpent / salary) * 100).toFixed(1) : "0.0";

  // Determine color based on spending status
  const getStatusColor = () => {
    if (isWithinRange) return "success";
    if (isOverBudget) return "danger";
    return "warning";
  };

  const statusColor = getStatusColor();

  return (
    <div>
      {expenses.length > 0 && (
        <div className="mb-2">
          <small className="text-muted">
            Spent: £{totalSpent.toFixed(2)} ({percentage}%)
          </small>
          <div className="progress" style={{ height: "5px" }}>
            <div
              className={`progress-bar bg-${statusColor}`}
              style={{
                width: `${Math.min((totalSpent / maxAmount) * 100, 100)}%`,
              }}
            ></div>
          </div>
          <small className={`text-${statusColor}`}>
            Recommended: £{minAmount.toFixed(2)} - £{maxAmount.toFixed(2)} (
            {range.min}-{range.max}%)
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
  const { isAuthenticated, user, logout } = useAuth();
  const [salary, setSalary] = useState<string>("");
  const [loadingExpenses, setLoadingExpenses] = useState(false);

  // Fixed recommended percentages
  const fixedCosts = { min: 50, max: 55 };
  const investments = { min: 5, max: 10 };
  const savings = { min: 5, max: 10 };
  const guiltFree = { min: 20, max: 25 };

  const [expenses, setExpenses] = useState<CategoryExpenses>({
    fixedCosts: [],
    investments: [],
    savings: [],
    guiltFree: [],
  });

  // Load expenses when user logs in
  useEffect(() => {
    if (isAuthenticated && user) {
      loadExpenses();
    } else {
      // Clear expenses when logged out
      setExpenses({
        fixedCosts: [],
        investments: [],
        savings: [],
        guiltFree: [],
      });
    }
  }, [isAuthenticated, user]);

  async function loadExpenses() {
    if (!user?.userId) return;

    setLoadingExpenses(true);
    try {
      const userExpenses = await getUserExpenses(user.userId);

      // Group expenses by category
      const categorized: CategoryExpenses = {
        fixedCosts: [],
        investments: [],
        savings: [],
        guiltFree: [],
      };

      userExpenses.forEach((expense) => {
        const simpleExpense: Expense = {
          id: expense.id,
          name: expense.name,
          amount: expense.amount,
        };
        categorized[expense.category].push(simpleExpense);
      });

      setExpenses(categorized);
    } catch (error) {
      console.error('Error loading expenses:', error);
    } finally {
      setLoadingExpenses(false);
    }
  }

  const addExpense = async (
    category: keyof CategoryExpenses,
    name: string,
    amount: number
  ) => {
    const newExpense: Expense = {
      id: Date.now().toString(),
      name,
      amount,
    };

    // Optimistically update UI
    setExpenses((prev) => ({
      ...prev,
      [category]: [...prev[category], newExpense],
    }));

    // Save to DynamoDB if authenticated
    if (isAuthenticated && user?.userId) {
      try {
        await saveExpense(user.userId, category, name, amount, newExpense.id);
      } catch (error) {
        console.error('Error saving expense:', error);
        // Revert on error
        setExpenses((prev) => ({
          ...prev,
          [category]: prev[category].filter((e) => e.id !== newExpense.id),
        }));
        alert('Failed to save expense. Please try again.');
      }
    }
  };

  const removeExpense = async (category: keyof CategoryExpenses, id: string) => {
    // Optimistically update UI
    const oldExpenses = expenses[category];
    setExpenses((prev) => ({
      ...prev,
      [category]: prev[category].filter((expense) => expense.id !== id),
    }));

    // Delete from DynamoDB if authenticated
    if (isAuthenticated && user?.userId) {
      try {
        await deleteExpense(user.userId, id);
      } catch (error) {
        console.error('Error deleting expense:', error);
        // Revert on error
        setExpenses((prev) => ({
          ...prev,
          [category]: oldExpenses,
        }));
        alert('Failed to delete expense. Please try again.');
      }
    }
  };

  const getTotalSpent = (category: keyof CategoryExpenses): number => {
    return expenses[category].reduce((sum, expense) => sum + expense.amount, 0);
  };

  const salaryNum = Number(salary) || 0;

  // Helper function to check if spending is within recommended range
  const isWithinRange = (
    spent: number,
    salary: number,
    range: { min: number; max: number }
  ) => {
    const minAmount = (salary * range.min) / 100;
    const maxAmount = (salary * range.max) / 100;
    return {
      isWithin: spent >= minAmount && spent <= maxAmount,
      minAmount,
      maxAmount,
    };
  };

  const downloadPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    let yPosition = 20;

    // Title
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("MoneyLox Budget Report", pageWidth / 2, yPosition, {
      align: "center",
    });

    yPosition += 15;

    // Salary
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(`Monthly Salary: £${salaryNum.toFixed(2)}`, 20, yPosition);

    yPosition += 10;

    // Recommended ranges
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Recommended Budget Ranges", 20, yPosition);

    yPosition += 8;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");

    const categories = [
      { name: "Fixed Costs", range: fixedCosts },
      { name: "Investments", range: investments },
      { name: "Savings", range: savings },
      { name: "Guilt Free", range: guiltFree },
    ];

    categories.forEach((cat) => {
      doc.text(
        `${cat.name}: ${cat.range.min}-${cat.range.max}%`,
        20,
        yPosition
      );
      yPosition += 6;
    });

    yPosition += 5;

    // Expense details for each category
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Your Spending", 20, yPosition);
    yPosition += 10;

    const expenseCategories: Array<{
      title: string;
      key: keyof CategoryExpenses;
      range: { min: number; max: number };
    }> = [
      { title: "Fixed Costs", key: "fixedCosts", range: fixedCosts },
      { title: "Investments", key: "investments", range: investments },
      { title: "Savings", key: "savings", range: savings },
      { title: "Guilt Free", key: "guiltFree", range: guiltFree },
    ];

    expenseCategories.forEach((category) => {
      const categoryExpenses = expenses[category.key];
      const totalSpent = getTotalSpent(category.key);
      const rangeCheck = isWithinRange(totalSpent, salaryNum, category.range);
      const percentage =
        salaryNum > 0 ? ((totalSpent / salaryNum) * 100).toFixed(1) : "0.0";

      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(category.title, 20, yPosition);
      yPosition += 6;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(
        `Spent: £${totalSpent.toFixed(2)} (${percentage}%)`,
        25,
        yPosition
      );
      yPosition += 5;

      doc.text(
        `Recommended: £${rangeCheck.minAmount.toFixed(
          2
        )} - £${rangeCheck.maxAmount.toFixed(2)}`,
        25,
        yPosition
      );
      yPosition += 5;

      doc.setFont("helvetica", rangeCheck.isWithin ? "normal" : "bold");
      doc.text(
        rangeCheck.isWithin
          ? "✓ Within recommended range"
          : "✗ Outside recommended range",
        25,
        yPosition
      );
      doc.setFont("helvetica", "normal");
      yPosition += 6;

      if (categoryExpenses.length > 0) {
        categoryExpenses.forEach((expense) => {
          if (yPosition > 270) {
            doc.addPage();
            yPosition = 20;
          }
          doc.text(
            `  • ${expense.name}: £${expense.amount.toFixed(2)}`,
            25,
            yPosition
          );
          yPosition += 5;
        });
      } else {
        doc.setFont("helvetica", "italic");
        doc.text("  No expenses added", 25, yPosition);
        doc.setFont("helvetica", "normal");
        yPosition += 5;
      }

      yPosition += 5;

      if (yPosition > 270) {
        doc.addPage();
        yPosition = 20;
      }
    });

    // Save the PDF
    const date = new Date().toISOString().split("T")[0];
    doc.save(`MoneyLox-Budget-${date}.pdf`);
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h1 className="mb-0">MoneyLox Budget Calculator</h1>
            {!isAuthenticated ? (
              <div>
                <button type="button" className="btn btn-outline-primary me-2" data-bs-toggle="modal" data-bs-target="#loginModal">
                  Login
                </button>
                <button type="button" className="btn btn-success" data-bs-toggle="modal" data-bs-target="#signupModal">
                  Sign Up
                </button>
              </div>
            ) : (
              <div className="d-flex align-items-center">
                <span className="me-3 text-muted">
                  {user?.signInDetails?.loginId || 'User'}
                </span>
                <button onClick={logout} className="btn btn-outline-secondary btn-sm">
                  Logout
                </button>
              </div>
            )}
          </div>

          {!isAuthenticated && (
            <div className="alert alert-info mb-4" role="alert">
              <strong>Guest Mode:</strong> You can view budget recommendations, but you need to{' '}
              <button type="button" className="btn btn-link p-0 align-baseline" data-bs-toggle="modal" data-bs-target="#loginModal">
                login
              </button>{' '}
              or{' '}
              <button type="button" className="btn btn-link p-0 align-baseline" data-bs-toggle="modal" data-bs-target="#signupModal">
                sign up
              </button>{' '}
              to track expenses.
            </div>
          )}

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

          {salaryNum > 0 && (
            <div className="card shadow-sm">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="card-title mb-0">Your Budget Breakdown</h5>
                  <button
                    onClick={downloadPDF}
                    className="btn btn-success btn-sm"
                  >
                    Download PDF Report
                  </button>
                </div>

                <div className="row g-3">
                  {/* Fixed Costs */}
                  <div className="col-md-6">
                    <div className="card bg-light">
                      <div className="card-body">
                        <h6 className="text-muted mb-1">Fixed Costs</h6>
                        <h3 className="mb-1">
                          £
                          {Math.max(
                            0,
                            (salaryNum * fixedCosts.max) / 100 -
                              getTotalSpent("fixedCosts")
                          ).toFixed(2)}
                        </h3>
                        <small className="text-muted">Remaining to spend</small>
                        <br />
                        <small className="text-muted">
                          Recommended: {fixedCosts.min}-{fixedCosts.max}%
                        </small>

                        <div className="mt-3">
                          {isAuthenticated ? (
                            loadingExpenses ? (
                              <div className="text-center py-3">
                                <div className="spinner-border spinner-border-sm" role="status">
                                  <span className="visually-hidden">Loading...</span>
                                </div>
                                <small className="d-block text-muted mt-2">Loading expenses...</small>
                              </div>
                            ) : (
                              <>
                                <ExpenseForm
                                  category="fixedCosts"
                                  onAddExpense={addExpense}
                                  placeholder="e.g., Rent, Mortgage"
                                />
                                <ExpenseList
                                  expenses={expenses.fixedCosts}
                                  onRemove={(id) => removeExpense("fixedCosts", id)}
                                  salary={salaryNum}
                                  range={fixedCosts}
                                />
                              </>
                            )
                          ) : (
                            <small className="text-muted">Login to track expenses</small>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Investments */}
                  <div className="col-md-6">
                    <div className="card bg-light">
                      <div className="card-body">
                        <h6 className="text-muted mb-1">Investments</h6>
                        <h3 className="mb-1">
                          £
                          {Math.max(
                            0,
                            (salaryNum * investments.max) / 100 -
                              getTotalSpent("investments")
                          ).toFixed(2)}
                        </h3>
                        <small className="text-muted">Remaining to spend</small>
                        <br />
                        <small className="text-muted">
                          Recommended: {investments.min}-{investments.max}%
                        </small>

                        <div className="mt-3">
                          {isAuthenticated ? (
                            loadingExpenses ? (
                              <div className="text-center py-3">
                                <div className="spinner-border spinner-border-sm" role="status">
                                  <span className="visually-hidden">Loading...</span>
                                </div>
                              </div>
                            ) : (
                              <>
                                <ExpenseForm
                                  category="investments"
                                  onAddExpense={addExpense}
                                  placeholder="e.g., Stocks, Funds"
                                />
                                <ExpenseList
                                  expenses={expenses.investments}
                                  onRemove={(id) => removeExpense("investments", id)}
                                  salary={salaryNum}
                                  range={investments}
                                />
                              </>
                            )
                          ) : (
                            <small className="text-muted">Login to track expenses</small>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Savings */}
                  <div className="col-md-6">
                    <div className="card bg-light">
                      <div className="card-body">
                        <h6 className="text-muted mb-1">Savings</h6>
                        <h3 className="mb-1">
                          £
                          {Math.max(
                            0,
                            (salaryNum * savings.max) / 100 -
                              getTotalSpent("savings")
                          ).toFixed(2)}
                        </h3>
                        <small className="text-muted">Remaining to spend</small>
                        <br />
                        <small className="text-muted">
                          Recommended: {savings.min}-{savings.max}%
                        </small>

                        <div className="mt-3">
                          {isAuthenticated ? (
                            loadingExpenses ? (
                              <div className="text-center py-3">
                                <div className="spinner-border spinner-border-sm" role="status">
                                  <span className="visually-hidden">Loading...</span>
                                </div>
                              </div>
                            ) : (
                              <>
                                <ExpenseForm
                                  category="savings"
                                  onAddExpense={addExpense}
                                  placeholder="e.g., Emergency Fund"
                                />
                                <ExpenseList
                                  expenses={expenses.savings}
                                  onRemove={(id) => removeExpense("savings", id)}
                                  salary={salaryNum}
                                  range={savings}
                                />
                              </>
                            )
                          ) : (
                            <small className="text-muted">Login to track expenses</small>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Guilt Free */}
                  <div className="col-md-6">
                    <div className="card bg-light">
                      <div className="card-body">
                        <h6 className="text-muted mb-1">Guilt Free</h6>
                        <h3 className="mb-1">
                          £
                          {Math.max(
                            0,
                            (salaryNum * guiltFree.max) / 100 -
                              getTotalSpent("guiltFree")
                          ).toFixed(2)}
                        </h3>
                        <small className="text-muted">Remaining to spend</small>
                        <br />
                        <small className="text-muted">
                          Recommended: {guiltFree.min}-{guiltFree.max}%
                        </small>

                        <div className="mt-3">
                          {isAuthenticated ? (
                            loadingExpenses ? (
                              <div className="text-center py-3">
                                <div className="spinner-border spinner-border-sm" role="status">
                                  <span className="visually-hidden">Loading...</span>
                                </div>
                              </div>
                            ) : (
                              <>
                                <ExpenseForm
                                  category="guiltFree"
                                  onAddExpense={addExpense}
                                  placeholder="e.g., Entertainment"
                                />
                                <ExpenseList
                                  expenses={expenses.guiltFree}
                                  onRemove={(id) => removeExpense("guiltFree", id)}
                                  salary={salaryNum}
                                  range={guiltFree}
                                />
                              </>
                            )
                          ) : (
                            <small className="text-muted">Login to track expenses</small>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Total Spend Summary */}
                {(() => {
                  const totalSpent =
                    getTotalSpent("fixedCosts") +
                    getTotalSpent("investments") +
                    getTotalSpent("savings") +
                    getTotalSpent("guiltFree");
                  const isOverLimit = totalSpent > salaryNum;
                  const bgColor = isOverLimit ? "bg-danger" : "bg-success";

                  return (
                    <div className={`card ${bgColor} text-white mt-3`}>
                      <div className="card-body">
                        <div className="row align-items-center">
                          <div className="col-md-6">
                            <h5 className="mb-1">Total Spend</h5>
                            <h2 className="mb-0">£{totalSpent.toFixed(2)}</h2>
                          </div>
                          <div className="col-md-6 text-md-end">
                            <small className="d-block">
                              {salaryNum > 0 &&
                                ((totalSpent / salaryNum) * 100).toFixed(1)}
                              % of salary
                            </small>
                            <small className="d-block">
                              Remaining: £
                              {Math.max(0, salaryNum - totalSpent).toFixed(2)}
                            </small>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      </div>

      <Login
        onSwitchToSignup={() => {
          const loginModal = document.getElementById('loginModal');
          const signupModal = document.getElementById('signupModal');
          if (loginModal && signupModal) {
            const bootstrap = (window as any).bootstrap;
            bootstrap.Modal.getInstance(loginModal)?.hide();
            new bootstrap.Modal(signupModal).show();
          }
        }}
      />

      <Signup
        onSwitchToLogin={() => {
          const loginModal = document.getElementById('loginModal');
          const signupModal = document.getElementById('signupModal');
          if (loginModal && signupModal) {
            const bootstrap = (window as any).bootstrap;
            bootstrap.Modal.getInstance(signupModal)?.hide();
            new bootstrap.Modal(loginModal).show();
          }
        }}
      />
    </div>
  );
}
