/* Only does something inside the Android app. There, the phone itself handles reminders, vibration, saving and sharing. */
const APP = window.MNTLApp && typeof MNTLApp.version === 'function' ? {
  perm: () => MNTLApp.perm(),
  ask: () => new Promise(ok => { window.__perm = () => ok(MNTLApp.perm()); MNTLApp.ask(); }),
  rem: o => MNTLApp.rem(JSON.stringify(o)),
  note: (title, body) => MNTLApp.note(title, body),
  settings: () => MNTLApp.settings(),
  buzz: p => MNTLApp.buzz([].concat(p).join()),
  bar: (top, bottom) => MNTLApp.bar(top, bottom),
  ...(typeof MNTLApp.widget === 'function' ? { /* 1.2 and later */
    keepState: s => MNTLApp.keepState(s), state: () => MNTLApp.state(),
    widget: o => MNTLApp.widget(JSON.stringify(o)), widgets: () => MNTLApp.widgets(), pin: () => MNTLApp.pin(), folder: () => MNTLApp.folder(), forget: () => MNTLApp.forget(),
    pickFolder: () => new Promise(ok => { window.__folder = ok; MNTLApp.pickFolder(); }),
    keep: (name, text) => new Promise(ok => { window.__kept = v => ok(!!v); for (let i = 0, n = 5e5; i < text.length || !i; i += n) MNTLApp.keep(name, text.slice(i, i + n), i === 0, i + n >= text.length); })
  } : {}),
  save: async (name, blob, type, share) => {
    const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(blob); });
    return new Promise(ok => { window.__saved = v => ok(!!v); MNTLApp.save(name, type, b64, !!share); });
  }
} : null;
