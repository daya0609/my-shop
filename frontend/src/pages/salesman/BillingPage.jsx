import React, { useState, useRef, useEffect } from 'react';
import Layout from '../../components/layout/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

export default function BillingPage() {
  const [search,     setSearch]     = useState('');
  const [skuSearch,  setSkuSearch]  = useState('');
  const [results,    setResults]    = useState([]);
  const [showResults,setShowResults]= useState(false);
  const [items,      setItems]      = useState([]);
  const [custName,   setCustName]   = useState('');
  const [custPhone,  setCustPhone]  = useState('');
  const [discPct,    setDiscPct]    = useState('');
  const [gstPct,     setGstPct]     = useState('');
  const [generating, setGenerating] = useState(false);
  const [bill,       setBill]       = useState(null);
  const [lowStock,   setLowStock]   = useState([]);
  const [settings,   setSettings]   = useState({ shopName: 'Madhav Paridhan', address: 'Clothing Shop · Kanpur, Uttar Pradesh' });
  // custom price editing
  const [editingPrice, setEditingPrice] = useState(null); // productId being edited
  const printRef = useRef();

  useEffect(() => {
    api.get('/products/stats')
      .then(r => setLowStock(r.data.stats.lowStockItems || []));
    api.get('/settings')
      .then(r => setSettings(r.data.settings || {}))
      .catch(() => {});
  }, []);

  const doSearch = async (q) => {
    if (!q) { setResults([]); setShowResults(false); return; }
    try {
      const res = await api.get('/products', { params: { search: q } });
      setResults(res.data.products.slice(0, 8));
      setShowResults(true);
    } catch { setResults([]); }
  };

  const addItem = (p) => {
    setItems(prev => {
      const ex = prev.find(i => i.productId === p._id);
      if (ex) return prev.map(i => i.productId === p._id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, {
        productId:    p._id,
        name:         p.name,
        size:         p.size,
        sku:          p.sku,
        originalPrice:p.sellingPrice,   // always store the real selling price
        customPrice:  p.sellingPrice,   // what we actually charge — editable
        qty:          1,
      }];
    });
    setSearch(''); setSkuSearch(''); setResults([]); setShowResults(false);
    toast.success(p.name + ' added');
  };

  const changeQty = (id, delta) =>
    setItems(prev =>
      prev.map(i => i.productId === id ? { ...i, qty: i.qty + delta } : i)
          .filter(i => i.qty > 0)
    );

  const removeItem = (id) => {
    setItems(prev => prev.filter(i => i.productId !== id));
    if (editingPrice === id) setEditingPrice(null);
  };

  // Save the custom price for an item
  const applyCustomPrice = (id, val) => {
    const num = parseFloat(val);
    if (isNaN(num) || num < 0) { toast.error('Enter a valid price'); return; }
    setItems(prev => prev.map(i => i.productId === id ? { ...i, customPrice: Math.round(num) } : i));
    setEditingPrice(null);
  };

  // Reset custom price back to original selling price
  const resetPrice = (id) =>
    setItems(prev => prev.map(i => i.productId === id ? { ...i, customPrice: i.originalPrice } : i));

  const subtotal  = items.reduce((s, i) => s + i.customPrice * i.qty, 0);
  const discAmt   = Math.round(subtotal * (Number(discPct) || 0) / 100);
  const afterDisc = subtotal - discAmt;
  const gstAmt    = Math.round(afterDisc * (Number(gstPct) || 0) / 100);
  const total     = afterDisc + gstAmt;
  const itemCount = items.reduce((s, i) => s + i.qty, 0);

  // Total discount from custom prices (for records)
  const customPriceDiscount = items.reduce((s, i) => s + (i.originalPrice - i.customPrice) * i.qty, 0);

  const handleGenerate = async () => {
    if (!items.length) { toast.error('Add at least one item to the bill'); return; }
    setGenerating(true);
    try {
      const res = await api.post('/bills', {
        customerName:  custName  || 'Walk-in',
        customerPhone: custPhone || '',
        items: items.map(i => ({
          productId:   i.productId,
          quantity:    i.qty,
          customPrice: i.customPrice,      // send custom price to backend
        })),
        discountPct: Number(discPct) || 0,
        gstPct:      Number(gstPct)  || 0,
      });
      setBill(res.data.bill);
      toast.success('Bill ' + res.data.bill.billNumber + ' generated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate bill');
    } finally { setGenerating(false); }
  };

  const handlePrint = () => {
    const printContent = printRef.current?.innerHTML;
    if (!printContent) return;
    const w = window.open('', '_blank');
    w.document.write(`
      <html><head><title>Bill - ${bill?.billNumber}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; max-width: 420px; margin: 0 auto; }
        table { width:100%; border-collapse:collapse; font-size:12px; }
        th { text-align:left; font-size:10px; color:#888; padding:0 4px 6px; border-bottom:1px solid #eee; }
        td { padding:5px 4px; border-bottom:1px solid #f5f5f5; font-size:11px; }
        @media print { body { padding:4px; } }
      </style></head>
      <body>${printContent}</body></html>
    `);
    w.document.close();
    setTimeout(() => { w.print(); w.close(); }, 300);
  };

  const clearAll = () => {
    setItems([]); setCustName(''); setCustPhone('');
    setDiscPct(''); setGstPct(''); setBill(null); setEditingPrice(null);
    api.get('/products/stats').then(r => setLowStock(r.data.stats.lowStockItems || []));
  };

  // ── Receipt view ─────────────────────────────────────────────────────────
  if (bill) {
    return (
      <Layout>
        <div className="page-header">
          <div><h1>Bill Generated!</h1><p>Bill {bill.billNumber} is ready</p></div>
          <div style={{ display:'flex', gap:10 }}>
            <button className="btn btn-primary" onClick={handlePrint}><i className="ti ti-printer"/>Print bill</button>
            <button className="btn btn-outline" onClick={clearAll}><i className="ti ti-plus"/>New bill</button>
          </div>
        </div>

        <div style={{ maxWidth:520, margin:'0 auto' }}>
          <div ref={printRef} style={{ background:'#fff', borderRadius:14, padding:28, border:'1px solid var(--border)', boxShadow:'0 4px 20px rgba(0,0,0,0.08)' }}>
            {/* Header */}
            <div style={{ textAlign:'center', paddingBottom:16, borderBottom:'2px dashed #ddd', marginBottom:16 }}>
              <div style={{ fontFamily:"'Playfair Display',Georgia,serif", fontSize:24, fontWeight:700, color:'#7B3FC4' }}>{settings?.shopName || 'Madhav Paridhan'}</div>
              <div style={{ fontSize:11, color:'#888', marginTop:3 }}>{settings?.address || 'Clothing Shop · Kanpur, Uttar Pradesh'}</div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'#555', marginTop:12 }}>
                <span><b>Bill No:</b> {bill.billNumber}</span>
                <span>{new Date(bill.createdAt).toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}</span>
              </div>
            </div>

            {/* Customer */}
            <div style={{ fontSize:12, marginBottom:14, paddingBottom:12, borderBottom:'1px dashed #ddd' }}>
              <b>Customer:</b> {bill.customerName}
              {bill.customerPhone && <> &nbsp;|&nbsp; <b>Phone:</b> {bill.customerPhone}</>}
            </div>

            {/* Items */}
            <table style={{ width:'100%', fontSize:12, borderCollapse:'collapse', marginBottom:14 }}>
              <thead>
                <tr style={{ borderBottom:'1px solid #eee' }}>
                  <th style={{ textAlign:'left', padding:'0 4px 8px', fontSize:10, color:'#aaa' }}>ITEM</th>
                  <th style={{ textAlign:'right', padding:'0 4px 8px', fontSize:10, color:'#aaa' }}>PRICE</th>
                  <th style={{ textAlign:'center', padding:'0 4px 8px', fontSize:10, color:'#aaa' }}>QTY</th>
                  <th style={{ textAlign:'right', padding:'0 4px 8px', fontSize:10, color:'#aaa' }}>TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {bill.items.map((it, i) => (
                  <tr key={i} style={{ borderBottom:'1px solid #f5f5f5' }}>
                    <td style={{ padding:'6px 4px' }}>
                      <div style={{ fontWeight:500 }}>{it.productName}</div>
                      <div style={{ fontSize:10, color:'#aaa' }}>{it.size}</div>
                      {/* Show original price strikethrough if custom price was used */}
                      {it.originalPrice && it.originalPrice !== it.unitPrice && (
                        <div style={{ fontSize:10, color:'#aaa', textDecoration:'line-through' }}>
                          MRP ₹{it.originalPrice?.toLocaleString('en-IN')}
                        </div>
                      )}
                    </td>
                    <td style={{ padding:'6px 4px', textAlign:'right' }}>₹{it.unitPrice?.toLocaleString('en-IN')}</td>
                    <td style={{ padding:'6px 4px', textAlign:'center', fontWeight:600 }}>{it.quantity}</td>
                    <td style={{ padding:'6px 4px', textAlign:'right', fontWeight:500 }}>₹{it.lineTotal?.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div style={{ background:'#F7F0FD', borderRadius:10, padding:'12px 14px', marginBottom:14 }}>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'#666', marginBottom:4 }}><span>Subtotal</span><span>₹{bill.subtotal?.toLocaleString('en-IN')}</span></div>
              {bill.discountAmt > 0 && <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'#169E72', marginBottom:4 }}><span>Discount ({bill.discountPct}%)</span><span>−₹{bill.discountAmt?.toLocaleString('en-IN')}</span></div>}
              {bill.gstAmt > 0 && <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'#555', marginBottom:4 }}><span>GST ({bill.gstPct}%)</span><span>+₹{bill.gstAmt?.toLocaleString('en-IN')}</span></div>}
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:16, fontWeight:700, color:'#7B3FC4', marginTop:8, paddingTop:8, borderTop:'1px solid #ddd' }}>
                <span>Total Payable</span>
                <span style={{ fontFamily:"'Playfair Display',serif" }}>₹{bill.totalAmount?.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div style={{ textAlign:'center', fontSize:10, color:'#aaa', borderTop:'1px dashed #ddd', paddingTop:12 }}>
              Thank you for shopping at Madhav Paridhan! 🙏<br/>
              Returns accepted within 7 days with bill
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // ── Billing form ─────────────────────────────────────────────────────────
  return (
    <Layout>
      <div className="page-header"><div><h1>New Bill</h1><p>Search products, set prices and generate bill</p></div></div>

      <div style={{ display:'grid', gridTemplateColumns:'1.3fr 0.7fr', gap:16 }}>
        {/* ── Left column ── */}
        <div>
          {/* Customer */}
          <div className="card" style={{ marginBottom:14 }}>
            <div className="card-title"><i className="ti ti-user"/>Customer details <span style={{ fontWeight:400, color:'var(--text-tertiary)', fontSize:10 }}>(optional)</span></div>
            <div className="form-row" style={{ marginBottom:0 }}>
              <div className="form-group"><label className="form-label">Customer name</label><input value={custName} onChange={e => setCustName(e.target.value)} placeholder="e.g. Priya Sharma"/></div>
              <div className="form-group"><label className="form-label">Phone number</label><input value={custPhone} onChange={e => setCustPhone(e.target.value)} placeholder="e.g. 98765 43210"/></div>
            </div>
          </div>

          {/* Search */}
          <div className="card">
            <div className="card-title"><i className="ti ti-search"/>Add items to bill</div>
            <div style={{ display:'flex', gap:8, marginBottom:8 }}>
              <div className="search-bar" style={{ flex:1 }}>
                <i className="ti ti-search"/>
                <input
                  placeholder="Search by product name..."
                  value={search}
                  onChange={e => { setSearch(e.target.value); doSearch(e.target.value); }}
                  onFocus={() => search && setShowResults(true)}
                />
              </div>
              <input
                style={{ width:180 }}
                placeholder="SKU / barcode"
                value={skuSearch}
                onChange={e => { setSkuSearch(e.target.value); doSearch(e.target.value); }}
              />
            </div>

            {/* Search dropdown */}
            {showResults && results.length > 0 && (
              <div style={{ border:'1px solid var(--border)', borderRadius:10, marginBottom:12, maxHeight:220, overflowY:'auto', boxShadow:'0 4px 16px rgba(0,0,0,0.08)' }}>
                {results.map(p => (
                  <div
                    key={p._id}
                    onClick={() => addItem(p)}
                    style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 14px', cursor:'pointer', borderBottom:'1px solid var(--border)', background:'#fff' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg)'}
                    onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                  >
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:13, fontWeight:500 }}>{p.name}</div>
                      <div style={{ fontSize:10, color:'var(--text-tertiary)', fontFamily:'monospace' }}>{p.sku} · {p.size}</div>
                    </div>
                    <div style={{ fontSize:13, fontWeight:600, color:'var(--purple)' }}>₹{p.sellingPrice?.toLocaleString('en-IN')}</div>
                    <span className={'badge ' + (p.stock <= 5 ? 'badge-red' : 'badge-green')}>{p.stock} left</span>
                  </div>
                ))}
              </div>
            )}

            {/* Bill items */}
            <div style={{ marginTop:8 }}>
              <div className="card-title"><i className="ti ti-shopping-cart"/>Bill items</div>

              {!items.length ? (
                <div className="empty-state">
                  <i className="ti ti-shopping-cart"/>
                  <p>No items added yet.<br/>Search for a product above.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th style={{ width:'28%' }}>Product</th>
                        <th style={{ width:'16%' }}>MRP</th>
                        <th style={{ width:'22%' }}>Bill price</th>
                        <th style={{ width:'18%', textAlign:'center' }}>Qty</th>
                        <th style={{ width:'12%', textAlign:'right' }}>Total</th>
                        <th style={{ width:'4%' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map(it => {
                        const isPriceEditing  = editingPrice === it.productId;
                        const isCustomPrice   = it.customPrice !== it.originalPrice;
                        const priceDiff       = it.originalPrice - it.customPrice;

                        return (
                          <tr key={it.productId}>
                            {/* Product name */}
                            <td>
                              <div style={{ fontWeight:500, fontSize:13 }}>{it.name}</div>
                              <div style={{ fontSize:10, color:'var(--text-tertiary)' }}>{it.size}</div>
                            </td>

                            {/* MRP — original selling price, always shown */}
                            <td>
                              <div style={{ fontSize:12, color: isCustomPrice ? 'var(--text-tertiary)' : 'var(--text-primary)', textDecoration: isCustomPrice ? 'line-through' : 'none' }}>
                                ₹{it.originalPrice?.toLocaleString('en-IN')}
                              </div>
                            </td>

                            {/* Bill price — editable custom price */}
                            <td>
                              {isPriceEditing ? (
                                <div style={{ display:'flex', gap:4, alignItems:'center' }}>
                                  <input
                                    type="number"
                                    min="0"
                                    defaultValue={it.customPrice}
                                    autoFocus
                                    style={{ width:80, padding:'4px 8px', fontSize:12 }}
                                    onKeyDown={e => {
                                      if (e.key === 'Enter')  applyCustomPrice(it.productId, e.target.value);
                                      if (e.key === 'Escape') setEditingPrice(null);
                                    }}
                                    onBlur={e => applyCustomPrice(it.productId, e.target.value)}
                                  />
                                </div>
                              ) : (
                                <div
                                  onClick={() => setEditingPrice(it.productId)}
                                  style={{ display:'flex', alignItems:'center', gap:6, cursor:'pointer' }}
                                  title="Click to set custom price"
                                >
                                  <span style={{ fontSize:13, fontWeight:600, color: isCustomPrice ? 'var(--pink)' : 'var(--purple-dark)' }}>
                                    ₹{it.customPrice?.toLocaleString('en-IN')}
                                  </span>
                                  <i className="ti ti-pencil" style={{ fontSize:11, color:'var(--text-tertiary)' }}/>
                                  {isCustomPrice && (
                                    <button
                                      onClick={e => { e.stopPropagation(); resetPrice(it.productId); }}
                                      style={{ background:'none', border:'none', cursor:'pointer', padding:0 }}
                                      title="Reset to original price"
                                    >
                                      <i className="ti ti-refresh" style={{ fontSize:11, color:'var(--text-tertiary)' }}/>
                                    </button>
                                  )}
                                </div>
                              )}
                              {/* Show saving amount */}
                              {isCustomPrice && priceDiff > 0 && (
                                <div style={{ fontSize:10, color:'var(--green)', marginTop:2 }}>
                                  −₹{priceDiff.toLocaleString('en-IN')} off
                                </div>
                              )}
                              {isCustomPrice && priceDiff < 0 && (
                                <div style={{ fontSize:10, color:'var(--red)', marginTop:2 }}>
                                  +₹{Math.abs(priceDiff).toLocaleString('en-IN')} extra
                                </div>
                              )}
                            </td>

                            {/* Qty controls */}
                            <td>
                              <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
                                <button className="btn btn-outline btn-sm btn-icon" onClick={() => changeQty(it.productId, -1)}>−</button>
                                <span style={{ fontWeight:600, minWidth:24, textAlign:'center', fontSize:14 }}>{it.qty}</span>
                                <button className="btn btn-outline btn-sm btn-icon" onClick={() => changeQty(it.productId, 1)}>+</button>
                              </div>
                            </td>

                            {/* Line total */}
                            <td style={{ textAlign:'right', fontWeight:600, color:'var(--purple-dark)' }}>
                              ₹{(it.customPrice * it.qty)?.toLocaleString('en-IN')}
                            </td>

                            {/* Remove */}
                            <td>
                              <button className="btn btn-danger btn-sm btn-icon" onClick={() => removeItem(it.productId)}>
                                <i className="ti ti-trash"/>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Custom price discount summary */}
              {customPriceDiscount > 0 && (
                <div style={{ marginTop:10, background:'var(--green-light)', borderRadius:8, padding:'8px 12px', display:'flex', alignItems:'center', gap:8, fontSize:12 }}>
                  <i className="ti ti-discount-check" style={{ color:'var(--green)', fontSize:16 }}/>
                  <span style={{ color:'var(--green)', fontWeight:500 }}>
                    Custom price discount: ₹{customPriceDiscount.toLocaleString('en-IN')} off from MRP
                  </span>
                </div>
              )}
              {customPriceDiscount < 0 && (
                <div style={{ marginTop:10, background:'var(--amber-light)', borderRadius:8, padding:'8px 12px', display:'flex', alignItems:'center', gap:8, fontSize:12 }}>
                  <i className="ti ti-info-circle" style={{ color:'var(--amber)', fontSize:16 }}/>
                  <span style={{ color:'var(--amber)', fontWeight:500 }}>
                    Custom price above MRP: ₹{Math.abs(customPriceDiscount).toLocaleString('en-IN')} extra
                  </span>
                </div>
              )}

              {items.length > 0 && (
                <div style={{ marginTop:8, fontSize:11, color:'var(--text-tertiary)', display:'flex', alignItems:'center', gap:4 }}>
                  <i className="ti ti-info-circle"/>
                  Click the price or <i className="ti ti-pencil" style={{ fontSize:11 }}/> icon to set a custom price per item
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Right column ── */}
        <div>
          <div className="card" style={{ marginBottom:14 }}>
            <div className="card-title"><i className="ti ti-calculator"/>Bill summary</div>
            <div className="form-row" style={{ marginBottom:14 }}>
              <div className="form-group">
                <label className="form-label">Discount (%)</label>
                <input type="number" min="0" max="100" value={discPct} onChange={e => setDiscPct(e.target.value)} placeholder="0"/>
              </div>
              <div className="form-group">
                <label className="form-label">GST (%)</label>
                <input type="number" min="0" value={gstPct} onChange={e => setGstPct(e.target.value)} placeholder="0"/>
              </div>
            </div>

            <div style={{ background:'var(--bg)', borderRadius:10, padding:'14px 16px', marginBottom:14 }}>
              {/* Custom price savings line */}
              {customPriceDiscount !== 0 && (
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'var(--green)', marginBottom:6 }}>
                  <span>Custom price saving</span>
                  <span>{customPriceDiscount > 0 ? '−' : '+'}₹{Math.abs(customPriceDiscount).toLocaleString('en-IN')}</span>
                </div>
              )}
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:13, color:'var(--text-secondary)', marginBottom:6 }}><span>Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span></div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:13, color:'var(--green)', marginBottom:6 }}><span>Discount ({discPct || 0}%)</span><span>−₹{discAmt.toLocaleString('en-IN')}</span></div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:13, color:'var(--text-secondary)', marginBottom:6 }}><span>GST ({gstPct || 0}%)</span><span>+₹{gstAmt.toLocaleString('en-IN')}</span></div>
              <hr className="divider" style={{ margin:'10px 0' }}/>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <span style={{ fontSize:14, fontWeight:600 }}>Total</span>
                <span style={{ fontSize:22, fontFamily:"'Playfair Display',serif", fontWeight:500, color:'var(--pink)' }}>
                  ₹{total.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div style={{ fontSize:11, color:'var(--text-tertiary)', textAlign:'center', marginBottom:12 }}>
              {itemCount} item{itemCount !== 1 ? 's' : ''} · {items.length} product{items.length !== 1 ? 's' : ''}
            </div>

            <button
              className="btn btn-pink"
              style={{ width:'100%', justifyContent:'center', padding:'11px', fontSize:14, marginBottom:8 }}
              onClick={handleGenerate}
              disabled={generating || !items.length}
            >
              <i className="ti ti-receipt"/>
              {generating ? 'Generating...' : 'Generate & print bill'}
            </button>
            <button className="btn btn-outline" style={{ width:'100%', justifyContent:'center' }} onClick={clearAll}>
              <i className="ti ti-trash"/>Clear bill
            </button>
          </div>

          {/* Low stock */}
          <div className="card">
            <div className="card-title"><i className="ti ti-alert-triangle"/>Low stock <span style={{ fontWeight:400, fontSize:10 }}>(view only)</span></div>
            {!lowStock.length
              ? <div style={{ fontSize:12, color:'var(--green)', padding:'6px 0', display:'flex', alignItems:'center', gap:5 }}><i className="ti ti-circle-check"/>All products well stocked</div>
              : lowStock.slice(0, 6).map((p, i) => (
                <div key={i} className={'alert-item ' + (p.stock <= 3 ? 'critical' : 'warning')}>
                  <div className="alert-dot" style={{ background: p.stock <= 3 ? '#E24B4A' : '#BA7517' }}/>
                  <span style={{ fontSize:12, flex:1 }}>{p.name}</span>
                  <span style={{ fontSize:11, fontWeight:600, color: p.stock <= 3 ? 'var(--red)' : 'var(--amber)' }}>{p.stock} left</span>
                </div>
              ))
            }
          </div>
        </div>
      </div>
    </Layout>
  );
}
