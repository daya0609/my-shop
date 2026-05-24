import React, { useEffect, useState, useCallback } from 'react';
import Layout from '../../components/layout/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const EMPTY_PRODUCT = {
  name: '', category: '', sku: '', size: '',
  stock: '', lowStockThreshold: '5', costPrice: '', profitMargin: '',
};

export default function InventoryPage() {
  // ── Products state ──
  const [products,   setProducts]   = useState([]);
  const [stats,      setStats]      = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState('');
  const [catFilter,  setCatFilter]  = useState('');

  // ── Product modal ──
  const [showProductModal, setShowProductModal] = useState(false);
  const [editId,           setEditId]           = useState(null);
  const [form,             setForm]             = useState(EMPTY_PRODUCT);
  const [saving,           setSaving]           = useState(false);

  // ── Category modal ──
  const [showCatModal,  setShowCatModal]  = useState(false);
  const [categories,    setCategories]    = useState([]);
  const [catsLoading,   setCatsLoading]   = useState(false);
  const [newCatName,    setNewCatName]    = useState('');
  const [addingCat,     setAddingCat]     = useState(false);
  const [editCatId,     setEditCatId]     = useState(null);
  const [editCatName,   setEditCatName]   = useState('');
  const [deletingCatId, setDeletingCatId] = useState(null);

  // Computed selling price
  const sp = form.costPrice && form.profitMargin
    ? Math.round(Number(form.costPrice) * (1 + Number(form.profitMargin) / 100))
    : 0;
  const profitAmt = sp - Number(form.costPrice || 0);

  // ── Fetch categories ──
  const fetchCategories = useCallback(async () => {
    setCatsLoading(true);
    try {
      const res = await api.get('/categories');
      setCategories(res.data.categories);
    } catch { toast.error('Failed to load categories'); }
    finally { setCatsLoading(false); }
  }, []);

  // ── Fetch products ──
  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search)    params.search   = search;
      if (catFilter) params.category = catFilter;
      const [pRes, sRes] = await Promise.all([
        api.get('/products', { params }),
        api.get('/products/stats'),
      ]);
      setProducts(pRes.data.products);
      setStats(sRes.data.stats);
    } catch { toast.error('Failed to load products'); }
    finally { setLoading(false); }
  }, [search, catFilter]);

  useEffect(() => { fetchAll(); fetchCategories(); }, [fetchAll, fetchCategories]);

  // ── Product modal handlers ──
  const openAdd = () => {
    setEditId(null);
    setForm({ ...EMPTY_PRODUCT, category: categories[0]?.name || '' });
    setShowProductModal(true);
  };

  const openEdit = (p) => {
    setEditId(p._id);
    setForm({
      name: p.name, category: p.category, sku: p.sku, size: p.size,
      stock: p.stock, lowStockThreshold: p.lowStockThreshold,
      costPrice: p.costPrice, profitMargin: p.profitMargin,
    });
    setShowProductModal(true);
  };

  const handleSaveProduct = async () => {
    if (!form.name || !form.sku || !form.category || form.stock === '' || !form.costPrice || !form.profitMargin) {
      toast.error('Fill all required fields'); return;
    }
    setSaving(true);
    try {
      if (editId) { await api.put('/products/' + editId, form); toast.success('Product updated!'); }
      else        { await api.post('/products', form);           toast.success('Product added!');   }
      setShowProductModal(false);
      fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try { await api.delete('/products/' + id); toast.success('Deleted'); fetchAll(); }
    catch { toast.error('Delete failed'); }
  };

  // ── Category handlers ──
  const openCatModal = () => {
    setNewCatName(''); setEditCatId(null); setEditCatName('');
    setShowCatModal(true);
  };

  const handleAddCategory = async () => {
    if (!newCatName.trim()) { toast.error('Enter a category name'); return; }
    setAddingCat(true);
    try {
      await api.post('/categories', { name: newCatName.trim() });
      toast.success(`"${newCatName.trim()}" added!`);
      setNewCatName('');
      await fetchCategories();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to add'); }
    finally { setAddingCat(false); }
  };

  const handleRenameCategory = async (id) => {
    if (!editCatName.trim()) { toast.error('Enter a name'); return; }
    try {
      await api.put('/categories/' + id, { name: editCatName.trim() });
      toast.success('Renamed!');
      setEditCatId(null); setEditCatName('');
      await fetchCategories(); fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Rename failed'); }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setDeletingCatId(cat._id);
    try {
      await api.delete('/categories/' + cat._id);
      toast.success(`"${cat.name}" deleted`);
      await fetchCategories();
      if (catFilter === cat.name) setCatFilter('');
    } catch (err) { toast.error(err.response?.data?.message || 'Cannot delete'); }
    finally { setDeletingCatId(null); }
  };

  const stockClass = (p) =>
    p.stock <= p.lowStockThreshold && p.stock <= 3 ? 'text-red'
    : p.stock <= p.lowStockThreshold ? 'text-amber'
    : 'text-green';

  return (
    <Layout>
      <div className="page-header">
        <div><h1>Inventory</h1><p>Only admins can add, edit or delete products</p></div>
        <div style={{ display:'flex', gap:8 }}>
          <button className="btn btn-outline" onClick={openCatModal}>
            <i className="ti ti-tag"/>Manage categories
          </button>
          <button className="btn btn-pink" onClick={openAdd} disabled={!categories.length}>
            <i className="ti ti-plus"/>Add product
          </button>
        </div>
      </div>

      {/* Stats bar */}
      {stats && (
        <div className="card" style={{ marginBottom:16, padding:'12px 20px' }}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:8, textAlign:'center' }}>
            {[
              { l:'Total products',   v:stats.totalProducts,                                    c:'var(--purple)' },
              { l:'Low stock',        v:stats.lowStockCount,                                    c:'var(--red)'    },
              { l:'Categories',       v:categories.length,                                      c:'var(--amber)'  },
              { l:'Cost value',       v:'₹'+Math.round(stats.totalCostValue/1000)+'k',          c:'var(--blue)'   },
              { l:'Selling value',    v:'₹'+Math.round(stats.totalSellValue/1000)+'k',          c:'var(--pink)'   },
              { l:'Potential profit', v:'₹'+Math.round(stats.totalPotentialProfit/1000)+'k',    c:'var(--green)'  },
            ].map((s, i) => (
              <div key={i}>
                <div style={{ fontSize:18, fontFamily:"'Playfair Display',serif", fontWeight:500, color:s.c }}>{s.v}</div>
                <div style={{ fontSize:10, color:'var(--text-secondary)', marginTop:2 }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div style={{ display:'flex', gap:10, marginBottom:14 }}>
        <div className="search-bar" style={{ flex:1 }}>
          <i className="ti ti-search"/>
          <input placeholder="Search by name or SKU..." value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        <select style={{ width:200 }} value={catFilter} onChange={e => setCatFilter(e.target.value)}>
          <option value="">All categories</option>
          {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
        </select>
      </div>

      {/* Products table */}
      <div className="card" style={{ padding:'0 0 4px' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>SKU</th><th>Product</th><th>Category</th><th>Size</th>
                <th>Stock</th><th>Alert at</th><th>Cost</th><th>Margin</th><th>Sell price</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={10} className="loading">Loading...</td></tr>}
              {!loading && !products.length && (
                <tr><td colSpan={10}>
                  <div className="empty-state"><i className="ti ti-packages"/><p>No products found</p></div>
                </td></tr>
              )}
              {products.map(p => (
                <tr key={p._id}>
                  <td><span className="sku-badge">{p.sku}</span></td>
                  <td style={{ fontWeight:500 }}>{p.name}</td>
                  <td><span className="badge badge-purple">{p.category}</span></td>
                  <td style={{ color:'var(--text-secondary)', fontSize:12 }}>{p.size}</td>
                  <td className={stockClass(p)} style={{ fontWeight:600 }}>{p.stock}</td>
                  <td><span className="badge badge-amber">≤{p.lowStockThreshold}</span></td>
                  <td>₹{p.costPrice?.toLocaleString('en-IN')}</td>
                  <td style={{ color:'var(--purple)', fontWeight:500 }}>{p.profitMargin}%</td>
                  <td style={{ fontWeight:600, color:'var(--purple-dark)' }}>₹{p.sellingPrice?.toLocaleString('en-IN')}</td>
                  <td>
                    <button className="btn btn-outline btn-sm btn-icon" style={{ marginRight:4 }} onClick={() => openEdit(p)}><i className="ti ti-edit"/></button>
                    <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDeleteProduct(p._id, p.name)}><i className="ti ti-trash"/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── CATEGORY MANAGEMENT MODAL ── */}
      {showCatModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowCatModal(false)}>
          <div className="modal" style={{ maxWidth:480 }}>
            <div className="modal-header">
              <span className="modal-title"><i className="ti ti-tag" style={{ marginRight:6, color:'var(--pink)' }}/>Manage categories</span>
              <button className="modal-close" onClick={() => setShowCatModal(false)}>×</button>
            </div>

            {/* Add new category */}
            <div style={{ background:'var(--purple-light)', borderRadius:10, padding:'14px 16px', marginBottom:16 }}>
              <div style={{ fontSize:11, fontWeight:600, color:'var(--purple)', marginBottom:10, textTransform:'uppercase', letterSpacing:'0.5px' }}>
                Add new category
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <input
                  value={newCatName}
                  onChange={e => setNewCatName(e.target.value)}
                  placeholder="e.g. Lehengas, Sherwani, Kurtis..."
                  onKeyDown={e => e.key === 'Enter' && handleAddCategory()}
                  style={{ flex:1 }}
                />
                <button
                  className="btn btn-primary"
                  onClick={handleAddCategory}
                  disabled={addingCat || !newCatName.trim()}
                  style={{ whiteSpace:'nowrap' }}
                >
                  <i className="ti ti-plus"/>
                  {addingCat ? 'Adding...' : 'Add'}
                </button>
              </div>
            </div>

            {/* Existing categories list */}
            <div style={{ fontSize:11, fontWeight:600, color:'var(--text-secondary)', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:10 }}>
              Existing categories ({categories.length})
            </div>

            {catsLoading && <div className="loading">Loading...</div>}

            <div style={{ maxHeight:340, overflowY:'auto', border:'1px solid var(--border)', borderRadius:10 }}>
              {!catsLoading && !categories.length && (
                <div className="empty-state" style={{ padding:'20px' }}>
                  <i className="ti ti-tag"/>
                  <p>No categories yet. Add one above.</p>
                </div>
              )}
              {categories.map((cat, i) => {
                const isEditing  = editCatId === cat._id;
                const isDeleting = deletingCatId === cat._id;
                const productCount = stats?.categoryBreakdown?.find(c => c.category === cat.name)?.count || 0;

                return (
                  <div
                    key={cat._id}
                    style={{
                      display:'flex', alignItems:'center', gap:10,
                      padding:'10px 14px',
                      borderBottom: i < categories.length - 1 ? '1px solid var(--border)' : 'none',
                      background: isEditing ? 'var(--purple-light)' : '#fff',
                    }}
                  >
                    {/* Colour dot */}
                    <div style={{ width:10, height:10, borderRadius:'50%', background:'var(--purple)', flexShrink:0, opacity:0.6 }}/>

                    {isEditing ? (
                      /* Rename input */
                      <div style={{ flex:1, display:'flex', gap:6 }}>
                        <input
                          value={editCatName}
                          onChange={e => setEditCatName(e.target.value)}
                          autoFocus
                          style={{ flex:1, fontSize:13, padding:'5px 10px' }}
                          onKeyDown={e => {
                            if (e.key === 'Enter')  handleRenameCategory(cat._id);
                            if (e.key === 'Escape') { setEditCatId(null); setEditCatName(''); }
                          }}
                        />
                        <button className="btn btn-primary btn-sm" onClick={() => handleRenameCategory(cat._id)}>
                          <i className="ti ti-check"/>Save
                        </button>
                        <button className="btn btn-outline btn-sm" onClick={() => { setEditCatId(null); setEditCatName(''); }}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      /* Category name + product count */
                      <div style={{ flex:1 }}>
                        <span style={{ fontSize:13, fontWeight:500, color:'var(--text-primary)' }}>{cat.name}</span>
                        <span style={{ fontSize:11, color:'var(--text-tertiary)', marginLeft:8 }}>
                          {productCount} product{productCount !== 1 ? 's' : ''}
                        </span>
                      </div>
                    )}

                    {!isEditing && (
                      <div style={{ display:'flex', gap:4, flexShrink:0 }}>
                        {/* Rename */}
                        <button
                          className="btn btn-outline btn-sm btn-icon"
                          onClick={() => { setEditCatId(cat._id); setEditCatName(cat.name); }}
                          title="Rename"
                        >
                          <i className="ti ti-pencil"/>
                        </button>
                        {/* Delete */}
                        <button
                          className="btn btn-danger btn-sm btn-icon"
                          onClick={() => handleDeleteCategory(cat)}
                          disabled={isDeleting}
                          title={productCount > 0 ? `Cannot delete — ${productCount} products use this` : 'Delete category'}
                          style={{ opacity: productCount > 0 ? 0.4 : 1, cursor: productCount > 0 ? 'not-allowed' : 'pointer' }}
                        >
                          {isDeleting ? <i className="ti ti-loader-2"/> : <i className="ti ti-trash"/>}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop:12, fontSize:11, color:'var(--text-tertiary)', display:'flex', alignItems:'center', gap:5 }}>
              <i className="ti ti-info-circle"/>
              Categories with products cannot be deleted. Reassign all products first.
            </div>

            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => setShowCatModal(false)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* ── ADD / EDIT PRODUCT MODAL ── */}
      {showProductModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowProductModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">{editId ? 'Edit product' : 'Add new product'}</span>
              <button className="modal-close" onClick={() => setShowProductModal(false)}>×</button>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Product name *</label>
                <input value={form.name} onChange={e => setForm(f => ({...f, name:e.target.value}))} placeholder="e.g. Silk Saree (Red)"/>
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <div style={{ display:'flex', gap:6 }}>
                  <select
                    value={form.category}
                    onChange={e => setForm(f => ({...f, category:e.target.value}))}
                    style={{ flex:1 }}
                  >
                    <option value="">Select category</option>
                    {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
                  </select>
                  <button
                    className="btn btn-outline btn-sm btn-icon"
                    onClick={() => { setShowProductModal(false); openCatModal(); }}
                    title="Manage categories"
                    style={{ flexShrink:0, padding:'0 10px' }}
                  >
                    <i className="ti ti-tag"/>
                  </button>
                </div>
                <div style={{ fontSize:10, color:'var(--text-tertiary)', marginTop:3 }}>
                  <i className="ti ti-tag"/> Click <i className="ti ti-tag"/> to add a new category
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">SKU / Barcode *</label>
                <input value={form.sku} onChange={e => setForm(f => ({...f, sku:e.target.value}))} placeholder="e.g. SAR-001-RED"/>
              </div>
              <div className="form-group">
                <label className="form-label">Size / Variant *</label>
                <input value={form.size} onChange={e => setForm(f => ({...f, size:e.target.value}))} placeholder="e.g. M, L, XL, Free Size"/>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Stock quantity *</label>
                <input type="number" min="0" value={form.stock} onChange={e => setForm(f => ({...f, stock:e.target.value}))} placeholder="0"/>
              </div>
              <div className="form-group">
                <label className="form-label">Low stock alert (units) *</label>
                <input type="number" min="1" value={form.lowStockThreshold} onChange={e => setForm(f => ({...f, lowStockThreshold:e.target.value}))} placeholder="e.g. 10"/>
              </div>
            </div>

            {/* Profit calculator */}
            <div className="profit-box">
              <div className="profit-box-label"><i className="ti ti-calculator"/> Pricing & profit calculator</div>
              <div className="form-row" style={{ marginBottom:12 }}>
                <div className="form-group">
                  <label className="form-label">Cost price (₹) *</label>
                  <input type="number" min="0" value={form.costPrice} onChange={e => setForm(f => ({...f, costPrice:e.target.value}))} placeholder="0"/>
                </div>
                <div className="form-group">
                  <label className="form-label">Profit margin (%) *</label>
                  <input type="number" min="0" value={form.profitMargin} onChange={e => setForm(f => ({...f, profitMargin:e.target.value}))} placeholder="e.g. 30"/>
                </div>
              </div>
              <div className="profit-display">
                <div><div className="pd-label">Cost price</div><div className="pd-val">₹{Number(form.costPrice||0).toLocaleString('en-IN')}</div></div>
                <div className="pd-arrow">→</div>
                <div><div className="pd-label">Selling price</div><div className="pd-val">₹{sp.toLocaleString('en-IN')}</div></div>
              </div>
              {form.costPrice && form.profitMargin && (
                <div className="profit-note">Profit per piece: ₹{profitAmt.toLocaleString('en-IN')} at {form.profitMargin}% margin</div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowProductModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveProduct} disabled={saving}>
                {saving ? 'Saving...' : 'Save product'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
