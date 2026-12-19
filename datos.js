// Conexión con Supabase
window.crearDatos = () => {
  const sb = supabase.createClient(CONFIG.url, CONFIG.key);
  const ok = async p => { const { data, error } = await p; if (error) throw error; return data; };
  const correo = u => { u = u.trim().toLowerCase(); return u.includes('@') ? u : u + '@' + CONFIG.dominio; };
  return {
    sesion: async () => (await sb.auth.getSession()).data.session?.user || null,
    entrar: (u, c) => ok(sb.auth.signInWithPassword({ email: correo(u), password: c })),
    registrar: (u, c) => ok(sb.auth.signUp({ email: u.trim(), password: c, options: { emailRedirectTo: location.origin + location.pathname } })),
    salir: () => sb.auth.signOut(),
    cambiarClave: c => ok(sb.auth.updateUser({ password: c })),
    rpc: (f, a = {}) => ok(sb.rpc(f, a)),
    ver: (t, f = {}) => { let q = sb.from(t).select(f.cols || '*');
      for (const [k, v] of Object.entries(f.eq || {})) q = q.eq(k, v); for (const [k, v] of Object.entries(f.en || {})) q = q.in(k, v);
      for (const [k, v] of Object.entries(f.desde || {})) q = q.gte(k, v); for (const [k, v] of Object.entries(f.hasta || {})) q = q.lt(k, v);
      for (const [k, v] of Object.entries(f.mayor || {})) q = q.gt(k, v);
      if (f.orden) q = q.order(f.orden, { ascending: !f.desc }); return ok(q.range(f.salto || 0, (f.salto || 0) + (f.max || 1000) - 1)); },
    escuchar: (t, f, alVolver) => { let antes = false; const c = sb.channel('c-' + t + '-' + Math.random().toString(36).slice(2)).on('postgres_changes', { event: '*', schema: 'public', table: t }, f).subscribe(s => { if (s === 'SUBSCRIBED') { if (antes) alVolver?.(); antes = true; } }); return () => sb.removeChannel(c); },
    crear: (t, d) => ok(sb.from(t).insert(d)),
    cambiar: (t, id, d) => ok(sb.from(t).update(d).eq('id', id)),
    usuarios: async d => { const { data, error } = await sb.functions.invoke('usuarios', { body: d });
      if (error) { let m = ''; try { m = (await error.context.json()).error; } catch {} throw new Error(m || 'No se pudo guardar el usuario.'); } return data; },
  };
};
