/**
 * 私仓 BOL 邮件模板
 * 预约按「使用对象」分行（通用 / 客户）；询价无使用对象维度
 * localStorage 演示持久化
 */
(function (global) {
  var STORAGE_KEY = 'meekoo_loc_pw_email_templates_v2';
  var LEGACY_STORAGE_KEY = 'meekoo_loc_pw_email_templates';

  var TYPE_META = {
    inquiry: { label: '询价模板', enableLabel: '启用询价模板' },
    appointment: { label: '预约模板', enableLabel: '启用预约模板' }
  };

  /** 演示客户主数据：name=简称，fullName=全称；列表存/展示简称 */
  var CUSTOMER_OPTIONS = [
    { id: 'tx', name: '腾信物流', fullName: '腾信国际物流有限公司' },
    { id: 'dm', name: '大迈供应链', fullName: '大迈供应链管理有限公司' },
    { id: 'abc', name: 'ABC Trading Co.', fullName: 'ABC Trading Co., Ltd.' },
    { id: 'xyz', name: 'XYZ Imports', fullName: 'XYZ Imports LLC' },
    { id: 'hd', name: '华东跨境贸易', fullName: '华东跨境贸易有限公司' },
    { id: 'gf', name: 'Global Freight LLC', fullName: 'Global Freight International LLC' }
  ];

  /** 演示询价供应商（与私仓发信供应商对齐） */
  var SUPPLIER_OPTIONS = [
    { id: 'xpo', name: 'XPO Logistics' },
    { id: 'swift', name: 'Swift Carriers' },
    { id: 'pacific', name: 'Pacific Freight' }
  ];

  var INQUIRY_BODY =
    'Pickup contact: {PickupContact}<br>Pickup Address: {PickupAddress}<br>' +
    'Delivery contact &amp; Company name: {DeliveryContact}<br>Delivery address: {DeliveryAddress}<br>' +
    'Reference No: {ReferenceNo}<br>Carton: {Carton}<br>Pallet count: {PalletCount}<br>' +
    'Dimension &amp; Weight: {DimensionWeight}<br>Delivery Instruction: {DeliveryInstruction}';

  var APPT_BODY =
    '您好，<br><br>请协助预约以下货件送仓：<br><br>' +
    'BOL号：{BOL号}<br>REF：{REF}<br>客户：{客户}<br>柜号：{柜号}<br>' +
    '板数：{板数} · 件数：{件数}<br>预约要求：{预约要求}<br><br>' +
    '联系人：{联系人} {电话} {Email}<br><br>谢谢！';

  var APPT_CC_DEFAULT = 'sammy@meekoogroup.com; Meekoohwc@outlook.com; mei@meekoogroup.com';
  var APPT_CC_DAMAI = 'service@dmyc168.onaliyun.com; sammy@meekoogroup.com; mei@meekoogroup.com';

  function seedRow(partial) {
    return {
      id: partial.id,
      type: partial.type,
      objectKind: partial.objectKind || 'default',
      objectId: partial.objectId != null ? partial.objectId : null,
      objectLabel: partial.objectLabel || '通用',
      enabled: partial.enabled !== false,
      subject: partial.subject || '',
      cc: partial.cc || '',
      body: partial.body || '',
      createdAt: partial.createdAt || null,
      createdBy: partial.createdBy || null,
      updatedAt: partial.updatedAt || null,
      updatedBy: partial.updatedBy || null
    };
  }

  var SEED_CREATED_AT = '2026-05-01T10:00:00.000Z';
  var SEED_CREATED_BY = '系统默认';

  var DEFAULT_ROWS = [
    seedRow({
      id: 'inquiry-default',
      type: 'inquiry',
      objectKind: 'default',
      objectLabel: '通用',
      subject: '[询价] {BOL号} · {REF} · {客户}',
      cc: '',
      body: INQUIRY_BODY,
      createdAt: SEED_CREATED_AT,
      createdBy: SEED_CREATED_BY,
      updatedAt: SEED_CREATED_AT,
      updatedBy: SEED_CREATED_BY
    }),
    seedRow({
      id: 'appointment-default',
      type: 'appointment',
      objectKind: 'default',
      objectLabel: '通用',
      subject: '[预约送仓] {BOL号} · {REF}',
      cc: APPT_CC_DEFAULT,
      body: APPT_BODY,
      createdAt: SEED_CREATED_AT,
      createdBy: SEED_CREATED_BY,
      updatedAt: SEED_CREATED_AT,
      updatedBy: SEED_CREATED_BY
    }),
    seedRow({
      id: 'appointment-dm',
      type: 'appointment',
      objectKind: 'customer',
      objectId: 'dm',
      objectLabel: '大迈供应链',
      subject: '[预约送仓] {BOL号} · {REF}',
      cc: APPT_CC_DAMAI,
      body: APPT_BODY,
      createdAt: SEED_CREATED_AT,
      createdBy: SEED_CREATED_BY,
      updatedAt: SEED_CREATED_AT,
      updatedBy: SEED_CREATED_BY
    })
  ];

  /** 旧版按 type 单条结构，供兼容回落 */
  var DEFAULTS = {
    inquiry: {
      enabled: true,
      subject: '[询价] {BOL号} · {REF} · {客户}',
      cc: '',
      body: INQUIRY_BODY
    },
    appointment: {
      enabled: true,
      subject: '[预约送仓] {BOL号} · {REF}',
      cc: APPT_CC_DEFAULT,
      body: APPT_BODY
    }
  };

  var VARIABLE_GROUPS = {
    inquiry: {
      sendTime: [
        { key: 'DeliveryInstruction', tag: '{DeliveryInstruction}', label: 'Delivery Instruction', desc: '发信时多选（选填）' }
      ],
      auto: [
        { key: 'DeliveryContact', tag: '{DeliveryContact}', label: 'Delivery contact & Company', desc: '货件联系人 / 客户 / 电话' },
        { key: 'DeliveryAddress', tag: '{DeliveryAddress}', label: 'Delivery address', desc: '货件派送地址' },
        { key: 'ReferenceNo', tag: '{ReferenceNo}', label: 'Reference No', desc: '货件 Ref No' },
        { key: 'Carton', tag: '{Carton}', label: 'Carton', desc: '货件件数' },
        { key: 'PalletCount', tag: '{PalletCount}', label: 'Pallet count', desc: '货件板数' },
        { key: 'DimensionWeight', tag: '{DimensionWeight}', label: 'Dimension & Weight', desc: '货件尺寸重量' },
        { key: 'BOL号', tag: '{BOL号}', label: 'BOL 号', desc: '自动带入' },
        { key: 'REF', tag: '{REF}', label: 'REF', desc: '货件 Ref No' },
        { key: '客户', tag: '{客户}', label: '客户', desc: '自动带入' }
      ],
      fixed: []
    },
    appointment: {
      sendTime: [],
      auto: [
        { key: 'BOL号', tag: '{BOL号}', label: 'BOL 号', desc: '自动带入' },
        { key: 'REF', tag: '{REF}', label: 'REF', desc: '货件 Ref No' },
        { key: '客户', tag: '{客户}', label: '客户', desc: '自动带入' },
        { key: 'RefNo', tag: '{RefNo}', label: 'Ref No', desc: '自动带入' },
        { key: '柜号', tag: '{柜号}', label: '柜号', desc: '自动带入' },
        { key: '板数', tag: '{板数}', label: '板数', desc: '自动带入' },
        { key: '件数', tag: '{件数}', label: '件数', desc: '自动带入' },
        { key: '预约要求', tag: '{预约要求}', label: '预约要求', desc: '自动带入' },
        { key: '联系人', tag: '{联系人}', label: '联系人', desc: '自动带入' },
        { key: '电话', tag: '{电话}', label: '电话', desc: '自动带入' },
        { key: 'Email', tag: '{Email}', label: 'Email', desc: '自动带入' }
      ],
      fixed: []
    }
  };

  var VARIABLE_HINTS = (function () {
    var keys = [];
    Object.keys(VARIABLE_GROUPS).forEach(function (type) {
      ['sendTime', 'auto', 'fixed'].forEach(function (cat) {
        (VARIABLE_GROUPS[type][cat] || []).forEach(function (item) {
          if (keys.indexOf(item.tag) === -1) keys.push(item.tag);
        });
      });
    });
    return keys;
  })();

  var DEFAULT_PICKUP_CONTACT = 'Meekoo Group Inc  626-242-3347';
  var DEFAULT_PICKUP_ADDRESS = '1495 E Locust St. Ontario, CA 91761';

  function formatDeliveryAddress(ship) {
    var parts = [];
    if (ship.address) parts.push(ship.address);
    var cityLine = [ship.city, ship.state, ship.zipCode].filter(Boolean).join(', ');
    if (cityLine) parts.push(cityLine);
    return parts.length ? parts.join(', ') : '—';
  }

  function formatDeliveryContact(ship) {
    var parts = [];
    if (ship.contact) parts.push(ship.contact);
    if (ship.customer) parts.push(ship.customer);
    var line = parts.join(' / ');
    if (ship.phone) line = line ? line + ' ' + ship.phone : ship.phone;
    return line || '—';
  }

  function parsePlaceholders(text) {
    var out = [];
    var re = /\{([^}]+)\}/g;
    var m;
    while ((m = re.exec(String(text || ''))) !== null) {
      if (out.indexOf(m[1]) === -1) out.push(m[1]);
    }
    return out;
  }

  function looksLikeHtml(text) {
    return /<[a-z][\s\S]*>/i.test(String(text || ''));
  }

  function plainToHtml(text) {
    var s = String(text == null ? '' : text);
    if (!s) return '';
    if (looksLikeHtml(s)) return s;
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/\n/g, '<br>');
  }

  function cloneRow(row) {
    return {
      id: row.id,
      type: row.type,
      objectKind: row.objectKind || 'default',
      objectId: row.objectId != null ? row.objectId : null,
      objectLabel: (row.objectKind === 'default')
        ? '通用'
        : (row.objectLabel || ''),
      enabled: row.enabled !== false,
      subject: row.subject || '',
      cc: row.cc || '',
      body: plainToHtml(row.body || ''),
      createdAt: row.createdAt || null,
      createdBy: row.createdBy || null,
      updatedAt: row.updatedAt || null,
      updatedBy: row.updatedBy || null
    };
  }

  function loadRaw() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return null;
  }

  function saveRaw(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function migrateLegacy() {
    try {
      var raw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return null;
      var old = JSON.parse(raw);
      if (!old || typeof old !== 'object') return null;
      var rows = DEFAULT_ROWS.map(cloneRow);
      ['inquiry', 'appointment'].forEach(function (type) {
        var saved = old[type];
        if (!saved || typeof saved !== 'object') return;
        var idx = -1;
        rows.forEach(function (r, i) {
          if (r.type === type && r.objectKind === 'default') idx = i;
        });
        if (idx < 0) return;
        var base = rows[idx];
        rows[idx] = cloneRow({
          id: base.id,
          type: type,
          objectKind: 'default',
          objectLabel: '通用',
          enabled: saved.enabled != null ? saved.enabled : base.enabled,
          subject: saved.subject != null ? saved.subject : base.subject,
          cc: saved.cc != null ? saved.cc : base.cc,
          body: saved.body != null ? saved.body : base.body,
          updatedAt: saved.updatedAt || null,
          updatedBy: saved.updatedBy || null
        });
      });
      saveRaw({ version: 2, rows: rows });
      try { localStorage.removeItem(LEGACY_STORAGE_KEY); } catch (_) {}
      return { version: 2, rows: rows };
    } catch (_) {
      return null;
    }
  }

  /** 询价无客户维度：历史供应商绑定行纠正为通用展示口径 */
  function normalizeInquiryRows(rows) {
    return (rows || []).map(function (row) {
      var r = cloneRow(row);
      if (r.type !== 'inquiry') return r;
      r.objectKind = 'default';
      r.objectId = null;
      r.objectLabel = '通用';
      return r;
    });
  }

  function ensureStore() {
    var data = loadRaw();
    if (data && Array.isArray(data.rows) && data.rows.length) {
      var normalized = normalizeInquiryRows(data.rows);
      var changed = data.rows.some(function (r, i) {
        return r.type === 'inquiry' && (
          r.objectKind !== 'default' ||
          r.objectId != null ||
          normalized[i].objectLabel !== r.objectLabel
        );
      });
      if (changed) saveRaw({ version: 2, rows: normalized });
      return { version: 2, rows: normalized };
    }
    var migrated = migrateLegacy();
    if (migrated) {
      migrated.rows = normalizeInquiryRows(migrated.rows);
      saveRaw(migrated);
      return migrated;
    }
    var seeded = { version: 2, rows: DEFAULT_ROWS.map(cloneRow) };
    saveRaw(seeded);
    return seeded;
  }

  function listTemplates() {
    return ensureStore().rows.slice().sort(function (a, b) {
      var typeOrder = { appointment: 0, inquiry: 1 };
      var ta = typeOrder[a.type] != null ? typeOrder[a.type] : 9;
      var tb = typeOrder[b.type] != null ? typeOrder[b.type] : 9;
      if (ta !== tb) return ta - tb;
      if (a.objectKind === 'default' && b.objectKind !== 'default') return -1;
      if (a.objectKind !== 'default' && b.objectKind === 'default') return 1;
      return String(a.objectLabel || '').localeCompare(String(b.objectLabel || ''), 'zh');
    });
  }

  function getById(id) {
    var rows = ensureStore().rows;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].id === id) return cloneRow(rows[i]);
    }
    return null;
  }

  function findDefault(type) {
    var rows = ensureStore().rows;
    var fallback = null;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].type !== type) continue;
      if (type === 'inquiry' || rows[i].objectKind === 'default') {
        if (rows[i].enabled !== false) return cloneRow(rows[i]);
        if (!fallback) fallback = rows[i];
      }
    }
    if (fallback) return cloneRow(fallback);
    var base = DEFAULTS[type] || { subject: '', body: '', cc: '', enabled: true };
    return seedRow({
      id: type + '-default',
      type: type,
      objectKind: 'default',
      objectLabel: '通用',
      enabled: base.enabled,
      subject: base.subject,
      cc: base.cc || '',
      body: base.body
    });
  }

  /** 兼容旧调用：按类型取通用对象行 */
  function getTemplate(type) {
    return findDefault(type);
  }

  function customerNameById(id) {
    for (var i = 0; i < CUSTOMER_OPTIONS.length; i++) {
      if (CUSTOMER_OPTIONS[i].id === id) return CUSTOMER_OPTIONS[i].name;
    }
    return id || '';
  }

  function supplierNameById(id) {
    for (var i = 0; i < SUPPLIER_OPTIONS.length; i++) {
      if (SUPPLIER_OPTIONS[i].id === id) return SUPPLIER_OPTIONS[i].name;
    }
    return id || '';
  }

  function supplierIdByName(name) {
    var n = String(name || '').trim();
    if (!n) return null;
    for (var i = 0; i < SUPPLIER_OPTIONS.length; i++) {
      if (SUPPLIER_OPTIONS[i].name === n) return SUPPLIER_OPTIONS[i].id;
    }
    return null;
  }

  function objectLabelByKind(kind, id) {
    if (kind === 'supplier') return supplierNameById(id);
    return customerNameById(id);
  }

  function resolveCustomerId(ship) {
    ship = ship || {};
    if (ship.customerId) return String(ship.customerId);
    var name = String(ship.customer || '').trim();
    if (!name) return null;
    for (var i = 0; i < CUSTOMER_OPTIONS.length; i++) {
      if (CUSTOMER_OPTIONS[i].name === name) return CUSTOMER_OPTIONS[i].id;
    }
    return null;
  }

  /**
   * 按类型 + 业务对象解析模板。
   * 询价无使用对象维度，直接取询价模板；
   * 预约按客户匹配专用，未命中回落通用。
   */
  function resolveTemplate(type, objectRef) {
    if (type === 'inquiry') return findDefault('inquiry');
    var rows = ensureStore().rows;
    var kind = null;
    var id = null;
    if (objectRef && objectRef.kind === 'customer') {
      kind = 'customer';
      id = objectRef.id || objectRef.customerId || null;
    } else if (objectRef && (objectRef.shipmentId != null || objectRef.customer != null || objectRef.customerId != null)) {
      kind = 'customer';
      id = resolveCustomerId(objectRef);
    }
    if (kind === 'customer' && id) {
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (r.type === type && r.objectKind === 'customer' && String(r.objectId) === String(id) && r.enabled !== false) {
          return cloneRow(r);
        }
      }
    }
    return findDefault(type);
  }

  function objectKey(type, objectKind, objectId) {
    return type + '::' + objectKind + '::' + (objectKind === 'default' ? '_' : String(objectId || ''));
  }

  /** 仅在启用行之间校验唯一 */
  function findDuplicate(rows, type, objectKind, objectId, excludeId) {
    var key = objectKey(type, objectKind, objectId);
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (excludeId && r.id === excludeId) continue;
      if (r.enabled === false) continue;
      if (objectKey(r.type, r.objectKind, r.objectId) === key) return r;
    }
    return null;
  }

  function nextId(type, objectKind, objectId) {
    if (objectKind === 'default') return type + '-default-' + Date.now();
    return type + '-' + (objectId || ('obj-' + Date.now()));
  }

  function saveTemplateRow(payload) {
    var store = ensureStore();
    var rows = store.rows.map(cloneRow);
    var type = payload.type;
    if (!type || !TYPE_META[type]) throw new Error('无效模板类型');

    // 询价无客户维度，固定为通用展示口径
    var objectKind = 'default';
    var objectId = null;
    var objectLabel = '通用';
    if (type === 'appointment') {
      objectKind = payload.objectKind || 'default';
      objectId = objectKind === 'default' ? null : (payload.objectId || null);
      if (objectKind === 'supplier') throw new Error('预约模板请选择客户');
      if (objectKind !== 'default' && objectKind !== 'customer') {
        throw new Error('预约模板请选择客户');
      }
      objectLabel = objectKind === 'default'
        ? '通用'
        : (payload.objectLabel || objectLabelByKind(objectKind, objectId) || String(objectId || ''));
      if (objectKind !== 'default' && !objectId) throw new Error('请选择客户');
    }

    var enabled = payload.enabled !== false;
    if (enabled && findDuplicate(rows, type, objectKind, objectId, payload.id || null)) {
      throw new Error(type === 'inquiry'
        ? '已有启用中的询价模板'
        : '已有启用中的同客户预约模板');
    }

    var id = payload.id || nextId(type, objectKind, objectId);
    var nowIso = new Date().toISOString();
    var actor = String(payload.updatedBy || payload.createdBy || '管理员');
    var existing = null;
    rows.forEach(function (r) { if (r.id === id) existing = r; });
    var isCreate = !existing;
    var row = cloneRow({
      id: id,
      type: type,
      objectKind: objectKind,
      objectId: objectId,
      objectLabel: objectLabel,
      enabled: enabled,
      subject: String(payload.subject || ''),
      cc: String(payload.cc || ''),
      body: plainToHtml(payload.body || ''),
      createdAt: isCreate ? nowIso : (existing.createdAt || existing.updatedAt || nowIso),
      createdBy: isCreate ? actor : (existing.createdBy || existing.updatedBy || actor),
      updatedAt: nowIso,
      updatedBy: actor
    });

    var idx = -1;
    rows.forEach(function (r, i) { if (r.id === id) idx = i; });
    if (idx >= 0) rows[idx] = row;
    else rows.push(row);

    saveRaw({ version: 2, rows: rows });
    return row;
  }

  /** 兼容旧签名 save(type, payload) —— 保存该类型的通用行 */
  function saveTemplate(typeOrId, payload) {
    if (payload && payload.type) {
      return saveTemplateRow(payload);
    }
    if (typeof typeOrId === 'string' && payload && (payload.subject != null || payload.body != null)) {
      var existing = findDefault(typeOrId);
      return saveTemplateRow({
        id: existing.id,
        type: typeOrId,
        objectKind: 'default',
        objectLabel: '通用',
        enabled: payload.enabled,
        subject: payload.subject,
        cc: payload.cc,
        body: payload.body,
        updatedBy: payload.updatedBy
      });
    }
    return saveTemplateRow(typeOrId);
  }

  function deleteTemplate(id) {
    var store = ensureStore();
    var row = null;
    store.rows.forEach(function (r) { if (r.id === id) row = r; });
    if (!row) return false;
    if (row.objectKind === 'default') throw new Error('通用模板不可删除');
    var rows = store.rows.filter(function (r) { return r.id !== id; });
    saveRaw({ version: 2, rows: rows });
    return true;
  }

  function resetTemplate(type) {
    var store = ensureStore();
    var rows = store.rows.filter(function (r) { return r.type !== type; });
    DEFAULT_ROWS.forEach(function (seed) {
      if (seed.type === type) rows.push(cloneRow(seed));
    });
    saveRaw({ version: 2, rows: rows });
  }

  function getTemplateText(type) {
    var tpl = getTemplate(type);
    return (tpl.subject || '') + '\n' + (tpl.body || '');
  }

  function getTemplatePlaceholders(type) {
    return parsePlaceholders(getTemplateText(type));
  }

  function hasPlaceholder(type, key) {
    return getTemplateText(type).indexOf('{' + key + '}') !== -1;
  }

  function getVariableGroups(type) {
    return VARIABLE_GROUPS[type] || { sendTime: [], auto: [], fixed: [] };
  }

  function getSendTimeFieldSummary(typeOrRow) {
    var text;
    if (typeOrRow && typeof typeOrRow === 'object') {
      text = (typeOrRow.subject || '') + '\n' + (typeOrRow.body || '');
    } else {
      text = getTemplateText(typeOrRow);
    }
    var placeholders = parsePlaceholders(text);
    var type = (typeOrRow && typeOrRow.type) || typeOrRow;
    var groups = getVariableGroups(type);
    var labels = (groups.sendTime || []).filter(function (item) {
      return placeholders.indexOf(item.key) !== -1;
    }).map(function (item) { return item.label; });
    return labels.length ? labels.join(' · ') : '—';
  }

  function fillTemplate(text, vars) {
    var out = String(text == null ? '' : text);
    Object.keys(vars || {}).forEach(function (key) {
      var val = vars[key] == null ? '' : String(vars[key]);
      out = out.split('{' + key + '}').join(val);
    });
    return out;
  }

  function buildVars(bol, ship, extra) {
    ship = ship || {};
    extra = extra || {};
    var refNo = ship.refNo || ship.shipmentId || '—';
    return {
      'BOL号': bol || '—',
      'REF': refNo,
      '货件ID': refNo,
      '客户': ship.customer || '—',
      'RefNo': ship.refNo || '—',
      '柜号': ship.container || '—',
      '板数': ship.actPlts != null ? ship.actPlts : '—',
      '预估板数': ship.estPlts != null ? ship.estPlts : '—',
      '实际板数': ship.actPlts != null ? ship.actPlts : '—',
      '件数': ship.actCtns != null ? ship.actCtns : (ship.ctns != null ? ship.ctns : '—'),
      '预报件数': ship.estCtns != null ? ship.estCtns : (ship.actCtns != null ? ship.actCtns : (ship.ctns != null ? ship.ctns : '—')),
      '实收件数': ship.actCtns != null ? ship.actCtns : (ship.ctns != null ? ship.ctns : '—'),
      'Address': ship.address || '—',
      'City': ship.city || '—',
      'State': ship.state || '—',
      'ZipCode': ship.zipCode || '—',
      '里程': ship.miles != null ? ship.miles : '—',
      '联系人': ship.contact || '—',
      '电话': ship.phone || '—',
      'Email': ship.email || '—',
      '目的仓': extra.destWarehouse || ship.destWarehouse || '—',
      '预约要求': ship.apptRequirement || '—',
      '预约送仓时段': extra.apptSlot || '—',
      '供应商': extra.vendors || '—',
      'PickupContact': extra.pickupContact || DEFAULT_PICKUP_CONTACT,
      'PickupAddress': extra.pickupAddress || DEFAULT_PICKUP_ADDRESS,
      'DeliveryContact': extra.deliveryContact || formatDeliveryContact(ship),
      'DeliveryAddress': extra.deliveryAddress || formatDeliveryAddress(ship),
      'ReferenceNo': ship.refNo || '—',
      'Carton': ship.actCtns != null ? ship.actCtns : (ship.ctns != null ? ship.ctns : '—'),
      'PalletCount': ship.actPlts != null ? ship.actPlts : '—',
      'DimensionWeight': (typeof locPwFormatShipmentDimensionWeight === 'function'
        ? locPwFormatShipmentDimensionWeight(ship)
        : null) || ship.dimensionWeight || extra.dimensionWeight || '—',
      'DeliveryInstruction': extra.deliveryInstruction || '—'
    };
  }

  function resetTemplates() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch (_) {}
  }

  function getTypeMeta(type) {
    return TYPE_META[type] || { label: type, enableLabel: '启用模板' };
  }

  function getUsedObjectIds(type, objectKind, excludeId) {
    return listTemplates().filter(function (r) {
      return r.type === type && r.objectKind === objectKind && r.id !== excludeId;
    }).map(function (r) { return String(r.objectId); });
  }

  function getUsedCustomerIds(type, excludeId) {
    return getUsedObjectIds(type, 'customer', excludeId);
  }

  function getUsedSupplierIds(type, excludeId) {
    return getUsedObjectIds(type, 'supplier', excludeId);
  }

  global.locPwEmailTplGet = getTemplate;
  global.locPwEmailTplGetById = getById;
  global.locPwEmailTplList = listTemplates;
  global.locPwEmailTplResolve = resolveTemplate;
  global.locPwEmailTplSave = saveTemplate;
  global.locPwEmailTplSaveRow = saveTemplateRow;
  global.locPwEmailTplDelete = deleteTemplate;
  global.locPwEmailTplFill = fillTemplate;
  global.locPwEmailTplBuildVars = buildVars;
  global.locPwEmailTplReset = resetTemplates;
  global.locPwEmailTplResetOne = resetTemplate;
  global.locPwEmailTplDefaults = DEFAULTS;
  global.locPwEmailTplVariableHints = VARIABLE_HINTS;
  global.locPwEmailTplVariableGroups = VARIABLE_GROUPS;
  global.locPwEmailTplGetVariableGroups = getVariableGroups;
  global.locPwEmailTplParsePlaceholders = parsePlaceholders;
  global.locPwEmailTplGetPlaceholders = getTemplatePlaceholders;
  global.locPwEmailTplHasPlaceholder = hasPlaceholder;
  global.locPwEmailTplGetSendTimeSummary = getSendTimeFieldSummary;
  global.locPwEmailTplDefaultPickupAddress = DEFAULT_PICKUP_ADDRESS;
  global.locPwEmailTplPlainToHtml = plainToHtml;
  global.locPwEmailTplLooksLikeHtml = looksLikeHtml;
  global.locPwEmailTplCustomerOptions = CUSTOMER_OPTIONS;
  global.locPwEmailTplSupplierOptions = SUPPLIER_OPTIONS;
  global.locPwEmailTplTypeMeta = TYPE_META;
  global.locPwEmailTplGetTypeMeta = getTypeMeta;
  global.locPwEmailTplResolveCustomerId = resolveCustomerId;
  global.locPwEmailTplGetUsedCustomerIds = getUsedCustomerIds;
  global.locPwEmailTplGetUsedSupplierIds = getUsedSupplierIds;
  global.locPwEmailTplCustomerNameById = customerNameById;
  global.locPwEmailTplSupplierNameById = supplierNameById;
  global.locPwEmailTplSupplierIdByName = supplierIdByName;

})(typeof window !== 'undefined' ? window : globalThis);
