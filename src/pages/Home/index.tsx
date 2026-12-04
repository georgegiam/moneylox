import { useState, useEffect, useRef } from "react";
import jsPDF from "jspdf";
import {
  Home as HomeIcon,
  TrendingUp,
  PiggyBank,
  Sparkles,
  Wallet,
  Download,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  LogOut,
  Loader2,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import Login from "../../components/Auth/Login";
import Signup from "../../components/Auth/Signup";
import ForgotPassword from "../../components/Auth/ForgotPassword";
import {
  saveExpense,
  getUserExpenses,
  updateExpense,
  deleteExpense,
  saveSalary,
  getSalary,
} from "../../services/dynamodb";

interface Expense {
  id: string;
  name: string;
  amount: number;
}

type CategoryKey = "fixedCosts" | "investments" | "savings" | "guiltFree";

type CategoryExpenses = Record<CategoryKey, Expense[]>;

interface Accent {
  icon: string;
  chip: string;
  bar: string;
}

interface CategoryMeta {
  key: CategoryKey;
  title: string;
  blurb: string;
  placeholder: string;
  range: { min: number; max: number };
  Icon: LucideIcon;
  accent: Accent;
}

// Conscious spending plan recommended ranges (as % of take home pay).
const CATEGORIES: CategoryMeta[] = [
  {
    key: "fixedCosts",
    title: "Fixed Costs",
    blurb: "Rent, bills, groceries, transport",
    placeholder: "e.g. Rent, Mortgage",
    range: { min: 50, max: 55 },
    Icon: HomeIcon,
    accent: {
      icon: "bg-blue-100 text-blue-600",
      chip: "bg-blue-50 text-blue-700 ring-blue-600/10",
      bar: "bg-blue-500",
    },
  },
  {
    key: "investments",
    title: "Investments",
    blurb: "Pension, index funds, stocks",
    placeholder: "e.g. Stocks, Funds",
    range: { min: 5, max: 10 },
    Icon: TrendingUp,
    accent: {
      icon: "bg-violet-100 text-violet-600",
      chip: "bg-violet-50 text-violet-700 ring-violet-600/10",
      bar: "bg-violet-500",
    },
  },
  {
    key: "savings",
    title: "Savings",
    blurb: "Emergency fund, big goals",
    placeholder: "e.g. Emergency Fund",
    range: { min: 5, max: 10 },
    Icon: PiggyBank,
    accent: {
      icon: "bg-emerald-100 text-emerald-600",
      chip: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
      bar: "bg-emerald-500",
    },
  },
  {
    key: "guiltFree",
    title: "Guilt Free",
    blurb: "Dining, travel, hobbies, fun",
    placeholder: "e.g. Entertainment",
    range: { min: 20, max: 25 },
    Icon: Sparkles,
    accent: {
      icon: "bg-amber-100 text-amber-600",
      chip: "bg-amber-50 text-amber-700 ring-amber-600/10",
      bar: "bg-amber-500",
    },
  },
];

const gbp = (n: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);

/* Expense form                                                        */

interface ExpenseFormProps {
  onAddExpense: (name: string, amount: number) => void;
  placeholder: string;
}

function ExpenseForm({ onAddExpense, placeholder }: ExpenseFormProps) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && amount && Number(amount) > 0) {
      onAddExpense(name.trim(), Number(amount));
      setName("");
      setAmount("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
      <input
        type="text"
        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
        placeholder={placeholder}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <div className="flex gap-2">
        <div className="relative w-28 sm:w-24">
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">
            £
          </span>
          <input
            type="number"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-6 pr-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            min="0"
            step="0.01"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-4 focus:ring-slate-900/15"
          aria-label="Add expense"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}

/* Expense row (view + inline edit)                                    */

interface ExpenseRowProps {
  expense: Expense;
  onSave: (name: string, amount: number) => void;
  onRemove: () => void;
}

function ExpenseRow({ expense, onSave, onRemove }: ExpenseRowProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(expense.name);
  const [amount, setAmount] = useState(String(expense.amount));

  const startEdit = () => {
    setName(expense.name);
    setAmount(String(expense.amount));
    setEditing(true);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const value = Number(amount);
    if (trimmed && amount && value > 0) {
      onSave(trimmed, value);
      setEditing(false);
    }
  };

  if (editing) {
    return (
      <li className="bg-slate-50 px-3 py-2">
        <form onSubmit={save} className="flex items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
            className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            autoFocus
          />
          <div className="relative w-24 shrink-0">
            <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">
              £
            </span>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
              min="0"
              step="0.01"
              className="w-full rounded-md border border-slate-200 bg-white py-1 pl-5 pr-1.5 text-right text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <div className="flex w-14 shrink-0 items-center justify-end gap-0.5">
            <button
              type="submit"
              aria-label="Save changes"
              className="rounded-md p-1.5 text-emerald-600 transition hover:bg-emerald-50"
            >
              <Check className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              aria-label="Cancel editing"
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="group flex items-center gap-2 px-3 py-2 text-sm transition hover:bg-slate-50">
      <span className="min-w-0 flex-1 truncate text-slate-700">
        {expense.name}
      </span>
      <span className="w-24 shrink-0 text-right font-medium tabular-nums text-slate-900">
        {gbp(expense.amount)}
      </span>
      <div className="flex w-14 shrink-0 items-center justify-end gap-0.5">
        <button
          onClick={startEdit}
          aria-label={`Edit ${expense.name}`}
          className="rounded p-1 text-slate-400 transition hover:bg-slate-200 hover:text-slate-600"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={onRemove}
          aria-label={`Remove ${expense.name}`}
          className="rounded p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </li>
  );
}

/* Category card                                                       */

interface CategoryCardProps {
  meta: CategoryMeta;
  expenses: Expense[];
  salary: number;
  isAuthenticated: boolean;
  loading: boolean;
  onAdd: (name: string, amount: number) => void;
  onEdit: (id: string, name: string, amount: number) => void;
  onRemove: (id: string) => void;
  onRequireAuth: () => void;
}

function CategoryCard({
  meta,
  expenses,
  salary,
  isAuthenticated,
  loading,
  onAdd,
  onEdit,
  onRemove,
  onRequireAuth,
}: CategoryCardProps) {
  const { title, blurb, range, Icon, accent, placeholder } = meta;
  const spent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const minBudget = (salary * range.min) / 100;
  const maxBudget = (salary * range.max) / 100;
  const remaining = Math.max(0, maxBudget - spent);
  const pct = salary > 0 ? (spent / salary) * 100 : 0;
  const barWidth = maxBudget > 0 ? Math.min((spent / maxBudget) * 100, 100) : 0;

  const over = spent > maxBudget;
  const under = spent > 0 && spent < minBudget;

  const status = over
    ? { label: "Over budget", cls: "bg-rose-50 text-rose-700 ring-rose-600/10" }
    : under
    ? { label: "Below target", cls: "bg-amber-50 text-amber-700 ring-amber-600/10" }
    : spent > 0
    ? { label: "On track", cls: "bg-emerald-50 text-emerald-700 ring-emerald-600/10" }
    : null;

  const barColor = over ? "bg-rose-500" : accent.bar;

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent.icon}`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold leading-tight text-slate-900">
              {title}
            </h3>
            <p className="text-xs text-slate-500">{blurb}</p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${accent.chip}`}
        >
          {range.min} to {range.max}%
        </span>
      </div>

      {/* Figures */}
      {isAuthenticated ? (
        <div className="mt-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-2xl font-bold tracking-tight text-slate-900">
                {gbp(remaining)}
              </p>
              <p className="text-xs text-slate-500">left to allocate</p>
            </div>
            {status && (
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${status.cls}`}
              >
                {status.label}
              </span>
            )}
          </div>

          {/* Progress */}
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${barWidth}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-xs text-slate-500">
            <span>
              {gbp(spent)} spent ({pct.toFixed(1)}%)
            </span>
            <span>{gbp(maxBudget)} budget</span>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <p className="text-2xl font-bold tracking-tight text-slate-900">
            {gbp(maxBudget)}
          </p>
          <p className="text-xs text-slate-500">
            suggested budget of {gbp(minBudget)} to {gbp(maxBudget)}
          </p>
        </div>
      )}

      {/* Expenses */}
      <div className="mt-4 border-t border-slate-100 pt-4">
        {!isAuthenticated ? (
          <button
            onClick={onRequireAuth}
            className="w-full rounded-lg bg-slate-50 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
          >
            Log in to track expenses
          </button>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 py-4 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading…
          </div>
        ) : (
          <>
            <ExpenseForm onAddExpense={onAdd} placeholder={placeholder} />
            {expenses.length > 0 && (
              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                {/* Column headers */}
                <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  <span className="min-w-0 flex-1">Expense</span>
                  <span className="w-24 shrink-0 text-right">Amount</span>
                  <span className="w-14 shrink-0" aria-hidden="true" />
                </div>
                {/* Rows */}
                <ul className="divide-y divide-slate-100">
                  {expenses.map((expense) => (
                    <ExpenseRow
                      key={expense.id}
                      expense={expense}
                      onSave={(name, amount) => onEdit(expense.id, name, amount)}
                      onRemove={() => onRemove(expense.id)}
                    />
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* Page                                                                */

export default function Home() {
  const { isAuthenticated, user, logout } = useAuth();
  const [salary, setSalary] = useState<string>("");
  const [loadingExpenses, setLoadingExpenses] = useState(false);
  const [authView, setAuthView] = useState<
    null | "login" | "signup" | "forgot"
  >(null);

  const [expenses, setExpenses] = useState<CategoryExpenses>({
    fixedCosts: [],
    investments: [],
    savings: [],
    guiltFree: [],
  });

  // True once we've loaded the saved salary for the current user, so the
  // auto-save effect below doesn't fire before (or during) that load.
  const salaryHydrated = useRef(false);

  // Load expenses + saved salary when user logs in; reset on logout
  useEffect(() => {
    if (isAuthenticated && user) {
      loadExpenses();
    } else {
      salaryHydrated.current = false;
      setSalary("");
      setExpenses({
        fixedCosts: [],
        investments: [],
        savings: [],
        guiltFree: [],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user]);

  async function loadExpenses() {
    if (!user) return;

    setLoadingExpenses(true);
    try {
      const userExpenses = await getUserExpenses();

      const categorized: CategoryExpenses = {
        fixedCosts: [],
        investments: [],
        savings: [],
        guiltFree: [],
      };

      userExpenses.forEach((expense) => {
        if (!categorized[expense.category]) return;
        const simpleExpense: Expense = {
          id: expense.id,
          name: expense.name,
          amount: expense.amount,
        };
        categorized[expense.category].push(simpleExpense);
      });

      setExpenses(categorized);

      // Load the saved monthly salary for this user
      const savedSalary = await getSalary();
      setSalary(savedSalary != null ? String(savedSalary) : "");
      salaryHydrated.current = true;
    } catch (error) {
      console.error("Error loading expenses:", error);
    } finally {
      setLoadingExpenses(false);
    }
  }

  // Auto-save the salary to the user's account (debounced) after edits
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    if (!salaryHydrated.current) return;

    const value = Number(salary) || 0;
    const timer = setTimeout(() => {
      saveSalary(value).catch((error) =>
        console.error("Error saving salary:", error)
      );
    }, 600);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salary, isAuthenticated, user]);

  const addExpense = async (
    category: CategoryKey,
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

    if (isAuthenticated && user) {
      try {
        await saveExpense(category, name, amount, newExpense.id);
      } catch (error) {
        console.error("Error saving expense:", error);
        setExpenses((prev) => ({
          ...prev,
          [category]: prev[category].filter((e) => e.id !== newExpense.id),
        }));
        alert("Failed to save expense. Please try again.");
      }
    }
  };

  const editExpense = async (
    category: CategoryKey,
    id: string,
    name: string,
    amount: number
  ) => {
    const oldExpenses = expenses[category];
    setExpenses((prev) => ({
      ...prev,
      [category]: prev[category].map((expense) =>
        expense.id === id ? { ...expense, name, amount } : expense
      ),
    }));

    if (isAuthenticated && user) {
      try {
        await updateExpense(id, name, amount);
      } catch (error) {
        console.error("Error updating expense:", error);
        setExpenses((prev) => ({
          ...prev,
          [category]: oldExpenses,
        }));
        alert("Failed to update expense. Please try again.");
      }
    }
  };

  const removeExpense = async (category: CategoryKey, id: string) => {
    const oldExpenses = expenses[category];
    setExpenses((prev) => ({
      ...prev,
      [category]: prev[category].filter((expense) => expense.id !== id),
    }));

    if (isAuthenticated && user) {
      try {
        await deleteExpense(id);
      } catch (error) {
        console.error("Error deleting expense:", error);
        setExpenses((prev) => ({
          ...prev,
          [category]: oldExpenses,
        }));
        alert("Failed to delete expense. Please try again.");
      }
    }
  };

  const getTotalSpent = (category: CategoryKey): number =>
    expenses[category].reduce((sum, expense) => sum + expense.amount, 0);

  const salaryNum = Number(salary) || 0;

  const totalSpent = CATEGORIES.reduce(
    (sum, c) => sum + getTotalSpent(c.key),
    0
  );
  const totalRemaining = Math.max(0, salaryNum - totalSpent);
  const totalPct = salaryNum > 0 ? (totalSpent / salaryNum) * 100 : 0;
  const isOverLimit = totalSpent > salaryNum;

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

    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("MoneyLox Budget Report", pageWidth / 2, yPosition, {
      align: "center",
    });

    yPosition += 15;

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(`Monthly Salary: £${salaryNum.toFixed(2)}`, 20, yPosition);

    yPosition += 10;

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Recommended Budget Ranges", 20, yPosition);

    yPosition += 8;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");

    CATEGORIES.forEach((cat) => {
      doc.text(
        `${cat.title}: ${cat.range.min} to ${cat.range.max}%`,
        20,
        yPosition
      );
      yPosition += 6;
    });

    yPosition += 5;

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Your Spending", 20, yPosition);
    yPosition += 10;

    CATEGORIES.forEach((category) => {
      const categoryExpenses = expenses[category.key];
      const spent = getTotalSpent(category.key);
      const rangeCheck = isWithinRange(spent, salaryNum, category.range);
      const percentage =
        salaryNum > 0 ? ((spent / salaryNum) * 100).toFixed(1) : "0.0";

      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(category.title, 20, yPosition);
      yPosition += 6;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Spent: £${spent.toFixed(2)} (${percentage}%)`, 25, yPosition);
      yPosition += 5;

      doc.text(
        `Recommended: £${rangeCheck.minAmount.toFixed(
          2
        )} to £${rangeCheck.maxAmount.toFixed(2)}`,
        25,
        yPosition
      );
      yPosition += 5;

      doc.setFont("helvetica", rangeCheck.isWithin ? "normal" : "bold");
      doc.text(
        rangeCheck.isWithin
          ? "Within recommended range"
          : "Outside recommended range",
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
            `   ${expense.name}: £${expense.amount.toFixed(2)}`,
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

    const date = new Date().toISOString().split("T")[0];
    doc.save(`MoneyLox-Budget-${date}.pdf`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20">
              <Wallet className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">
              Money<span className="text-emerald-600">Lox</span>
            </span>
          </div>

          {!isAuthenticated ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAuthView("login")}
                className="rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Log in
              </button>
              <button
                onClick={() => setAuthView("signup")}
                className="rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/20"
              >
                Sign up
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                  {(user?.signInDetails?.loginId || "U")[0].toUpperCase()}
                </div>
                <span className="max-w-[160px] truncate text-sm text-slate-600">
                  {user?.signInDetails?.loginId || "User"}
                </span>
              </div>
              <button
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
        {/* Intro */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Your conscious spending plan
          </h1>
          <p className="mt-1.5 max-w-2xl text-slate-500">
            Enter your monthly take home pay and MoneyLox splits it into
            healthy, research backed ranges, so you always know what's left to
            spend.
          </p>
        </div>

        {!isAuthenticated && (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-emerald-900">
              <span className="font-semibold">You're in guest mode.</span>{" "}
              Budget targets work instantly. Create a free account to save and
              track expenses.
            </p>
            <button
              onClick={() => setAuthView("signup")}
              className="shrink-0 self-start rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 sm:self-auto"
            >
              Create free account
            </button>
          </div>
        )}

        {/* Salary input */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <label
            htmlFor="salary"
            className="text-sm font-semibold text-slate-700"
          >
            Monthly take home pay
          </label>
          <div className="mt-2 flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-500/10">
            <span className="text-xl font-semibold text-slate-400">£</span>
            <input
              id="salary"
              type="number"
              className="w-full bg-transparent py-3 pl-2 text-xl font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400"
              placeholder="0.00"
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
              min="0"
              step="0.01"
            />
          </div>
        </div>

        {salaryNum > 0 ? (
          <>
            {/* Section header */}
            <div className="mb-4 mt-8 flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                Budget breakdown
              </h2>
              {isAuthenticated && (
                <button
                  onClick={downloadPDF}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  <span className="hidden sm:inline">Download PDF</span>
                  <span className="sm:hidden">PDF</span>
                </button>
              )}
            </div>

            {/* Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {CATEGORIES.map((meta) => (
                <CategoryCard
                  key={meta.key}
                  meta={meta}
                  expenses={expenses[meta.key]}
                  salary={salaryNum}
                  isAuthenticated={isAuthenticated}
                  loading={loadingExpenses}
                  onAdd={(name, amount) => addExpense(meta.key, name, amount)}
                  onEdit={(id, name, amount) =>
                    editExpense(meta.key, id, name, amount)
                  }
                  onRemove={(id) => removeExpense(meta.key, id)}
                  onRequireAuth={() => setAuthView("login")}
                />
              ))}
            </div>

            {/* Total summary */}
            {isAuthenticated && (
            <div className="mt-6 overflow-hidden rounded-2xl bg-slate-900 p-6 text-white shadow-lg">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-400">
                    Total allocated
                  </p>
                  <p className="mt-1 text-3xl font-bold tracking-tight">
                    {gbp(totalSpent)}
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    {totalPct.toFixed(1)}% of {gbp(salaryNum)}
                  </p>
                </div>

                <div className="flex gap-6 sm:text-right">
                  <div>
                    <p className="text-sm font-medium text-slate-400">
                      Remaining
                    </p>
                    <p
                      className={`mt-1 text-2xl font-bold tracking-tight ${
                        isOverLimit ? "text-rose-400" : "text-emerald-400"
                      }`}
                    >
                      {isOverLimit
                        ? `-${gbp(totalSpent - salaryNum)}`
                        : gbp(totalRemaining)}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      {isOverLimit ? "over your income" : "still unallocated"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Overall progress */}
              <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isOverLimit ? "bg-rose-500" : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.min(totalPct, 100)}%` }}
                />
              </div>
            </div>
            )}
          </>
        ) : (
          /* Empty state */
          <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/50 px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
              <Wallet className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">
              Enter your income to begin
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Add your monthly take home pay above and we'll instantly build
              your personalised budget breakdown.
            </p>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-12 border-t border-slate-200 pt-6 text-center text-xs text-slate-400">
          &copy; {new Date().getFullYear()} MoneyLox.
          Guidance only, not financial advice.
        </footer>
      </main>

      {/* Auth modals */}
      <Login
        open={authView === "login"}
        onClose={() => setAuthView(null)}
        onSwitchToSignup={() => setAuthView("signup")}
        onSwitchToForgot={() => setAuthView("forgot")}
      />
      <Signup
        open={authView === "signup"}
        onClose={() => setAuthView(null)}
        onSwitchToLogin={() => setAuthView("login")}
      />
      <ForgotPassword
        open={authView === "forgot"}
        onClose={() => setAuthView(null)}
        onSwitchToLogin={() => setAuthView("login")}
      />
    </div>
  );
}
