import { apiFetch } from '../api/client.js';

let currentUser = null;
let sessionChecked = false;

export function getUser() {
  return currentUser;
}

export function setUser(user) {
  currentUser = user;
  sessionChecked = true;
}

export async function checkSession() {
  if (sessionChecked) return currentUser;
  try {
    const res = await apiFetch('/api/auth/me');
    currentUser = res.data.user;
  } catch {
    currentUser = null;
  } finally {
    sessionChecked = true;
  }
  return currentUser;
}

export async function logoutUser() {
  await apiFetch('/api/auth/logout', { method: 'POST' });
  currentUser = null;
  sessionChecked = true;
}