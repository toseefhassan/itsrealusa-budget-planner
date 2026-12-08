import { useMemo, useState } from "react";
import {
  LayoutDashboard, Sun, Wallet, ReceiptText, Mail, CalendarDays,
  PiggyBank, Target, CreditCard, ChartNoAxesCombined, Settings,
  Plus, Bell, Search, ChevronDown, ArrowUpRight, ArrowDownRight,
  MoreHorizontal, Coffee, ShoppingBasket, Car, House, Heart,
  X, Check, Sparkles, Menu
} from "lucide-react";

type Transaction = {
  id: number;
  title: string;
  category: string;
  date: string;
  amount: number;
  kind: "expense" | "income";
  icon: "home" | "basket" | "car" | "coffee" | "heart";
};

const initialTransactions: Transaction[] = [
  { id: 1, title: "Weekly groceries", category: "Groceries", date: "Today · 10:24 AM", amount: 68.42, kind: "expense", icon: "basket" },
  { id: 2, title: "Coffee with Mia", category: "Dining out", date: "Today · 8:15 AM", amount: 8.50, kind: "expense", icon: "coffee" },
  { id: 3, title: "Paycheck", category: "Main job", date: "Yesterday", amount: 1850, kind: "income", icon: "heart" },
  { id: 4, title: "Electric bill", category: "Utilities", date: "Dec 5", amount: 74.20, kind: "expense", icon: "home" },
];

const navItems = [
  { label: "Overview", items: [{ name: "Home", icon: LayoutDashboard }, { name: "Today", icon: Sun }] },
  { label: "YOUR MONEY", items: [{ name: "Monthly Budget", icon: Wallet }, { name: "Transactions", icon: ReceiptText }, { name: "Envelopes", icon: Mail }, { name: "Calendar", icon: CalendarDays }] },
  { label: "YOUR PLANS", items: [{ name: "Savings", icon: PiggyBank }, { name: "Goals", icon: Target }, { name: "Debt", icon: CreditCard }, { name: "Yearly Review", icon: ChartNoAxesCombined }] },
];

function money(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

function App() {
  const [active, setActive] = useState("Home");
  const [transactions, setTransactions] = useState(initialTransactions);
  const [showAdd, setShowAdd] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [category, setCategory] = useState("Groceries");

  const totals = useMemo(() => {
    const income = transactions.filter(t => t.kind === "income").reduce((s, t) => s + t.amount, 0);
    const expenses = transactions.filter(t => t.kind === "expense").reduce((s, t) => s + t.amount, 0);
    return { income, expenses, remaining: 3240 + income - expenses };
  }, [transactions]);

  function addTransaction(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number(amount);
    if (!title.trim() || !Number.isFinite(parsed) || parsed <= 0) return;
    setTransactions(current => [{
      id: Date.now(), title: title.trim(), category, date: "Just now",
      amount: parsed, kind, icon: kind === "income" ? "heart" : "basket"
    }, ...current]);
    setTitle("");
    setAmount("");
    setShowAdd(false);
  }

  const pageTitle = active === "Home" ? "Your money, at a glance." : active;
  const pageSubtitle = active === "Home"
    ? "A little clarity goes a long way. Here's where things stand."
    : "Your money workspace is taking shape. This section is part of the build.";

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">ir</div>
          <div><div className="brand-name">ITSREALUSA</div><div className="brand-caption">THE BUDGET PLANNER</div></div>
          <button className="mobile-close icon-button" onClick={() => setMobileMenu(false)} aria-label="Close menu"><X size={18}/></button>
        </div>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <div className="nav-groups">
          {navItems.map(group => <div className="nav-group" key={group.label}>
            <div className="nav-label">{group.label}</div>
            {group.items.map(item => {
              const Icon = item.icon;
              return <button key={item.name} className={`nav-link ${active === item.name ? "active" : ""}`} onClick={() => { setActive(item.name); setMobileMenu(false); }}>
                <Icon size={18} strokeWidth={1.8}/><span>{item.name}</span>
              </button>;
            })}
          </div>)}
        </div>
        <div className="sidebar-bottom">
          <button className={`nav-link ${active === "Settings" ? "active" : ""}`} onClick={() => setActive("Settings")}><Settings size={18}/><span>Settings</span></button>
          <div className="profile">
            <div className="avatar">T</div><div className="profile-copy"><strong>My planner</strong><span>Personal workspace</span></div>
            <MoreHorizontal size={18} className="muted-icon"/>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMobileMenu(true)} aria-label="Open menu"><Menu size={20}/></button>
          <div className="breadcrumb">My workspace <span>/</span> <strong>{active}</strong></div>
          <div className="top-actions">
            <button className="icon-button search-button" aria-label="Search"><Search size={18}/></button>
            <button className="icon-button notification-button" aria-label="Notifications"><Bell size={18}/><i/></button>
            <div className="top-avatar">T</div>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><Sparkles size={13}/> YOUR FINANCIAL SPACE</div>
              <h1>{pageTitle}</h1>
              <p>{pageSubtitle}</p>
            </div>
            <div className="welcome-actions">
              <button className="period-button">December 2026 <ChevronDown size={15}/></button>
              <button className="primary-button" onClick={() => setShowAdd(true)}><Plus size={17}/> Add transaction</button>
            </div>
          </section>

          {active === "Home" || active === "Today" ? <>
            <section className="summary-grid">
              <article className="summary-card balance-card">
                <div className="card-top"><span>AVAILABLE TO SPEND</span><span className="card-icon rose"><Wallet size={17}/></span></div>
                <div className="big-number">{money(totals.remaining)}</div>
                <div className="card-foot"><span className="positive-dot"/> Looking steady. Keep it up.</div>
                <div className="balance-decoration">♡</div>
              </article>
              <article className="summary-card">
                <div className="card-top"><span>INCOME THIS MONTH</span><span className="card-icon sage"><ArrowDownRight size={17}/></span></div>
                <div className="big-number">{money(totals.income)}</div>
                <div className="card-foot">Across {transactions.filter(t => t.kind === "income").length} income entries</div>
              </article>
              <article className="summary-card">
                <div className="card-top"><span>SPENT THIS MONTH</span><span className="card-icon peach"><ArrowUpRight size={17}/></span></div>
                <div className="big-number">{money(totals.expenses)}</div>
                <div className="card-foot">Your recorded spending</div>
              </article>
            </section>

            <section className="middle-grid">
              <article className="panel budget-panel">
                <div className="panel-heading"><div><h2>Monthly spending</h2><p>A gentle check-in on your plan</p></div><button className="more-button"><MoreHorizontal size={19}/></button></div>
                <div className="spending-total"><strong>{money(totals.expenses)}</strong><span>of $2,400 planned</span></div>
                <div className="progress-track"><div className="progress-fill" style={{ width: `${Math.min(totals.expenses / 2400 * 100, 100)}%` }}/></div>
                <div className="progress-meta"><span>{Math.round(totals.expenses / 2400 * 100)}% used</span><span>{money(Math.max(2400 - totals.expenses, 0))} left in plan</span></div>
                <div className="category-list">
                  <div className="category-row"><span className="category-dot dot-rose"/><span>Groceries</span><strong>$420 <small>/ $600</small></strong></div>
                  <div className="category-row"><span className="category-dot dot-sage"/><span>Housing</span><strong>$950 <small>/ $950</small></strong></div>
                  <div className="category-row"><span className="category-dot dot-peach"/><span>Everyday</span><strong>$186 <small>/ $350</small></strong></div>
                </div>
              </article>

              <article className="panel bills-panel">
                <div className="panel-heading"><div><h2>Coming up</h2><p>Small things to keep on your radar</p></div><button className="text-button" onClick={() => setActive("Calendar")}>View calendar</button></div>
                <div className="bill-item"><div className="bill-date"><strong>12</strong><span>DEC</span></div><div className="bill-copy"><strong>Internet bill</strong><span>Home & utilities</span></div><strong className="bill-amount">$59.99</strong></div>
                <div className="bill-item"><div className="bill-date"><strong>15</strong><span>DEC</span></div><div className="bill-copy"><strong>Phone plan</strong><span>Monthly subscription</span></div><strong className="bill-amount">$45.00</strong></div>
                <div className="bill-item"><div className="bill-date"><strong>18</strong><span>DEC</span></div><div className="bill-copy"><strong>Payday ♡</strong><span>Main job</span></div><strong className="bill-amount income-amount">+$1,850</strong></div>
              </article>
            </section>

            <section className="bottom-grid">
              <article className="panel transactions-panel">
                <div className="panel-heading"><div><h2>Recent transactions</h2><p>Your latest money moves</p></div><button className="text-button" onClick={() => setActive("Transactions")}>See all</button></div>
                <div className="transaction-list">
                  {transactions.slice(0, 5).map(t => {
                    const Icon = t.icon === "home" ? House : t.icon === "basket" ? ShoppingBasket : t.icon === "car" ? Car : t.icon === "coffee" ? Coffee : Heart;
                    return <div className="transaction-row" key={t.id}>
                      <div className={`transaction-icon ${t.kind}`}><Icon size={17}/></div>
                      <div className="transaction-copy"><strong>{t.title}</strong><span>{t.category} · {t.date}</span></div>
                      <strong className={`transaction-amount ${t.kind}`}>{t.kind === "income" ? "+" : "−"}{money(t.amount)}</strong>
                    </div>;
                  })}
                </div>
              </article>
              <article className="panel savings-panel">
                <div className="panel-heading"><div><h2>Savings little by little</h2><p>Every bit counts</p></div><PiggyBank size={20} className="panel-accent"/></div>
                <div className="savings-main"><div className="savings-illustration"><PiggyBank size={32}/></div><div><strong>$1,240.00</strong><span>of $2,000 emergency fund</span></div></div>
                <div className="progress-track savings-track"><div className="progress-fill savings-fill" style={{width:"62%"}}/></div>
                <div className="progress-meta"><span>62% there</span><span>$760 to go</span></div>
                <button className="outline-button" onClick={() => setActive("Savings")}>View savings goals <ArrowUpRight size={15}/></button>
              </article>
            </section>
          </> : <section className="panel placeholder-panel">
            <div className="placeholder-icon"><Sparkles size={25}/></div>
            <h2>{active} is on our build list.</h2>
            <p>We're building each part carefully so your planner feels simple, useful, and reliable.</p>
            <button className="primary-button" onClick={() => setActive("Home")}>Back to overview</button>
          </section>}
          <footer className="footer"><span>Made with care by ITSREALUSA</span><span>A calmer way to plan your money ♡</span></footer>
        </div>
      </main>

      {showAdd && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowAdd(false); }}>
        <form className="transaction-modal" onSubmit={addTransaction}>
          <div className="modal-heading"><div><span className="eyebrow">QUICK ENTRY</span><h2>Add a transaction</h2></div><button type="button" className="icon-button" onClick={() => setShowAdd(false)} aria-label="Close"><X size={19}/></button></div>
          <div className="type-switch"><button type="button" className={kind === "expense" ? "selected" : ""} onClick={() => setKind("expense")}>Expense</button><button type="button" className={kind === "income" ? "selected" : ""} onClick={() => setKind("income")}>Income</button></div>
          <label>Description<input value={title} onChange={e => setTitle(e.target.value)} placeholder="What was it for?" autoFocus required/></label>
          <label>Amount<input type="number" min="0.01" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" required/></label>
          <label>Category<select value={category} onChange={e => setCategory(e.target.value)}><option>Groceries</option><option>Housing</option><option>Transportation</option><option>Dining out</option><option>Utilities</option><option>Personal</option><option>Other</option></select></label>
          <button className="primary-button submit-button" type="submit"><Check size={17}/> Save transaction</button>
        </form>
      </div>}
    </div>
  );
}

export default App;