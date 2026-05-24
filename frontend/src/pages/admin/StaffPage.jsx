import React, { useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const EMPTY = { name: '', username: '', password: '', role: 'salesman' };

export default function StaffPage() {
  const [staff,     setStaff]     = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId,    setEditId]    = useState(null);
  const [form,      setForm]      = useState(EMPTY);
  const [saving,    setSaving]    = useState(false);
  const [showPw,    setShowPw]    = useState(false);

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/users');
      setStaff(res.data.users);
    } catch { toast.error('Failed to load staff'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchStaff(); }, []);

  const openAdd = () => {
    setEditId(null);
    setForm(EMPTY);
    setShowPw(false);
    setShowModal(true);
  };

  const openEdit = (u) => {
    setEditId(u._id);
    setForm({ name: u.name, username: u.username, password: '', role: u.role });
    setShowPw(false);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.username) { toast.error('Name and username are required'); return; }
    if (!editId && !form.password)    { toast.error('Password is required for new staff'); return; }
    if (form.password && form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setSaving(true);
    try {
      if (editId) {
        // Update: only send password if it was changed
        const payload = { name: form.name, username: form.username, role: form.role };
        if (form.password) payload.newPassword = form.password;
        await api.put(`/auth/users/${editId}`, payload);
        toast.success('Staff updated!');
      } else {
        await api.post('/auth/create-user', form);
        toast.success(`${form.role === 'admin' ? 'Admin' : 'Salesman'} account created!`);
      }
      setShowModal(false);
      fetchStaff();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  };

  const toggleActive = async (u) => {
    try {
      await api.put(`/auth/users/${u._id}`, { isActive: !u.isActive });
      toast.success(u.isActive ? `${u.name} deactivated` : `${u.name} activated`);
      fetchStaff();
    } catch { toast.error('Failed to update status'); }
  };

  const admins    = staff.filter(u => u.role === 'admin');
  const salesmen  = staff.filter(u => u.role === 'salesman');

  return (
    <Layout>
      <div className="page-header">
        <div><h1>Staff Management</h1><p>Manage admin and salesman accounts</p></div>
        <button className="btn btn-pink" onClick={openAdd}><i className="ti ti-user-plus"/>Add staff</button>
      </div>

      {/* Summary */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:20 }}>
        {[
          { label:'Total staff',    val:staff.length,                            color:'var(--purple)', icon:'ti-users'        },
          { label:'Admins',         val:admins.length,                           color:'var(--pink)',   icon:'ti-shield-check' },
          { label:'Salesmen',       val:salesmen.length,                         color:'var(--blue)',   icon:'ti-receipt'      },
          { label:'Active accounts',val:staff.filter(u=>u.isActive).length,      color:'var(--green)',  icon:'ti-circle-check' },
        ].map((s,i) => (
          <div key={i} className="card" style={{ padding:'14px 16px' }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ width:38, height:38, borderRadius:9, background:'var(--bg)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, color:s.color, flexShrink:0 }}>
                <i className={'ti '+s.icon}/>
              </div>
              <div>
                <div style={{ fontSize:22, fontFamily:"'Playfair Display',serif", fontWeight:500, color:s.color }}>{s.val}</div>
                <div style={{ fontSize:11, color:'var(--text-secondary)', marginTop:1 }}>{s.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Admins table */}
      <div className="card" style={{ marginBottom:16 }}>
        <div className="card-title"><i className="ti ti-shield-check"/>Admin accounts</div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th>Created</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="loading">Loading...</td></tr>}
              {!loading && !admins.length && (
                <tr><td colSpan={6}><div className="empty-state"><p>No admin accounts</p></div></td></tr>
              )}
              {admins.map(u => (
                <tr key={u._id}>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <div style={{ width:32, height:32, borderRadius:'50%', background:'var(--purple)', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontSize:12, fontWeight:600, flexShrink:0 }}>
                        {u.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}
                      </div>
                      <span style={{ fontWeight:500 }}>{u.name}</span>
                    </div>
                  </td>
                  <td><span className="sku-badge">{u.username}</span></td>
                  <td><span className="badge badge-purple">Admin</span></td>
                  <td>
                    <span className={'badge ' + (u.isActive ? 'badge-green' : 'badge-red')}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ color:'var(--text-secondary)', fontSize:12 }}>
                    {new Date(u.createdAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' })}
                  </td>
                  <td>
                    <button className="btn btn-outline btn-sm btn-icon" style={{ marginRight:6 }} onClick={() => openEdit(u)}><i className="ti ti-edit"/></button>
                    <button
                      className={'btn btn-sm ' + (u.isActive ? 'btn-danger' : 'btn-outline')}
                      onClick={() => toggleActive(u)}
                      title={u.isActive ? 'Deactivate' : 'Activate'}
                    >
                      <i className={'ti ' + (u.isActive ? 'ti-user-off' : 'ti-user-check')}/>
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Salesmen table */}
      <div className="card">
        <div className="card-title"><i className="ti ti-receipt"/>Salesman accounts</div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th>Created</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="loading">Loading...</td></tr>}
              {!loading && !salesmen.length && (
                <tr><td colSpan={6}>
                  <div className="empty-state">
                    <i className="ti ti-user-plus"/>
                    <p>No salesman accounts yet.<br/>Click "Add staff" to create one.</p>
                  </div>
                </td></tr>
              )}
              {salesmen.map(u => (
                <tr key={u._id}>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <div style={{ width:32, height:32, borderRadius:'50%', background:'var(--pink)', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontSize:12, fontWeight:600, flexShrink:0 }}>
                        {u.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}
                      </div>
                      <span style={{ fontWeight:500 }}>{u.name}</span>
                    </div>
                  </td>
                  <td><span className="sku-badge">{u.username}</span></td>
                  <td><span className="badge badge-blue">Salesman</span></td>
                  <td>
                    <span className={'badge ' + (u.isActive ? 'badge-green' : 'badge-red')}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ color:'var(--text-secondary)', fontSize:12 }}>
                    {new Date(u.createdAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' })}
                  </td>
                  <td>
                    <button className="btn btn-outline btn-sm btn-icon" style={{ marginRight:6 }} onClick={() => openEdit(u)}><i className="ti ti-edit"/></button>
                    <button
                      className={'btn btn-sm ' + (u.isActive ? 'btn-danger' : 'btn-outline')}
                      onClick={() => toggleActive(u)}
                    >
                      <i className={'ti ' + (u.isActive ? 'ti-user-off' : 'ti-user-check')}/>
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">{editId ? 'Edit staff account' : 'Add new staff'}</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Full name *</label>
                <input value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} placeholder="e.g. Ravi Kumar"/>
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select value={form.role} onChange={e => setForm(f => ({...f, role: e.target.value}))}>
                  <option value="salesman">Salesman</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            <div className="form-row full" style={{ marginBottom:14 }}>
              <div className="form-group">
                <label className="form-label">Username * <span style={{ fontWeight:400, color:'var(--text-tertiary)', fontSize:10 }}>(used to login)</span></label>
                <input
                  value={form.username}
                  onChange={e => setForm(f => ({...f, username: e.target.value.toLowerCase().replace(/\s/g,'')}))}
                  placeholder="e.g. ravi or ravi123"
                  disabled={!!editId}
                  style={{ opacity: editId ? 0.6 : 1 }}
                />
                {editId && <div style={{ fontSize:10, color:'var(--text-tertiary)', marginTop:3 }}>Username cannot be changed</div>}
              </div>
            </div>

            <div className="form-row full" style={{ marginBottom:14 }}>
              <div className="form-group">
                <label className="form-label">
                  Password {editId ? <span style={{ fontWeight:400, color:'var(--text-tertiary)', fontSize:10 }}>(leave blank to keep current)</span> : '*'}
                </label>
                <div style={{ position:'relative' }}>
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => setForm(f => ({...f, password: e.target.value}))}
                    placeholder={editId ? 'Enter new password to change...' : 'Min 6 characters'}
                    style={{ paddingRight: 40 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(v => !v)}
                    style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-tertiary)', cursor:'pointer', fontSize:16 }}
                  >
                    <i className={'ti ' + (showPw ? 'ti-eye-off' : 'ti-eye')}/>
                  </button>
                </div>
              </div>
            </div>

            {/* Role info box */}
            <div style={{ background: form.role === 'admin' ? 'var(--purple-light)' : 'var(--blue-light)', borderRadius:8, padding:'10px 14px', marginBottom:4 }}>
              <div style={{ fontSize:11, fontWeight:600, color: form.role === 'admin' ? 'var(--purple)' : 'var(--blue)', marginBottom:4 }}>
                <i className={'ti ' + (form.role === 'admin' ? 'ti-shield-check' : 'ti-receipt')}/> {form.role === 'admin' ? 'Admin' : 'Salesman'} access
              </div>
              {form.role === 'admin'
                ? <div style={{ fontSize:11, color:'var(--text-secondary)' }}>Can access: Dashboard, Inventory, Reports, Settings, Staff management. Cannot generate bills.</div>
                : <div style={{ fontSize:11, color:'var(--text-secondary)' }}>Can access: New Bill, Today's Summary, Bill History. Cannot edit products or view reports.</div>
              }
            </div>

            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : (editId ? 'Update account' : 'Create account')}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
