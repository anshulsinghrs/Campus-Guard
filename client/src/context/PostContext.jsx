import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { fetchPosts, fetchInstagram, isDemoMode } from '../services/api.js';
import { getSocket, connectSocket, disconnectSocket } from '../services/socket.js';
import { LAYER_ORDER, layerForPost } from '../config/campus.js';

const PostContext = createContext(null);

const defaultLayers = () =>
  LAYER_ORDER.reduce((acc, k) => ({ ...acc, [k]: true }), {});

export function PostProvider({ children }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);

  // Which map layers are visible (Sidebar toggles).
  const [activeLayers, setActiveLayers] = useState(defaultLayers);

  // Cross-cutting filters shared by the map + list pages.
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    from: '',
    to: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;
      // Load campus posts and the TSG Instagram feed in parallel, then merge
      // so social activity appears on the map at its resolved campus location
      // alongside reports, events and notices. A failing feed never blocks
      // the core posts.
      const [data, ig] = await Promise.all([
        fetchPosts(params),
        fetchInstagram().catch(() => ({ posts: [] })),
      ]);
      const instaPosts = (ig.posts || []).map((p) => ({ ...p, layer: 'instagram' }));
      setPosts([...(data.posts || []), ...instaPosts]);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }, [filters.from, filters.to]);

  useEffect(() => {
    load();
  }, [load]);

  // Live updates: a lightweight reload whenever the server broadcasts.
  // Skipped in demo mode (no backend to connect to).
  useEffect(() => {
    if (isDemoMode()) return;
    connectSocket();
    const socket = getSocket();
    const reload = () => load();
    socket.on('post:new', reload);
    socket.on('post:update', reload);
    return () => {
      socket.off('post:new', reload);
      socket.off('post:update', reload);
      disconnectSocket();
    };
  }, [load]);

  const addPost = useCallback((post) => {
    setPosts((prev) => [post, ...prev.filter((p) => p._id !== post._id)]);
  }, []);

  const toggleLayer = useCallback((key) => {
    setActiveLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const setAllLayers = useCallback((value) => {
    setActiveLayers(LAYER_ORDER.reduce((acc, k) => ({ ...acc, [k]: value }), {}));
  }, []);

  // Posts after layer + filter selection — what the map renders.
  const visiblePosts = useMemo(() => {
    const term = filters.search.trim().toLowerCase();
    return posts.filter((p) => {
      if (!activeLayers[layerForPost(p)]) return false;
      if (filters.status !== 'all' && p.status !== filters.status) return false;
      if (term) {
        const hay = `${p.title} ${p.description || ''} ${p.locationName || ''} ${
          p.category || ''
        }`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [posts, activeLayers, filters.status, filters.search]);

  const value = {
    posts,
    visiblePosts,
    loading,
    error,
    reload: load,
    addPost,
    selectedPost,
    setSelectedPost,
    activeLayers,
    toggleLayer,
    setAllLayers,
    filters,
    setFilters,
  };

  return <PostContext.Provider value={value}>{children}</PostContext.Provider>;
}

export const usePosts = () => useContext(PostContext);
