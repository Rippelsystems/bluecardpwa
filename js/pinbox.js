// ═══════════════════════════════════════════════════════════════════════════
// js/pinbox.js — the box a PIN is typed into   (v1.0, 10 Dec 2026)
//
// Gerhard 10/12/2026: the Admin PIN and the supervisor PIN were typed into the
// browser's own pop-up, which shows every character — and people stand next to
// him at the tablet when he types it. This is the tablet's own box instead:
//   • what is typed shows as dots;
//   • the 👁 button shows the PIN while you need to see it, and hides it again
//     when tapped a second time;
//   • OK (or Enter) gives the PIN to the page, Cancel (or Esc) gives nothing —
//     exactly what the old pop-up gave, so nothing after it changes.
//
// ONLY HOW THE PIN IS TYPED CHANGES. Which PIN is asked for, where it is
// checked and what happens after it are all as they were — every page still
// does its own check. The PIN is not stored, logged or sent anywhere by this
// file.
//
// USED BY (each falls back to the old pop-up if this file did not load):
//   js/app.js       trolley / position change, supervisor override, Cancel Card
//   js/rearassy.js  Admin change on a rear assembly
//   js/sightpick.js sight typed by hand
//   js/fatpdi.js, js/fatpdicust.js   Admin preview
//
//   askPin(message)  →  a Promise of the text typed (as typed), or null when
//                       cancelled. Only one box at a time: a second call while
//                       one is open gives null.
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  var open = false;

  function el(tag, css, text) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  window.askPin = function (message) {
    return new Promise(function (resolve) {
      if (open || !document.body) { resolve(null); return; }
      open = true;

      var veil = el('div',
        'position:fixed;inset:0;z-index:2147483000;background:rgba(6,14,28,.78);display:flex;' +
        'align-items:center;justify-content:center;padding:14px;box-sizing:border-box;' +
        'font-family:"DM Sans","Segoe UI",Roboto,Arial,sans-serif;');
      veil.id = 'pinbox-veil';
      veil.setAttribute('role', 'dialog');
      veil.setAttribute('aria-modal', 'true');

      var card = el('div',
        'width:100%;max-width:440px;max-height:96vh;overflow:auto;box-sizing:border-box;' +
        'background:#111f38;border:1px solid #2a4570;border-radius:14px;padding:18px 18px 16px;' +
        'box-shadow:0 10px 40px rgba(0,0,0,.5);color:#ffffff;');

      var msg = el('div',
        'white-space:pre-wrap;word-break:break-word;font-size:15px;line-height:1.4;font-weight:600;' +
        'color:#ffffff;margin-bottom:14px;', String(message == null ? '' : message));
      msg.id = 'pinbox-msg';

      var row = el('div', 'display:flex;gap:8px;align-items:stretch;');
      var inp = el('input',
        'flex:1;min-width:0;box-sizing:border-box;font-size:22px;font-weight:700;letter-spacing:4px;' +
        'padding:12px 12px;border-radius:10px;border:2px solid #2a4570;background:#f1f3f6;color:#0a1628;' +
        'outline:none;text-align:center;font-family:"DM Mono",monospace;');
      inp.id = 'pinbox-input';
      inp.type = 'password';                       // dots
      inp.setAttribute('autocomplete', 'off');
      inp.setAttribute('autocapitalize', 'off');
      inp.setAttribute('autocorrect', 'off');
      inp.setAttribute('spellcheck', 'false');
      inp.setAttribute('aria-label', 'PIN');

      var eye = el('button',
        'flex:0 0 58px;border:2px solid #2a4570;border-radius:10px;background:#1c3155;color:#ffffff;' +
        'font-size:24px;line-height:1;cursor:pointer;padding:0;', '👁');
      eye.id = 'pinbox-eye';
      eye.type = 'button';
      eye.setAttribute('aria-label', 'Show the PIN');
      eye.setAttribute('aria-pressed', 'false');

      var hint = el('div', 'font-size:12px;color:#9fb4d4;margin-top:6px;min-height:16px;',
        'Hidden as you type. Tap 👁 to see it.');
      hint.id = 'pinbox-hint';

      var btns = el('div', 'display:flex;gap:10px;margin-top:14px;');
      var cancel = el('button',
        'flex:1;padding:13px;font-size:16px;font-weight:700;border:none;border-radius:10px;' +
        'background:#546E7A;color:#ffffff;cursor:pointer;', 'Cancel');
      cancel.id = 'pinbox-cancel';
      cancel.type = 'button';
      var ok = el('button',
        'flex:1;padding:13px;font-size:16px;font-weight:800;border:none;border-radius:10px;' +
        'background:#1B5E20;color:#ffffff;cursor:pointer;', 'OK');
      ok.id = 'pinbox-ok';
      ok.type = 'button';

      row.appendChild(inp); row.appendChild(eye);
      btns.appendChild(cancel); btns.appendChild(ok);
      card.appendChild(msg); card.appendChild(row); card.appendChild(hint); card.appendChild(btns);
      veil.appendChild(card);

      function show(on) {
        inp.type = on ? 'text' : 'password';
        eye.textContent = on ? '🙈' : '👁';
        eye.setAttribute('aria-pressed', on ? 'true' : 'false');
        eye.setAttribute('aria-label', on ? 'Hide the PIN' : 'Show the PIN');
        eye.style.background = on ? '#B71C1C' : '#1c3155';
        hint.textContent = on ? 'The PIN is SHOWING. Tap 🙈 to hide it.' : 'Hidden as you type. Tap 👁 to see it.';
        hint.style.color = on ? '#ffb4b4' : '#9fb4d4';
      }

      function done(value) {
        if (!open) return;
        open = false;
        document.removeEventListener('keydown', onKey, true);
        inp.value = '';                              // nothing of the PIN stays on the page
        if (veil.parentNode) veil.parentNode.removeChild(veil);
        resolve(value);
      }

      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null); }
        else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(inp.value); }
      }

      eye.addEventListener('click', function () { show(inp.type === 'password'); inp.focus(); });
      ok.addEventListener('click', function () { done(inp.value); });
      cancel.addEventListener('click', function () { done(null); });
      document.addEventListener('keydown', onKey, true);

      document.body.appendChild(veil);
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 30);
    });
  };
})();
