import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const axiosSecure = axios.create({
  baseURL,
  withCredentials: true, // send the httpOnly refresh cookie
});

axiosSecure.interceptors.request.use((config) => {
  const token = localStorage.getItem("access-token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshPromise = null;

// On a 401, try once to silently refresh the short-lived access token using the
// httpOnly refresh cookie, then replay the original request. If refresh also fails,
// the caller's own error handling (AuthContext) treats the user as logged out.
axiosSecure.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error?.response?.status === 401 && !original._retried && !original.url?.includes("/auth/")) {
      original._retried = true;
      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${baseURL}/auth/refresh`, {}, { withCredentials: true })
            .finally(() => { refreshPromise = null; });
        }
        const { data } = await refreshPromise;
        localStorage.setItem("access-token", data.token);
        original.headers.Authorization = `Bearer ${data.token}`;
        return axiosSecure(original);
      } catch {
        localStorage.removeItem("access-token");
      }
    }
    return Promise.reject(error);
  }
);

export default axiosSecure;
