
import React, { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import './style.css'

const emptyForm = {
  brand: '',
  model: '',
  price: '',
  image_url: '',
  ram: '',
  storage: '',
  display: '',
  processor: '',
  main_camera: '',
  selfie_camera: '',
  battery: '',
  charging: '',
  operating_system: '',
  weight: '',
  release_year: ''
}

function App() {
  const [phones, setPhones] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [brand, setBrand] = useState('همه')

  const [user, setUser] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [authLoading, setAuthLoading] = useState(true)
  const [showLogin, setShowLogin] = useState(false)
  const [showPanel, setShowPanel] = useState(false)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')

  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [imageFile, setImageFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [adminMessage, setAdminMessage] = useState('')
  
  const [comparePhones, setComparePhones] = useState([])
const [showCompare, setShowCompare] = useState(false)
const [compareSearch, setCompareSearch] = useState('')
const [selectedPhone, setSelectedPhone] = useState(null)
  async function getPhones() {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('phones')
      .select('id, brand, model, price, image_url, images, ram, storage, display, processor, main_camera, selfie_camera, battery, charging, operating_system, weight, release_year')
      .order('created_at', { ascending: false })

    if (error) {
      setError(error.message)
    } else {
      setPhones(data || [])
    }

    setLoading(false)
  }

  async function checkAdmin(currentUser) {
    if (!currentUser) {
      setIsAdmin(false)
      return false
    }

    const { data, error } = await supabase
      .from('admins')
      .select('user_id')
      .eq('user_id', currentUser.id)
      .maybeSingle()

    const allowed = !error && !!data
    setIsAdmin(allowed)

    if (!allowed) {
      await supabase.auth.signOut()
      setUser(null)
      setAuthError('این حساب اجازه ورود به پنل مدیریت را ندارد.')
    }

    return allowed
  }

  useEffect(() => {
    getPhones()

    let mounted = true

    async function initializeAuth() {
      const { data } = await supabase.auth.getSession()

      if (mounted && data.session?.user) {
        setUser(data.session.user)
        await checkAdmin(data.session.user)
      }

      if (mounted) setAuthLoading(false)
    }

    initializeAuth()

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return
        setUser(session?.user || null)
        if (!session) setIsAdmin(false)
      }
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const brands = useMemo(() => [
    'همه',
    ...new Set(phones.map(p => p.brand).filter(Boolean))
  ], [phones])

  const filteredPhones = useMemo(() => {
    return phones.filter(phone => {
      const matchesSearch =
        `${phone.brand} ${phone.model}`.toLowerCase()
          .includes(search.toLowerCase())

      return matchesSearch &&
        (brand === 'همه' || phone.brand === brand)
    })
  }, [phones, search, brand])

  const formatPrice = price => {
    if (price === null || price === undefined) return 'استعلام قیمت'
    return Number(price).toLocaleString('fa-IR') + ' تومان'
  }

  async function handleLogin(e) {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (error) {
      setAuthError('ایمیل یا رمز عبور اشتباه است.')
      setAuthLoading(false)
      return
    }

    setUser(data.user)
    const allowed = await checkAdmin(data.user)

    if (allowed) {
      setShowLogin(false)
      setShowPanel(true)
      setPassword('')
      setAuthError('')
    }

    setAuthLoading(false)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setUser(null)
    setIsAdmin(false)
    setShowPanel(false)
    setShowLogin(false)
  }

  function startEdit(phone) {
    setEditingId(phone.id)
    setForm({
      brand: phone.brand || '',
      model: phone.model || '',
      price: phone.price ?? '',
      image_url: phone.image_url || '',
      ram: phone.ram || '',
      storage: phone.storage || '',
      display: phone.display || '',
      processor: phone.processor || '',
      main_camera: phone.main_camera || '',
selfie_camera: phone.selfie_camera || '',
battery: phone.battery || '',
charging: phone.charging || '',
operating_system: phone.operating_system || '',
weight: phone.weight || '',
release_year: phone.release_year || ''

      
    })
    setImageFile(null)
    setAdminMessage('')
    setShowPanel(true)
  }

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
    setImageFile(null)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setAdminMessage('')

    try {
      let imageUrl = form.image_url

      if (imageFile) {
        const safeName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const path = `${Date.now()}-${safeName}`

        const { error: uploadError } = await supabase.storage
          .from('phone-images')
          .upload(path, imageFile, { upsert: true })

        if (uploadError) throw uploadError

        const { data } = supabase.storage
          .from('phone-images')
          .getPublicUrl(path)

        imageUrl = data.publicUrl
      }

      const payload = {
        brand: form.brand.trim(),
        model: form.model.trim(),
        price: form.price === '' ? null : Number(form.price),
        image_url: imageUrl || null,
        ram: form.ram.trim() || null,
        storage: form.storage.trim() || null,
        display: form.display.trim() || null,
        processor: form.processor.trim() || null,

        main_camera: form.main_camera.trim() || null,
selfie_camera: form.selfie_camera.trim() || null,
battery: form.battery.trim() || null,
charging: form.charging.trim() || null,
operating_system: form.operating_system.trim() || null,
weight: form.weight.trim() || null,
release_year: form.release_year.trim() || null
      }

      if (!payload.brand || !payload.model) {
        throw new Error('برند و مدل گوشی الزامی هستند.')
      }

      const result = editingId
        ? await supabase.from('phones').update(payload).eq('id', editingId)
        : await supabase.from('phones').insert(payload)

      if (result.error) throw result.error

      await getPhones()
      resetForm()
      setAdminMessage('اطلاعات گوشی با موفقیت ذخیره شد.')
    } catch (err) {
      setAdminMessage('خطا: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('از حذف این گوشی مطمئنی؟')) return

    const { error } = await supabase
      .from('phones')
      .delete()
      .eq('id', id)

    if (error) {
      setAdminMessage('خطا در حذف: ' + error.message)
    } else {
      await getPhones()
      if (editingId === id) resetForm()
      setAdminMessage('گوشی حذف شد.')
    }
  }
function toggleCompare(phone) {
  setComparePhones(current => {
    const exists = current.some(p => p.id === phone.id)

    if (exists) {
      return current.filter(p => p.id !== phone.id)
    }

    if (current.length >= 3) {
      alert('حداکثر ۳ گوشی را می‌توانی مقایسه کنی.')
      return current
    }

    return [...current, phone]
  })
}


  return (
    <main className="site" dir="rtl">
      <header className="header">
        <a className="logo" href="#home">
          <span className="logo-icon">i</span>
          <span>اینو <b>بگیرم یا اون یکی؟</b></span>
        </a>

        <nav className="nav">
          <a href="#home">خانه</a>
          <a href="#products">گوشی‌ها</a>
          <a href="#about">درباره ما</a>
        </nav>

        <div className="header-actions">
          <a className="header-button" href="#products">
            مشاهده محصولات <span>←</span>
          </a>

          {!authLoading && (
            <button
              className="admin-login-button"
              onClick={() => {
                setAuthError('')
                setShowLogin(true)
              }}
            >
              {isAdmin ? 'پنل مدیریت' : 'ورود مدیر'}
            </button>
          )}
        </div>
      </header>

      <section className="hero" id="home">
        <div className="hero-content">
          <span className="eyebrow">
            <span className="live-dot"></span>
            انتخاب هوشمندانه، خرید مطمئن
          </span>

          <h1>
            گوشی بعدیت رو
            <br />
            <span>اینجا پیدا کن.</span>
          </h1>

          <p>
            مشخصات گوشی‌ها رو ببین، مقایسه کن و
            انتخاب بهتری داشته باش.
          </p>

          <a className="primary-button" href="#products">
            دیدن گوشی‌ها <span>←</span>
          </a>
        </div>

        <div className="hero-art">
          <div className="hero-circle"></div>
          <div className="hero-phone">
            <div className="phone-camera"></div>
            <div className="phone-screen">
              <span>YOUR NEXT</span>
              <strong>PHONE</strong>
              <small>starts here.</small>
            </div>
          </div>
          <div className="floating-label">انتخاب با توئه.</div>
        </div>
      </section>

      <section className="products-section" id="products">
        <div className="section-heading">
          <div>
            <span className="section-kicker">PRODUCT COLLECTION</span>
            <h2>گوشی‌های موجود</h2>
            <p>مدل مورد نظرت رو پیدا کن.</p>
          </div>
          <span className="product-count">
            {phones.length.toLocaleString('fa-IR')} محصول
          </span>
        </div>

        <div className="search-box">
          <span>⌕</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="نام برند یا مدل گوشی رو جستجو کن..."
          />
          {search && (
            <button onClick={() => setSearch('')}>×</button>
          )}
        </div>

        <div className="brand-filters">
          {brands.map(item => (
            <button
              key={item}
              className={brand === item ? 'filter active' : 'filter'}
              onClick={() => setBrand(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {loading && (
          <div className="message">
            <div className="loader"></div>
            <p>در حال دریافت گوشی‌ها...</p>
          </div>
        )}

        {error && (
          <div className="message error">
            دریافت محصولات با خطا مواجه شد: {error}
          </div>
        )}

        {!loading && !error && filteredPhones.length === 0 && (
          <div className="message">
            <span className="empty-icon">⌕</span>
            <h3>گوشی مورد نظرت پیدا نشد!</h3>
            <p>عبارت جستجو یا فیلتر برند رو تغییر بده.</p>
          </div>
        )}

        {!loading && !error && filteredPhones.length > 0 && (
          <div className="product-grid">
            {filteredPhones.map(phone => (
              <article
  className="product-card"
  key={phone.id}
  onClick={() => setSelectedPhone(phone)}
  style={{ cursor: 'pointer' }}
>
                <div className="product-image">
                  {phone.image_url ? (
                    <img
                      src={phone.image_url}
                      alt={`${phone.brand} ${phone.model}`}
                      loading="lazy"
                    />
                  ) : (
                    <div className="image-placeholder">
                      <span>📱</span>
                      <small>{phone.brand}</small>
                    </div>
                  )}
                  <span className="brand-label">{phone.brand}</span>
                </div>

                <div className="product-info">
                  <button
  className={
    comparePhones.some(p => p.id === phone.id)
      ? 'compare-button selected'
      : 'compare-button'
  }
  onClick={e => {
  e.stopPropagation()
  toggleCompare(phone)
}}
>
  {comparePhones.some(p => p.id === phone.id)
    ? '✓ انتخاب شد'
    : '+ افزودن به مقایسه'}
</button>
                  <h3>{phone.model}</h3>
                  <div className="specs">
                    {phone.ram && <span>رم {phone.ram}</span>}
                    {phone.storage && <span>{phone.storage}</span>}
                    {phone.display && <span>{phone.display}</span>}
                  </div>
                  <div className="product-bottom">
                    <div>
                      <small>قیمت</small>
                      <strong>{formatPrice(phone.price)}</strong>
                    </div>
                    <span className="product-arrow">←</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="about-section" id="about">
        <span className="section-kicker">ABOUT US</span>
        <h2>انتخاب خوب، از اطلاعات درست شروع می‌شه.</h2>
        <p>
          اینو بگیرم یا اون یکی؛ جایی برای بررسی و انتخاب آگاهانه گوشی موبایل.
        </p>
      </section>
        {comparePhones.length > 0 && (
  <div className="compare-bar">
    <div>
      <strong>
        {comparePhones.length.toLocaleString('fa-IR')} گوشی انتخاب شده
      </strong>
      <small>برای مقایسه گوشی‌ها ادامه بده.</small>
    </div>

    <button
      disabled={comparePhones.length < 2}
      onClick={() => setShowCompare(true)}
    >
      مقایسه گوشی‌ها
    </button>

    <button
      className="compare-clear"
      onClick={() => setComparePhones([])}
    >
      پاک کردن
    </button>
  </div>
)}

      <footer className="footer">
        <a className="logo" href="#home">
          <span className="logo-icon">i</span>
          <span>اینو <b>بگیرم یا اون یکی؟</b></span>
        </a>
        <p>© تمامی حقوق برای اینو بگیرم یا اون یکی محفوظ است.</p>
      </footer>

      {showLogin && (
        <div className="admin-overlay">
          <div className="admin-box">
            <button
              className="admin-close"
              onClick={() => setShowLogin(false)}
            >×</button>

            <h2>ورود مدیر</h2>
            <p>برای ورود به پنل مدیریت اطلاعاتت رو وارد کن.</p>

            <form onSubmit={handleLogin}>
              <label>ایمیل مدیر</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="admin@example.com"
              />

              <label>رمز عبور</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="رمز عبور"
              />

              {authError && <p className="admin-error">{authError}</p>}

              <button className="admin-submit" disabled={authLoading}>
                {authLoading ? 'در حال بررسی...' : 'ورود به پنل'}
              </button>
            </form>
          </div>
        </div>
      )}

      {showPanel && isAdmin && (
        <div className="admin-overlay">
          <div className="admin-box admin-panel">
            <button
              className="admin-close"
              onClick={() => setShowPanel(false)}
            >×</button>

            <h2>پنل مدیریت گوشی‌ها</h2>
            <p>افزودن و مدیریت اطلاعات گوشی‌های سایت</p>

            <form onSubmit={handleSave}>
              <div className="admin-form-grid">
                <label>
                  برند
                  <input
                    value={form.brand}
                    onChange={e => setForm({...form, brand:e.target.value})}
                    required
                    placeholder="Samsung"
                  />
                </label>

                <label>
                  مدل
                  <input
                    value={form.model}
                    onChange={e => setForm({...form, model:e.target.value})}
                    required
                    placeholder="Galaxy A55"
                  />
                </label>

                <label>
                  قیمت (تومان)
                  <input
                    type="number"
                    min="0"
                    value={form.price}
                    onChange={e => setForm({...form, price:e.target.value})}
                    placeholder="مثلاً 25000000"
                  />
                </label>

                <label>
                  رم
                  <input
                    value={form.ram}
                    onChange={e => setForm({...form, ram:e.target.value})}
                    placeholder="8GB"
                  />
                </label>

                <label>
                  حافظه داخلی
                  <input
                    value={form.storage}
                    onChange={e => setForm({...form, storage:e.target.value})}
                    placeholder="256GB"
                  />
                </label>

                <label>
                  نمایشگر
                  <input
                    value={form.display}
                    onChange={e => setForm({...form, display:e.target.value})}
                    placeholder="6.6 اینچ AMOLED"
                  />
                </label>

                <label className="admin-full">
                  پردازنده
                  <input
                    value={form.processor}
                    onChange={e => setForm({...form, processor:e.target.value})}
                    placeholder="Exynos 1480"
                  />
                </label>

                <label>
  دوربین اصلی
  <input
    value={form.main_camera}
    onChange={e => setForm({...form, main_camera:e.target.value})}
    placeholder="50 مگاپیکسل"
  />
</label>

<label>
  دوربین سلفی
  <input
    value={form.selfie_camera}
    onChange={e => setForm({...form, selfie_camera:e.target.value})}
    placeholder="32 مگاپیکسل"
  />
</label>

<label>
  ظرفیت باتری
  <input
    value={form.battery}
    onChange={e => setForm({...form, battery:e.target.value})}
    placeholder="5000 میلی‌آمپر"
  />
</label>

<label>
  سرعت شارژ
  <input
    value={form.charging}
    onChange={e => setForm({...form, charging:e.target.value})}
    placeholder="25 وات"
  />
</label>

<label>
  سیستم عامل
  <input
    value={form.operating_system}
    onChange={e => setForm({...form, operating_system:e.target.value})}
    placeholder="Android 15"
  />
</label>

<label>
  وزن گوشی
  <input
    value={form.weight}
    onChange={e => setForm({...form, weight:e.target.value})}
    placeholder="213 گرم"
  />
</label>

<label>
  سال معرفی
  <input
    value={form.release_year}
    onChange={e => setForm({...form, release_year:e.target.value})}
    placeholder="2025"
  />
</label>

                <label className="admin-full">
                  عکس گوشی
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={e => setImageFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              {adminMessage && (
                <p className="admin-message">{adminMessage}</p>
              )}

              <button className="admin-submit" disabled={saving}>
                {saving ? 'در حال ذخیره...' : editingId ? 'ذخیره تغییرات' : 'افزودن گوشی'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="admin-secondary"
                  onClick={resetForm}
                >
                  انصراف از ویرایش
                </button>
              )}
            </form>

            <div className="admin-phone-list">
              <h3>گوشی‌های ثبت‌شده ({phones.length})</h3>

              {phones.map(phone => (
                <div className="admin-phone-row" key={phone.id}>
                  <span>{phone.brand} {phone.model}</span>
                  <div>
                    <button onClick={() => startEdit(phone)}>ویرایش</button>
                    <button
                      className="delete-button"
                      onClick={() => handleDelete(phone.id)}
                    >حذف</button>
                  </div>
                </div>
              ))}
            </div>

            <button className="admin-secondary" onClick={handleLogout}>
              خروج از حساب مدیر
            </button>
          </div>
        </div>
      )}

      
{showCompare && (
  <div className="admin-overlay">
    <div className="compare-modal">
      <button
        className="admin-close"
        onClick={() => setShowCompare(false)}
      >
        ×
      </button>

      <h2>مقایسه گوشی‌ها</h2>
      <p>مشخصات گوشی‌های انتخاب‌شده را کنار هم ببین.</p>

      {/* افزودن گوشی جدید */}
      <div className="compare-add-section">
        <h3>+ افزودن گوشی به مقایسه</h3>

        <input
          type="text"
          className="compare-add-search"
          placeholder="نام برند یا مدل گوشی را جستجو کن..."
          value={compareSearch}
          onChange={e => setCompareSearch(e.target.value)}
        />

        <div className="compare-add-grid">
          {phones
            .filter(phone =>
              `${phone.brand} ${phone.model}`
                .toLowerCase()
                .includes(compareSearch.toLowerCase())
            )
            .filter(phone =>
              !comparePhones.some(p => p.id === phone.id)
            )
            .map(phone => (
              <div className="compare-add-card" key={phone.id}>
                {phone.image_url ? (
                  <img
                    src={phone.image_url}
                    alt={phone.model}
                  />
                ) : (
                  <span>📱</span>
                )}

                <div>
                  <strong>{phone.brand}</strong>
                  <small>{phone.model}</small>
                </div>

                <button
                  disabled={comparePhones.length >= 3}
                  onClick={() => {
                    if (comparePhones.length >= 3) return

                    setComparePhones(current => [...current, phone])
                    setCompareSearch('')
                  }}
                >
                  + افزودن
                </button>
              </div>
            ))}

          {phones.filter(phone =>
            `${phone.brand} ${phone.model}`
              .toLowerCase()
              .includes(compareSearch.toLowerCase()) &&
            !comparePhones.some(p => p.id === phone.id)
          ).length === 0 && (
            <p>گوشی دیگری برای افزودن پیدا نشد.</p>
          )}
        </div>

        {comparePhones.length >= 3 && (
          <p>حداکثر ۳ گوشی قابل مقایسه است.</p>
        )}
      </div>

      <div className="compare-table-wrapper">
        <table className="compare-table">
          <thead>
            <tr>
              <th>مشخصات</th>

              {comparePhones.map(phone => (
                <th key={phone.id}>
                  {phone.image_url && (
                    <img
                      src={phone.image_url}
                      alt={phone.model}
                    />
                  )}

                  <div>{phone.brand}</div>
                  <strong>{phone.model}</strong>

                  <button
                    onClick={() => toggleCompare(phone)}
                  >
                    حذف
                  </button>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {[
              ['قیمت', p => formatPrice(p.price)],
              ['برند', p => p.brand || '—'],
              ['مدل', p => p.model || '—'],
              ['رم', p => p.ram || '—'],
              ['حافظه داخلی', p => p.storage || '—'],
              ['نمایشگر', p => p.display || '—'],
              ['پردازنده', p => p.processor || '—'],
              ['دوربین اصلی', p => p.main_camera || '—'],
              ['دوربین سلفی', p => p.selfie_camera || '—'],
              ['ظرفیت باتری', p => p.battery || '—'],
              ['سرعت شارژ', p => p.charging || '—'],
              ['سیستم عامل', p => p.operating_system || '—'],
              ['وزن گوشی', p => p.weight || '—'],
              ['سال معرفی', p => p.release_year || '—']
            ].map(([label, getter]) => (
              <tr key={label}>
                <th>{label}</th>

                {comparePhones.map(phone => (
                  <td key={phone.id}>
                    {getter(phone)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        className="admin-submit"
        onClick={() => setShowCompare(false)}
      >
        بستن مقایسه
      </button>
    </div>
  </div>
)}


{selectedPhone && (
  <div className="admin-overlay detail-overlay">
    <div className="phone-detail">
      <button
        className="admin-close"
        onClick={() => setSelectedPhone(null)}
      >
        ×
      </button>

      <button
        className="detail-back"
        onClick={() => setSelectedPhone(null)}
      >
        ← بازگشت به گوشی‌ها
      </button>

      <div className="detail-content">
        <div className="detail-image">
          {selectedPhone.image_url ? (
            <img
              src={selectedPhone.image_url}
              alt={`${selectedPhone.brand} ${selectedPhone.model}`}
            />
          ) : (
            <div className="image-placeholder">
              <span>📱</span>
            </div>
          )}
        </div>

        <div className="detail-info">
          <span className="section-kicker">
            {selectedPhone.brand}
          </span>

          <h2>{selectedPhone.model}</h2>

          <div className="detail-price">
            <small>قیمت ثبت‌شده</small>
            <strong>{formatPrice(selectedPhone.price)}</strong>
          </div>

          <h3>مشخصات فنی</h3>


<div className="detail-specs">

  <div>
    <span>برند</span>
    <strong>{selectedPhone.brand || '—'}</strong>
  </div>

  <div>
    <span>مدل</span>
    <strong>{selectedPhone.model || '—'}</strong>
  </div>

  <div>
    <span>رم</span>
    <strong>{selectedPhone.ram || 'ثبت نشده'}</strong>
  </div>

  <div>
    <span>حافظه داخلی</span>
    <strong>{selectedPhone.storage || 'ثبت نشده'}</strong>
  </div>

  <div>
    <span>نمایشگر</span>
    <strong>{selectedPhone.display || 'ثبت نشده'}</strong>
  </div>

  <div>
    <span>پردازنده</span>
    <strong>{selectedPhone.processor || 'ثبت نشده'}</strong>
  </div>

  <div>
    <span>دوربین اصلی</span>
    <strong>{selectedPhone.main_camera || 'ثبت نشده'}</strong>
  </div>

  <div>
    <span>دوربین سلفی</span>
    <strong>{selectedPhone.selfie_camera || 'ثبت نشده'}</strong>
  </div>

  <div>
    <span>ظرفیت باتری</span>
    <strong>{selectedPhone.battery || 'ثبت نشده'}</strong>
  </div>

  <div>
    <span>سرعت شارژ</span>
    <strong>{selectedPhone.charging || 'ثبت نشده'}</strong>
  </div>

  <div>
    <span>سیستم عامل</span>
    <strong>{selectedPhone.operating_system || 'ثبت نشده'}</strong>
  </div>

  <div>
    <span>وزن</span>
    <strong>{selectedPhone.weight || 'ثبت نشده'}</strong>
  </div>

  <div>
    <span>سال معرفی</span>
    <strong>{selectedPhone.release_year || 'ثبت نشده'}</strong>
  </div>

</div>

          <button
            className="compare-button"
            onClick={() => toggleCompare(selectedPhone)}
          >
            {comparePhones.some(p => p.id === selectedPhone.id)
              ? '✓ انتخاب شده برای مقایسه'
              : '+ افزودن به مقایسه'}
          </button>
        </div>
      </div>
    </div>
  </div>
)}

    </main>
  )
}

export default App

