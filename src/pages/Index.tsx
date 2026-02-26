import { useState, useEffect, useRef } from "react";

// ── Config ──
const SHOP_NAME = "My Restaurant";
const SHOP_ADDRESS = "123 Main Street, City";
const SHOP_PHONE = "+91 98765 43210";
const GST_PERCENT = 5;

// ── Menu ──
const menuItems = [
  { id: 1, name: "Tea", price: 10, category: "Drinks" },
  { id: 2, name: "Coffee", price: 20, category: "Drinks" },
  { id: 3, name: "Lassi", price: 30, category: "Drinks" },
  { id: 4, name: "Juice", price: 40, category: "Drinks" },
  { id: 5, name: "Idli", price: 30, category: "Meals" },
  { id: 6, name: "Dosa", price: 50, category: "Meals" },
  { id: 7, name: "Pav Bhaji", price: 80, category: "Meals" },
  { id: 8, name: "Thali", price: 100, category: "Meals" },
  { id: 9, name: "Samosa", price: 15, category: "Snacks" },
  { id: 10, name: "Burger", price: 120, category: "Snacks" },
  { id: 11, name: "Sandwich", price: 80, category: "Snacks" },
  { id: 12, name: "Vada Pav", price: 20, category: "Snacks" },
];

const categories = ["All", "Drinks", "Meals", "Snacks"];

type CartItem = { id: number; name: string; price: number; qty: number };
type Order = {
  orderId: number;
  date: string;
  items: CartItem[];
  subtotal: number;
  gst: number;
  total: number;
};

function loadOrders(): Order[] {
  try {
    const d = localStorage.getItem("pos_orders");
    return d ? JSON.parse(d) : [];
  } catch {
    return [];
  }
}

function saveOrders(orders: Order[]) {
  localStorage.setItem("pos_orders", JSON.stringify(orders));
}

// ── App ──
export default function Index() {
  const [page, setPage] = useState<"pos" | "revenue">("pos");
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>(loadOrders);
  // store a snapshot of the order that we intend to print; this ensures
  // the receipt markup doesn't depend on the mutable cart state which
  // might be cleared before the print dialog actually renders (especially
  // on mobile/Android where window.print() is non‑blocking).
  const [printOrder, setPrintOrder] = useState<Order | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  useEffect(() => { saveOrders(orders); }, [orders]);

  const filtered = category === "All" ? menuItems : menuItems.filter(i => i.category === category);

  const addToCart = (item: typeof menuItems[0]) => {
    setCart(prev => {
      const existing = prev.find(c => c.id === item.id);
      if (existing) return prev.map(c => c.id === item.id ? { ...c, qty: c.qty + 1 } : c);
      return [...prev, { id: item.id, name: item.name, price: item.price, qty: 1 }];
    });
  };

  const updateQty = (id: number, delta: number) => {
    setCart(prev => prev.map(c => c.id === id ? { ...c, qty: c.qty + delta } : c).filter(c => c.qty > 0));
  };

  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const gst = Math.round(subtotal * GST_PERCENT / 100);
  const grandTotal = subtotal + gst;

  const handlePrint = async () => {
    if (cart.length === 0) return;
    const newOrder: Order = {
      orderId: orders.length + 1,
      date: new Date().toISOString().split("T")[0],
      items: [...cart],
      subtotal,
      gst,
      total: grandTotal,
    };

    // keep a copy of the order so the print component can render it even
    // after we clear the cart below. mobile browsers in particular tend
    // to render the print view asynchronously, which meant `cart` was
    // empty by the time the printer snapshot was captured resulting in a
    // bill showing all zeros.
    setPrintOrder(newOrder);

    // Call the Electron API instead of the browser print dialog
    if (window.electronAPI) {
      try {
        const result = await window.electronAPI.printBill({
          ...newOrder,
          shopName: SHOP_NAME,
          shopAddress: SHOP_ADDRESS,
          shopPhone: SHOP_PHONE,
          dateTimeStr
        });

        if (!result.success) {
          console.error("Print failed:", result.error);
          alert("Failed to print the receipt. Please check printer connection.");
        }
      } catch (err) {
        console.error("IPC communication error:", err);
      }
    } else {
      // Fallback for web mode if tested outside Electron
      window.print();
    }

    setOrders(prev => [...prev, newOrder]);
    setCart([]);
    // clear the snapshot after a short delay so it doesn’t linger in state
    // (could also use window.onafterprint if desired)
    setTimeout(() => setPrintOrder(null), 500);
  };

  const navigate = (p: "pos" | "revenue") => { setPage(p); setMenuOpen(false); };

  const todayStr = new Date().toISOString().split("T")[0];
  const todayRevenue = orders.filter(o => o.date === todayStr).reduce((s, o) => s + o.total, 0);
  const totalRevenue = orders.reduce((s, o) => s + o.total, 0);

  const exportCSV = () => {
    if (orders.length === 0) return;
    const header = "Order ID,Date,Subtotal,GST,Total\n";
    const rows = orders.map(o => `${o.orderId},${o.date},${o.subtotal},${o.gst},${o.total}`).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `revenue-report-${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const now = new Date();
  const dateTimeStr = now.toLocaleDateString("en-IN") + " " + now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

  return (
    <>
      {/* Navbar */}
      <nav className="navbar">
        <h1>{SHOP_NAME}</h1>
        <div style={{ position: "relative" }}>
          <button className="hamburger-btn" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
          {menuOpen && (
            <div className="nav-dropdown">
              <button className={page === "pos" ? "active" : ""} onClick={() => navigate("pos")}>🧾 POS</button>
              <button className={page === "revenue" ? "active" : ""} onClick={() => navigate("revenue")}>📊 Revenue</button>
            </div>
          )}
        </div>
      </nav>

      {page === "pos" ? (
        <div className="pos-layout">
          {/* Menu */}
          <div className="menu-section">
            <div className="category-filters">
              {categories.map(c => (
                <button key={c} className={`category-btn ${category === c ? "active" : ""}`} onClick={() => setCategory(c)}>{c}</button>
              ))}
            </div>
            <div className="menu-grid">
              {filtered.map(item => (
                <div key={item.id} className="menu-item" onClick={() => addToCart(item)}>
                  <div className="item-name">{item.name}</div>
                  <div className="item-price">₹{item.price}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Cart */}
          <div className="cart-section">
            <div className="cart-header">
              <h2>Cart ({cart.reduce((s, c) => s + c.qty, 0)})</h2>
              {cart.length > 0 && <button className="clear-btn" onClick={() => setCart([])}>Clear</button>}
            </div>
            <div className="cart-items">
              {cart.length === 0 ? (
                <div className="cart-empty">Tap items to add to cart</div>
              ) : (
                cart.map(c => (
                  <div key={c.id} className="cart-item">
                    <div className="cart-item-info">
                      <div className="cart-item-name">{c.name}</div>
                      <div className="cart-item-price">₹{c.price} each</div>
                    </div>
                    <div className="qty-controls">
                      <button className="qty-btn minus" onClick={() => updateQty(c.id, -1)}>−</button>
                      <span className="qty-value">{c.qty}</span>
                      <button className="qty-btn" onClick={() => updateQty(c.id, 1)}>+</button>
                    </div>
                    <div className="cart-item-total">₹{c.price * c.qty}</div>
                  </div>
                ))
              )}
            </div>
            {cart.length > 0 && (
              <div className="cart-footer">
                <div className="cart-row"><span>Subtotal</span><span>₹{subtotal}</span></div>
                <div className="cart-row"><span>GST ({GST_PERCENT}%)</span><span>₹{gst}</span></div>
                <div className="cart-row total"><span>Grand Total</span><span>₹{grandTotal}</span></div>
                <button className="print-btn" onClick={handlePrint}>🖨️ Print Bill</button>
                <div className="print-note">For correct printing, set printer paper size to 80mm in system settings and disable browser headers &amp; footers.</div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Revenue Page */
        <div className="revenue-page">
          <h2>Revenue Dashboard</h2>
          <div className="stats-grid">
            <div className="stat-card"><div className="stat-label">Total Orders</div><div className="stat-value">{orders.length}</div></div>
            <div className="stat-card"><div className="stat-label">Total Revenue</div><div className="stat-value">₹{totalRevenue}</div></div>
            <div className="stat-card"><div className="stat-label">Today's Revenue</div><div className="stat-value">₹{todayRevenue}</div></div>
          </div>
          <div style={{ display: "flex", gap: "12px", marginBottom: "20px" }}>
            <button className="export-btn" style={{ marginBottom: 0 }} onClick={exportCSV}>📥 Export Revenue CSV</button>
            {orders.length > 0 && (
              <button
                className="clear-data-btn"
                style={{ marginBottom: 0 }}
                onClick={() => {
                  if (window.confirm("Are you sure you want to clear all revenue data? This action cannot be undone.")) {
                    setOrders([]);
                  }
                }}
              >
                🗑️ Clear Data
              </button>
            )}
          </div>
          {orders.length === 0 ? (
            <div className="no-orders">No orders yet. Start billing from POS!</div>
          ) : (
            <table className="orders-table">
              <thead><tr><th>Order #</th><th>Date</th><th>Items</th><th>Total</th></tr></thead>
              <tbody>
                {[...orders].reverse().map(o => (
                  <tr key={o.orderId}>
                    <td>#{o.orderId}</td>
                    <td>{o.date}</td>
                    <td>{o.items.map(i => `${i.name} ×${i.qty}`).join(", ")}</td>
                    <td style={{ fontWeight: 700 }}>₹{o.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Print Bill - hidden on screen, visible only in print */}
      <div className="print-bill" ref={receiptRef}>
        <div className="receipt-header">
          <div className="shop-name">{SHOP_NAME}</div>
          <div>{SHOP_ADDRESS}</div>
          <div>{SHOP_PHONE}</div>
          <div style={{ marginTop: 4 }}>{dateTimeStr}</div>
        </div>
        {(printOrder ?? { items: [] }).items.map(c => (
          <div className="receipt-row" key={c.id}>
            <span>{c.name} ×{c.qty}</span>
            <span>₹{c.price * c.qty}</span>
          </div>
        ))}
        <div className="receipt-divider" />
        <div className="receipt-row">
          <span>Subtotal</span>
          <span>₹{printOrder ? printOrder.subtotal : 0}</span>
        </div>
        <div className="receipt-row">
          <span>GST {GST_PERCENT}%</span>
          <span>₹{printOrder ? printOrder.gst : 0}</span>
        </div>
        <div className="receipt-divider" />
        <div className="receipt-row" style={{ fontWeight: "bold", fontSize: 14 }}>
          <span>TOTAL</span>
          <span>₹{printOrder ? printOrder.total : 0}</span>
        </div>
        <div className="receipt-footer">Thank you! Visit again.</div>
      </div>
    </>
  );
}
