import { Dice5, ImagePlus, X } from 'lucide-react';
import type { Cfg, Field } from '../templates/types';

export function Editor({ fields, cfg, set }: { fields: Field[]; cfg: Cfg; set: (k: string, v: unknown) => void }) {
  return (
    <div className="ed">
      {fields.map((f, i) => {
        if (f.when && !f.when(cfg)) return null;
        if (f.type === 'section') return <div key={i} className="ed-section">{f.label}</div>;
        const v = cfg[f.key];
        let input: JSX.Element;
        switch (f.type) {
          case 'text':
            input = <input value={v ?? ''} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} />;
            break;
          case 'number':
            input = (
              <div className="ed-num">
                <input
                  type="number"
                  step={f.step ?? 'any'}
                  value={v ?? ''}
                  onChange={(e) => set(f.key, e.target.value === '' ? '' : Number(e.target.value))}
                />
                {f.suffix && <span>{f.suffix}</span>}
              </div>
            );
            break;
          case 'date':
            input = <input type="date" value={v ?? ''} onChange={(e) => set(f.key, e.target.value)} />;
            break;
          case 'select':
            input = (
              <select value={v} onChange={(e) => set(f.key, e.target.value)}>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            );
            break;
          case 'toggle':
            return (
              <label key={i} className="ed-toggle">
                <input type="checkbox" checked={!!v} onChange={(e) => set(f.key, e.target.checked)} />
                <span className="ed-switch" />
                {f.label}
              </label>
            );
          case 'color':
            input = (
              <div className="ed-color">
                <input type="color" value={v} onChange={(e) => set(f.key, e.target.value)} />
                <input value={v} onChange={(e) => set(f.key, e.target.value)} />
              </div>
            );
            break;
          case 'range':
            input = (
              <div className="ed-range">
                <input type="range" min={f.min} max={f.max} step={f.step} value={v} onChange={(e) => set(f.key, Number(e.target.value))} />
                <span>{Number(v).toFixed(2)}</span>
              </div>
            );
            break;
          case 'rows':
            input = (
              <>
                <textarea rows={f.rows ?? 5} value={v ?? ''} spellCheck={false} onChange={(e) => set(f.key, e.target.value)} />
                {f.hint && <div className="ed-hint">{f.hint}</div>}
              </>
            );
            break;
          case 'image':
            input = (
              <>
                <div className="ed-image">
                  {v ? <img src={v} alt="" /> : <span className="ed-imgempty"><ImagePlus size={16} /></span>}
                  <span className="ed-imgbtn">
                    {v ? 'Replace' : 'Upload'}
                    <input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) readImage(file, f.maxW ?? 1206, f.maxH ?? 2622).then((url) => set(f.key, url)); e.target.value = ''; }} />
                  </span>
                  {v && <button title="Remove" onClick={(e) => { e.preventDefault(); set(f.key, ''); }}><X size={14} /></button>}
                </div>
                {f.hint && <div className="ed-hint">{f.hint}</div>}
              </>
            );
            break;
          case 'seed':
            input = (
              <div className="ed-seed">
                <input type="number" value={v ?? 1} onChange={(e) => set(f.key, Number(e.target.value))} />
                <button title="Shuffle" onClick={() => set(f.key, Math.floor(Math.random() * 99999))}>
                  <Dice5 size={15} />
                </button>
              </div>
            );
            break;
        }
        return (
          <label key={i} className="ed-field">
            <span className="ed-label">{f.label}</span>
            {input}
          </label>
        );
      })}
    </div>
  );
}

/** Reads an image file, scales it down to fit maxW x maxH and returns a JPEG data URL (keeps localStorage small). */
function readImage(file: File, maxW: number, maxH: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxW / img.width, maxH / img.height);
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k);
      cv.height = Math.round(img.height * k);
      cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(img.src);
      resolve(cv.toDataURL('image/jpeg', 0.9));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
