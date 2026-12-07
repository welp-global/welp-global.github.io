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
      if (provider === 'azure') options.scopes = 'email profile';
      return client.auth.signInWithOAuth({ provider: provider, options: options });
    },
    session: function () {
      return client.auth.getSession().then(function (r) { return r.data.session; });
    },
    signOut: function () {
      return client.auth.signOut({ scope: 'local' });
    }
  };
})();
