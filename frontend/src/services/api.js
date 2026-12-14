
import axios from 'axios';
import { tokenStore } from './tokenStore';

const api = axios.create({
  baseURL:  import.meta.env.VITE_API_URL || "http://localhost:8000",
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = tokenStore.get();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

let refreshPromise = null;

export function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = api
      .post('/api/auth/refresh')
      .then((response) => {
        const token = response.data.access_token;
        tokenStore.set(token);
        return token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    const excludedEndpoints = [
      '/api/auth/login',
      '/api/auth/register',
      '/api/auth/refresh',
      '/api/auth/logout',
    ];

    const isAuthEndpoint = excludedEndpoints.some((endpoint) =>
      originalRequest?.url?.includes(endpoint)
    );

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isAuthEndpoint
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const newToken = await refreshAccessToken();

      originalRequest.headers.Authorization = `Bearer ${newToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      tokenStore.clear();
      window.dispatchEvent(new Event('auth:logout'));

      return Promise.reject(refreshError);
    }
  }
);

export const getLists = async () => {
  const response = await api.get('/api/lists/');
  return response.data;
};


export const createList = async (listData) => {
  const response = await api.post('/api/lists/', listData);
  return response.data;
};

export const updateList = async (listId, listData) => {
  const response = await api.patch(`/api/lists/${listId}`, listData);
  return response.data;
};

export const deleteList = async (listId) => {
  await api.delete(`/api/lists/${listId}`);
};



export const getTasks = async (listId) => {
  const response = await api.get(`/api/lists/${listId}/tasks`);
  return response.data;
};

export const createTask = async (listId, taskData) => {
  const response = await api.post(
    `/api/lists/${listId}/tasks`,
    taskData
  );
  return response.data;
};

export const updateTask = async (taskId, taskData) => {
  const response = await api.patch(`/api/${taskId}`, taskData);
  return response.data;
};

export const completeTask = async (taskId) => {
  const response = await api.patch(`/api/${taskId}/complete`);
  return response.data;
};

export const reopenTask = async (taskId) => {
  const response = await api.patch(`/api/${taskId}/reopen`);
  return response.data;
};

export const deleteTask = async (taskId) => {
  await api.delete(`/api/${taskId}`);
};

export default api;
