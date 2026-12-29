export async function apiFetch(endpoint, options = {}) {
  if (!navigator.onLine) {
    throw new Error('Sem conexão com a internet. A operação não foi salva no servidor.');
  }

  const config = {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  let response;
  try {
    response = await fetch(endpoint, config);
  } catch {
    throw new Error('Falha de conexão com o servidor. Verifique sua internet e tente novamente.');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || 'Erro ao comunicar com o servidor.');
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}