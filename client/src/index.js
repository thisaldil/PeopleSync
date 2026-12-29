import React from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import './index.css';
import App from './App';
import 'flowbite/dist/flowbite.css';
import supabase from './supabase';

axios.interceptors.request.use(async (config) => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

const nativeFetch = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  const requestUrl = typeof input === 'string' ? input : input.url;
  if (!requestUrl.startsWith('http://localhost:4000/')) {
    return nativeFetch(input, init);
  }

  const { data: { session } } = await supabase.auth.getSession();
  const headers = new Headers(
    init.headers || (input instanceof Request ? input.headers : undefined)
  );
  if (session?.access_token) {
    headers.set('Authorization', `Bearer ${session.access_token}`);
  }
  return nativeFetch(input, { ...init, headers });
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
