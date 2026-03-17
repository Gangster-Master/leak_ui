"use client";
import { useState, useEffect, useCallback } from "react";
import { api, UserOut } from "@/lib/api";
import { saveToken, removeToken, getToken } from "@/lib/auth";

export function useAuth() {
  const [user, setUser] = useState<UserOut | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const me = await api.me();
      setUser(me);
    } catch {
      removeToken();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const login = async (username: string, password: string) => {
    const token = await api.login(username, password);
    saveToken(token.access_token);
    const me = await api.me();
    setUser(me);
    return me;
  };

  const logout = () => {
    removeToken();
    setUser(null);
  };

  return { user, loading, login, logout };
}
