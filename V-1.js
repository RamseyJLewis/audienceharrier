/**
 * ============================================================
 *  LiftLab.CRO — Audience Builder
 *  by Ramsey Lewis  ·  v1.0
 *
 *  USAGE: Paste into DevTools console and press Enter
 *  Run again to toggle visibility
 * ============================================================
 */
(function () {
  "use strict";

  if (document.getElementById("__at_aud_host")) {
    const h = document.getElementById("__at_aud_host");
    h.style.display = h.style.display === "none" ? "block" : "none";
    return;
  }

  const css = `
    *, *::before, *::after {
      box-sizing:border-box; margin:0; padding:0;
      font-family:-apple-system,'SF Pro Text','Helvetica Neue',system-ui,sans-serif;
      -webkit-font-smoothing:antialiased;
    }
    #__ataud_root {
      --bg-panel:      rgba(30,30,32,0.97);
      --bg-elevated:   rgba(44,44,46,0.80);
      --bg-input:      rgba(255,255,255,0.055);
      --bg-inset:      rgba(0,0,0,0.25);
      --border-subtle: rgba(255,255,255,0.08);
      --border-mid:    rgba(255,255,255,0.12);
      --text-primary:  rgba(255,255,255,0.92);
      --text-secondary:rgba(255,255,255,0.52);
      --text-tertiary: rgba(255,255,255,0.28);
      --text-caption:  rgba(255,255,255,0.20);
      --blue:   #0A84FF; --blue-bg:  rgba(10,132,255,0.10); --blue-border:rgba(10,132,255,0.20);
      --green:  #30D158; --green-bg: rgba(48,209,88,0.08);  --green-border:rgba(48,209,88,0.25);
      --orange: #FF9F0A; --orange-bg:rgba(255,159,10,0.10);
      --red:    #FF453A; --red-bg:   rgba(255,69,58,0.10);
      --indigo: #5E5CE6; --indigo-bg:rgba(94,92,230,0.10); --indigo-border:rgba(94,92,230,0.25);
      --purple: #BF5AF2; --purple-bg:rgba(191,90,242,0.10); --purple-border:rgba(191,90,242,0.25);
      --radius-sm:6px; --radius-md:10px; --radius-lg:12px; --radius-xl:14px; --radius-2xl:18px;
      --transition:0.16s cubic-bezier(0.25,0.46,0.45,0.94);

      position:relative; width:100%; max-height:90vh;
      background:var(--bg-panel);
      -webkit-backdrop-filter:blur(60px) saturate(200%);
      backdrop-filter:blur(60px) saturate(200%);
      border:0.5px solid rgba(255,255,255,0.14);
      border-radius:var(--radius-2xl);
      display:flex; flex-direction:column;
      box-shadow:
        0 0 0 0.5px rgba(255,255,255,0.05) inset,
        0 1px 0 rgba(255,255,255,0.08) inset,
        0 40px 80px rgba(0,0,0,0.7),
        0 12px 24px rgba(0,0,0,0.4);
      overflow:hidden; min-width:360px; font-size:13px; color:var(--text-primary);
    }

    #__ataud_header {
      display:flex; align-items:center; gap:10px;
      padding:13px 16px 12px; border-bottom:0.5px solid var(--border-subtle);
      cursor:grab; user-select:none; flex-shrink:0;
      background:linear-gradient(180deg,rgba(255,255,255,0.04) 0%,rgba(255,255,255,0) 100%);
    }
    #__ataud_header:active { cursor:grabbing; }
    #__ataud_tl { display:flex; gap:7px; flex-shrink:0; }
    .ataud-tl {
      width:12px; height:12px; border-radius:50%; cursor:pointer;
      transition:filter var(--transition); display:flex; align-items:center; justify-content:center;
    }
    .ataud-tl:hover { filter:brightness(1.15); }
    .ataud-tl-close  { background:#FF5F57; box-shadow:0 0 0 0.5px rgba(0,0,0,0.25); }
    .ataud-tl-min    { background:#FEBC2E; box-shadow:0 0 0 0.5px rgba(0,0,0,0.25); }
    .ataud-tl-rescan { background:#28C840; box-shadow:0 0 0 0.5px rgba(0,0,0,0.25); }
    .ataud-tl .tl-icon { font-size:7px; font-weight:900; color:rgba(0,0,0,0.55); opacity:0; transition:opacity var(--transition); pointer-events:none; }
    #__ataud_tl:hover .tl-icon { opacity:1; }
    #__ataud_title { font-size:13px; font-weight:600; letter-spacing:-0.02em; color:var(--text-primary); flex:1; line-height:1; }
    #__ataud_title .brand-dot { color:var(--green); }
    #__ataud_title .byline { display:block; font-size:10px; font-weight:400; color:var(--text-tertiary); margin-top:2px; }

    /* signal stats */
    #__ataud_stats {
      display:grid; grid-template-columns:repeat(5,1fr);
      padding:10px 16px; gap:4px; text-align:center;
      background:var(--bg-inset); border-bottom:0.5px solid var(--border-subtle);
    }
    .stat-item { display:flex; flex-direction:column; gap:2px; }
    .stat-num  { font-size:15px; font-weight:800; }
    .stat-label{ font-size:8px; color:var(--text-caption); letter-spacing:0.08em; text-transform:uppercase; }

    /* tabs */
    #__ataud_tabs {
      display:flex; gap:0; background:rgba(255,255,255,0.03);
      border-bottom:0.5px solid var(--border-subtle); padding:0 12px;
    }
    .ataud-tab {
      height:36px; padding:0 14px; border:none; background:transparent;
      font-size:11px; font-weight:600; letter-spacing:0.03em;
      color:var(--text-tertiary); cursor:pointer;
      border-bottom:1.5px solid transparent;
      transition:color var(--transition),border-color var(--transition);
      display:flex; align-items:center; gap:6px;
    }
    .ataud-tab:hover { color:var(--text-secondary); }
    .ataud-tab.active { color:var(--green); border-bottom-color:var(--green); }
    .tab-badge {
      height:16px; min-width:16px; padding:0 4px; border-radius:8px;
      background:var(--green); color:#000; font-size:9px; font-weight:800;
      display:inline-flex; align-items:center; justify-content:center;
    }

    /* body */
    #__ataud_body {
      flex:1; overflow-y:auto; padding:14px 16px 16px;
      display:flex; flex-direction:column; gap:6px;
      scrollbar-width:thin; scrollbar-color:rgba(255,255,255,0.08) transparent;
    }
    #__ataud_body::-webkit-scrollbar { width:3px; }
    #__ataud_body::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.1); border-radius:2px; }

    /* scanner rows */
    .ataud-signal {
      display:flex; align-items:center; justify-content:space-between;
      padding:8px 11px; border-radius:var(--radius-lg);
      background:rgba(44,44,46,0.72); border:0.5px solid var(--border-subtle);
      gap:8px; animation:ataud_fadein 0.22s ease both;
      transition:border-color var(--transition);
    }
    .ataud-signal:hover { border-color:var(--border-mid); }
    @keyframes ataud_fadein { from{opacity:0;transform:translateY(3px)} to{opacity:1;transform:none} }
    .signal-info { flex:1; min-width:0; }
    .signal-key { font-size:12px; font-weight:600; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .signal-val { font-size:10px; color:var(--text-tertiary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:220px; margin-top:1px; }
    .signal-actions { display:flex; gap:5px; align-items:center; flex-shrink:0; }

    .ataud-chip {
      height:18px; padding:0 7px; display:inline-flex; align-items:center;
      font-size:10px; font-weight:600; border-radius:20px; border:0.5px solid; white-space:nowrap;
    }
    .chip-blue   { color:var(--blue);   border-color:var(--blue-border);     background:var(--blue-bg); }
    .chip-green  { color:var(--green);  border-color:var(--green-border);    background:var(--green-bg); }
    .chip-orange { color:var(--orange); border-color:rgba(255,159,10,0.30);  background:var(--orange-bg); }
    .chip-purple { color:var(--purple); border-color:var(--purple-border);   background:var(--purple-bg); }
    .chip-indigo { color:var(--indigo); border-color:var(--indigo-border);   background:var(--indigo-bg); }
    .chip-gray   { color:var(--text-tertiary); border-color:var(--border-subtle); background:rgba(255,255,255,0.04); }

    .add-btn {
      height:24px; padding:0 10px; border-radius:var(--radius-sm);
      background:rgba(48,209,88,0.10); border:0.5px solid var(--green-border);
      color:var(--green); font-size:11px; font-weight:600; cursor:pointer;
      transition:all var(--transition);
    }
    .add-btn:hover { background:rgba(48,209,88,0.20); }
    .add-btn:active { opacity:0.7; }

    /* section label */
    .ataud-section-label {
      font-size:10px; font-weight:700; letter-spacing:0.08em;
      text-transform:uppercase; color:var(--text-caption); margin-bottom:5px; padding-left:2px;
    }

    /* builder rules */
    .ataud-rule {
      border-radius:var(--radius-lg); background:rgba(44,44,46,0.72);
      border:0.5px solid var(--border-subtle); overflow:hidden;
      animation:ataud_fadein 0.22s ease both;
    }
    .rule-combiner {
      width:100%; padding:5px; font-size:9px; font-weight:800; letter-spacing:0.1em;
      border:none; border-bottom:0.5px solid var(--border-subtle); cursor:pointer;
      transition:all var(--transition);
    }
    .rule-combiner-and { background:var(--blue-bg); color:var(--blue); }
    .rule-combiner-or  { background:var(--purple-bg); color:var(--purple); }
    .rule-body { padding:10px 12px; display:flex; flex-direction:column; gap:8px; }
    .rule-top { display:flex; align-items:center; justify-content:space-between; gap:8px; }
    .rule-name { font-size:12px; font-weight:600; color:var(--text-primary); flex:1; }
    .rule-remove { background:none; border:none; color:var(--text-caption); cursor:pointer; font-size:15px; padding:0 3px; transition:color var(--transition); }
    .rule-remove:hover { color:var(--red); }
    .rule-controls { display:flex; gap:6px; }
    .rule-select, .rule-input {
      background:var(--bg-input); border:0.5px solid var(--border-mid);
      border-radius:var(--radius-md); color:var(--text-primary);
      font-size:11px; outline:none; transition:border-color var(--transition),box-shadow var(--transition);
    }
    .rule-select { height:32px; padding:0 8px; cursor:pointer; flex:0 0 auto; }
    .rule-input  { height:32px; padding:0 10px; flex:1; font-family:inherit; }
    .rule-select:focus,.rule-input:focus { border-color:var(--green); box-shadow:0 0 0 3px rgba(48,209,88,0.15); }
    .rule-select option { background:#1e1e20; }

    /* builder actions */
    .builder-actions { display:flex; gap:6px; margin-top:2px; }
    .builder-clear {
      height:36px; flex:1; background:var(--red-bg); border:0.5px solid rgba(255,69,58,0.25);
      border-radius:var(--radius-lg); color:var(--red); font-size:12px; font-weight:600;
      cursor:pointer; transition:all var(--transition);
    }
    .builder-clear:hover { background:rgba(255,69,58,0.18); }
    .builder-copy {
      height:36px; flex:2; background:var(--green-bg); border:0.5px solid var(--green-border);
      border-radius:var(--radius-lg); color:var(--green); font-size:12px; font-weight:600;
      cursor:pointer; transition:all var(--transition);
    }
    .builder-copy:hover { background:rgba(48,209,88,0.18); }
    .builder-copy:active { opacity:0.7; }

    /* json preview */
    .json-preview {
      background:rgba(0,0,0,0.35); border:0.5px solid var(--border-subtle);
      border-radius:var(--radius-sm); padding:10px 12px;
      font-size:10px; font-family:'SF Mono',Menlo,monospace;
      color:rgba(48,209,88,0.8); max-height:180px; overflow-y:auto;
      white-space:pre-wrap; word-break:break-all; line-height:1.5;
      scrollbar-width:thin; scrollbar-color:rgba(255,255,255,0.08) transparent;
    }
    .json-preview-label {
      font-size:10px; font-weight:600; letter-spacing:0.07em; text-transform:uppercase;
      color:var(--text-caption); margin-bottom:6px;
    }

    .ataud-empty { text-align:center; padding:28px 16px; color:var(--text-tertiary); font-size:12px; line-height:1.8; }

    #__ataud_footer {
      padding:9px 16px; border-top:0.5px solid var(--border-subtle);
      display:flex; align-items:center; justify-content:space-between;
      font-size:11px; color:var(--text-caption); flex-shrink:0;
    }
  `;

  // ══════════════════════════════════════════════════════════
  //  PAGE SCANNER
  // ══════════════════════════════════════════════════════════
  function scan() {
    const d = { url:[], cookies:[], profile:[], device:[], custom:[] };

    d.url.push({key:'Domain',value:location.hostname,op:'equals',type:'url'});
    d.url.push({key:'Path',value:location.pathname,op:'contains',type:'url'});
    new URLSearchParams(location.search).forEach((v,k)=>d.url.push({key:`param: ${k}`,value:v,op:'equals',type:'url_param',raw:k}));
    if (location.hash) d.url.push({key:'Hash',value:location.hash,op:'equals',type:'url'});

    document.cookie.split(';').forEach(c=>{
      const [k,v]=c.trim().split('=');
      if (k&&v!==undefined) d.cookies.push({key:k.trim(),value:decodeURIComponent(v||'').substring(0,80),op:'equals',type:'cookie'});
    });

    const pp=window.targetPageParams?.()|| window.targetPageParamsAll?.()||{};
    Object.entries(pp).forEach(([k,v])=>{
      if (k.startsWith('profile.')) d.profile.push({key:k,value:String(v),op:'equals',type:'profile'});
      else d.url.push({key:`mboxParam: ${k}`,value:String(v),op:'equals',type:'mbox_param',raw:k});
    });
    if (window.MCMID||window.Visitor) d.profile.push({key:'ECID / Visitor ID',value:'Present',op:'custom',type:'profile'});

    const ua=navigator.userAgent;
    const getBrowser=u=>u.includes('Edg')?'Edge':u.includes('Chrome')?'Chrome':u.includes('Firefox')?'Firefox':u.includes('Safari')?'Safari':'Other';
    const getOS=u=>u.includes('Windows')?'Windows':u.includes('Mac OS')?'macOS':u.includes('Android')?'Android':(u.includes('iPhone')||u.includes('iPad'))?'iOS':'Other';
    d.device.push({key:'Browser',value:getBrowser(ua),op:'equals',type:'browser'});
    d.device.push({key:'OS',value:getOS(ua),op:'equals',type:'os'});
    d.device.push({key:'Device Type',value:/Mobi|Android/i.test(ua)?'Mobile':/Tablet|iPad/i.test(ua)?'Tablet':'Desktop',op:'equals',type:'device'});
    d.device.push({key:'Viewport Width',value:window.innerWidth+'px',op:'greater_than',type:'custom'});
    d.device.push({key:'Language',value:navigator.language,op:'equals',type:'browser_language'});
    d.device.push({key:'Timezone',value:Intl.DateTimeFormat().resolvedOptions().timeZone,op:'equals',type:'custom'});

    const hr=new Date().getHours();
    d.custom.push({key:'Time of Day',value:hr<12?'Morning':hr<17?'Afternoon':hr<21?'Evening':'Night',op:'equals',type:'custom'});
    d.custom.push({key:'Day of Week',value:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date().getDay()],op:'equals',type:'custom'});
    d.custom.push({key:'Is Weekend',value:[0,6].includes(new Date().getDay())?'true':'false',op:'equals',type:'custom'});
    if (document.referrer) d.custom.push({key:'Referrer',value:document.referrer,op:'contains',type:'custom'});

    if (window.dataLayer&&Array.isArray(window.dataLayer)) {
      const dl=Object.assign({},...window.dataLayer.filter(e=>typeof e==='object'&&e));
      Object.entries(dl).slice(0,8).forEach(([k,v])=>{
        if (typeof v==='string'||typeof v==='number') d.custom.push({key:`dataLayer: ${k}`,value:String(v).substring(0,60),op:'equals',type:'custom'});
      });
    }
    if (window.digitalData) {
      const flatten=(obj,pre='')=>Object.entries(obj||{}).forEach(([k,v])=>{
        if (typeof v==='string'||typeof v==='number') d.custom.push({key:`digitalData: ${pre}${k}`,value:String(v).substring(0,60),op:'equals',type:'custom'});
        else if (typeof v==='object'&&v&&pre.length<15) flatten(v,`${pre}${k}.`);
      });
      flatten(window.digitalData);
    }
    return d;
  }

  // ══════════════════════════════════════════════════════════
  //  RULE STATE
  // ══════════════════════════════════════════════════════════
  let rules=[]; let rid=0;
  const typeColor = t=>({url:'chip-blue',url_param:'chip-blue',mbox_param:'chip-blue',cookie:'chip-orange',profile:'chip-purple',browser:'chip-green',os:'chip-green',device:'chip-green',browser_language:'chip-green',custom:'chip-gray'}[t]||'chip-gray');
  const typeLabel = t=>({url:'URL',url_param:'URL Param',mbox_param:'mbox Param',cookie:'Cookie',profile:'Profile',browser:'Browser',os:'OS',device:'Device',browser_language:'Language',custom:'Custom'}[t]||t);

  function addRule(item) {
    rules.push({id:++rid,key:item.key,value:item.value,op:item.op||'equals',type:item.type||'custom',combine:'AND'});
    setTab('Builder');
  }

  function exportJSON() {
    if (!rules.length) return null;
    return {
      name:'Custom Audience — '+new Date().toLocaleDateString(),
      description:'Generated by LiftLab.Audience',
      rules:{
        logicalOperator:'AND',
        conditions:rules.map((r,i)=>{
          const opMap={equals:'equals',not_equals:'notEquals',contains:'contains',starts_with:'startsWith',ends_with:'endsWith',greater_than:'greaterThan',less_than:'lessThan',regex:'matches'};
          const typeMap={cookie:'cookie',profile:'visitorProfile',url:'urlParameter',url_param:'urlParameter',mbox_param:'mboxParameter',browser:'browser',os:'operatingSystem',device:'device',browser_language:'browserLanguage',custom:'customAttribute'};
          const c={audienceCondition:{type:typeMap[r.type]||'customAttribute',operator:opMap[r.op]||'equals',value:r.value}};
          if (r.type==='cookie') c.audienceCondition.cookieName=r.key;
          if (r.type==='profile') c.audienceCondition.attributeName=r.key.replace('profile.','');
          if (['url_param','mbox_param'].includes(r.type)) c.audienceCondition.parameterName=r.raw||r.key;
          if (i>0) c.logicalOperator=r.combine;
          return c;
        })
      }
    };
  }

  // ══════════════════════════════════════════════════════════
  //  BUILD PANEL
  // ══════════════════════════════════════════════════════════
  const scanned = scan();
  const TABS = ['Scanner','Builder'];
  let activeTab = 'Scanner';

  const host = document.createElement('div');
  host.id = '__at_aud_host';
  host.style.cssText = 'position:fixed;top:16px;right:16px;width:430px;max-height:90vh;z-index:2147483647;pointer-events:auto;min-width:360px;';
  document.body.appendChild(host);

  const shadow = host.attachShadow({mode:'open'});
  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  shadow.appendChild(styleEl);

  const root = document.createElement('div');
  root.id = '__ataud_root';
  const total = Object.values(scanned).reduce((a,b)=>a+b.length,0);

  root.innerHTML = `
    <div id="__ataud_header">
      <div id="__ataud_tl">
        <div class="ataud-tl ataud-tl-close"  title="Close"><span class="tl-icon">✕</span></div>
        <div class="ataud-tl ataud-tl-min"    title="Minimize"><span class="tl-icon">–</span></div>
        <div class="ataud-tl ataud-tl-rescan" title="Re-scan"><span class="tl-icon">↺</span></div>
      </div>
      <div id="__ataud_title">
        LiftLab<span class="brand-dot">.</span>Audience
        <span class="byline">Audience Builder · by Ramsey Lewis</span>
      </div>
    </div>
    <div id="__ataud_stats">
      ${[['URL',scanned.url.length,'var(--blue)'],['Cookies',scanned.cookies.length,'var(--orange)'],['Profile',scanned.profile.length,'var(--purple)'],['Device',scanned.device.length,'var(--green)'],['Custom',scanned.custom.length,'var(--text-secondary)']]
        .map(([l,v,c])=>`<div class="stat-item"><div class="stat-num" style="color:${c}">${v}</div><div class="stat-label">${l}</div></div>`).join('')}
    </div>
    <div id="__ataud_tabs">
      <button class="ataud-tab active" data-tab="Scanner">Scanner</button>
      <button class="ataud-tab" data-tab="Builder">Builder <span class="tab-badge" id="__ataud_rule_count">0</span></button>
    </div>
    <div id="__ataud_body"></div>
    <div id="__ataud_footer">
      <span>LiftLab.Audience v1.0</span>
      <span style="color:var(--text-caption)">${total} signals detected</span>
    </div>
  `;
  shadow.appendChild(root);

  const $ = id => shadow.getElementById(id);
  const $$ = sel => shadow.querySelectorAll(sel);

  function chip(t,c){ return `<span class="ataud-chip ${c}">${t}</span>`; }

  function scannerSection(label, items, color) {
    if (!items.length) return '';
    return `<div style="margin-bottom:8px;">
      <div class="ataud-section-label">${label} (${items.length})</div>
      ${items.map((item,i)=>`
        <div class="ataud-signal" style="animation-delay:${i*15}ms">
          <div class="signal-info">
            <div class="signal-key">${item.key}</div>
            <div class="signal-val">${item.value}</div>
          </div>
          <div class="signal-actions">
            ${chip(typeLabel(item.type),color)}
            <button class="add-btn" data-item='${JSON.stringify(item).replace(/'/g,"&#39;")}'>+ Add</button>
          </div>
        </div>`).join('')}
    </div>`;
  }

  function builderSection() {
    if (!rules.length) return `<div class="ataud-empty">No rules yet.<br><span style="color:var(--text-caption)">Go to Scanner → click <span style="color:var(--green)">+ Add</span> on any signal</span></div>`;

    const ops=['equals','not_equals','contains','starts_with','ends_with','greater_than','less_than','regex'];
    const json = exportJSON();

    return rules.map((r,i)=>`
      <div class="ataud-rule">
        ${i>0?`<button class="rule-combiner rule-combiner-${r.combine.toLowerCase()}" data-combine="${r.id}">${r.combine} ▾ click to toggle</button>`:''}
        <div class="rule-body">
          <div class="rule-top">
            <div style="display:flex;align-items:center;gap:6px;flex:1;min-width:0;">
              ${chip(typeLabel(r.type),typeColor(r.type))}
              <span class="rule-name">${r.key}</span>
            </div>
            <button class="rule-remove" data-remove="${r.id}">✕</button>
          </div>
          <div class="rule-controls">
            <select class="rule-select" data-op="${r.id}">
              ${ops.map(o=>`<option value="${o}" ${r.op===o?'selected':''}>${o.replace(/_/g,' ')}</option>`).join('')}
            </select>
            <input class="rule-input" data-val="${r.id}" value="${r.value}" />
          </div>
        </div>
      </div>`).join('') +
      `<div class="builder-actions">
        <button class="builder-clear" id="__ataud_clear">✕ Clear All</button>
        <button class="builder-copy" id="__ataud_copy">↗ Copy Target JSON</button>
      </div>
      <div>
        <div class="json-preview-label">Target Audience JSON Preview</div>
        <div class="json-preview">${JSON.stringify(json,null,2)}</div>
      </div>`;
  }

  function renderBody() {
    const body = $('__ataud_body');
    if (activeTab==='Scanner') {
      body.innerHTML =
        scannerSection('URL & Page Params', scanned.url, 'chip-blue') +
        scannerSection('Cookies & Session',  scanned.cookies, 'chip-orange') +
        scannerSection('Profile Attributes', scanned.profile, 'chip-purple') +
        scannerSection('Device / Browser',   scanned.device, 'chip-green') +
        scannerSection('Custom / Data Layer',scanned.custom, 'chip-gray');
    } else {
      body.innerHTML = builderSection();
    }
    bindEvents();
    $('__ataud_rule_count').textContent = rules.length;
  }

  function bindEvents() {
    $$('.add-btn').forEach(btn=>btn.addEventListener('click',()=>{
      try { addRule(JSON.parse(btn.dataset.item)); renderBody(); } catch(e){}
    }));
    $$('[data-remove]').forEach(btn=>btn.addEventListener('click',()=>{ rules=rules.filter(r=>r.id!==+btn.dataset.remove); renderBody(); }));
    $$('[data-combine]').forEach(btn=>btn.addEventListener('click',()=>{
      const r=rules.find(r=>r.id===+btn.dataset.combine);
      if (r) { r.combine=r.combine==='AND'?'OR':'AND'; renderBody(); }
    }));
    $$('[data-op]').forEach(sel=>sel.addEventListener('change',()=>{ const r=rules.find(r=>r.id===+sel.dataset.op); if(r) r.op=sel.value; }));
    $$('[data-val]').forEach(inp=>inp.addEventListener('input',()=>{ const r=rules.find(r=>r.id===+inp.dataset.val); if(r) r.value=inp.value; }));

    const clr=$('__ataud_clear');
    if (clr) clr.addEventListener('click',()=>{ rules=[]; renderBody(); });
    const cp=$('__ataud_copy');
    if (cp) cp.addEventListener('click',()=>{
      const j=exportJSON(); if (!j) return;
      navigator.clipboard.writeText(JSON.stringify(j,null,2)).then(()=>{
        cp.textContent='✓ Copied!';
        setTimeout(()=>cp.textContent='↗ Copy Target JSON',2000);
      });
    });
  }

  function setTab(name) {
    activeTab=name;
    $$('.ataud-tab').forEach(t=>{ t.classList.toggle('active',t.dataset.tab===name); });
    renderBody();
  }

  $$('.ataud-tab').forEach(tab=>tab.addEventListener('click',()=>setTab(tab.dataset.tab)));
  renderBody();

  shadow.querySelector('.ataud-tl-close').addEventListener('click',()=>host.style.display='none');
  shadow.querySelector('.ataud-tl-min').addEventListener('click',()=>{
    const b=$('__ataud_body'),f=$('__ataud_footer'),t=$('__ataud_tabs'),s=$('__ataud_stats');
    const c=b.style.display==='none'; [b,f,t,s].forEach(el=>el.style.display=c?'':'none');
  });
  shadow.querySelector('.ataud-tl-rescan').addEventListener('click',()=>{
    Object.assign(scanned,scan()); renderBody();
  });

  let dragging=false,dragX=0,dragY=0;
  $('__ataud_header').addEventListener('mousedown',e=>{
    if(e.target.closest('.ataud-tl')) return;
    const r=host.getBoundingClientRect(); dragging=true; dragX=e.clientX-r.left; dragY=e.clientY-r.top; e.preventDefault();
  });
  document.addEventListener('mousemove',e=>{ if(!dragging) return; host.style.right='auto'; host.style.left=(e.clientX-dragX)+'px'; host.style.top=(e.clientY-dragY)+'px'; });
  document.addEventListener('mouseup',()=>dragging=false);

  console.log('%c✓ LiftLab.Audience v1.0 injected','color:#30D158;font-weight:600;font-size:13px');
})();
