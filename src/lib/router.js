export function parseEfuaRoute(pathname = '/', search = '') {
  const cleanPath = String(pathname || '/').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');

  if (cleanPath === '/rotation') {
    return {
      tab: 'rotation',
      dex: '',
      embedType: 'survival',
      embedMint: '',
      aspect: '16:9',
      voice: 'Charon',
      brief: '',
      needsNormalize: false,
    };
  }

  if (cleanPath === '/embeds') {
    const rawType = params.get('type') || (params.get('mint') || params.get('embedMint') ? 'token' : 'survival');
    const embedType = ['survival', 'rotation', 'token'].includes(rawType) ? rawType : 'survival';
    return {
      tab: 'embeds',
      dex: '',
      embedType,
      embedMint: params.get('mint') || params.get('embedMint') || '',
      aspect: '16:9',
      voice: 'Charon',
      brief: '',
      needsNormalize: false,
    };
  }

  if (cleanPath === '/broadcast') {
    const rawAspect = params.get('aspect') === '9:16' ? '9:16' : '16:9';
    const rawVoice = params.get('voice') || 'Charon';
    const voice = ['Charon', 'Kore', 'Fenrir', 'none'].includes(rawVoice) ? rawVoice : 'Charon';
    return {
      tab: 'broadcast',
      dex: '',
      embedType: 'survival',
      embedMint: '',
      aspect: rawAspect,
      voice,
      brief: params.get('brief') || '',
      needsNormalize: false,
    };
  }

  if (cleanPath === '/survival') {
    return {
      tab: 'survival',
      dex: params.get('dex') || '',
      embedType: 'survival',
      embedMint: '',
      aspect: '16:9',
      voice: 'Charon',
      brief: '',
      needsNormalize: false,
    };
  }

  // Legacy query deep links from Talvo/Nchedo handoffs (/?brief=... or /?embedMint=...)
  if (params.get('brief')) {
    return {
      tab: 'broadcast',
      dex: '',
      embedType: 'survival',
      embedMint: '',
      aspect: params.get('aspect') === '9:16' ? '9:16' : '16:9',
      voice: ['Charon', 'Kore', 'Fenrir', 'none'].includes(params.get('voice') || '') ? params.get('voice') : 'Charon',
      brief: params.get('brief') || '',
      needsNormalize: true,
    };
  }

  if (params.get('embedMint')) {
    return {
      tab: 'embeds',
      dex: '',
      embedType: 'token',
      embedMint: params.get('embedMint') || '',
      aspect: '16:9',
      voice: 'Charon',
      brief: '',
      needsNormalize: true,
    };
  }

  return {
    tab: 'survival',
    dex: params.get('dex') || '',
    embedType: 'survival',
    embedMint: '',
    aspect: '16:9',
    voice: 'Charon',
    brief: '',
    needsNormalize: false,
  };
}

export function buildEfuaUrl({
  tab = 'survival',
  dex = '',
  embedType = 'survival',
  embedMint = '',
  aspect = '16:9',
  voice = 'Charon',
  brief = '',
}) {
  if (tab === 'rotation') return '/rotation';
  if (tab === 'embeds') {
    const sp = new URLSearchParams();
    if (embedType && embedType !== 'survival') sp.set('type', embedType);
    if (embedType === 'token' && embedMint) sp.set('mint', embedMint);
    const qs = sp.toString();
    return qs ? `/embeds?${qs}` : '/embeds';
  }
  if (tab === 'broadcast') {
    const sp = new URLSearchParams();
    if (aspect && aspect !== '16:9') sp.set('aspect', aspect);
    if (voice && voice !== 'Charon') sp.set('voice', voice);
    if (brief) sp.set('brief', brief);
    const qs = sp.toString();
    return qs ? `/broadcast?${qs}` : '/broadcast';
  }
  const sp = new URLSearchParams();
  if (dex) sp.set('dex', dex);
  const qs = sp.toString();
  return qs ? `/survival?${qs}` : '/survival';
}

export function syncEfuaUrl(route, { replace = false } = {}) {
  if (typeof window === 'undefined') return;
  const target = buildEfuaUrl(route);
  const current = `${window.location.pathname}${window.location.search}`;
  if (current === target) return;
  if (replace) {
    window.history.replaceState(null, '', target);
  } else {
    window.history.pushState(null, '', target);
  }
}
