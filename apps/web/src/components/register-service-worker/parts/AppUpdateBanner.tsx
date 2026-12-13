/* eslint-disable */
// @ts-nocheck
    <div className="app-update-banner" role="status">
      <span>A new version is ready</span>
      <button
        type="button"
        className="btn btn-secondary"
        onClick={() => {
          const waiting = registration?.waiting;
          if (!waiting) return;
          navigator.serviceWorker.addEventListener(
            'controllerchange',
            () => window.location.reload(),
            {
              once: true,
            },
          );
          waiting.postMessage({ type: 'SKIP_WAITING' });
        }}
      >
        Reload
      </button>
    </div>
