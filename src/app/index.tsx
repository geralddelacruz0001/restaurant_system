
import { Redirect } from "expo-router";
import { useAuth } from "../contexts/AuthContext";

export default function Index() {
  const { session, role, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  switch (role) {
    case "user":
      return <Redirect href="/user" />;

    case "admin":
      return <Redirect href="/admin" />;

    case "super_admin":
      return <Redirect href="/super-admin" />;

    case "co_worker":
      return <Redirect href="/co-worker" />;

    case "worker":
      return <Redirect href="/worker" />;

    default:
      return null;
  }
}
