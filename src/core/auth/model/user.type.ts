export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export type Role = "admin" | "trader";
