import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';

const MENU = [
  { id: 1, name: "Veg Burger", price: 99, cat: "Burger" },
  { id: 2, name: "Cheese Burger", price: 129, cat: "Burger" },
  { id: 3, name: "Cold Coffee", price: 89, cat: "Drinks" },
  { id: 4, name: "French Fries", price: 79, cat: "Snacks" },
  { id: 5, name: "Paneer Pizza", price: 199, cat: "Pizza" },
  { id: 6, name: "Veg Sandwich", price: 69, cat: "Snacks" },
];

const getTablePin = (table) => {
  if (!table) return "0000";
  const num = parseInt(table.replace('T', ''));
  return String((num * 4829) % 10000).padStart(4, '0');
};

function App() {
  const params = new URLSearchParams(window.location.search);
  const table = params.get('table');
  const isOwner = window.location.pathname.includes('owner') || !table;

  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState(() => JSON.parse(localStorage.getItem('cafe_orders') || '[]'));
  const [pinInput, setPinInput] = useState("");
  const [pinVerified, setPinVerified] = useState(false);
  const [name, setName] = useState("");

  useEffect(() => {
    localStorage.setItem('cafe_orders', JSON.stringify(orders));
  }, [orders]);

  if (isOwner) {
    const tables = Array.from({ length: 10 }, (_, i) => `T${String(i + 1).padStart(2, '0')}`);
    return (
      <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
        <h1>☕ Cafe Owner Panel</h1>
        <h3>📦 Live Orders: {orders.length}</h3>
        {orders.map((o, i) => (
          <div key={i} style={{ border: '1px solid #ddd', padding: 10, margin: 10, borderRadius: 10 }}>
            <b>Table {o.table} - {o.customer}</b> - ₹{o.total}
            <div>{o.items.map(it => `${it.name} x${it.qty}`).join(', ')}</div>
            <button onClick={() => setOrders(orders.filter((_, idx) => idx !== i))} style={{ marginTop: 5, background: 'green', color: 'white', border: 'none', padding: '5px 10px', borderRadius: 5 }}>Done ✅</button>
          </div>
        ))}
        <h2>📱 Table QR + PIN</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
          {tables.map(t => (
            <div key={t} style={{ border: '1px solid #ddd', padding: 15, borderRadius: 12, textAlign: 'center' }}>
              <h3>{t}</h3>
              <QRCodeSVG value={`https://cafe-delta-tan.vercel.app/?table=${t}`} size={130} />
              <p style={{ fontWeight: 'bold', fontSize: 18, color: '#d35400' }}>PIN: {getTablePin(t)}</p>
              <p style={{ fontSize: 12 }}>Print karun table var lava</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (table && !pinVerified) {
    return (
      <div style={{ padding: 30, textAlign: 'center', fontFamily: 'sans-serif', marginTop: 60 }}>
        <h1>🔒 Table {table} Locked</h1>
        <p>Order karnyasathi Table varcha <b>4-digit PIN</b> taka</p>
        <input value={pinInput} onChange={e => setPinInput(e.target.value)} placeholder="Ex: 4829" maxLength={4} style={{ padding: 12, fontSize: 20, textAlign: 'center', borderRadius: 8, border: '1px solid #ccc', width: 160 }} />
        <br /><br />
        <button onClick={() => {
          if (pinInput === getTablePin(table)) setPinVerified(true);
          else alert("Wrong PIN! Waiter la vichara");
        }} style={{ padding: '12px 30px', background: '#27ae60', color: 'white', border: 'none', borderRadius: 8, fontSize: 16 }}>Verify PIN ✅</button>
        <p style={{ fontSize: 13, color: '#888', marginTop: 15 }}>Fake order roknyasathi PIN compulsory ahe</p>
      </div>
    );
  }

  const addToCart = (item) => {
    const ex = cart.find(c => c.id === item.id);
    if (ex) setCart(cart.map(c => c.id === item.id ? { ...c, qty: c.qty + 1 } : c));
    else setCart([...cart, { ...item, qty: 1 }]);
  };
  const total = cart.reduce((s, c) => s + c.price * c.qty, 0);

  const placeOrder = () => {
    if (!name) return alert("Nav taka");
    if (cart.length === 0) return alert("Cart empty ahe");
    setOrders([...orders, { table, customer: name, items: cart, total, time: new Date().toLocaleTimeString() }]);
    setCart([]); setName("");
    alert("Order Kitchen la gela! ✅");
  };

  return (
    <div style={{ padding: 20, fontFamily: 'sans-serif', maxWidth: 500, margin: 'auto' }}>
      <h1>☕ Cafe Menu - Table {table}</h1>
      <p style={{ color: 'green' }}>✅ PIN Verified</p>
      <input value={name} onChange={e => setName(e.target.value)} placeholder="Tumcha Nav" style={{ padding: 10, width: '100%', borderRadius: 8, border: '1px solid #ccc' }} />
      {MENU.map(m => (
        <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', padding: 12, borderBottom: '1px solid #eee' }}>
          <div><b>{m.name}</b><br /><span>₹{m.price}</span></div>
          <button onClick={() => addToCart(m)} style={{ background: '#e67e22', color: 'white', border: 'none', padding: '8px 15px', borderRadius: 8 }}>Add +</button>
        </div>
      ))}
      <h3>Cart: ₹{total}</h3>
      {cart.map(c => <div key={c.id}>{c.name} x{c.qty} = ₹{c.price * c.qty}</div>)}
      <button onClick={placeOrder} style={{ width: '100%', padding: 14, background: 'green', color: 'white', border: 'none', borderRadius: 10, fontSize: 16, marginTop: 15 }}>Place Order 🚀</button>
    </div>
  );
}

export default App;