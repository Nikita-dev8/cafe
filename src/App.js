import { useState, useEffect } from 'react';
import './App.css';
import { supabase } from './supabaseClient';
import { QRCodeSVG } from 'qrcode.react';

const MENU = [
  { id: 1, name: "Cold Coffee", price: 120, desc: "Chilled, creamy", emoji: "🧋" },
  { id: 2, name: "Cappuccino", price: 99, desc: "Hot, frothy", emoji: "☕" },
  { id: 3, name: "Veg Burger", price: 110, desc: "Crispy patty", emoji: "🍔" },
  { id: 4, name: "Veg Pizza", price: 199, desc: "Cheese burst", emoji: "🍕" },
  { id: 5, name: "Fries", price: 99, desc: "Spicy crispy", emoji: "🍟" },
  { id: 6, name: "Oreo Shake", price: 149, desc: "Thick shake", emoji: "🥤" },
];

export default function App() {
  const [view, setView] = useState("menu");
  const [cart, setCart] = useState([]);
  const [order, setOrder] = useState(null);
  const [fly, setFly] = useState(null);
  const [waiterSent, setWaiterSent] = useState(false);
  const [rating, setRating] = useState(0);
  const [kitchenOrders, setKitchenOrders] = useState([]);

  // URL madhun Table ghe - QR sathi
  const params = new URLSearchParams(window.location.search);
  const table = params.get("table") || "T05";

  const total = cart.reduce((s, i) => s + i.price, 0);
  const tax = Math.round(total * 0.05);
  const grand = total + tax;

  // KITCHEN - AUTOMATIC AIKNAR - REALTIME
  useEffect(() => {
    const fetchOrders = async () => {
      const { data } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
      if (data) setKitchenOrders(data);
    };
    fetchOrders();

    const channel = supabase.channel('orders-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (payload) => {
        setKitchenOrders(prev => [payload.new, ...prev]);
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  const createRipple = (e) => {
    const button = e.currentTarget;
    const circle = document.createElement("span");
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;
    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${e.clientX - button.getBoundingClientRect().left - radius}px`;
    circle.style.top = `${e.clientY - button.getBoundingClientRect().top - radius}px`;
    circle.classList.add("ripple");
    button.appendChild(circle);
    setTimeout(() => circle.remove(), 600);
  };

  // ORDER - SUPABASE MADHE SAVE
  const sendOrder = async (e) => {
    createRipple(e);
    const { error } = await supabase.from('orders').insert([
      { table_no: table, items: cart, total: grand, status: 'NEW' }
    ]);
    if (error) {
      alert("Error: " + error.message);
      return;
    }
    setOrder({ id: 128, items: cart, total: grand });
    setView("track");
    // WhatsApp pan jaude - Tuzya number var
    const msg = cart.map(i => `• ${i.name} - ₹${i.price}`).join("\n");
    window.open(`https://wa.me/918010388235?text=${encodeURIComponent(`CAFE - Table ${table}\nOrder\n${msg}\nTotal: ₹${grand}`)}`, "_blank");
  };

  // KITCHEN - ORDER DONE KARAYCHA
  const markDone = async (id) => {
    await supabase.from('orders').update({ status: 'DONE' }).eq('id', id);
    setKitchenOrders(prev => prev.map(o => o.id === id ? { ...o, status: 'DONE' } : o));
  };

  return (
    <div className="smart">
      <div className="topbar"><span>☕ CAFE</span><span className="table-badge">Table {table}</span></div>

      <div className="nav">
        {["menu","track","bill","kitchen","owner"].map(v => (
          <button key={v} className={`${view===v?"active":""} ripple-btn`} onClick={(e)=>{createRipple(e); setView(v);}}>{v.toUpperCase()}</button>
        ))}
      </div>

      {view==="menu" && (
        <>
          <h2 className="title">Scan. Menu opens.<br/><span>No waiting.</span></h2>
          <div className="list">
            {MENU.map(item => (
              <div className="item" key={item.id}>
                <div className="emoji">{item.emoji}</div>
                <div className="info"><b>{item.name}</b><p>{item.desc}</p></div>
                <b>₹{item.price}</b>
                <button className="ripple-btn" onClick={(e)=>{
                  createRipple(e);
                  setCart([...cart, item]);
                  setFly(item.id);
                  setTimeout(()=>setFly(null), 600);
                }}>{fly===item.id ? "✓" : "+"}</button>
              </div>
            ))}
          </div>

          <div className="service">
            <h3>One tap for anything.</h3>
            <div className="item"><span>🔔 Call a Waiter</span><button className="ripple-btn" onClick={(e)=>{createRipple(e); setWaiterSent(true);}}>{waiterSent?"Sent ✓":"Tap"}</button></div>
            {waiterSent && <p className="green">Waiter notified - Table {table}</p>}
            <div className="item"><span>📶 WiFi: cafe123</span><button className="ripple-btn" onClick={(e)=>{createRipple(e); navigator.clipboard.writeText("cafe123");}}>Copy</button></div>
          </div>

          {cart.length>0 && (
            <div className="cartbar">
              <span>{cart.length} items - ₹{total}</span>
              <button onClick={sendOrder}>Send Order →</button>
            </div>
          )}
        </>
      )}

      {view==="track" && (
        <div className="card-center">
          {!order ? <p>Aadhi Order kara!</p> : <>
            <div className="tick">✓</div>
            <h3>Order Confirmed</h3><p>Table {table}</p><p>Estimated: <b style={{color:"#FFB800"}}>15-20 min</b></p>
            <div className="steps"><span className="done">● Received</span><span>● Preparing</span><span>● Ready</span><span>● Served</span></div>
            <button className="gold-btn ripple-btn" onClick={(e)=>{createRipple(e); setView("bill");}}>View Bill</button>
          </>}
        </div>
      )}

      {view==="bill" && (
        <div className="bill">
          <h3>YOUR BILL</h3><p>Table {table}</p><hr/>
          {cart.map((i,idx)=>(<div className="bill-row" key={idx}><span>{i.name}</span><span>₹{i.price}</span></div>))}
          <div className="bill-row"><span>Subtotal</span><span>₹{total}</span></div>
          <div className="bill-row"><span>Tax (5%)</span><span>₹{tax}</span></div>
          <div className="bill-row total"><b>TOTAL</b><b>₹{grand}</b></div>
          <div className="pay-row"><button className="gold-btn ripple-btn" onClick={createRipple}>Online</button><button className="ripple-btn" onClick={createRipple}>Cash</button><button className="ripple-btn" onClick={createRipple}>Counter</button></div>
          <h3 style={{marginTop:20}}>How was your meal?</h3>
          <div className="stars">{[1,2,3,4,5].map(s=>(<span key={s} onClick={()=>setRating(s)} style={{fontSize:30, cursor:'pointer', color: s<=rating?"#FFB800":"#ccc"}}>★</span>))}</div>
          {rating===5 && <button className="gold-btn" style={{marginTop:10}}>Review us on Google →</button>}
        </div>
      )}

      {view==="kitchen" && (
        <div>
          <h2 className="title">Straight to <span>the kitchen.</span></h2>
          <p style={{color:"#aaa", fontSize:13}}>Live - Navin order aala ki ithech dishel - Refresh nako!</p>
          {kitchenOrders.length===0 ? <p style={{marginTop:20}}>Aajun Order nahi!</p> : kitchenOrders.map(o => (
            <div className="ticket" key={o.id} style={{marginBottom:10}}>
              <b>Order #{o.id} - Table {o.table_no} - {o.status}</b><br/>
              {o.items && o.items.map((it,i)=>(<div key={i}>• {it.name} - ₹{it.price}</div>))}
              <b>Total: ₹{o.total}</b><br/>
              {o.status !== 'DONE' && <button className="gold-btn" style={{marginTop:8}} onClick={()=>markDone(o.id)}>Mark Done ✓</button>}
            </div>
          ))}
        </div>
      )}

     {view==="owner" && (
  <div>
    <h2 className="title">You run it from <span>one screen.</span></h2>
    <div className="owner-grid">
      <div><b>{kitchenOrders.length}</b><p>Orders today</p></div>
      <div><b>{kitchenOrders.filter(o=>o.status==='NEW').length}</b><p>New Orders</p></div>
      <div><b>₹{kitchenOrders.reduce((s,o)=>s+o.total,0)}</b><p>Total Sales</p></div>
      <div><b>64</b><p>Menu items</p></div>
    </div>
    <div className="service">
      <h3>Live Orders</h3>
      {kitchenOrders.slice(0,5).map(o=>(<p key={o.id}>🟢 Order #{o.id} - Table {o.table_no} - ₹{o.total} - {o.status}</p>))}
    </div>

    <div className="service" style={{textAlign:'center'}}>
      <h3>🖨️ Saglya Table sathi QR - Print Kar!</h3>
      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:15, marginTop:15}}>
        {["T01","T02","T03","T04","T05","T06","T07","T08","T09","T10"].map(t => (
          <div key={t} style={{background:'white', padding:12, borderRadius:12, color:'black'}}>
            <b>Table {t}</b>
            <div style={{margin:'8px 0'}}>
              <QRCodeSVG value={`https://cafe-delta-tan.vercel.app/?table=${t}`} size={130} />
            </div>
            <p style={{fontSize:11, margin:0}}>Scan to Order</p>
          </div>
        ))}
      </div>
    </div>
  </div>
)}
</div>
  );
}