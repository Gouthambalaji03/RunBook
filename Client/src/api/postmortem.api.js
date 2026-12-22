import api from './axios';

export async function fetchPostmortems() {
  const { data } = await api.get('/postmortems');
  return data.data;
}

export async function createPostmortem(payload) {
  const { data } = await api.post('/postmortems', payload);
  return data.data;
}

export async function updatePostmortem(id, payload) {
  const { data } = await api.put(`/postmortems/${id}`, payload);
  return data.data;
}

export async function deletePostmortem(id) {
  await api.delete(`/postmortems/${id}`);
}
