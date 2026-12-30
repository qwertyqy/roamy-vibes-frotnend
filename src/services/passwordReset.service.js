import api from "./api";

export const requestPasswordReset = (email) =>
  api.post("/auth/forgot-password", { email }).then((r) => r.data);

export const resendResetOtp = (email) =>
  api.post("/auth/resend-otp", { email }).then((r) => r.data);

export const verifyResetOtp = ({ email, otp }) =>
  api.post("/auth/verify-otp", { email, otp }).then((r) => r.data);

export const resetPasswordWithToken = ({ email, reset_token, new_password, confirm_password }) =>
  api
    .post("/auth/reset-password", {
      email,
      reset_token,
      new_password,
      confirm_password,
    })
    .then((r) => r.data);
