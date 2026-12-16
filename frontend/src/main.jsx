import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import './app.css';

// Render backend URL supplied through Vercel's VITE_API_URL environment variable.
// The empty fallback keeps local development working with the Vite /api proxy.
const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\\/+$/, '');

const api = async (url, options = {}) => {
  // Keep API paths such as /api/crops unchanged, but send them to Render in production.
  const endpoint = `${API_BASE_URL}${url.startsWith('/') ? url : `/${url}`}`;

  const response = await fetch(endpoint, options);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || `Request failed (${response.status}). Please try again.`);
  }

  return payload;
};
const query = values => new URLSearchParams(Object.entries(values).filter(([, v]) => v !== '' && v != null)).toString();
const CROP_PRIORITY = ['Rice', 'Wheat', 'Maize', 'Soyabean', 'Cotton(lint)', 'Sugarcane', 'Groundnut', 'Banana', 'Potato'];
const CROP_META = {
  Wheat: ['🌾', '#d69a18', '#fff4d6'], Rice: ['🌱', '#438c4c', '#eaf5e7'], Maize: ['🌽', '#d88725', '#fff0dc'],
  Soyabean: ['🫘', '#8a64a8', '#f2eafa'], 'Cotton(lint)': ['☁️', '#4d8db8', '#e8f4fb'],
  Sugarcane: ['🎋', '#438b61', '#e7f4e9'], Banana: ['🍌', '#c69b24', '#fff5d7'], Potato: ['🥔', '#a8794a', '#f6eee5'],
  Groundnut: ['🥜', '#ae7a35', '#f8eee0'], Jowar: ['🌾', '#b58b34', '#fbf3df'], Bajra: ['🌾', '#b58b34', '#fbf3df'],
  default: ['🌿', '#4d8c48', '#edf5e9']
};
const SEASON_META = {
  Kharif: ['🌧️', '#347d54', '#e8f4e9'], Rabi: ['❄️', '#397eb1', '#e9f3fb'],
  Summer: ['☀️', '#d28a22', '#fff3df'], Autumn: ['🍂', '#a87936', '#f8efe2'],
  Winter: ['🌫️', '#657f9b', '#edf1f6'], 'Whole Year': ['📅', '#63814b', '#eff4e9']
};
const cropMeta = crop => CROP_META[crop] || CROP_META.default;
const yieldUnit = crop => crop === 'Coconut' ? 'nuts/ha' : ['Cotton(lint)', 'Jute', 'Mesta'].includes(crop) ? 'bales/ha' : 't/ha';
const seasonMeta = season => SEASON_META[season] || SEASON_META['Whole Year'];
const fmt = value => Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 });

function useResource(url, fallback = []) {
  const [data, setData] = useState(fallback);
  const [loading, setLoading] = useState(Boolean(url));
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    if (!url) return () => { active = false; };
    setLoading(true); setError(''); setData(fallback);
    api(url).then(result => { if (active) setData(result); })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [url]);
  return { data, loading, error };
}

function Brand({ light = false }) {
  return <div className={`brand ${light ? 'brand-light' : ''}`}><span className="brand-mark">✦</span><span>AgriVision<span className="brand-x">-X</span><small>AI FOR A GREENER TOMORROW</small></span></div>;
}

function Header({ page, navigate }) {
  const links = [['Overview', 'Overview'], ['Platform', 'Crop Prediction'], ['Insights', 'Climate Insights'], ['About', 'About']];
  return <nav className="site-nav"><Brand /> <div className="nav-links">{links.map(([label, target]) => <button key={label} className={page === target ? 'active' : ''} onClick={() => navigate(target)}>{label}</button>)}</div><button className="nav-cta" onClick={() => navigate('Crop Prediction')}>Open Dashboard <span>↗</span></button></nav>;
}

function Hero({ navigate }) {
  return <>
    <section className="hero">
      <div className="hero-shade" />
      <div className="hero-content">
        <span className="eyebrow eyebrow-light"><i /> AGRICULTURAL INTELLIGENCE, REIMAGINED</span>
        <h1>See the future<br />of every <em>harvest.</em></h1>
        <p>Understand crop performance through machine learning, historical agricultural data and climate signals.</p>
        <div className="hero-actions"><button className="button button-lime" onClick={() => navigate('Crop Prediction')}>Explore the platform <span>→</span></button><button className="button button-glass" onClick={() => navigate('Historical Analytics')}>Explore insights</button></div>
        <div className="hero-footnote"><span>✳</span> Historical crop data <b>·</b> Climate-aware analysis <b>·</b> State-level insights</div>
      </div>
      <div className="hero-note"><span className="note-dot" /> DATA-LED AGRICULTURE <small>Smarter decisions start here</small></div>
    </section>
  </>;
}

function Overview({ navigate }) {
  const health = useResource('/api/health', {});
  const metrics = health.data || {};
  return <>
    <Hero navigate={navigate} />
    <section className="stat-strip">
      <div><strong>{fmt(metrics.records || 26214)}</strong><span>Historical observations</span></div>
      <div><strong>{(metrics.data_years || [1997, 2020]).join('–')}</strong><span>Model training data</span></div>
      <div><strong>State + season</strong><span>Regional crop analysis</span></div>
      <div><strong>ML-powered</strong><span>Yield estimation</span></div>
    </section>
    <section className="section intro-section">
      <div className="section-heading"><span className="eyebrow">FROM DATA TO DECISIONS</span><h2>Understand the forces<br />behind <em>every harvest.</em></h2><p>Explore historical patterns, compare growing regions and estimate crop yield using the project's trained machine-learning model.</p></div>
      <div className="feature-grid">
        <button className="feature-card feature-one" onClick={() => navigate('Crop Prediction')} style={{'--card-bg': "url('/AI-Powered Crop Yield Forecasting.png')"}}><span className="feature-symbol">↗</span><div><small>01 / PREDICTION</small><h3>Crop yield forecasting</h3><p>Estimate yield for supported crop, season and state combinations.</p><b>Explore prediction <span>→</span></b></div></button>
        <button className="feature-card feature-two" onClick={() => navigate('Climate Insights')} style={{'--card-bg': "url('/Climate-Smart Farming at Sunset.png')"}}><span className="feature-symbol">☁</span><div><small>02 / CLIMATE</small><h3>Climate intelligence</h3><p>Review rainfall patterns alongside agricultural performance.</p><b>Explore climate data <span>→</span></b></div></button>
        <button className="feature-card feature-three" onClick={() => navigate('Historical Analytics')} style={{'--card-bg': "url('/Futuristic Precision Farming Analytics.png')"}}><span className="feature-symbol">⌁</span><div><small>03 / REGIONAL</small><h3>Regional crop analysis</h3><p>Compare state-wise and seasonal historical yield trends.</p><b>Explore analytics <span>→</span></b></div></button>
      </div>
    </section>
    <section className="platform-band"><div><span className="eyebrow eyebrow-light">THE AGRIVISION-X PLATFORM</span><h2>Grounded in data.<br /><em>Built for better decisions.</em></h2><p>Move from scattered agricultural records to a clearer view of crop and climate patterns.</p></div><button className="button button-lime" onClick={() => navigate('Crop Prediction')}>Open crop prediction <span>→</span></button></section>
  </>;
}

function IndiaMap({ geo, rows, mode, selectedState, onSelect, selectedCrop, loading }) {
  const geometry = useMemo(() => {
    if (!geo?.features?.length) return [];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const getPolygons = g => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    geo.features.forEach(feature => getPolygons(feature.geometry).forEach(poly => poly.forEach(ring => ring.forEach(([x, y]) => {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }))));
    const pad = 18, width = 480, height = 500;
    const scale = Math.min((width - pad * 2) / (maxX - minX), (height - pad * 2) / (maxY - minY));
    const mapX = x => pad + (x - minX) * scale + (width - ((maxX - minX) * scale + pad * 2)) / 2;
    const mapY = y => height - pad - (y - minY) * scale - (height - ((maxY - minY) * scale + pad * 2)) / 2;
    return geo.features.map((feature, index) => {
      const polys = getPolygons(feature.geometry);
      const d = polys.map(poly => poly.map(ring => ring.map(([x, y], i) => `${i ? 'L' : 'M'}${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`).join(' ') + ' Z').join(' ')).join(' ');
      return { id: index, name: feature.properties.NAME_1, d };
    });
  }, [geo]);

  const values = rows.map(row => Number(mode === 'yield' ? row.yield_ : row.area)).filter(Number.isFinite).sort((a, b) => a - b);
  const low = values.length ? values[Math.floor((values.length - 1) / 3)] : 0;
  const high = values.length ? values[Math.floor((values.length - 1) * 2 / 3)] : 0;
  const rowByState = useMemo(() => Object.fromEntries(rows.map(row => [row.State, row])), [rows]);
  const normalize = name => ({ 'Orissa': 'Odisha', 'Uttaranchal': 'Uttarakhand', 'NCT of Delhi': 'Delhi', 'Jammu & Kashmir': 'Jammu and Kashmir' }[name] || name);
  const getColor = name => {
    const row = rowByState[normalize(name)];
    if (!row) return '#e7e9df';
    const value = Number(mode === 'yield' ? row.yield_ : row.area);
    if (!Number.isFinite(value)) return '#e7e9df';
    if (values.length < 3 || high === low) return '#83b85e';
    if (value >= high) return '#245d36';
    if (value >= low) return '#83b85e';
    return '#e6c86d';
  };
  return <div className="map-frame">
    <div className="map-topline"><div><span className="map-pin">⌖</span><div><b>Crop footprint across India</b><small>{selectedCrop} · historical observations, 2016–2020</small></div></div><span className="map-live"><i /> {loading ? 'UPDATING' : 'DATA VIEW'}</span></div>
    <div className="map-body"><svg className="india-map" viewBox="0 0 480 500" role="img" aria-label={`India state map showing ${selectedCrop} ${mode === 'yield' ? 'median yield' : 'cultivated area'}`}>
      {geometry.map(shape => <path key={shape.id} d={shape.d} fill={getColor(shape.name)} className={normalize(shape.name) === selectedState ? 'state-shape selected' : 'state-shape'} onClick={() => onSelect(normalize(shape.name))} tabIndex="0" role="button" aria-label={shape.name} onKeyDown={event => { if (event.key === 'Enter') onSelect(normalize(shape.name)); }}><title>{normalize(shape.name)} · {rowByState[normalize(shape.name)] ? (mode === 'yield' ? `${rowByState[normalize(shape.name)].yield_} yield` : `${fmt(rowByState[normalize(shape.name)].area)} ha median area`) : 'No matching records'}</title></path>)}
    </svg><div className="map-legend"><b>{mode === 'yield' ? 'Median yield' : 'Median cultivated area'}</b><span><i className="legend-high" /> Higher</span><span><i className="legend-mid" /> Mid-range</span><span><i className="legend-low" /> Lower</span><span><i className="legend-none" /> No data</span><small>Colours use relative thirds within this crop and season selection.</small></div></div>
  </div>;
}

function Prediction() {
  const cropResource = useResource('/api/crops');
  const crops = cropResource.data;
  const [form, setForm] = useState({ crop: 'Rice', season: 'Kharif', state: 'Maharashtra', area: '1200', rainfall: '1200' });
  const seasonResource = useResource(crops.length ? `/api/seasons?${query({ crop: form.crop })}` : '');
  const stateResource = useResource(crops.length ? `/api/states?${query({ crop: form.crop, season: form.season })}` : '');
  const distribution = useResource(crops.length ? `/api/crop-distribution?${query({ crop: form.crop, season: form.season })}` : '');
  const [geo, setGeo] = useState(null);
  const [mapMode, setMapMode] = useState('yield');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cropSearch, setCropSearch] = useState('');

  useEffect(() => { fetch('/india.geojson').then(r => { if (!r.ok) throw new Error('Map data unavailable'); return r.json(); }).then(setGeo).catch(() => setError('The India map could not be loaded. Prediction is still available.')); }, []);
  useEffect(() => {
    if (seasonResource.data.length && !seasonResource.data.includes(form.season)) setForm(current => ({ ...current, season: seasonResource.data[0] }));
  }, [seasonResource.data]);
  useEffect(() => {
    if (stateResource.data.length && !stateResource.data.includes(form.state)) setForm(current => ({ ...current, state: stateResource.data[0] }));
  }, [stateResource.data]);
  const update = changes => { setForm(current => ({ ...current, ...changes })); setResult(null); setError(''); };
  const selectedMeta = cropMeta(form.crop);
  const selectedSeason = seasonMeta(form.season);
  const currentStateRow = distribution.data.find(row => row.State === form.state);
  const availableCrops = crops.filter(crop => crop.toLowerCase().includes(cropSearch.toLowerCase())).sort((a, b) => { const ai = CROP_PRIORITY.indexOf(a), bi = CROP_PRIORITY.indexOf(b); return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi) || a.localeCompare(b); });

  const predict = async event => {
    event.preventDefault(); setBusy(true); setError(''); setResult(null);
    try {
      const payload = await api('/api/predict', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      setResult(payload);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return <main className="app-page">
    <div className="page-heading"><div><span className="eyebrow">AGRIVISION-X / PLATFORM</span><h1>Crop yield <em>prediction.</em></h1><p>Explore crop patterns across India, set your conditions and generate a model-based yield estimate.</p></div><div className="model-chip"><span /> XGBOOST MODEL <small>Historical training data · 1997–2020</small></div></div>
    <div className="prediction-layout">
      <section className="panel input-panel">
        <div className="panel-title"><span className="title-icon">✳</span><div><h2>Set your conditions</h2><p>Choose a crop and growing region to begin.</p></div><span className="step-tag">01 / INPUT</span></div>
        <form onSubmit={predict}>
          <div className="field-block"><div className="field-label"><span>01</span><b>Select crop</b><small>{crops.length} supported crops</small></div>
            <input className="crop-search" value={cropSearch} onChange={e => setCropSearch(e.target.value)} placeholder="Search crops…" aria-label="Search crops" />
            <div className="crop-picker">{availableCrops.map(crop => { const meta = cropMeta(crop); return <button type="button" key={crop} onClick={() => update({ crop })} className={`crop-option ${form.crop === crop ? 'selected' : ''}`} style={{ '--crop-color': meta[1], '--crop-tint': meta[2] }}><span>{meta[0]}</span><b>{crop}</b>{form.crop === crop && <i>✓</i>}</button>; })}</div>
          </div>
          <div className="field-grid">
            <label className="field"><span className="field-label"><span>02</span><b>Growing season</b></span><div className="season-picker">{seasonResource.data.map(season => { const meta = seasonMeta(season); return <button type="button" key={season} className={form.season === season ? 'selected' : ''} style={{ '--season-color': meta[1], '--season-tint': meta[2] }} onClick={() => update({ season })}><span>{meta[0]}</span>{season}</button>; })}</div></label>
            <label className="field"><span className="field-label"><span>03</span><b>State / region</b></span><select value={form.state} onChange={e => update({ state: e.target.value })}>{stateResource.data.map(state => <option key={state} value={state}>{state}</option>)}</select></label>
            <label className="field"><span className="field-label"><span>04</span><b>Annual rainfall</b><small>mm</small></span><div className="input-with-unit"><span>☂</span><input type="number" min="0" max="12000" step="0.1" value={form.rainfall} onChange={e => update({ rainfall: e.target.value })} required /><small>mm</small></div></label>
            <label className="field"><span className="field-label"><span>05</span><b>Cultivated area</b><small>hectares</small></span><div className="input-with-unit"><span>▤</span><input type="number" min="0.01" step="0.01" value={form.area} onChange={e => update({ area: e.target.value })} required /><small>ha</small></div></label>
          </div>
          <button className="button button-dark predict-button" disabled={busy || !crops.length || !stateResource.data.length || !seasonResource.data.length}>{busy ? <><span className="spinner" /> Running prediction…</> : <>Generate yield estimate <span>→</span></>}</button>
          {error && <div className="error-message" role="alert">{error}</div>}
          <p className="form-note">The model uses crop, season, state, area, rainfall and a 2020 reference year. Estimates are based on the available training data.</p>
        </form>
      </section>

      <section className="panel map-panel">
        <div className="panel-title map-panel-title"><div><span className="eyebrow">REGIONAL INTELLIGENCE</span><h2>Where does it grow?</h2><p>Explore historical {form.crop} records by state.</p></div><span className="map-crop-tag" style={{ '--crop-color': selectedMeta[1], '--crop-tint': selectedMeta[2] }}><span>{selectedMeta[0]}</span>{form.crop}</span></div>
        <div className="map-tabs"><button className={mapMode === 'yield' ? 'active' : ''} onClick={() => setMapMode('yield')}>Yield pattern</button><button className={mapMode === 'area' ? 'active' : ''} onClick={() => setMapMode('area')}>Cultivated area</button></div>
        <IndiaMap geo={geo} rows={distribution.data} mode={mapMode} selectedState={form.state} selectedCrop={form.crop} onSelect={state => { if (stateResource.data.includes(state)) update({ state }); }} loading={distribution.loading} />
        <div className="selected-region"><span className="region-pin">⌖</span><div><small>SELECTED REGION</small><b>{form.state}</b><span>{currentStateRow ? `${currentStateRow.observations} historical observations · 2016–2020` : 'No matching historical records for this selection'}</span></div><span className="region-action">{currentStateRow ? 'On map' : 'No data'}</span></div>
        {currentStateRow && <div className="regional-stats"><div><small>Median yield</small><b>{fmt(currentStateRow.yield_)} <i>{yieldUnit(form.crop)}</i></b></div><div><small>Median cultivated area</small><b>{fmt(currentStateRow.area)} <i>ha</i></b></div><div><small>Mean rainfall</small><b>{fmt(currentStateRow.rain)} <i>mm</i></b></div></div>}
      </section>
    </div>

    <section className="result-section">
      <div className="result-heading"><div><span className="eyebrow">MODEL OUTPUT</span><h2>Your prediction <em>summary.</em></h2></div><span className="step-tag">02 / RESULTS</span></div>
      {!result ? <div className="result-empty"><div className="empty-symbol">↗</div><div><b>Your yield estimate will appear here.</b><p>Select your crop, season, region and conditions, then generate a prediction to see the model output and historical comparison.</p></div><span className="empty-state-label">AWAITING INPUT</span></div> : <div className="result-grid">
        <div className="yield-result"><span className="result-status"><i /> PREDICTION COMPLETE</span><div className="yield-number">{fmt(result.prediction)} <small>{result.unit}</small></div><p>Estimated yield for {form.crop}</p><div className="yield-context">{form.state} <span>·</span> {form.season} <span>·</span> {fmt(Number(form.rainfall))} mm rainfall</div></div>
        <div className="result-chart panel"><div className="chart-heading"><div><h3>Historical yield trend</h3><p>Median yield by year for this selection</p></div><span className="chart-legend"><i /> Historical</span></div><ResponsiveContainer width="100%" height={220}><LineChart data={result.trend} margin={{ top: 12, right: 14, left: 0, bottom: 0 }}><CartesianGrid stroke="#e8ecdf" strokeDasharray="3 4" vertical={false} /><XAxis dataKey="year" tick={{ fill: '#778273', fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: '#778273', fontSize: 11 }} axisLine={false} tickLine={false} width={42} /><Tooltip formatter={value => [`${fmt(value)} ${result.unit}`, 'Historical median']} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8dc' }} /><Line type="monotone" dataKey="yield_" stroke="#4f934a" strokeWidth={3} dot={{ r: 3, fill: '#4f934a' }} activeDot={{ r: 6 }} /></LineChart></ResponsiveContainer></div>
        <div className="comparison-card panel"><span className="eyebrow">HISTORICAL COMPARISON</span><strong>{fmt(result.historical_median)} <small>{result.unit}</small></strong><p>Recent historical median (2016–2020 where available)</p>{result.difference_percent != null && <div className="comparison-delta">{result.difference_percent > 0 ? '+' : ''}{result.difference_percent}% <span>vs. historical median</span></div>}</div>
        <p className="model-disclaimer">{result.note} Model: {result.model}. This estimate is not a guaranteed outcome or agronomic recommendation.</p>
      </div>}
    </section>
  </main>;
}

function Analytics({ climate = false }) {
  const cropsResource = useResource('/api/crops');
  const [crop, setCrop] = useState('Rice');
  const [group, setGroup] = useState('year');
  const url = `/api/historical-data?${query({ by: group, crop: group === 'crop' ? '' : crop })}`;
  const resource = useResource(url);
  const metric = climate ? 'rain' : 'yield_';
  const title = climate ? 'Climate patterns' : 'Historical yield';
  return <main className="app-page analytics-page"><div className="page-heading"><div><span className="eyebrow">AGRIVISION-X / INSIGHTS</span><h1>{title} <em>explorer.</em></h1><p>{climate ? 'Explore annual rainfall patterns in the historical agricultural dataset.' : 'Compare crop performance across years, states and seasons.'}</p></div></div>
    <section className="panel analytics-panel"><div className="analytics-controls"><div><span className="eyebrow">DATA EXPLORER</span><h2>{climate ? 'Rainfall by selected grouping' : 'Median yield by selected grouping'}</h2></div><div className="analytics-filters"><select value={crop} onChange={e => setCrop(e.target.value)} disabled={group === 'crop'}>{cropsResource.data.map(item => <option key={item}>{item}</option>)}</select><div className="segmented">{['year', 'state', 'season', 'crop'].map(value => <button key={value} className={group === value ? 'active' : ''} onClick={() => setGroup(value)}>{value}</button>)}</div></div></div>
      {resource.error ? <p className="error-message">{resource.error}</p> : resource.loading ? <div className="chart-loading">Loading historical data…</div> : resource.data.length ? <ResponsiveContainer width="100%" height={390}>{group === 'year' ? <AreaChart data={resource.data} margin={{ top: 16, right: 20, left: 4, bottom: 8 }}><defs><linearGradient id="greenArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6da75a" stopOpacity={0.28} /><stop offset="100%" stopColor="#6da75a" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid stroke="#e8ecdf" strokeDasharray="3 4" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11, fill: '#748071' }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11, fill: '#748071' }} axisLine={false} tickLine={false} /><Tooltip formatter={v => [fmt(v), climate ? 'Mean rainfall (mm)' : 'Median yield']} /><Area type="monotone" dataKey={metric} stroke="#397a3f" strokeWidth={3} fill="url(#greenArea)" /></AreaChart> : <BarChart data={resource.data} margin={{ top: 12, right: 12, left: 4, bottom: 36 }}><CartesianGrid stroke="#e8ecdf" strokeDasharray="3 4" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 10, fill: '#748071' }} angle={group === 'state' || group === 'crop' ? -28 : 0} textAnchor={group === 'state' || group === 'crop' ? 'end' : 'middle'} interval={0} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11, fill: '#748071' }} axisLine={false} tickLine={false} /><Tooltip formatter={v => [fmt(v), climate ? 'Mean rainfall (mm)' : 'Median yield']} /><Bar dataKey={metric} fill="#5d9a4c" radius={[5, 5, 0, 0]}>{resource.data.map((item, index) => <Cell key={index} fill={['#275c35', '#4b8744', '#80ae5c', '#c4a64d'][index % 4]} />)}</Bar></BarChart>}</ResponsiveContainer> : <div className="chart-loading">No records available for this selection.</div>}
      <p className="data-footnote">Source: AgriVision-X historical dataset, 1997–2020. Yield is reported in crop-specific units; avoid direct comparisons between crops with different units.</p>
    </section>
  </main>;
}

function About() {
  const health = useResource('/api/health', {});
  const metrics = health.data?.metrics || {};
  return <main className="app-page about-page"><div className="page-heading"><div><span className="eyebrow">AGRIVISION-X / ABOUT</span><h1>Data with a <em>purpose.</em></h1><p>An academic machine-learning project exploring crop yield estimation using historical agricultural and climate information.</p></div></div>
    <div className="about-grid"><section className="panel"><span className="eyebrow">HOW IT WORKS</span><h2>From historical records to a yield estimate.</h2><ol className="steps"><li><b>01</b><div><strong>Choose the conditions</strong><p>Select a crop, season and state, then provide area and annual rainfall.</p></div></li><li><b>02</b><div><strong>Run the trained model</strong><p>The Python API applies the training feature schema and executes the saved XGBoost regressor.</p></div></li><li><b>03</b><div><strong>Explore the context</strong><p>Compare the estimate with the available historical median and yield trend.</p></div></li></ol></section><section className="panel methodology"><span className="eyebrow">MODEL METHODOLOGY</span><h2>Transparent by design.</h2><div><small>ALGORITHM</small><b>XGBoost Regressor</b></div><div><small>FEATURES</small><b>Crop · Season · State · Year · Area · Rainfall</b></div><div><small>TRAINING WINDOW</small><b>1997–2020</b></div><div><small>VALIDATION SPLIT</small><b>{metrics.split || 'Train through 2017 · Test 2018–2020'}</b></div><p>2021–2024 observations are excluded from the current model because the source project identifies those later rows as trend-generated. Review the dataset provenance before using the system for operational decisions.</p></section></div>
  </main>;
}

function Footer({ navigate }) {
  return <footer className="site-footer"><div className="footer-top"><Brand light /><p>AI-informed perspectives for a more resilient agricultural future.</p><button className="button button-lime" onClick={() => navigate('Crop Prediction')}>Explore the platform →</button></div><div className="footer-bottom"><span>© 2026 AgriVision-X · Academic ML project</span><span>Historical data · Regional insights · Crop yield estimation</span></div></footer>;
}

function App() {
  const [page, setPage] = useState('Overview');
  const navigate = target => { setPage(target); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  return <div className="app-shell"><Header page={page} navigate={navigate} />{page === 'Overview' && <Overview navigate={navigate} />}{page === 'Crop Prediction' && <Prediction key="prediction" />}{page === 'Climate Insights' && <Analytics climate key="climate" />}{page === 'Historical Analytics' && <Analytics key="history" />}{page === 'About' && <About />}<Footer navigate={navigate} /></div>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
