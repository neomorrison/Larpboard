import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { toBlob, toPng } from 'html-to-image';
import { Copy, Download, Maximize2, RotateCcw, Save, Trash2, Upload, FileDown, Dice5 } from 'lucide-react';
import { TEMPLATES } from './templates';
import { Editor } from './editor/Editor';
import type { Cfg } from './templates/types';

const KEY = 'larpboard:v1';

function load<T>(k: string, fb: T): T {
  try {
    const v = localStorage.getItem(`${KEY}:${k}`);
    return v ? (JSON.parse(v) as T) : fb;
  } catch {
    return fb;
  }
}
function store(k: string, v: unknown) {
  try {
    localStorage.setItem(`${KEY}:${k}`, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
}

interface Preset { id: string; name: string; tid: string; cfg: Cfg }

export default function App() {
  // ?t=<template-id> opens a template directly (used by README links)
  const [tid, setTid] = useState<string>(() => {
    const q = new URLSearchParams(window.location.search).get('t');
    return q && TEMPLATES.some((t) => t.id === q) ? q : load('tid', TEMPLATES[0].id);
  });
  const [configs, setConfigs] = useState<Record<string, Cfg>>(() => migrate(load('configs', {})));
  const [presets, setPresets] = useState<Preset[]>(() => load('presets', []));
  const [fit, setFit] = useState(true);
  const [pixelRatio, setPixelRatio] = useState(2);
  const [toast, setToast] = useState('');
  const def = TEMPLATES.find((t) => t.id === tid) ?? TEMPLATES[0];
  const cfg: Cfg = { ...def.defaults, ...configs[def.id] };

  useEffect(() => store('tid', tid), [tid]);
  useEffect(() => store('configs', configs), [configs]);
  useEffect(() => store('presets', presets), [presets]);

  const set = (k: string, v: unknown) => setConfigs((p) => ({ ...p, [def.id]: { ...cfg, [k]: v } }));
  const replace = (c: Cfg) => setConfigs((p) => ({ ...p, [def.id]: c }));

  const flash = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(''), 1800);
  };

  // stage sizing
  const stageRef = useRef<HTMLDivElement>(null);
  const nodeRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 1, h: 1, sw: 1, sh: 1 });
  useLayoutEffect(() => {
    const measure = () => {
      const n = nodeRef.current, s = stageRef.current;
      if (!n || !s) return;
      setBox({ w: n.offsetWidth, h: n.offsetHeight, sw: s.clientWidth - 64, sh: s.clientHeight - 64 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (nodeRef.current) ro.observe(nodeRef.current);
    if (stageRef.current) ro.observe(stageRef.current);
    return () => ro.disconnect();
  }, [tid]);
  const scale = fit ? Math.min(1, box.sw / box.w, box.sh / box.h) : 1;

  const capture = async () => {
    const node = nodeRef.current!.firstElementChild as HTMLElement;
    return { node, opts: { pixelRatio, cacheBust: true, width: node.offsetWidth, height: node.offsetHeight } };
  };

  const download = async () => {
    try {
      const { node, opts } = await capture();
      const url = await toPng(node, opts);
      const a = document.createElement('a');
      a.href = url;
      a.download = `larpboard-${def.id}-${Date.now()}.png`;
      a.click();
      flash('PNG downloaded');
    } catch (e) {
      console.error(e);
      flash('Export failed, see console');
    }
  };

  const copy = async () => {
    try {
      const { node, opts } = await capture();
      const blob = await toBlob(node, opts);
      if (!blob) throw new Error('no blob');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      flash('Copied to clipboard');
    } catch (e) {
      console.error(e);
      flash('Copy failed, try Download');
    }
  };

  const savePreset = () => {
    const name = window.prompt('Preset name', `${def.name} ${presets.filter((p) => p.tid === def.id).length + 1}`);
    if (!name) return;
    setPresets((p) => [...p, { id: String(Date.now()), name, tid: def.id, cfg }]);
    flash('Preset saved');
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ template: def.id, config: cfg }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `larpboard-${def.id}.json`;
    a.click();
  };

  const fileRef = useRef<HTMLInputElement>(null);
  const importJson = async (f: File) => {
    try {
      const j = JSON.parse(await f.text());
      const t = TEMPLATES.find((x) => x.id === j.template);
      if (!t) throw new Error('unknown template');
      setConfigs((p) => ({ ...p, [t.id]: { ...t.defaults, ...j.config } }));
      setTid(t.id);
      flash('Imported');
    } catch {
      flash('Not a Larpboard JSON file');
    }
  };

  const groups = Array.from(new Set(TEMPLATES.map((t) => t.group)));
  const mine = presets.filter((p) => p.tid === def.id);

  return (
    <div className="app">
      <aside className="nav">
        <div className="brand">
          <div className="brand-mark">L</div>
          <div>
            <div className="brand-name">Larpboard</div>
            <div className="brand-sub">screenshot studio</div>
          </div>
        </div>
        {groups.map((g) => (
          <div key={g} className="nav-group">
            <div className="nav-head">{g}</div>
            {TEMPLATES.filter((t) => t.group === g).map((t) => (
              <button key={t.id} className={'nav-item' + (t.id === def.id ? ' on' : '')} onClick={() => setTid(t.id)}>
                <span>{t.name}</span>
                <small>{t.description}</small>
              </button>
            ))}
          </div>
        ))}
      </aside>

      <section className="panel">
        <div className="panel-head">
          <div className="panel-title">{def.name}</div>
          <div className="panel-actions">
            <button title="New random data" onClick={() => set('seed', Math.floor(Math.random() * 99999))}><Dice5 size={15} /></button>
            <button title="Reset to defaults" onClick={() => replace({ ...def.defaults })}><RotateCcw size={15} /></button>
          </div>
        </div>
        <div className="presets">
          <select
            value=""
            onChange={(e) => {
              const p = presets.find((x) => x.id === e.target.value);
              if (p) replace({ ...def.defaults, ...p.cfg });
            }}
          >
            <option value="">{mine.length ? 'Load preset…' : 'No saved presets'}</option>
            {mine.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button title="Save preset" onClick={savePreset}><Save size={15} /></button>
          {mine.length > 0 && (
            <button
              title="Delete a preset"
              onClick={() => {
                const name = window.prompt(`Delete which preset?\n${mine.map((p) => p.name).join('\n')}`);
                if (name) setPresets((ps) => ps.filter((p) => !(p.tid === def.id && p.name === name)));
              }}
            >
              <Trash2 size={15} />
            </button>
          )}
          <button title="Export JSON" onClick={exportJson}><FileDown size={15} /></button>
          <button title="Import JSON" onClick={() => fileRef.current?.click()}><Upload size={15} /></button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
        </div>
        <div className="panel-body">
          <Editor fields={def.fields} cfg={cfg} set={set} />
        </div>
      </section>

      <main className="stage-wrap">
        <div className="toolbar">
          <div className="tb-left">
            <span className="tb-size">{box.w} × {box.h}px</span>
            <button className={fit ? 'on' : ''} onClick={() => setFit(!fit)}>
              <Maximize2 size={14} /> {fit ? `Fit ${Math.round(scale * 100)}%` : '100%'}
            </button>
          </div>
          <div className="tb-right">
            <select value={pixelRatio} onChange={(e) => setPixelRatio(Number(e.target.value))}>
              <option value={1}>1× export</option>
              <option value={2}>2× export</option>
              <option value={3}>3× export</option>
            </select>
            <button onClick={copy}><Copy size={14} /> Copy</button>
            <button className="primary" onClick={download}><Download size={14} /> Download PNG</button>
          </div>
        </div>
        <div className="stage" ref={stageRef}>
          <div className="stage-inner" style={{ width: box.w * scale, height: box.h * scale }}>
            <div ref={nodeRef} className="capture" style={{ transform: `scale(${scale})` }}>
              <def.Component c={cfg} />
            </div>
          </div>
        </div>
        {toast && <div className="toast">{toast}</div>}
      </main>
    </div>
  );
}

/** Moves settings saved by older versions onto the current defaults where those changed. */
function migrate(configs: Record<string, Cfg>): Record<string, Cfg> {
  const out = { ...configs };
  const live = out['shopify-live'];
  if (live && live.focusLon === -60) out['shopify-live'] = { ...live, focusLon: -90 };
  const mob = out['shopify-mobile'];
  if (mob && !('appearance' in mob)) {
    out['shopify-mobile'] = { ...mob, wallpaper: 'sky-dark', stackMore: 0 };
  }
  const m2 = out['shopify-mobile'];
  if (m2 && m2.wallpaper === 'liquid' && m2.iconStyle === 'white') out['shopify-mobile'] = { ...m2, wallpaper: 'sky-dark', iconStyle: 'logo' };
  const m3 = out['shopify-mobile'];
  if (m3 && m3.notifTitle === '{store}' && !('weather' in m3))
    out['shopify-mobile'] = { ...m3, notifTitle: 'Order #{order}', notifBody: '{amount}, {items} from {channel} • {store}', carrier: 'VZW Wi-Fi', silent: true, island: true, weather: true, weatherTemp: '56°', weatherCond: 'Cloudy', weatherHL: 'H:72° L:53°' };
  return out;
}
