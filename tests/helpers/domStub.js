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
    this._classSet = new Set();
    this._className = '';
    this.id = '';
    this.placeholder = '';
    this.type = '';
    this.disabled = false;
    this.checked = false;
    this.rows = 0;
    this.dataset = {};
    this.focused = false;
    this.hidden = false;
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

  set className(value) {
    const v = value == null ? '' : String(value);
    this._className = v;
    this._classSet = new Set(v.split(/\s+/).filter(Boolean));
  }

  get className() {
    if (!this._classSet || this._classSet.size === 0) return '';
    return Array.from(this._classSet).join(' ');
  }

  get classList() {
    const self = this;
    if (!this._classSet) this._classSet = new Set();
    return {
      add(...tokens) {
        tokens.forEach((t) => {
          if (t) self._classSet.add(String(t));
        });
        self._className = Array.from(self._classSet).join(' ');
      },
      remove(...tokens) {
        tokens.forEach((t) => self._classSet.delete(String(t)));
        self._className = Array.from(self._classSet).join(' ');
      },
      toggle(token, force) {
        const value = String(token);
        let shouldAdd;
        if (force === true) shouldAdd = true;
        else if (force === false) shouldAdd = false;
        else shouldAdd = !self._classSet.has(value);
        if (shouldAdd) {
          self._classSet.add(value);
        } else {
          self._classSet.delete(value);
        }
        self._className = Array.from(self._classSet).join(' ');
        return shouldAdd;
      },
      contains(token) {
        return self._classSet.has(String(token));
      }
    };
  }
}

class DocumentStub {
  constructor() {
    this.elementsById = new Map();
    this.queryMap = new Map();
    this.documentElement = new ElementStub('html', this);
    this.body = new ElementStub('body', this);
    this._events = {};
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

  addEventListener(type, handler) {
    if (!this._events[type]) this._events[type] = [];
    this._events[type].push(handler);
  }

  dispatchEvent(event) {
    const handlers = this._events[event.type] || [];
    handlers.forEach((fn) => fn(event));
  }
}

module.exports = { DocumentStub, ElementStub };
