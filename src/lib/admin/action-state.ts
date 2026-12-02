/** Result returned by admin server actions to their forms. */
export type ActionState = {
  ok?: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  /** What the user typed, returned on validation errors to refill the form. */
  values?: Record<string, string>;
  /** Shown once after creating a login. */
  credentials?: { email: string; password: string };
};
