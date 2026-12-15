import { useRef, useState } from 'react';
import html2pdf from 'html2pdf.js';
import data from './products.json';

const SHOP = {
  name: 'M.T.S. FRP POTS',
  address: 'Plot No. 29, Karim Nagar Vistar, Near ITI College Kho Nagoriyan, Jaipur (Raj.) - 302031',
  contact: '+91 8209863603 · officialmtsgroup@gmail.com',
  gst: '08DGKPA9212F1ZK',
};
const TERMS = [
  'We are not responsible for any type of damage that may occur during transportation.',
  'GST charges will be extra.',
  '50% payment advanced and 50% before transportation.',
  'No replacement & no refund.',
  'Please confirm the color, texture before quote confirm.',
  'Box packing and transportation will be extra.',
];

const money = n => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (add = 0) => new Date(Date.now() + add * 864e5).toLocaleDateString('en-CA');
const show = d => d.split('-').reverse().join('/');
const clamp = (v, min, max = Infinity) => Math.min(max, Math.max(min, Number(v) || 0));
const Chip = ({ c }) => <><i style={{ background: data.colors[c] }} />{c}</>;

export default function App() {
  const [f, setF] = useState(() => ({
    cname: '', cphone: '', ccity: '', num: 'MTS-' + Date.now(),
    date: day(), deliv: '', sname: '', scity: '', gst: 0, trans: 0, adv: 0, alldisc: 60,
  }));
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const bill = useRef(null);
  const nextKey = useRef(0);

  const words = q.toLowerCase().split(/\s+/);
  const list = data.products.filter(p =>
    words.every(w => `${p.category} ${p.name} ${p.size}`.toLowerCase().includes(w)));
  const add = p => p && setItems(x => [...x,
    { ...p, key: nextKey.current++, qty: 1, disc: clamp(f.alldisc, 0, 100), color: '', finish: 'RUSTIC' }]);
  const update = (key, patch) => setItems(x => x.map(i => (i.key === key ? { ...i, ...patch } : i)));

  const input = (k, props) => (
    <input value={f[k]} {...props} onChange={e => {
      const v = e.target.value;
      setF(s => ({ ...s, [k]: v }));
      if (k === 'alldisc') setItems(x => x.map(i => ({ ...i, disc: clamp(v, 0, 100) })));
    }} />
  );

  const total = i => i.price * i.qty * (1 - i.disc / 100);
  const base = items.reduce((s, i) => s + i.price * i.qty, 0);
  const sub = items.reduce((s, i) => s + total(i), 0);
  const gst = sub * clamp(f.gst, 0) / 100;
  const adv = clamp(f.adv, 0);
  const trans = clamp(f.trans, 0);
  const final = sub + gst + trans;
  const line = (label, v, cls) => <div className={cls}><span>{label}</span><span>{money(v)}</span></div>;

  const download = async () => {
    if (!f.cname.trim() || !items.length) return alert('Customer name aur kam se kam 1 product daalein.');
    setBusy(true);
    try {
      await html2pdf().set({
        margin: 8,
        filename: `Estimate_${f.cname.trim()}_${f.num}.pdf`.replace(/[^\p{L}\p{M}\p{N}.-]+/gu, '_'),
        image: { type: 'jpeg', quality: 0.95 },
        html2canvas: { scale: 2, scrollY: 0 },
        jsPDF: { unit: 'mm', format: 'a4' },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '#totals', '.terms'] },
      }).from(bill.current).save();
    } catch {
      alert('PDF nahi bani, dobara try karein.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="panel">
        <h2>Customer</h2>
        <div className="grid">
          {input('cname', { placeholder: 'Customer name *' })}
          {input('cphone', { placeholder: 'Mobile' })}
          {input('ccity', { placeholder: 'City / Address' })}
          {input('num', { placeholder: 'Estimation #' })}
          <label>Date {input('date', { type: 'date' })}</label>
          {input('sname', { placeholder: 'Ship to name (blank = same)' })}
          {input('scity', { placeholder: 'Ship city (blank = same)' })}
          <label>Delivery date {input('deliv', { type: 'date' })}</label>
        </div>

        <h2>Add product</h2>
        <input placeholder="Search name / size (e.g. iris 18)" value={q}
          onChange={e => setQ(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && add(list[0])} />
        <div className="plist">
          {list.map(p => (
            <button key={p.id} onClick={() => add(p)}>
              <img src={'/' + p.image} loading="lazy" alt="" />
              <span><b>{p.name}</b><br />{p.size} | ₹{p.price}</span>
            </button>
          ))}
        </div>

        <h2>Items</h2>
        {!items.length && <p>Koi product add nahi hua.</p>}
        {items.map(i => (
          <div className="row" key={i.key}>
            <img src={'/' + i.image} alt="" />
            <b>{i.name}</b>
            <select value={i.finish} onChange={e => update(i.key, { finish: e.target.value })}>
              {['RUSTIC', 'MATT', 'GLOSSY'].map(x => <option key={x}>{x}</option>)}
            </select>
            <details className="colors">
              <summary>{i.color ? <Chip c={i.color} /> : 'Color ▾'}</summary>
              <div>
                {['', ...Object.keys(data.colors)].map(c => (
                  <button key={c} onClick={e => {
                    update(i.key, { color: c });
                    e.currentTarget.closest('details').open = false;
                  }}>{c ? <Chip c={c} /> : '-'}</button>
                ))}
              </div>
            </details>
            {[['price', 'Price', 0], ['qty', 'Qty', 1], ['disc', 'Disc %', 0, 100]].map(([k, label, min, max]) => (
              <label key={k}>{label}
                <input type="number" min={min} max={max} value={i[k]}
                  onChange={e => update(i.key, { [k]: clamp(e.target.value, min, max) })} />
              </label>
            ))}
            <button onClick={() => setItems(x => x.filter(y => y.key !== i.key))}>✕</button>
          </div>
        ))}

        <div className="grid">
          <label>Discount % (all) {input('alldisc', { type: 'number', min: 0, max: 100 })}</label>
          <label>GST % {input('gst', { type: 'number', min: 0 })}</label>
          <label>Transport / Packing ₹ {input('trans', { type: 'number', min: 0 })}</label>
          <label>Advance received ₹ {input('adv', { type: 'number', min: 0 })}</label>
        </div>
        <button onClick={download} disabled={busy}>{busy ? 'PDF ban rahi hai…' : '⬇ Download PDF'}</button>
      </div>

      <div className="preview">
        <div id="bill" ref={bill}>
          <header>
            <div className="brand"><img src="/logo.jpg" alt="MTS logo" /><div>
              <h1>{SHOP.name}</h1><p>{SHOP.address}<br />{SHOP.contact}<br />GSTIN: {SHOP.gst}</p>
            </div></div>
            <div className="right">
              <span className="official">OFFICIAL DOCUMENT</span><h2>ESTIMATE</h2>
              <p>Original for Recipient<br />{show(f.date)}</p>
              <p><b>ESTIMATE # {f.num}</b></p>
              <p>Delivery Date: <b>{show(f.deliv) || '—'}</b></p>
            </div>
          </header>
          <div className="parties">
            <div className="party"><small>BILL TO</small><br /><strong>{f.cname}</strong><br />{f.cphone}<br />{f.ccity}</div>
            <div className="party"><small>SHIP TO / DELIVERY</small><br /><strong>{f.sname || f.cname}</strong><br />{f.scity || f.ccity}<br />Delivery: {show(f.deliv) || '—'}</div>
          </div>
          <table>
            <thead>
              <tr>{['#', 'Image', 'Product', 'Finish', 'Colour', 'MRP', 'Disc.', 'Qty', 'Total'].map(h => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {items.map((i, n) => (
                <tr key={i.key}>
                  <td>{n + 1}</td><td><img src={'/' + i.image} alt="" /></td><td><b>{i.name}</b></td>
                  <td>{i.finish}</td><td>{i.color ? <>{i.color}</> : '-'}</td>
                  <td>{money(i.price)}</td><td>{i.disc}%</td><td>{i.qty}</td><td><b>{money(total(i))}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div id="totals">
            {line('Base Total', base)}
            {line('Subtotal After Discount', sub)}
            {line('GST', gst)}
            {line('Transport / Packing', trans)}
            {line('FINAL TOTAL', final, 'final')}
            {line('Advance Received', adv)}
            {line('REMAINING DUE', final - adv, 'due')}
          </div>
          <div className="foot terms">
            <div><b>TERMS &amp; CONDITIONS</b><ol>{TERMS.map(t => <li key={t}>{t}</li>)}</ol></div>
            <div className="sign">For {SHOP.name}<br /><br /><br /><b>Authorised Signatory</b></div>
          </div>
        </div>
      </div>
    </>
  );
}
