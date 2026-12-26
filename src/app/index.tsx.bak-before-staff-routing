
import { Redirect } from "expo-router";
import { useAuth } from "../contexts/AuthContext";

export default function Index() {
  const { session, role, loading } = useAuth();

  if (loading) return null;

  if (!session) {
    return <Redirect href="/login" />;
  }

  if (role === "user") {
    return <Redirect href="/user" />;
  }

  if (role === "admin") {
    return <Redirect href="/admin" />;
  }

  if (role === "super_admin") {
    return <Redirect href="/super-admin" />;
  }

  return null;
}
