import React, { useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const [settings, setSettings] = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [pwForm,   setPwForm]   = useState({ currentPassword:'', newPassword:'' });
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    api.get('/settings').then(r=>setSettings(r.data.settings)).finally(()=>setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try { await api.put('/settings', settings); toast.success('Settings saved!'); }
    catch { toast.error('Save failed'); }
    finally { setSaving(false); }
  };

  const handlePwChange = async () => {
    if (!pwForm.currentPassword||!pwForm.newPassword) { toast.error('Fill both fields'); return; }
    setPwSaving(true);
    try { await api.put('/auth/change-password', pwForm); toast.success('Password updated!'); setPwForm({currentPassword:'',newPassword:''}); }
    catch(err) { toast.error(err.response?.data?.message||'Failed'); }
    finally { setPwSaving(false); }
  };

  const set = (key, val) => setSettings(s => ({...s, [key]: val}));
  const setNotif = (key, val) => setSettings(s => ({...s, notifications:{...s.notifications,[key]:val}}));

  if (loading) return <Layout><div className="loading">Loading settings...</div></Layout>;

  return (
    <Layout>
      <div className="page-header">
        <div><h1>Settings</h1><p>Shop configuration and preferences</p></div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving?'Saving...':'Save all changes'}</button>
      </div>

      <div className="card" style={{marginBottom:16}}>
        <div className="card-title"><i className="ti ti-building-store"/>Shop information</div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Shop name</label><input value={settings?.shopName||''} onChange={e=>set('shopName',e.target.value)}/></div>
          <div className="form-group"><label className="form-label">Owner name</label><input value={settings?.ownerName||''} onChange={e=>set('ownerName',e.target.value)}/></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Phone number</label><input value={settings?.phone||''} onChange={e=>set('phone',e.target.value)} placeholder="+91 98765 43210"/></div>
          <div className="form-group"><label className="form-label">GST number</label><input value={settings?.gstNumber||''} onChange={e=>set('gstNumber',e.target.value)} placeholder="e.g. 09ABCDE1234F1Z5"/></div>
        </div>
        <div className="form-row full">
          <div className="form-group"><label className="form-label">Shop address</label><textarea value={settings?.address||''} onChange={e=>set('address',e.target.value)} rows={2} placeholder="Full shop address..."/></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Bill prefix</label><input value={settings?.billPrefix||'MP'} onChange={e=>set('billPrefix',e.target.value)} placeholder="MP"/></div>
        </div>
      </div>

      <div className="card" style={{marginBottom:16}}>
        <div className="card-title"><i className="ti ti-bell"/>Notification preferences</div>
        {[
          {key:'lowStockAlerts',     label:'Low stock alerts',     desc:'Get notified when products fall below alert threshold'},
          {key:'dailySalesSummary',  label:'Daily sales summary',  desc:'End-of-day revenue and order count summary'},
          {key:'weeklyProfitReport', label:'Weekly profit report',  desc:'Profit & loss summary every Monday morning'},
          {key:'newCustomerAlerts',  label:'New customer alerts',   desc:'Alert when a new customer is registered'},
        ].map(item=>(
          <div key={item.key} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 0',borderBottom:'1px solid var(--border)'}}>
            <div><div style={{fontSize:13,fontWeight:500}}>{item.label}</div><div style={{fontSize:11,color:'var(--text-secondary)',marginTop:2}}>{item.desc}</div></div>
            <label style={{position:'relative',width:40,height:22,flexShrink:0}}>
              <input type="checkbox" checked={settings?.notifications?.[item.key]||false} onChange={e=>setNotif(item.key,e.target.checked)} style={{opacity:0,width:0,height:0}}/>
              <span style={{position:'absolute',inset:0,background:settings?.notifications?.[item.key]?'var(--purple)':'var(--border)',borderRadius:11,cursor:'pointer',transition:'.2s'}}>
                <span style={{position:'absolute',width:16,height:16,background:'#fff',borderRadius:'50%',top:3,left:settings?.notifications?.[item.key]?'20px':'3px',transition:'.2s'}}/>
              </span>
            </label>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-title"><i className="ti ti-lock"/>Change admin password</div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Current password</label><input type="password" value={pwForm.currentPassword} onChange={e=>setPwForm(f=>({...f,currentPassword:e.target.value}))} placeholder="••••••••"/></div>
          <div className="form-group"><label className="form-label">New password</label><input type="password" value={pwForm.newPassword} onChange={e=>setPwForm(f=>({...f,newPassword:e.target.value}))} placeholder="Min 6 characters"/></div>
        </div>
        <div style={{display:'flex',justifyContent:'flex-end'}}>
          <button className="btn btn-primary" onClick={handlePwChange} disabled={pwSaving}>{pwSaving?'Updating...':'Update password'}</button>
        </div>
      </div>
    </Layout>
  );
}
