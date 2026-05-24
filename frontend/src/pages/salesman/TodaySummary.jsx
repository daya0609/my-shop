import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import Layout from '../../components/layout/Layout';
import api from '../../utils/api';

export default function TodaySummary() {
  const [stats,   setStats]   = useState(null);
  const [inv,     setInv]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/bills/stats?period=today'),
      api.get('/products/stats'),
    ]).then(([b, p]) => {
      setStats(b.data.stats);
      setInv(p.data.stats);
    }).finally(() => setLoading(false));
  }, []);

  const hourlyData = stats
    ? stats.hourlyRevenue
        .map((v, i) => ({ hour: i < 12 ? `${i || 12}am` : `${i === 12 ? 12 : i - 12}pm`, revenue: v }))
        .filter((_, i) => i >= 9 && i <= 21)
    : [];

  if (loading) return <Layout><div className="loading">Loading today's summary...</div></Layout>;

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Today's Summary</h1>
          <p>{new Date().toLocaleDateString('en-IN', { weekday:'long', day:'2-digit', month:'long', year:'numeric' })}</p>
        </div>
        <div style={{ fontSize:11, color:'var(--text-tertiary)', display:'flex', alignItems:'center', gap:5 }}>
          <i className="ti ti-eye"/> View only — contact admin to make changes
        </div>
      </div>

      {/* KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card kpi-pink">
          <i className="ti ti-currency-rupee kpi-icon"/>
          <div className="kpi-val">₹{stats?.totalRevenue?.toLocaleString('en-IN') || 0}</div>
          <div className="kpi-label">Today's revenue</div>
          <div className="kpi-change">Avg ₹{stats?.avgBillValue?.toLocaleString('en-IN') || 0}/bill</div>
        </div>
        <div className="kpi-card kpi-purple">
          <i className="ti ti-receipt kpi-icon"/>
          <div className="kpi-val">{stats?.totalBills || 0}</div>
          <div className="kpi-label">Bills generated</div>
          <div className="kpi-change">Today so far</div>
        </div>
        <div className="kpi-card kpi-green">
          <i className="ti ti-shirt kpi-icon"/>
          <div className="kpi-val">{stats?.totalItemsSold || 0}</div>
          <div className="kpi-label">Items sold</div>
          <div className="kpi-change">Pieces out of store</div>
        </div>
        <div className="kpi-card kpi-blue">
          <i className="ti ti-users kpi-icon"/>
          <div className="kpi-val">{stats?.uniqueCustomers || 0}</div>
          <div className="kpi-label">Customers served</div>
          <div className="kpi-change">With phone numbers</div>
        </div>
      </div>

      {/* Charts row */}
      <div className="two-col-grid">
        <div className="card">
          <div className="card-title"><i className="ti ti-chart-bar"/>Hourly sales today</div>
          {hourlyData.every(d => d.revenue === 0)
            ? <div className="empty-state"><i className="ti ti-clock"/><p>No sales yet today</p></div>
            : <ResponsiveContainer width="100%" height={200}>
                <BarChart data={hourlyData}>
                  <XAxis dataKey="hour" tick={{ fontSize:10 }} axisLine={false} tickLine={false}/>
                  <YAxis tick={{ fontSize:10 }} axisLine={false} tickLine={false} tickFormatter={v => '₹' + (v / 1000).toFixed(0) + 'k'}/>
                  <Tooltip formatter={v => ['₹' + v.toLocaleString('en-IN'), 'Revenue']} contentStyle={{ fontSize:12, borderRadius:8 }}/>
                  <Bar dataKey="revenue" fill="#F4C0D1" radius={[4, 4, 0, 0]}/>
                </BarChart>
              </ResponsiveContainer>
          }
        </div>

        <div className="card">
          <div className="card-title"><i className="ti ti-trophy"/>Top sellers today</div>
          {!stats?.topProducts?.length
            ? <div className="empty-state"><i className="ti ti-shirt"/><p>No sales recorded yet today</p></div>
            : stats.topProducts.slice(0, 7).map((p, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:8, padding:'7px 0', borderBottom:'1px solid var(--border)' }}>
                <span style={{ fontSize:11, color:'var(--pink)', fontWeight:700, width:20 }}>#{i + 1}</span>
                <span style={{ fontSize:12, flex:1 }}>{p.name}</span>
                <span style={{ fontSize:11, color:'var(--text-secondary)', marginRight:8 }}>{p.quantity} pcs</span>
                <span style={{ fontSize:11, fontWeight:500, color:'var(--purple)' }}>₹{p.revenue?.toLocaleString('en-IN')}</span>
              </div>
            ))
          }
        </div>
      </div>

      {/* Low stock */}
      <div className="card">
        <div className="card-title">
          <i className="ti ti-alert-triangle"/>Low stock alerts
          <span style={{ fontWeight:400, color:'var(--text-tertiary)', fontSize:10, marginLeft:4 }}>
            — inform the admin/owner to restock
          </span>
        </div>

        {!inv?.lowStockItems?.length
          ? <div style={{ color:'var(--green)', fontSize:13, display:'flex', alignItems:'center', gap:6, padding:'4px 0' }}>
              <i className="ti ti-circle-check"/> All products are well stocked — good to go!
            </div>
          : <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8 }}>
              {inv.lowStockItems.map((p, i) => (
                <div key={i} className={'alert-item ' + (p.stock <= 3 ? 'critical' : 'warning')}>
                  <div className="alert-dot" style={{ background: p.stock <= 3 ? '#E24B4A' : '#BA7517' }}/>
                  <span style={{ fontSize:12, flex:1 }}>{p.name}</span>
                  <span style={{ fontSize:11, fontWeight:600, color: p.stock <= 3 ? 'var(--red)' : 'var(--amber)' }}>{p.stock} left</span>
                </div>
              ))}
            </div>
        }
      </div>
    </Layout>
  );
}
