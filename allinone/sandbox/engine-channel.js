// Only this static bridge has a targetable origin. The engine stays in an
// opaque sandbox and offers a one-use return channel to its parent.
(() => {
  'use strict';
  const token = location.hash.slice(1);
  if (!token || self.parent === self) return;
  let client, sandbox;
  function receive(event) {
    const endpoint = event.ports?.[0];
    if (!endpoint) return;
    if (!client && event.source === self.parent && event.data?.type === 'pcc-port' && event.data.token === token) {
      client = endpoint;
    } else if (!sandbox && event.source && event.source === document.getElementById('engine')?.contentWindow &&
               event.origin === 'null' && event.data?.type === 'pcc-sandbox-ready') {
      sandbox = endpoint;
    }
    if (!client || !sandbox) return;
    self.removeEventListener('message', receive);
    sandbox.postMessage(null, [client]);
    sandbox.close();
  }
  self.addEventListener('message', receive);
})();
