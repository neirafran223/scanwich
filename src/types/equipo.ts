export type Mesa = {
  id: string;
  number: number;
  label: string | null;
  qr_token: string;
};

export type Miembro = {
  id: string;
  name: string;
  role: "owner" | "kitchen" | "waiter";
  email: string | null;
  created_at: string;
};
