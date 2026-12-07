(function () {
  var URL_ = 'https://phsoetvlboyzdsousact.supabase.co';
  var KEY = 'sb_publishable_qIjRg_tXE6-AD8plR_TxMw_Ra--T-D6';
  var client = window.supabase.createClient(URL_, KEY, {
    auth: { flowType: 'pkce', storageKey: 'welp-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  window.WELP_AUTH = {
    client: client,
    signIn: function (provider) {
      var options = { redirectTo: new URL('index.html', location.href).href, queryParams: { prompt: 'select_account' } };
      if (provider === 'azure') options.scopes = 'email profile User.Read';
      return client.auth.signInWithOAuth({ provider: provider, options: options });
    },
    importPhoto: function (session) {
      var user = session && session.user, token = session && session.provider_token;
      if (!token || !user || !user.app_metadata || user.app_metadata.provider !== 'azure') return Promise.resolve();
      try { if (localStorage.getItem('welp-photo')) return Promise.resolve(); } catch (e) { return Promise.resolve(); }
      return fetch('https://graph.microsoft.com/v1.0/me/photo/$value', { headers: { Authorization: 'Bearer ' + token } })
        .then(function (r) { return r.ok ? r.blob() : null; })
        .then(function (blob) {
          if (!blob) return;
          return new Promise(function (resolve) {
            var img = new Image(), src = URL.createObjectURL(blob);
            img.onload = function () {
              var N = 256, side = Math.min(img.width, img.height), c = document.createElement('canvas');
              c.width = c.height = N;
              c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, N, N);
              URL.revokeObjectURL(src);
              try { localStorage.setItem('welp-photo', c.toDataURL('image/jpeg', 0.88)); } catch (e) {}
              resolve();
            };
            img.onerror = function () { URL.revokeObjectURL(src); resolve(); };
            img.src = src;
          });
        })
        .catch(function () {});
    },
    session: function () {
      return client.auth.getSession().then(function (r) { return r.data.session; });
    },
    signOut: function () {
      return client.auth.signOut({ scope: 'local' });
    }
  };
})();
