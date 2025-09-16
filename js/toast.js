(function () {
  const DEFAULT_DURATION = 3200;
  const rootId = 'toast-root';

  function ensureRoot() {
    let root = document.getElementById(rootId);
    if (!root) {
      root = document.createElement('div');
      root.id = rootId;
      root.className = 'zen-toast-stack';
      document.body.appendChild(root);
    }
    return root;
  }

  function createToast(message, variant) {
    const toast = document.createElement('div');
    toast.className = `zen-toast zen-toast--${variant}`;

    const span = document.createElement('span');
    span.textContent = message;
    toast.appendChild(span);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'zen-toast__close';
    closeBtn.setAttribute('aria-label', 'Close notification');
    closeBtn.innerHTML = '&times;';
    closeBtn.addEventListener('click', () => dismissToast(toast));
    toast.appendChild(closeBtn);

    return toast;
  }

  function dismissToast(toast) {
    toast.classList.add('zen-toast--leaving');
    toast.addEventListener('animationend', () => {
      toast.remove();
    }, { once: true });
  }

  window.showToast = function showToast(message, variant = 'info', duration = DEFAULT_DURATION) {
    const root = ensureRoot();
    const toast = createToast(message, variant);
    root.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('zen-toast--visible'));
    if (duration > 0) {
      setTimeout(() => dismissToast(toast), duration);
    }
  };
})();
