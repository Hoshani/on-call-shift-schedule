class ElementStub {
  constructor(tag, document) {
    this.tagName = tag.toUpperCase();
    this.ownerDocument = document;
    this.children = [];
    this.parentNode = null;
    this.attributes = {};
    this.eventListeners = {};
    this._innerHTML = '';
    this._textContent = '';
    this.value = '';
    this.className = '';
    this.id = '';
    this.placeholder = '';
    this.type = '';
    this.disabled = false;
    this.checked = false;
    this.rows = 0;
    this.dataset = {};
    this.focused = false;
  }

  appendChild(child) {
    if (child && child.parentNode) {
      child.parentNode.removeChild(child);
    }
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx >= 0) {
      this.children.splice(idx, 1);
      child.parentNode = null;
    }
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  getAttribute(name) {
    return this.attributes[name];
  }

  addEventListener(type, handler) {
    if (!this.eventListeners[type]) {
      this.eventListeners[type] = [];
    }
    this.eventListeners[type].push(handler);
  }

  dispatchEvent(event) {
    const listeners = this.eventListeners[event.type] || [];
    listeners.forEach((handler) => handler(event));
  }

  focus() {
    this.focused = true;
  }

  set innerHTML(val) {
    this._innerHTML = String(val);
    if (!val) {
      this.children = [];
    }
  }

  get innerHTML() {
    if (this.children.length) return this.children.map((c) => c.outerHTML || '').join('');
    return this._innerHTML;
  }

  set textContent(val) {
    this._textContent = val == null ? '' : String(val);
  }

  get textContent() {
    return this._textContent;
  }

  get outerHTML() {
    return `<${this.tagName}>${this.textContent}</${this.tagName}>`;
  }
}

class DocumentStub {
  constructor() {
    this.elementsById = new Map();
    this.queryMap = new Map();
    this.documentElement = new ElementStub('html', this);
    this.body = new ElementStub('body', this);
  }

  createElement(tag) {
    return new ElementStub(tag, this);
  }

  getElementById(id) {
    if (!this.elementsById.has(id)) {
      const el = new ElementStub('div', this);
      el.id = id;
      this.elementsById.set(id, el);
    }
    return this.elementsById.get(id);
  }

  registerElement(id, element) {
    element.id = id;
    this.elementsById.set(id, element);
  }

  querySelector(selector) {
    const value = this.queryMap.get(selector);
    if (!value) return null;
    return Array.isArray(value) ? value[0] : value;
  }

  setQuerySelector(selector, element) {
    this.queryMap.set(selector, element);
  }

  querySelectorAll(selector) {
    const value = this.queryMap.get(selector);
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
  }
}

module.exports = { DocumentStub, ElementStub };
