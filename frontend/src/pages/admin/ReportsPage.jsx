import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Layout from '../../components/layout/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const COLORS = ['#C84B8A','#7B3FC4','#2B6FCA','#169E72','#854F0B','#A32D2D'];

export default function ReportsPage() {
  const [period,    setPeriod]    = useState('month');
  const [startDate, setStartDate] = useState('');
  const [endDate,   setEndDate]   = useState('');
  const [stats,     setStats]     = useState(null);
  const [invStats,  setInvStats]  = useState(null);
  const [loading,   setLoading]   = useState(false);

  const fetchStats = async () => {
    if (period === 'custom' && (!startDate || !endDate)) {
      toast.error('Please select start and end dates'); return;
    }
    setLoading(true);
    try {
      const params = { period };
      if (period === 'custom') { params.startDate = startDate; params.endDate = endDate; }
      const [billRes, invRes] = await Promise.all([
        api.get('/bills/stats', { params }),
        api.get('/products/stats'),
      ]);
      setStats(billRes.data.stats);
      setInvStats(invRes.data.stats);
      toast.success('Report generated!');
    } catch { toast.error('Failed to generate report'); }
    finally { setLoading(false); }
  };

  const downloadCSV = (type) => {
    if (!stats) { toast.error('Generate a report first'); return; }
    let csv = '';
    if (type === 'sales') {
      csv = 'Bill Number,Customer,Items,Subtotal,Discount,GST,Total\n';
      // We only have aggregated stats, so export top products as proxy
      csv += stats.topProducts?.map(p => `${p.name},,${p.quantity},,,,${p.revenue}`).join('\n') || '';
    } else if (type === 'inventory') {
      csv = 'Category,Revenue,Quantity\n';
      csv += Object.entries(stats.categorySales || {}).map(([k,v]) => `${k},${v.revenue},${v.quantity}`).join('\n');
    } else if (type === 'topproducts') {
      csv = 'Rank,Product,Quantity Sold,Revenue\n';
      csv += stats.topProducts?.map((p,i) => `${i+1},${p.name},${p.quantity},${p.revenue}`).join('\n') || '';
    }
    const blob = new Blob([csv], { type:'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `madhav_paridhan_${type}_report.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success('Downloaded!');
  };

  const dailyData = stats
    ? Object.entries(stats.dailyRevenue).map(([date, val]) => ({
        day: new Date(date).toLocaleDateString('en-IN', { day:'2-digit', month:'short' }),
        revenue: val,
      }))
    : [];

  const catData = stats
    ? Object.entries(stats.categorySales).map(([name, d]) => ({ name, value: d.revenue }))
    : [];

  const PERIOD_LABELS = { today:'Today', week:'Last 7 days', month:'This month', year:'This year', custom:'Custom range' };

  return (
    <Layout>
      <div className="page-header">
        <div><h1>Reports</h1><p>Revenue analytics and data exports</p></div>
      </div>

      {/* Filter card */}
      <div className="card" style={{ marginBottom:16 }}>
        <div className="card-title"><i className="ti ti-calendar"/>Select period</div>
        <div style={{ display:'flex', gap:12, flexWrap:'wrap', alignItems:'flex-end' }}>
          <div className="form-group" style={{ minWidth:180 }}>
            <label className="form-label">Period</label>
            <select value={period} onChange={e => setPeriod(e.target.value)}>
              <option value="today">Today</option>
              <option value="week">Last 7 days</option>
              <option value="month">This month</option>
              <option value="year">This year</option>
              <option value="custom">Custom date range</option>
            </select>
          </div>
          {period === 'custom' && (
            <>
              <div className="form-group"><label className="form-label">From date</label><input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={{ width:160 }}/></div>
              <div className="form-group"><label className="form-label">To date</label><input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} style={{ width:160 }}/></div>
            </>
          )}
          <button className="btn btn-primary" onClick={fetchStats} disabled={loading} style={{ marginBottom:1 }}>
            <i className="ti ti-chart-bar"/>
            {loading ? 'Loading...' : 'Generate report'}
          </button>
        </div>
      </div>

      {!stats && !loading && (
        <div className="empty-state" style={{ marginTop:60 }}>
          <i className="ti ti-chart-bar"/>
          <p>Select a period and click <b>Generate report</b> to view analytics</p>
        </div>
      )}

      {stats && (
        <>
          <div style={{ background:'var(--purple-light)', borderRadius:10, padding:'10px 16px', marginBottom:16, fontSize:12, color:'var(--purple)', display:'flex', alignItems:'center', gap:6 }}>
            <i className="ti ti-info-circle"/> Showing data for: <b>{PERIOD_LABELS[period]}</b>
            {period === 'custom' && startDate && endDate && ` (${startDate} to ${endDate})`}
          </div>

          {/* KPIs */}
          <div className="kpi-grid">
            <div className="kpi-card kpi-pink"><i className="ti ti-currency-rupee kpi-icon"/><div className="kpi-val">₹{stats.totalRevenue?.toLocaleString('en-IN')}</div><div className="kpi-label">Total revenue</div><div className="kpi-change">Avg ₹{stats.avgBillValue?.toLocaleString('en-IN')}/bill</div></div>
            <div className="kpi-card kpi-purple"><i className="ti ti-receipt kpi-icon"/><div className="kpi-val">{stats.totalBills}</div><div className="kpi-label">Total bills</div></div>
            <div className="kpi-card kpi-green"><i className="ti ti-shirt kpi-icon"/><div className="kpi-val">{stats.totalItemsSold}</div><div className="kpi-label">Items sold</div></div>
            <div className="kpi-card kpi-blue"><i className="ti ti-users kpi-icon"/><div className="kpi-val">{stats.uniqueCustomers}</div><div className="kpi-label">Unique customers</div></div>
          </div>

          {/* Summary tiles */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12, marginBottom:16 }}>
            {[
              { label:'Total discount given', val:'₹'+stats.totalDiscount?.toLocaleString('en-IN'), color:'var(--green)', icon:'ti-tag' },
              { label:'Total GST collected',  val:'₹'+stats.totalGST?.toLocaleString('en-IN'),      color:'var(--blue)', icon:'ti-file-invoice' },
              { label:'Avg bill value',        val:'₹'+stats.avgBillValue?.toLocaleString('en-IN'), color:'var(--pink)', icon:'ti-trending-up' },
            ].map((s,i)=>(
              <div key={i} className="card" style={{ padding:'14px 16px', marginBottom:0 }}>
                <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <div style={{ width:36, height:36, borderRadius:8, background:'var(--bg)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, color:s.color }}><i className={'ti '+s.icon}/></div>
                  <div><div style={{ fontSize:18, fontFamily:"'Playfair Display',serif", fontWeight:500, color:s.color }}>{s.val}</div><div style={{ fontSize:11, color:'var(--text-secondary)', marginTop:2 }}>{s.label}</div></div>
                </div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="two-col-grid">
            <div className="card">
              <div className="card-title"><i className="ti ti-chart-line"/>Revenue over time</div>
              {!dailyData.length
                ? <div className="empty-state"><p>No data for this period</p></div>
                : <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={dailyData}>
                      <XAxis dataKey="day" tick={{ fontSize:10 }} axisLine={false} tickLine={false}/>
                      <YAxis tick={{ fontSize:10 }} axisLine={false} tickLine={false} tickFormatter={v => '₹'+(v/1000).toFixed(0)+'k'}/>
                      <Tooltip formatter={v => ['₹'+v.toLocaleString('en-IN'), 'Revenue']} contentStyle={{ fontSize:12, borderRadius:8 }}/>
                      <Bar dataKey="revenue" fill="#C84B8A" radius={[4,4,0,0]}/>
                    </BarChart>
                  </ResponsiveContainer>
              }
            </div>
            <div className="card">
              <div className="card-title"><i className="ti ti-chart-donut"/>Revenue by category</div>
              {!catData.length
                ? <div className="empty-state"><p>No category data</p></div>
                : <>
                    <ResponsiveContainer width="100%" height={160}>
                      <PieChart><Pie data={catData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={65} innerRadius={35}>
                        {catData.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                      </Pie><Tooltip formatter={v=>'₹'+v.toLocaleString('en-IN')} contentStyle={{fontSize:12,borderRadius:8}}/></PieChart>
                    </ResponsiveContainer>
                    <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginTop:8 }}>
                      {catData.map((d,i)=>(
                        <span key={i} style={{ fontSize:10, display:'flex', alignItems:'center', gap:4, color:'var(--text-secondary)' }}>
                          <span style={{ width:8, height:8, borderRadius:2, background:COLORS[i%COLORS.length], display:'inline-block' }}/>
                          {d.name}
                        </span>
                      ))}
                    </div>
                  </>
              }
            </div>
          </div>

          {/* Top products + Downloads */}
          <div className="two-col-grid">
            <div className="card">
              <div className="card-title"><i className="ti ti-trophy"/>Top selling products</div>
              {!stats.topProducts?.length
                ? <div className="empty-state"><p>No sales data for this period</p></div>
                : stats.topProducts.slice(0, 10).map((p, i) => (
                    <div key={i} style={{ display:'flex', alignItems:'center', gap:10, padding:'7px 0', borderBottom:'1px solid var(--border)' }}>
                      <span style={{ fontSize:10, color:'var(--pink)', fontWeight:700, width:20 }}>#{i+1}</span>
                      <span style={{ fontSize:12, flex:1 }}>{p.name}</span>
                      <span style={{ fontSize:11, color:'var(--text-secondary)', marginRight:8 }}>{p.quantity} pcs</span>
                      <span style={{ fontSize:11, fontWeight:500, color:'var(--purple)' }}>₹{p.revenue?.toLocaleString('en-IN')}</span>
                    </div>
                  ))
              }
            </div>

            <div className="card">
              <div className="card-title"><i className="ti ti-file-download"/>Download reports (CSV)</div>
              {[
                { type:'sales',       label:'Sales report',       desc:'Revenue breakdown',         icon:'ti-currency-rupee', color:'var(--pink)'   },
                { type:'inventory',   label:'Category report',    desc:'Revenue by category',       icon:'ti-packages',       color:'var(--purple)' },
                { type:'topproducts', label:'Top products report', desc:'Best selling products list', icon:'ti-trophy',         color:'var(--green)'  },
              ].map((r, i) => (
                <div key={i} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 12px', background:'var(--bg)', borderRadius:10, marginBottom:8, border:'1px solid var(--border)' }}>
                  <div style={{ width:34, height:34, borderRadius:8, background:r.color, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontSize:15, flexShrink:0 }}>
                    <i className={'ti '+r.icon}/>
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:500 }}>{r.label}</div>
                    <div style={{ fontSize:11, color:'var(--text-secondary)', marginTop:1 }}>{r.desc}</div>
                  </div>
                  <button className="btn btn-outline btn-sm" onClick={() => downloadCSV(r.type)}>
                    <i className="ti ti-download"/> CSV
                  </button>
                </div>
              ))}

              {/* Inventory summary */}
              {invStats && (
                <div style={{ marginTop:12, padding:'12px 14px', background:'var(--purple-light)', borderRadius:10 }}>
                  <div style={{ fontSize:11, fontWeight:600, color:'var(--purple)', marginBottom:8 }}>Current inventory snapshot</div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6 }}>
                    {[
                      { l:'Total products', v:invStats.totalProducts,             c:'var(--purple)' },
                      { l:'Low stock items', v:invStats.lowStockCount,            c:'var(--red)'    },
                      { l:'Stock cost value', v:'₹'+Math.round(invStats.totalCostValue/1000)+'k',  c:'var(--blue)' },
                      { l:'Selling value',  v:'₹'+Math.round(invStats.totalSellValue/1000)+'k',    c:'var(--pink)' },
                    ].map((s,i)=>(
                      <div key={i} style={{ textAlign:'center', background:'#fff', borderRadius:7, padding:'7px 8px' }}>
                        <div style={{ fontSize:16, fontFamily:"'Playfair Display',serif", fontWeight:500, color:s.c }}>{s.v}</div>
                        <div style={{ fontSize:9, color:'var(--text-secondary)', marginTop:1 }}>{s.l}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </Layout>
  );
}
