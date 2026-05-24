import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [form, setForm]       = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password) { toast.error('Please enter username and password'); return; }
    setLoading(true);
    try {
      const user = await login(form.username, form.password);
      toast.success(`Welcome, ${user.name}!`);
      navigate(user.role === 'admin' ? '/dashboard' : '/billing');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'linear-gradient(135deg,#5C2EA0 0%,#C84B8A 100%)' }}>
      <div style={{ background:'#fff', borderRadius:16, padding:'36px 32px', width:'100%', maxWidth:380, boxShadow:'0 24px 64px rgba(0,0,0,0.25)' }}>
        <div style={{ textAlign:'center', marginBottom:28 }}>
          <div style={{ width:56, height:56, background:'linear-gradient(135deg,#7B3FC4,#C84B8A)', borderRadius:14, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 12px', fontSize:26 }}>👗</div>
          <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:22, color:'#1A1A2E', fontWeight:700 }}>Madhav Paridhan</h1>
          <p style={{ fontSize:12, color:'#888', marginTop:3 }}>Shop Management System</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom:14 }}>
            <label className="form-label">Username</label>
            <input type="text" placeholder="Enter your username" value={form.username} onChange={e=>setForm(f=>({...f,username:e.target.value}))} autoFocus />
          </div>
          <div className="form-group" style={{ marginBottom:22 }}>
            <label className="form-label">Password</label>
            <input type="password" placeholder="Enter your password" value={form.password} onChange={e=>setForm(f=>({...f,password:e.target.value}))} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width:'100%', justifyContent:'center', padding:'11px', fontSize:14 }} disabled={loading}>
            {loading ? 'Logging in...' : 'Login →'}
          </button>
        </form>
        <div style={{ marginTop:20, background:'#F4F2FA', borderRadius:8, padding:'10px 12px' }}>
          <p style={{ fontSize:11, color:'#888', marginBottom:4 }}>Default admin credentials:</p>
          <p style={{ fontSize:11, color:'#555', fontFamily:'monospace' }}>Username: <b>admin</b> | Password: <b>admin123</b></p>
        </div>
      </div>
    </div>
  );
}
