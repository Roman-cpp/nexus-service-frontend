import { redirect } from "react-router";
import { getMeApi, getUser, isAuth, setUser } from "@/core/auth";

export const authLoader = async () => {
  if (!isAuth()) return redirect("/login");

  // if (!getUser()) {
  //   try {
  //     const res = await getMeApi();
  //     setUser(res.data.user);
  //   } catch {}
  // }

  return null;
};

export const guestLoader = () => {
  if (isAuth()) return redirect("/");
  return null;
};
