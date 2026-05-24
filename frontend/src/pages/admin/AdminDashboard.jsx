import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import Layout from '../../components/layout/Layout';
import api from '../../utils/api';

const COLORS = ['#C84B8A','#7B3FC4','#2B6FCA','#169E72','#854F0B','#A32D2D'];

export default function AdminDashboard() {
  const [stats,    setStats]    = useState(null);
  const [invStats, setInvStats] = useState(null);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/bills/stats?period=month'),
      api.get('/products/stats'),
    ]).then(([billRes, invRes]) => {
      setStats(billRes.data.stats);
      setInvStats(invRes.data.stats);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <Layout><div className="loading">Loading dashboard...</div></Layout>;

  const dailyData = stats ? Object.entries(stats.dailyRevenue).slice(-7).map(([date, val]) => ({
    day: new Date(date).toLocaleDateString('en-IN', { weekday:'short' }),
    revenue: val,
  })) : [];

  const catData = stats ? Object.entries(stats.categorySales).map(([cat, d]) => ({
    name: cat, value: d.revenue,
  })) : [];

  return (
    <Layout>
      <div className="page-header">
        <div><h1>Dashboard</h1><p>Overview for {new Date().toLocaleDateString('en-IN',{month:'long',year:'numeric'})}</p></div>
      </div>
      <div className="kpi-grid">
        <div className="kpi-card kpi-pink"><i className="ti ti-currency-rupee kpi-icon"/><div className="kpi-val">₹{stats?.totalRevenue?.toLocaleString('en-IN')||0}</div><div className="kpi-label">Revenue (month)</div><div className="kpi-change"><i className="ti ti-trending-up"/> Avg ₹{stats?.avgBillValue?.toLocaleString('en-IN')||0}/bill</div></div>
        <div className="kpi-card kpi-purple"><i className="ti ti-receipt kpi-icon"/><div className="kpi-val">{stats?.totalBills||0}</div><div className="kpi-label">Total bills</div><div className="kpi-change"><i className="ti ti-shirt"/> {stats?.totalItemsSold||0} items sold</div></div>
        <div className="kpi-card kpi-green"><i className="ti ti-packages kpi-icon"/><div className="kpi-val">{invStats?.totalProducts||0}</div><div className="kpi-label">Products in stock</div><div className="kpi-change"><i className="ti ti-alert-triangle"/> {invStats?.lowStockCount||0} low stock</div></div>
        <div className="kpi-card kpi-blue"><i className="ti ti-users kpi-icon"/><div className="kpi-val">{stats?.uniqueCustomers||0}</div><div className="kpi-label">Customers</div><div className="kpi-change"><i className="ti ti-currency-rupee"/> ₹{((invStats?.totalPotentialProfit||0)/1000).toFixed(1)}k potential profit</div></div>
      </div>
      <div className="two-col-grid">
        <div className="card">
          <div className="card-title"><i className="ti ti-chart-line"/>Weekly revenue</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={dailyData}><XAxis dataKey="day" tick={{fontSize:11}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize:10}} axisLine={false} tickLine={false} tickFormatter={v=>'₹'+(v/1000).toFixed(0)+'k'}/><Tooltip formatter={v=>['₹'+v.toLocaleString('en-IN'),'Revenue']} contentStyle={{fontSize:12,borderRadius:8}}/><Bar dataKey="revenue" fill="#C84B8A" radius={[5,5,0,0]}/></BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <div className="card-title"><i className="ti ti-chart-donut"/>Sales by category</div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart><Pie data={catData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} innerRadius={40}>{catData.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}</Pie><Legend iconSize={8} wrapperStyle={{fontSize:10}}/><Tooltip formatter={v=>'₹'+v.toLocaleString('en-IN')} contentStyle={{fontSize:12,borderRadius:8}}/></PieChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="three-col-grid">
        <div className="card">
          <div className="card-title"><i className="ti ti-trophy"/>Top sellers</div>
          {stats?.topProducts?.slice(0,5).map((p,i)=>(
            <div key={i} style={{display:'flex',alignItems:'center',gap:8,padding:'7px 0',borderBottom:'1px solid var(--border)'}}>
              <span style={{fontSize:10,color:'var(--pink)',fontWeight:600,width:18}}>#{i+1}</span>
              <span style={{fontSize:12,flex:1}}>{p.name}</span>
              <span style={{fontSize:11,color:'var(--text-secondary)'}}>{p.quantity} pcs</span>
            </div>
          ))}
          {!stats?.topProducts?.length && <div className="empty-state"><p>No sales yet</p></div>}
        </div>
        <div className="card">
          <div className="card-title"><i className="ti ti-alert-triangle"/>Low stock alerts</div>
          {!invStats?.lowStockItems?.length && <div className="empty-state"><i className="ti ti-check"/><p>All well stocked!</p></div>}
          {invStats?.lowStockItems?.slice(0,5).map((p,i)=>(
            <div key={i} className={`alert-item ${p.stock<=3?'critical':'warning'}`}>
              <div className="alert-dot" style={{background:p.stock<=3?'#E24B4A':'#BA7517'}}/>
              <span style={{fontSize:12,flex:1}}>{p.name}</span>
              <span style={{fontSize:11,fontWeight:600,color:p.stock<=3?'var(--red)':'var(--amber)'}}>{p.stock} left</span>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card-title"><i className="ti ti-currency-rupee"/>Inventory value</div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
            {[{label:'Cost value',val:'₹'+((invStats?.totalCostValue||0)/1000).toFixed(1)+'k',color:'var(--blue)'},{label:'Selling value',val:'₹'+((invStats?.totalSellValue||0)/1000).toFixed(1)+'k',color:'var(--pink)'},{label:'Potential profit',val:'₹'+((invStats?.totalPotentialProfit||0)/1000).toFixed(1)+'k',color:'var(--green)'},{label:'Total products',val:invStats?.totalProducts||0,color:'var(--purple)'}].map((item,i)=>(
              <div key={i} style={{background:'var(--bg)',borderRadius:8,padding:'10px 12px',textAlign:'center'}}>
                <div style={{fontSize:18,fontFamily:"'Playfair Display',serif",color:item.color,fontWeight:500}}>{item.val}</div>
                <div style={{fontSize:10,color:'var(--text-secondary)',marginTop:3}}>{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
