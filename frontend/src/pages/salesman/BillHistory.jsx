import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

export default function BillHistory() {
  const { isAdmin } = useAuth();
  const [bills,    setBills]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    api.get('/bills?date=today')
      .then(r => setBills(r.data.bills))
      .catch(() => toast.error('Failed to load bills'))
      .finally(() => setLoading(false));
  }, []);

  const todayTotal = bills.reduce((s, b) => s + b.totalAmount, 0);

  return (
    <Layout>
      <div className="page-header">
        <div><h1>Bill History</h1><p>{isAdmin ? 'All bills generated today' : 'Your bills generated today'}</p></div>
        <div style={{ background:'var(--pink-light)', borderRadius:8, padding:'8px 16px', textAlign:'right' }}>
          <div style={{ fontSize:11, color:'var(--pink)' }}>Today's total</div>
          <div style={{ fontSize:20, fontFamily:"'Playfair Display',serif", color:'var(--pink-dark)', fontWeight:500 }}>
            ₹{todayTotal.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      <div className="card" style={{ padding:'0 0 4px' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Bill no.</th>{isAdmin && <th>Seller</th>}<th>Customer</th><th>Phone</th>
                <th>Items</th><th>Discount</th><th>GST</th>
                <th>Total</th><th>Time</th><th></th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={isAdmin ? 10 : 9} className="loading">Loading...</td></tr>}
              {!loading && !bills.length && (
                <tr><td colSpan={isAdmin ? 10 : 9}>
                  <div className="empty-state">
                    <i className="ti ti-receipt"/>
                    <p>No bills generated today yet.<br/>Go to New Bill to start billing.</p>
                  </div>
                </td></tr>
              )}
              {bills.map(b => (
                <React.Fragment key={b._id}>
                  <tr onClick={() => setExpanded(expanded === b._id ? null : b._id)} style={{ cursor:'pointer' }}>
                    <td style={{ fontWeight:600, color:'var(--purple)' }}>{b.billNumber}</td>
                    {isAdmin && <td>{b.generatedBy?.name || b.generatedByName || '—'}</td>}
                    <td>{b.customerName}</td>
                    <td style={{ color:'var(--text-secondary)', fontSize:12 }}>{b.customerPhone || '—'}</td>
                    <td style={{ color:'var(--text-secondary)', fontSize:12 }}>{b.items.length} item{b.items.length !== 1 ? 's' : ''}</td>
                    <td style={{ color:'var(--green)', fontSize:12 }}>{b.discountPct ? b.discountPct + '%' : '—'}</td>
                    <td style={{ color:'var(--blue)', fontSize:12 }}>{b.gstPct ? b.gstPct + '%' : '—'}</td>
                    <td style={{ fontWeight:600, color:'var(--pink)' }}>₹{b.totalAmount?.toLocaleString('en-IN')}</td>
                    <td style={{ color:'var(--text-tertiary)', fontSize:11 }}>
                      {new Date(b.createdAt).toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' })}
                    </td>
                    <td><i className={'ti ' + (expanded === b._id ? 'ti-chevron-up' : 'ti-chevron-down')} style={{ color:'var(--text-tertiary)' }}/></td>
                  </tr>
                  {expanded === b._id && (
                    <tr>
                      <td colSpan={isAdmin ? 10 : 9} style={{ background:'var(--bg)', padding:'12px 16px' }}>
                        <table style={{ width:'100%', fontSize:12 }}>
                          <thead>
                            <tr>
                              <th style={{ padding:'0 8px 6px', textAlign:'left', fontSize:11, color:'var(--text-secondary)' }}>Item</th>
                              <th style={{ padding:'0 8px 6px', textAlign:'right', fontSize:11, color:'var(--text-secondary)' }}>Price</th>
                              <th style={{ padding:'0 8px 6px', textAlign:'center', fontSize:11, color:'var(--text-secondary)' }}>Qty</th>
                              <th style={{ padding:'0 8px 6px', textAlign:'right', fontSize:11, color:'var(--text-secondary)' }}>Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {b.items.map((it, i) => (
                              <tr key={i}>
                                <td style={{ padding:'5px 8px' }}>{it.productName} <span style={{ color:'var(--text-tertiary)', fontSize:10 }}>({it.size})</span></td>
                                <td style={{ padding:'5px 8px', textAlign:'right' }}>₹{it.unitPrice?.toLocaleString('en-IN')}</td>
                                <td style={{ padding:'5px 8px', textAlign:'center' }}>{it.quantity}</td>
                                <td style={{ padding:'5px 8px', textAlign:'right', fontWeight:500 }}>₹{it.lineTotal?.toLocaleString('en-IN')}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        <div style={{ marginTop:10, padding:'10px 8px', background:'#F7F0FD', borderRadius:8, fontSize:12 }}>
                          <div style={{ display:'flex', justifyContent:'space-between', color:'var(--text-secondary)', marginBottom:3 }}><span>Subtotal</span><span>₹{b.subtotal?.toLocaleString('en-IN')}</span></div>
                          {b.discountAmt > 0 && <div style={{ display:'flex', justifyContent:'space-between', color:'var(--green)', marginBottom:3 }}><span>Discount ({b.discountPct}%)</span><span>−₹{b.discountAmt?.toLocaleString('en-IN')}</span></div>}
                          {b.gstAmt > 0 && <div style={{ display:'flex', justifyContent:'space-between', color:'var(--text-secondary)', marginBottom:3 }}><span>GST ({b.gstPct}%)</span><span>+₹{b.gstAmt?.toLocaleString('en-IN')}</span></div>}
                          <div style={{ display:'flex', justifyContent:'space-between', fontWeight:600, color:'var(--purple)', paddingTop:6, borderTop:'1px solid #ddd', marginTop:4 }}><span>Total paid</span><span>₹{b.totalAmount?.toLocaleString('en-IN')}</span></div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
