import api from './axios';

export async function fetchRunbooks(params = {}) {
  const cleanParams = {};
  if (params.service) cleanParams.service = params.service;
  if (params.severity) cleanParams.severity = params.severity;
  if (params.q) cleanParams.q = params.q;

  const { data } = await api.get('/runbooks', { params: cleanParams });
  return data.data;
}

export async function fetchRunbookById(id) {
  const { data } = await api.get(`/runbooks/${id}`);
  return data.data;
}

export async function createRunbook(payload) {
  const { data } = await api.post('/runbooks', payload);
  return data.data;
}

export async function updateRunbook(id, payload) {
  const { data } = await api.put(`/runbooks/${id}`, payload);
  return data.data;
}

export async function toggleVerifyRunbook(id) {
  const { data } = await api.patch(`/runbooks/${id}/verify`);
  return data.data;
}

export async function deleteRunbook(id) {
  const { data } = await api.delete(`/runbooks/${id}`);
  return data.data;
}
