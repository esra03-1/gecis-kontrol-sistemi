export const AUTH_LOCAL_KEY = 'gks.auth.local';
export const AUTH_SESSION_KEY = 'gks.auth.session';

const read = (storage, key) => {
  try {
    return JSON.parse(storage.getItem(key) || 'null');
  } catch {
    storage.removeItem(key);
    return null;
  }
};

export const getStoredAuth = () =>
  read(localStorage, AUTH_LOCAL_KEY) || read(sessionStorage, AUTH_SESSION_KEY);

export const getStoredToken = () => getStoredAuth()?.token || '';

export const storeAuth = (auth, remember) => {
  clearStoredAuth();
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(remember ? AUTH_LOCAL_KEY : AUTH_SESSION_KEY, JSON.stringify(auth));
};

export const clearStoredAuth = () => {
  localStorage.removeItem(AUTH_LOCAL_KEY);
  sessionStorage.removeItem(AUTH_SESSION_KEY);
};
