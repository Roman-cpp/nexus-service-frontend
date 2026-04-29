import { redirect } from "react-router";
import { fetchToken, isAuth } from "@/core/auth";

export const authLoader = async () => {
  if (!isAuth()) await fetchToken();
  if (!isAuth()) return redirect("/login");
  return null;
};

export const guestLoader = async () => {
  if (!isAuth()) await fetchToken();
  if (isAuth()) return redirect("/");
  return null;
};
